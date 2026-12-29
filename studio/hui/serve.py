"""Loopback preview of the combined static build and the read-only Megumi guide."""
import argparse
import json
import mimetypes
import os
from pathlib import Path
import re
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

from contract import Limits, MAX_BODY, request_data
from guide import Guide
from models import LightSearch, LocalVoice, Search


class Preview(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 64

    def __init__(self, args):
        stage = os.environ.get("SKYLARK_STAGE", "r34")
        if not re.fullmatch(r"r[0-9]+", stage):
            raise ValueError("Invalid preview stage")
        self.stage = Path(__file__).resolve().parents[1] / "local" / stage
        meta = json.loads((self.stage / "candidate.json").read_text(encoding="utf-8"))
        self.www = (self.stage / meta["directory"] / "www").resolve()
        if not self.www.is_relative_to(self.stage) or not self.www.is_dir():
            raise RuntimeError("Invalid local candidate")
        self.files = set(meta["files"])
        self.prefix = meta["prefix"]
        self.guide = Guide(LightSearch())
        self.gate = threading.BoundedSemaphore(3)
        self.limits = Limits(40, 500)
        self.stop = threading.Event()
        self.active = time.monotonic()
        self.model_lock = threading.Lock()
        self.args = args
        super().__init__(("127.0.0.1", args.port), Handler)
        self.host = "127.0.0.1:" + str(self.server_port)

    def warm(self):
        if not self.model_lock.acquire(False):
            return
        try:
            args = self.args
            if args.bge and isinstance(self.guide.search, LightSearch):
                try:
                    self.guide.search = Search(args.bge)
                    print("BGE search ready.", flush=True)
                except Exception as exc:
                    print("Using local keyword matching:", type(exc).__name__, flush=True)
            if args.llama and args.model and not self.guide.voice and not self.stop.is_set():
                voice = LocalVoice(args.llama, args.model, args.gpu)
                try:
                    if voice.start() and not self.stop.is_set():
                        self.guide.voice = voice
                        print("Local generation ready.", flush=True)
                    else:
                        voice.close()
                        print("Using curated answers.", flush=True)
                except Exception as exc:
                    voice.close()
                    print("Using curated answers:", type(exc).__name__, flush=True)
        finally:
            self.model_lock.release()

    def service_actions(self):
        # A closed browser must not reserve gigabytes of GPU / main memory all day.
        if time.monotonic() - self.active > 600 and (self.guide.voice or isinstance(self.guide.search, Search)):
            with self.model_lock:
                old, self.guide = self.guide, Guide(LightSearch())
                if old.voice:
                    old.voice.close()
                print("Models released after idle timeout.", flush=True)

    def wake(self):
        was_idle = time.monotonic() - self.active > 600
        self.active = time.monotonic()
        if was_idle:
            threading.Thread(target=self.warm, daemon=True).start()


class Handler(BaseHTTPRequestHandler):
    server_version = "Megumi"
    sys_version = ""

    def log_message(self, *args):
        pass  # Never log visitor text, URLs or cookies.

    def setup(self):
        super().setup()
        self.connection.settimeout(10)

    def send(self, code, data, mime="application/json; charset=utf-8"):
        if isinstance(data, dict):
            data = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()
        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        try:
            if self.command != "HEAD":
                self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def do_GET(self):
        app = self.server
        if self.headers.get("Host") != app.host:
            return self.send(403, {})
        url = urlsplit(self.path)
        path = url.path
        if path == "/api/hui/health":
            return self.send(200, {"service": "hui-preview", "version": app.prefix,
                "semantic": isinstance(app.guide.search, Search),
                "generation": bool(app.guide.voice and app.guide.voice.process.poll() is None)})
        # Independent empty preview fixtures. No writer databases or remote services.
        if path == "/api/private-notes/session":
            return self.send(200, {"paired": False})
        if path == "/api/private-notes/public/posts":
            return self.send(200, {"posts": [], "nextCursor": None})
        key = path[1:]
        if path.startswith("/assets/") and path.endswith("/"):
            key += "index.html"
        elif not key or re.match(r"^/(notes|projects|worlds|explore)(/|$)", path):
            key = "index.html"
        if key not in app.files:
            # A bookmarked home screen can outlive its local preview build.
            # Only redirect the HTML entry. Missing scripts and images must still fail.
            if re.fullmatch(r"/assets/nocturne-[0-9a-f]{12}/(?:index\.html)?", path):
                self.send_response(302)
                self.send_header("Location", app.prefix + ("?" + url.query if url.query else ""))
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            return self.send(404, {})
        file = (app.www / key).resolve()
        if not file.is_relative_to(app.www) or not file.is_file():
            return self.send(404, {})
        if key == app.prefix[1:] + "index.html":
            app.wake()
        mime = {".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
                ".html": "text/html; charset=utf-8", ".webm": "video/webm", ".webp": "image/webp",
                ".woff": "font/woff", ".woff2": "font/woff2", ".svg": "image/svg+xml"}
        self.send(200, file.read_bytes(), mime.get(file.suffix) or mimetypes.guess_type(key)[0] or "application/octet-stream")

    do_HEAD = do_GET

    def do_POST(self):
        app = self.server
        if self.path != "/api/hui/chat":
            return self.send(404, {})
        origin = self.headers.get("Origin")
        if self.headers.get("Host") != app.host or origin != "http://" + app.host:
            return self.send(403, {})
        if self.headers.get_content_type() != "application/json":
            return self.send(415, {})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= MAX_BODY:
                return self.send(413, {})
            params, _ = request_data(self.rfile.read(size))
        except (ValueError, TypeError, RecursionError, UnicodeError):
            return self.send(400, {"error": "invalid"})
        if not app.limits.allow() or not app.gate.acquire(False):
            return self.send(429, {"error": "busy"})
        try:
            app.wake()
            response = app.guide.ask(*params)
        except Exception as exc:
            print("Chat error:", type(exc).__name__, flush=True)
            return self.send(503, {"error": "unavailable"})
        finally:
            app.gate.release()
        self.send(200, response)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=5279)
    parser.add_argument("--bge", type=Path)
    parser.add_argument("--llama", type=Path)
    parser.add_argument("--model", type=Path)
    parser.add_argument("--gpu", default="auto", choices=("0", "auto"))
    args = parser.parse_args()
    with Preview(args) as app:
        print(f"Preview http://{app.host}/ ({app.prefix})", flush=True)
        app.timeout = .5
        marker = app.stage / f"stop-{app.server_port}"
        marker.unlink(missing_ok=True)
        thread = threading.Thread(target=app.warm, daemon=True)
        thread.start()
        try:
            while not marker.exists():
                app.handle_request()
                app.service_actions()
        except KeyboardInterrupt:
            pass
        finally:
            app.stop.set()
            marker.unlink(missing_ok=True)
            thread.join(timeout=65)
            with app.model_lock:
                if app.guide.voice:
                    app.guide.voice.close()
            print("Stopped.", flush=True)


if __name__ == "__main__":
    main()
