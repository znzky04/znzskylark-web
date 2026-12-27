"""Opt-in, server-only transport for a configured chat-completions endpoint."""
from contextlib import closing
from datetime import datetime, timezone
from http.client import HTTPSConnection
import json
import os
from pathlib import Path
import re
import socket
import sqlite3
import threading
import time
from urllib.parse import urlsplit


DEEPSEEK_URL = "https://api.deepseek.com/chat/completions"
DEEPSEEK_MODEL = "deepseek-flash"


class RemoteCompletion:
    """One bounded attempt. An empty string tells the guide to use its local answer."""

    TOTAL_SECONDS = 7
    SOCKET_SECONDS = 4
    REQUEST_BYTES = 16 * 1024
    RESPONSE_BYTES = 32 * 1024
    MAX_TOKENS = 256

    @classmethod
    def from_env(cls, env=None):
        env = os.environ if env is None else env
        provider = env.get("HUI_PROVIDER", "off")
        if provider == "off":
            return None
        if provider not in ("remote", "deepseek") or env.get("HUI_REMOTE_ENABLED") != "1":
            raise ValueError("Remote completions were not explicitly enabled")
        try:
            if provider == "deepseek":
                # Never send this key to a stale generic endpoint or use a pricier model.
                url = env.get("HUI_API_URL", DEEPSEEK_URL)
                model = env.get("HUI_API_MODEL", DEEPSEEK_MODEL)
                if url != DEEPSEEK_URL or model != DEEPSEEK_MODEL:
                    raise ValueError
            else:
                url = env["HUI_API_URL"]
                model = env["HUI_API_MODEL"]
            endpoint = urlsplit(url)
            # systemd provides the decrypted credential only to this service.
            # The desktop harness continues to use its in-process configuration.
            if provider == "deepseek" and "CREDENTIALS_DIRECTORY" in env:
                folder = Path(env["CREDENTIALS_DIRECTORY"])
                if not folder.is_absolute() or "HUI_API_KEY" in env:
                    raise ValueError
                key = (folder / "deepseek").read_text(encoding="ascii").rstrip("\r\n")
            else:
                key = env["HUI_API_KEY"]
            quota = env["HUI_DAILY_CALLS"]
            db = Path(env["HUI_QUOTA_DB"])
            # Only server configuration supplies the endpoint. Never accept a user
            # URL, request headers, a credential in the URL, or a proxy redirect.
            if (not re.fullmatch(r"[!-~]{1,1024}", url) or any(c in url for c in "#?\\")
                    or endpoint.scheme != "https" or not endpoint.hostname
                    or endpoint.username is not None or endpoint.port == 0
                    or not re.fullmatch(r"[A-Za-z0-9.:-]+", endpoint.hostname)
                    or endpoint.path in ("", "/") or endpoint.path.startswith("//")
                    or not re.fullmatch(r"[!-~]{1,4096}", key)
                    or not re.fullmatch(r"[A-Za-z0-9._:/@+-]{1,128}", model)
                    or not re.fullmatch(r"[1-9][0-9]{0,4}", quota) or int(quota) > 10000
                    or not db.is_absolute()
                    or db.drive.startswith("\\\\") or not db.parent.is_dir()):
                raise ValueError
            return cls(endpoint, model, key, int(quota), db, deepseek=provider == "deepseek")
        except (KeyError, ValueError, TypeError, OSError, sqlite3.Error):
            raise ValueError("Invalid Hui endpoint, model, credentials or quota storage") from None

    def __init__(self, endpoint, model, key, limit, db, *, deepseek=False):
        self._endpoint = endpoint
        self._model = model
        self._deepseek = deepseek
        if deepseek:
            # Allow a slow first byte without changing the seven-second wall-clock cap.
            self.SOCKET_SECONDS = 6
        self._key = key
        self._limit = limit
        self._gate = threading.BoundedSemaphore(2)
        # After initialization, a missing DB must stop calls, not reset the quota.
        self._db = db.as_uri() + "?mode=rw"
        with closing(sqlite3.connect(db, timeout=.25)) as conn:
            conn.execute("CREATE TABLE IF NOT EXISTS hui_daily "
                         "(day TEXT PRIMARY KEY, calls INTEGER NOT NULL CHECK(calls >= 0))")

    def _claim(self):
        # Commit before network I/O. An uncertain outcome may already be billable.
        with closing(sqlite3.connect(self._db, uri=True, timeout=.25)) as conn, conn:
            conn.execute("BEGIN IMMEDIATE")
            day = datetime.now(timezone.utc).date().isoformat()
            conn.execute("INSERT OR IGNORE INTO hui_daily(day, calls) VALUES (?, 0)", (day,))
            return conn.execute("UPDATE hui_daily SET calls = calls + 1 "
                                "WHERE day = ? AND calls < ?", (day, self._limit)).rowcount == 1

    def _usage(self, status, usage):
        """The local trial may count tokens. The public service retains nothing."""

    def _post(self, body, deadline, active, cancelled):
        endpoint = self._endpoint
        # HTTPSConnection verifies the certificate and hostname by default. It
        # performs no redirects and sends no cookies or client request metadata.
        with closing(HTTPSConnection(endpoint.hostname, endpoint.port, timeout=self.SOCKET_SECONDS)) as conn:
            conn.auto_open = False
            conn.connect()
            active.append(conn.sock)
            # A delayed DNS/TLS setup must not send a request after the caller left.
            if cancelled.is_set() or time.monotonic() >= deadline:
                return ""
            conn.request("POST", endpoint.path, body, {
                "Content-Type": "application/json", "Accept": "application/json",
                "Authorization": "Bearer " + self._key, "Connection": "close"})
            with conn.getresponse() as response:
                if response.status != 200 or response.headers.get_content_type() != "application/json":
                    self._usage(response.status, {})
                    return ""
                size = response.length
                if size is not None and size > self.RESPONSE_BYTES:
                    return ""
                data = response.read(self.RESPONSE_BYTES + 1)
        if len(data) > self.RESPONSE_BYTES or (size is not None and len(data) != size):
            return ""
        payload = json.loads(data.decode("utf-8"))
        self._usage(200, payload.get("usage") or {})
        choices = payload["choices"]
        if not isinstance(choices, list) or len(choices) != 1:
            return ""
        choice = choices[0]
        message = choice["message"]
        text = message["content"]
        if (choice.get("finish_reason") != "stop" or message.get("role", "assistant") != "assistant"
                or message.get("tool_calls") or message.get("function_call") or message.get("refusal")
                or not isinstance(text, str) or self._key in text or len(text) > 1024
                or re.search(r"[\x00\ud800-\udfff]", text)):
            return ""
        return text.strip()

    def complete(self, system, prompt, tokens):
        deadline = time.monotonic() + self.TOTAL_SECONDS
        if (not isinstance(system, str) or not system.strip() or not isinstance(prompt, dict)
                or type(tokens) is not int or not 1 <= tokens <= self.MAX_TOKENS):
            return ""
        try:
            data = {"model": self._model, "max_tokens": tokens, "temperature": .25,
                    "messages": [{"role": "system", "content": system},
                                 {"role": "user", "content": json.dumps(prompt, ensure_ascii=False, allow_nan=False)}]}
            if self._deepseek:
                # The picker gets only five tokens. The provider defaults to thinking.
                data.update(thinking={"type": "disabled"}, stream=False)
            body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        except (TypeError, ValueError, RecursionError):
            return ""
        if len(body) > self.REQUEST_BYTES or not self._gate.acquire(False):
            return ""

        # A socket timeout alone can't bound DNS or a server trickling bytes.
        # Hold the slot until the worker exits, even if the caller timed out.
        active = []
        cancelled = threading.Event()
        answer = ""

        def run():
            nonlocal answer
            try:
                if not cancelled.is_set() and time.monotonic() < deadline and self._claim() and not cancelled.is_set() and time.monotonic() < deadline:
                    answer = self._post(body, deadline, active, cancelled)
            except Exception:
                # Never log exceptions containing response bodies or credentials.
                pass
            finally:
                self._gate.release()

        worker = threading.Thread(target=run, daemon=True)
        try:
            worker.start()
        except RuntimeError:
            self._gate.release()
            return ""
        worker.join(max(0, deadline - time.monotonic()))
        if worker.is_alive() or time.monotonic() >= deadline:
            # A timed join can return between coarse monotonic clock ticks.
            # Cancellation also covers sockets still connecting at that moment.
            cancelled.set()
            if active:
                try:
                    active[0].shutdown(socket.SHUT_RDWR)
                except OSError:
                    pass
            return ""
        return answer
