"""Serve only the built site and a temporary, local copy of the journal API."""
import json
import mimetypes
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "studio/local/r27"
sys.path.insert(0, str(ROOT / "deploy/private-notes"))
import server

manifest = json.loads((WORK / "candidate.json").read_text(encoding="utf-8"))
site = WORK / manifest["directory"] / "www"
types = {".js": "text/javascript", ".css": "text/css", ".webm": "video/webm",
         ".webp": "image/webp", ".svg": "image/svg+xml"}


class Preview(server.Handler):
    def do_GET(self):
        path = urlsplit(self.path).path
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


def main():
    with TemporaryDirectory(dir=WORK) as tmp, server.PrivateNotesServer(("127.0.0.1", 4173), Preview) as http:
        http.database = Path(tmp) / "demo.sqlite"
        server.initialize(http.database)
        http.origin = f"http://127.0.0.1:{http.server_port}"
        print(f"Preview {http.origin}/  |  Temporary guest journal. Ctrl+C to stop.", flush=True)
        try:
            http.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
