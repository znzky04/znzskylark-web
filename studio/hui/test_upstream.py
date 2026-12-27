"""No provider account or network access required. All requests stay on loopback."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing, redirect_stderr, redirect_stdout
from datetime import datetime, timezone
from http.client import HTTPConnection, HTTPSConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from io import StringIO
import json
from pathlib import Path
import secrets
import sqlite3
import tempfile
import threading
import time
import unittest
from unittest.mock import patch

from upstream import RemoteCompletion


def result(content="  我是惠。  ", finish="stop", **fields):
    message = {"role": "assistant", "content": content, **fields}
    return json.dumps({"choices": [{"message": message, "finish_reason": finish}]}).encode()


class FakeAPI(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        api = self.server
        body = self.rfile.read(int(self.headers["Content-Length"]))
        api.calls.append((self.path, self.headers.get("Authorization") == "Bearer " + api.key,
                          self.headers.get_content_type(), json.loads(body)))
        if len(api.calls) == 2:
            api.pair.set()
        self.send_response(api.status)
        self.send_header("Content-Type", api.mime)
        self.send_header("Content-Length", str(len(api.body) + api.extra))
        if api.status == 307:
            self.send_header("Location", "/must-not-follow")
        self.end_headers()
        api.release.wait(timeout=2)
        try:
            if api.drip:
                for byte in api.body:
                    self.wfile.write(bytes([byte]))
                    time.sleep(.015)
            else:
                self.wfile.write(api.body)
        except OSError:
            pass


class TestRemoteCompletion(unittest.TestCase):
    def setUp(self):
        temp = Path(__file__).resolve().parents[1] / "local" / "r29" / "temp"
        temp.mkdir(exist_ok=True, parents=True)
        root = tempfile.TemporaryDirectory(dir=temp)
        self.addCleanup(root.cleanup)
        self.db = Path(root.name) / "计数 #1.sqlite"
        api = self.api = ThreadingHTTPServer(("127.0.0.1", 0), FakeAPI)
        api.status, api.mime, api.body = 200, "application/json; charset=utf-8", result()
        api.key, api.calls, api.drip, api.extra = secrets.token_urlsafe(32), [], False, 0
        api.pair, api.release = threading.Event(), threading.Event()
        api.release.set()
        thread = threading.Thread(target=api.serve_forever, args=(.01,), daemon=True)
        thread.start()
        self.addCleanup(api.server_close)
        self.addCleanup(api.shutdown)
        self.addCleanup(api.release.set)
        self.env = dict(HUI_PROVIDER="remote", HUI_REMOTE_ENABLED="1",
                        HUI_API_URL=f"https://127.0.0.1:{api.server_port}/v1/chat/completions",
                        HUI_API_KEY=api.key, HUI_API_MODEL="test/guide-v1", HUI_DAILY_CALLS="50",
                        HUI_QUOTA_DB=str(self.db))
        # Only tests swap TLS for a plain local socket. No insecure production flag.
        transport = patch("upstream.HTTPSConnection", HTTPConnection)
        transport.start()
        self.addCleanup(transport.stop)

    def client(self):
        return RemoteCompletion.from_env(self.env)

    def call(self, client):
        return client.complete("Only the excerpt", {"question": "你是谁？"}, 150)

    def test_disabled_or_incomplete(self):
        self.assertIsNone(RemoteCompletion.from_env({}))
        self.assertIsNone(RemoteCompletion.from_env({**self.env, "HUI_PROVIDER": "off"}))
        for name in self.env:
            if name != "HUI_PROVIDER":
                with self.subTest(name=name), self.assertRaises(ValueError):
                    RemoteCompletion.from_env({k: v for k, v in self.env.items() if k != name})
        for name, values in {
            "HUI_PROVIDER": ["other"], "HUI_REMOTE_ENABLED": ["true", "0"],
            "HUI_API_URL": ["http://127.0.0.1/path", "https://127.0.0.1", "https://a@127.0.0.1/path",
                            "https://127.0.0.1/v1?a=b", "https://127.0.0.1/v1#f", "https://127.0.0.1:99999/a"],
            "HUI_API_KEY": ["", "line\r\nbreak"], "HUI_API_MODEL": ["", "a b"],
            "HUI_DAILY_CALLS": ["0", "-1", "10001", "1_000", "NaN"],
            "HUI_QUOTA_DB": ["relative.db", str(self.db.parent)],
        }.items():
            for value in values:
                with self.subTest(name=name), self.assertRaises(ValueError) as exc:
                    RemoteCompletion.from_env({**self.env, name: value})
                self.assertFalse(self.api.key in str(exc.exception))
        self.assertFalse(self.db.exists())
        self.assertEqual(self.api.calls, [])

    def test_contract_and_limits(self):
        client = self.client()
        logs = StringIO()
        with redirect_stdout(logs), redirect_stderr(logs):
            self.assertEqual(self.call(client), "我是惠。")
        self.assertEqual(logs.getvalue(), "")
        path, auth, mime, body = self.api.calls[0]
        self.assertEqual((path, auth, mime), ("/v1/chat/completions", True, "application/json"))
        self.assertEqual(set(body), {"model", "messages", "max_tokens", "temperature"})
        self.assertEqual((body["model"], body["max_tokens"]), ("test/guide-v1", 150))
        self.assertEqual(body["messages"][0], {"role": "system", "content": "Only the excerpt"})
        self.assertEqual(body["messages"][1]["role"], "user")
        self.assertEqual(json.loads(body["messages"][1]["content"]), {"question": "你是谁？"})
        for tokens in (True, 0, -1, 257, 1.0):
            self.assertEqual(client.complete("test", {}, tokens), "")
        for payload in (["question"], {"x": "长" * 6000}, {"x": float("nan")}, {"x": object()}):
            self.assertEqual(client.complete("test", payload, 32), "")
        self.assertEqual(len(self.api.calls), 1)
        with closing(sqlite3.connect(self.db)) as conn:
            self.assertEqual([x[1] for x in conn.execute("PRAGMA table_info(hui_daily)")], ["day", "calls"])

    def test_deepseek_is_pinned_and_explicit(self):
        config = {k: v for k, v in self.env.items() if k not in ("HUI_API_URL", "HUI_API_MODEL")}
        config["HUI_PROVIDER"] = "deepseek"
        for field, value in (("HUI_REMOTE_ENABLED", "0"), ("HUI_API_URL", "https://other.invalid/chat"),
                             ("HUI_API_MODEL", "other"), ("HUI_API_KEY", ""), ("HUI_DAILY_CALLS", "0")):
            with self.subTest(field=field), self.assertRaises(ValueError):
                RemoteCompletion.from_env({**config, field: value})
        self.assertFalse(self.db.exists())
        self.assertEqual(self.api.calls, [])

    def test_deepseek_flash_disables_thinking_and_keeps_quota(self):
        config = {k: v for k, v in self.env.items() if k not in ("HUI_API_URL", "HUI_API_MODEL")}
        config.update(HUI_PROVIDER="deepseek", HUI_DAILY_CALLS="2")
        def loopback(host, port, timeout):
            return HTTPConnection("127.0.0.1", self.api.server_port, timeout=timeout)
        with patch("upstream.HTTPSConnection", side_effect=loopback) as connection:
            client = RemoteCompletion.from_env(config)
            self.api.body = result("1", reasoning_content=None)
            self.assertEqual(client.complete("Pick one", {"question": "test"}, 5), "1")
            connection.assert_called_once_with("api.deepseek.com", None, timeout=client.SOCKET_SECONDS)
            path, authorized, _, data = self.api.calls[0]
            self.assertEqual((path, authorized), ("/chat/completions", True))
            self.assertEqual(data["model"], "deepseek-flash")
            self.assertEqual(data["thinking"], {"type": "disabled"})
            self.assertIs(data["stream"], False)
            self.assertEqual(data["max_tokens"], 5)
            self.assertNotIn(self.api.key, str(data))
            self.api.status = 402
            self.assertEqual(self.call(client), "")
            self.api.status = 200
            self.assertEqual(self.call(RemoteCompletion.from_env(config)), "")
            self.assertEqual(connection.call_count, 2)
            self.assertEqual(len(self.api.calls), 2)

    def test_service_credential_and_shared_production_limit(self):
        config = dict(HUI_PROVIDER="deepseek", HUI_REMOTE_ENABLED="1", HUI_DAILY_CALLS="100",
                      CREDENTIALS_DIRECTORY=str(self.db.parent), HUI_QUOTA_DB=str(self.db))
        with self.assertRaises(ValueError):
            RemoteCompletion.from_env(config)
        keyfile = self.db.parent / "deepseek"
        keyfile.write_text(self.api.key + "\n", encoding="ascii")
        with self.assertRaises(ValueError):
            RemoteCompletion.from_env({**config, "HUI_API_KEY": self.api.key})
        a = RemoteCompletion.from_env(config)
        b = RemoteCompletion.from_env(config)
        self.assertTrue(a._key == self.api.key)
        for n in range(100):
            self.assertTrue((a if n % 2 else b)._claim())
        self.assertFalse(RemoteCompletion.from_env(config)._claim())
        self.assertEqual(self.api.calls, [])

    def test_reject_bad_responses_without_retry(self):
        client = self.client()
        for status in (307, 401, 429, 503):
            self.api.status = status
            self.assertEqual(self.call(client), "")
        self.api.status, self.api.mime = 200, "text/html"
        self.assertEqual(self.call(client), "")
        self.api.mime = "application/json"
        cases = [b"not json", b"\xff", b"[]", b'{"choices":[]}', result(finish="length"),
                 result("x" * 33000), result(["bad"]), result("\ud800"), result("a\x00"),
                 result(role="user"), result(tool_calls=["x"]), result(self.api.key)]
        for body in cases:
            self.api.body = body
            self.assertEqual(self.call(client), "")
        self.assertEqual(len(self.api.calls), 5 + len(cases))

    def test_truncated_body_and_socket_deadline(self):
        client = self.client()
        self.api.extra = 10  # Valid JSON followed by missing bytes must still fail.
        self.assertEqual(self.call(client), "")
        self.api.extra = 0
        self.api.release.clear()
        client.SOCKET_SECONDS = .15
        start = time.monotonic()
        self.assertEqual(self.call(client), "")
        self.assertLess(time.monotonic() - start, 1)
        self.assertEqual(len(self.api.calls), 2)

    def test_no_plaintext_fallback_on_tls_failure(self):
        self.env["HUI_DAILY_CALLS"] = "1"
        client = self.client()
        client.SOCKET_SECONDS = .3
        with patch("upstream.HTTPSConnection", HTTPSConnection):
            self.assertEqual(self.call(client), "")
        self.assertEqual(self.call(self.client()), "")  # Failed TLS used the allowance.
        self.assertFalse(self.api.calls)

    def test_quota_persists_even_on_error_and_rolls_at_utc_midnight(self):
        self.env["HUI_DAILY_CALLS"] = "1"
        with patch("upstream.datetime") as clock:
            clock.now.return_value = datetime(2026, 12, 26, 23, 59, tzinfo=timezone.utc)
            self.api.status = 503
            self.assertEqual(self.call(self.client()), "")
            self.api.status = 200
            self.assertEqual(self.call(self.client()), "")
            self.assertEqual(len(self.api.calls), 1)
            clock.now.return_value = datetime(2026, 12, 27, tzinfo=timezone.utc)
            self.assertEqual(self.call(self.client()), "我是惠。")
            clock.now.assert_called_with(timezone.utc)
        with closing(sqlite3.connect(self.db)) as conn:
            self.assertEqual(conn.execute("SELECT * FROM hui_daily ORDER BY day").fetchall(),
                             [("2026-12-26", 1), ("2026-12-27", 1)])

    def test_quota_contention_and_locked_database(self):
        self.env["HUI_DAILY_CALLS"] = "2"
        clients = [self.client() for _ in range(6)]
        with closing(sqlite3.connect(self.db)) as conn:
            conn.execute("BEGIN EXCLUSIVE")
            self.assertEqual(self.call(clients[0]), "")
            self.assertEqual(self.api.calls, [])
        with ThreadPoolExecutor(max_workers=6) as pool:
            answers = list(pool.map(self.call, clients))
        self.assertEqual(answers.count("我是惠。"), 2)
        self.assertEqual(len(self.api.calls), 2)

    def test_concurrency_releases_slots(self):
        client = self.client()
        self.api.release.clear()
        with ThreadPoolExecutor(max_workers=2) as pool:
            ongoing = [pool.submit(self.call, client) for _ in range(2)]
            try:
                self.assertTrue(self.api.pair.wait(1))
                self.assertEqual(self.call(client), "")
                self.assertEqual(len(self.api.calls), 2)
            finally:
                self.api.release.set()
            self.assertEqual([job.result() for job in ongoing], ["我是惠。"] * 2)
        self.assertEqual(self.call(client), "我是惠。")

    def test_deadline_even_for_trickling_response(self):
        client = self.client()
        self.api.drip = True
        client.TOTAL_SECONDS = .18
        start = time.monotonic()
        self.assertEqual(self.call(client), "")
        self.assertLess(time.monotonic() - start, .8)
        self.assertEqual(len(self.api.calls), 1)

    def test_slow_connection_cannot_post_after_deadline(self):
        release, finished = threading.Event(), threading.Event()

        class Delayed(HTTPConnection):
            def connect(self):
                release.wait(2)
                super().connect()

            def close(self):
                super().close()
                finished.set()

        client = self.client()
        client.TOTAL_SECONDS = .15
        # Simulate a coarse clock which hasn't ticked when join() times out.
        with patch("upstream.HTTPSConnection", Delayed), patch("upstream.time.monotonic", return_value=10.0):
            self.assertEqual(self.call(client), "")
            release.set()
            self.assertTrue(finished.wait(1))
        self.assertEqual(self.api.calls, [])


if __name__ == "__main__":
    unittest.main()
