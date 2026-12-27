"""These tests use fake upstream credentials and a loopback-only fake provider."""
import asyncio
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import secrets
import tempfile
import threading
import unittest
from unittest.mock import Mock, patch

from service import ChatService
from test_upstream import FakeAPI, result
from upstream import RemoteCompletion


ORIGIN = "https://guide.example"
SAMPLE = {"message": "为什么做这个网站？", "page": "home", "lang": "zh"}
DEFAULT = [(b"host", b"guide.example"), (b"origin", ORIGIN.encode()),
           (b"x-hui-client", b"192.0.2.1"), (b"content-type", b"application/json")]


async def request(app, payload=None, path="/api/hui/chat", method="POST", headers=None,
                  peer="127.0.0.1", query=b"", parts=None):
    data = json.dumps(payload if payload is not None else SAMPLE, ensure_ascii=False).encode()
    chunks = list(parts if parts is not None else [data])
    async def receive():
        return {"type": "http.request", "body": chunks.pop(0), "more_body": bool(chunks)}
    output = []
    async def send(event):
        output.append(event)
    await app({"type": "http", "method": method, "client": (peer, 5000),
               "headers": DEFAULT if headers is None else headers, "query_string": query,
               "path": path}, receive, send)
    first, second = output
    assert dict(first["headers"])[b"cache-control"] == b"no-store"
    return first["status"], json.loads(second["body"])


