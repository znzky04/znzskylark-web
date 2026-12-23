"""Launch the original notes service with a new throwaway database on loopback."""
import json
import sys
import threading
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory


def main():
    root = Path(__file__).resolve().parents[1]
    workspace = root / "local" / "r27" / "sync"
    if workspace.resolve() != workspace:
        raise RuntimeError("Unexpected fixture directory")
    sys.path.insert(0, str(Path(sys.argv[1]).resolve(strict=True)))
    import server

    with TemporaryDirectory(dir=workspace) as tmp:
        path = Path(tmp) / "fixture.sqlite"
        server.initialize(path)
        with closing(server.connect(path)) as db, db:
            code = server.issue_code(db)["code"]
        with server.PrivateNotesServer(("127.0.0.1", 0), server.Handler) as http:
            http.database = path
            http.origin = f"http://127.0.0.1:{http.server_port}"
            worker = threading.Thread(target=http.serve_forever, daemon=True)
            worker.start()
            try:
                # Private pipe to the parent runner only. Never write pairing data to a report.
                print(json.dumps({"origin": http.origin, "code": code}), flush=True)
                sys.stdin.readline()
            finally:
                http.shutdown()
                worker.join()


if __name__ == "__main__":
    main()
