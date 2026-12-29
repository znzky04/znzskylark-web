"""Loopback demo with a temporary journal and a read-only, offline guide."""
import json
import mimetypes
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "studio/local/r34"
sys.path.insert(0, str(ROOT / "deploy/private-notes"))
sys.path.insert(0, str(ROOT / "studio/hui"))
import server
from contract import Limits, MAX_BODY, request_data
from guide import Guide
from models import LightSearch

manifest = json.loads((WORK / "candidate.json").read_text(encoding="utf-8"))
site = WORK / manifest["directory"] / "www"
types = {".js": "text/javascript", ".css": "text/css", ".webm": "video/webm",
         ".webp": "image/webp", ".svg": "image/svg+xml"}


class Preview(server.Handler):
    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            # Leaving a page can cancel unfinished media requests.
            pass

    def do_GET(self):
        path = urlsplit(self.path).path
        if self.path == "/api/hui/health":
            return self.send_json(200, {"service": "hui", "cloud": False})
        if path.startswith("/api/"):
            return self.handle_api()
        key = path[1:]
        if not key or key.split("/")[0] in {"notes", "projects", "worlds", "explore"}:
            key = "index.html"
        elif key.endswith("/"):
            key += "index.html"
        if key not in manifest["files"]:
            return self.send_error(404)
        file = site / key
        data = file.read_bytes()
        self.send_response(200)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Content-Type", types.get(file.suffix) or
                         mimetypes.guess_type(file.name)[0] or "application/octet-stream")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path != "/api/hui/chat":
            return super().do_POST()
        if (self.headers.get("Origin") != self.server.origin or
                "http://" + self.headers.get("Host", "") != self.server.origin):
            return self.send_json(403, {})
        if self.headers.get_content_type() != "application/json":
            return self.send_json(415, {})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= MAX_BODY:
                return self.send_json(413, {})
            params, _ = request_data(self.rfile.read(size))
        except (ValueError, TypeError, RecursionError):
            return self.send_json(400, {"error": "invalid"})
        if not self.server.limits.allow():
            return self.send_json(429, {"error": "busy"})
        self.send_json(200, self.server.guide.ask(*params))


def main():
    with TemporaryDirectory(dir=WORK) as tmp, server.PrivateNotesServer(("127.0.0.1", 4173), Preview) as http:
        http.database = Path(tmp) / "demo.sqlite"
        server.initialize(http.database)
        http.origin = f"http://127.0.0.1:{http.server_port}"
        # Never initialize a provider or read cloud credentials in the public preview.
        http.guide = Guide(search=LightSearch())
        http.limits = Limits(90, 10000)
        print(f"Preview {http.origin}/  |  Offline Megumi, temporary journal. Ctrl+C to stop.", flush=True)
        try:
            http.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