class TestService(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.app = ChatService(ORIGIN)

    async def test_origin_and_client_require_local_proxy(self):
        for invalid in ("http://guide.example", "", "*", ORIGIN + "/", ORIGIN + "/anything", "https://user@guide.example"):
            with self.assertRaises(ValueError):
                ChatService(invalid)
        for field in DEFAULT[:3]:
            self.assertEqual((await request(self.app, headers=[h for h in DEFAULT if h != field]))[0], 403)
        for change in ({"peer": "203.0.113.10"}, {"headers": [DEFAULT[0], (b"origin", b"https://other.example")] + DEFAULT[2:]},
                       {"headers": DEFAULT[:2] + [(b"x-forwarded-for", b"192.0.2.1")] + DEFAULT[3:]}):
            self.assertEqual((await request(self.app, **change))[0], 403)
        self.assertEqual((await request(self.app, headers=DEFAULT + [DEFAULT[2]]))[0], 400)
        self.assertEqual((await request(self.app, headers=DEFAULT[:-1]))[0], 415)
        self.assertEqual((await request(self.app, query=b"q=unexpected"))[0], 400)
        self.assertEqual((await request(self.app, method="GET"))[0], 405)
        for target in ("/", "/notes", "/api/private-notes/session", "/api/hui/provider", "/api/hui/health"):
            self.assertEqual((await request(self.app, path=target))[0], 404)

    async def test_contract_and_limits(self):
        self.assertEqual(await request(self.app, path="/api/hui/health", method="GET"),
                         (200, {"service": "hui", "cloud": False}))
        for change in ({"message": " "}, {"message": "问" * 241}, {"message": "hello\x01"}, {"cloud": "true"},
                       {"page": "notes/post/12"}, {"lang": ["en"]}, {"history": []}, {"model": "other"}):
            self.assertEqual((await request(self.app, {**SAMPLE, **change}))[0], 400)
        self.assertEqual((await request(self.app, parts=[b"a"*3000, b"b"*1097]))[0], 413)
        self.assertEqual((await request(self.app, parts=[b"{", b"broken"]))[0], 400)
        self.assertEqual((await request(self.app, headers=DEFAULT + [(b"content-length", b"8000")]))[0], 413)
        code, data = await request(self.app, {**SAMPLE, "cloud": True, "context": {"article": "absent"}})
        self.assertEqual((code, data["topic"], data["mode"]), (200, "why", "curated"))
        self.assertNotIn("absent", str(data))
        self.assertEqual((await request(self.app))[0], 429)
        second = DEFAULT[:2] + [(b"x-hui-client", b"2001:db8::1")] + DEFAULT[3:]
        self.assertEqual((await request(self.app, headers=second))[0], 200)

    async def test_connection_gate_and_global_limit(self):
        for _ in range(4):
            await self.app.slots.acquire()
        self.assertEqual((await request(self.app))[0], 429)
        self.app.slots.release()
        self.app.limits.minute = 1
        self.assertEqual((await request(self.app))[0], 200)
        self.assertEqual((await request(self.app))[0], 429)

    async def test_cloud_is_optional_and_protected_topics_stay_local(self):
        mock = Mock()
        app = ChatService(ORIGIN, mock)
        for question in ("我想看他私稿", "我眼中的我", "他生日", "你是谁", "语音驱动虚拟人的分工",
                         "我喜欢游戏", "我有点累", "GameTrace AI 是什么", "他的电子邮箱", "他的联系方式",
                         "联系我 visitor@example.invalid"):
            status, data = await request(app, {"cloud": True, "message": question})
            self.assertEqual(status, 200)
        self.assertEqual((await request(app))[0], 200)
        mock.complete.assert_not_called()

    async def test_cloud_http_choice_fallback_and_quota(self):
        with tempfile.TemporaryDirectory() as work, ThreadingHTTPServer(("127.0.0.1", 0), FakeAPI) as api:
            api.calls, api.key, api.mime = [], secrets.token_urlsafe(36), "application/json"
            api.pair = threading.Event()
            api.release = threading.Event()
            api.release.set()
            api.extra, api.drip, api.status = 0, False, 200
            server = threading.Thread(target=api.serve_forever, args=(.01,), daemon=True)
            server.start()
            try:
                settings = {"HUI_PROVIDER": "remote", "HUI_REMOTE_ENABLED": "1",
                            "HUI_API_URL": f"https://127.0.0.1:{api.server_port}/v1/chat/completions",
                            "HUI_API_KEY": api.key, "HUI_API_MODEL": "demo", "HUI_DAILY_CALLS": "3",
                            "HUI_QUOTA_DB": str(Path(work).resolve() / "quota.db")}
                with patch("upstream.HTTPSConnection", HTTPConnection):
                    app = ChatService(ORIGIN, RemoteCompletion.from_env(settings))
                    self.assertEqual((await request(app, method="GET", path="/api/hui/health"))[1],
                                     {"service": "hui", "cloud": True})
                    query = {**SAMPLE, "cloud": True, "context": {"history": "leave out", "topic": "notes",
                            "page": "notes", "player": "P3", "text": "not for model"}}
                    api.body = result("他想把自己不为人知的一面表达出来，也喜欢美术设计。")
                    status, data = await request(app, query)
                    self.assertEqual((status, data["mode"]), (200, "generated"))
                    self.assertEqual(data["links"][0]["route"], "bio/3")
                    self.assertEqual(len(api.calls), 1)
                    path, auth, mime, body = api.calls[0]
                    self.assertTrue(auth and path == "/v1/chat/completions" and mime == "application/json")
                    user = json.loads(body["messages"][-1]["content"])
                    self.assertEqual(set(user), {"question", "topic", "excerpt"})
                    self.assertEqual(user["question"], SAMPLE["message"])
                    self.assertNotIn("leave out", str(body))
                    self.assertNotIn("not for model", str(body))
                    self.assertNotIn("P3", str(body))
                    self.assertNotIn(api.key, str(data))
                    api.body = result("他想表达自己，所以 5000 万人给他发邮件。")
                    self.assertEqual((await request(app, query))[1]["mode"], "curated")
                    api.status = 503
                    self.assertEqual((await request(app, query))[1]["mode"], "curated")
                    self.assertEqual(len(api.calls), 3)
                    again = ChatService(ORIGIN, RemoteCompletion.from_env(settings))
                    api.status = 200
                    self.assertEqual((await request(again, query))[1]["mode"], "curated")
                    self.assertEqual(len(api.calls), 3)
            finally:
                api.shutdown()
                server.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
