"""ASGI entrypoint for the standalone, read-only site guide behind a local proxy.

Run a single worker with proxy-header rewriting off. No static file, author
session, journal fixture, local model loader or write API is mounted here.
"""
import asyncio
from collections import OrderedDict, deque
from ipaddress import ip_address
import json
import os
import re
import time
from urllib.parse import urlsplit

from contract import Limits, MAX_BODY, request_data
from guide import Guide
from models import LightSearch, RemoteVoice
from upstream import RemoteCompletion


class Visitors:
    """One event loop. Forget inactive visitors after a minute."""
    def __init__(self, maximum=12):
        self.maximum = maximum
        self.buckets = OrderedDict()

    def allow(self, client):
        now = time.monotonic()
        while self.buckets and next(iter(self.buckets.values()))[-1] <= now - 60:
            self.buckets.popitem(last=False)
        if client not in self.buckets and len(self.buckets) >= 2048:
            return False
        bucket = self.buckets.pop(client, deque())
        while bucket and bucket[0] <= now - 60:
            bucket.popleft()
        allowed = len(bucket) < self.maximum
        if allowed:
            bucket.append(now)
        self.buckets[client] = bucket
        return allowed


async def respond(send, code, payload=None):
    body = json.dumps(payload or {}, ensure_ascii=False, separators=(",", ":")).encode()
    headers = [(b"content-type", b"application/json; charset=utf-8"),
               (b"cache-control", b"no-store"), (b"x-content-type-options", b"nosniff"),
               (b"content-length", str(len(body)).encode())]
    if code == 429:
        headers.append((b"retry-after", b"60"))
    await send({"type": "http.response.start", "status": code, "headers": headers})
    await send({"type": "http.response.body", "body": body})


async def body_from(receive):
    data = bytearray()
    while True:
        event = await receive()
        if event["type"] != "http.request":
            raise ValueError()
        data.extend(event.get("body", b""))
        if len(data) > MAX_BODY:
            raise OverflowError()
        if not event.get("more_body"):
            return data


class ChatService:
    def __init__(self, origin, transport=None):
        if not re.fullmatch(r"https://[a-z0-9][a-z0-9.-]{0,252}(?::[0-9]{1,5})?", origin):
            raise ValueError("Set HUI_ORIGIN to exactly one public HTTPS origin without a path")
        parsed = urlsplit(origin)
        if parsed.port == 0:
            raise ValueError("Invalid origin port")
        self.host, self.origin = parsed.netloc.encode(), origin.encode()
        search = LightSearch()
        self.basic = Guide(search=search)
        self.cloud = Guide(search=search, voice=RemoteVoice(transport)) if transport else None
        self.visitors = Visitors()
        self.limits = Limits(90, 10000)
        self.slots = asyncio.BoundedSemaphore(4)

    async def __call__(self, scope, receive, send):
        if scope["type"] == "websocket":
            return await send({"type": "websocket.close", "code": 1008})
        if scope["type"] == "lifespan":
            while True:
                event = await receive()
                if event["type"] == "lifespan.startup":
                    await send({"type": "lifespan.startup.complete"})
                if event["type"] == "lifespan.shutdown":
                    return await send({"type": "lifespan.shutdown.complete"})
        path, method = scope["path"], scope["method"]
        headers = {}
        for key, value in scope["headers"]:
            key = key.lower()
            if key in (b"host", b"origin", b"x-hui-client", b"content-type", b"content-length"):
                if key in headers:
                    return await respond(send, 400)
                headers[key] = value
        try:
            # Only our loopback proxy may supply this value. No X-Forwarded-For chain.
            peer = scope.get("client")
            if not peer or not ip_address(peer[0]).is_loopback or headers.get(b"host") != self.host:
                raise ValueError()
            client = ip_address(headers[b"x-hui-client"].decode("ascii")).packed
        except (ValueError, UnicodeError, KeyError):
            return await respond(send, 403)
        if scope.get("query_string"):
            return await respond(send, 400)
        if method == "GET" and path == "/api/hui/health":
            return await respond(send, 200, {"service": "hui", "cloud": self.cloud is not None})
        if path != "/api/hui/chat":
            return await respond(send, 404)
        if method != "POST":
            return await respond(send, 405)
        if headers.get(b"origin") != self.origin:
            return await respond(send, 403)
        if headers.get(b"content-type", b"").split(b";")[0].strip().lower() != b"application/json":
            return await respond(send, 415)
        if self.slots.locked() or not self.visitors.allow(client) or not self.limits.allow():
            return await respond(send, 429, {"error": "busy"})
        async with self.slots:
            try:
                length = int(headers.get(b"content-length", b"0"))
                if length < 0 or length > MAX_BODY:
                    raise OverflowError()
                data = await asyncio.wait_for(body_from(receive), timeout=3)
                if b"content-length" in headers and length != len(data):
                    raise ValueError()
                params, use_cloud = request_data(data)
            except asyncio.TimeoutError:
                return await respond(send, 408)
            except OverflowError:
                return await respond(send, 413)
            except (UnicodeError, TypeError, ValueError, RecursionError):
                return await respond(send, 400, {"error": "invalid"})
            guide = self.cloud if self.cloud and use_cloud else self.basic
            try:
                result = await asyncio.to_thread(guide.ask, *params)
            except Exception:
                # Never put an exception, user content, client IP or vendor payload in a log.
                return await respond(send, 503, {"error": "unavailable"})
            return await respond(send, 200, result)


def create_app():
    return ChatService(os.environ.get("HUI_ORIGIN", ""), RemoteCompletion.from_env())
