"""Create a reproducible, server-only Python zipapp from an explicit source list."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
MODULES = (
    "boundaries", "cards", "contract", "curation", "exhibit_facts", "guide", "listening",
    "models", "performance", "persona", "portrait", "service", "smalltalk", "upstream",
)

ENTRY = b'''"""Single-worker, loopback-only guide. Run with Python 3.10+ and uvicorn."""
import argparse
import uvicorn
from service import create_app


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=5280)
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535:
        parser.error("Expected an unprivileged port")
    uvicorn.run(create_app(), host="127.0.0.1", port=args.port,
                workers=1, proxy_headers=False, access_log=False, server_header=False,
                log_level="warning", ws="none", timeout_keep_alive=5)
'''


def build():
    files = {"__main__.py": ENTRY}
    for module in MODULES:
        path = ROOT / "hui" / (module + ".py")
        if path.is_symlink() or path.resolve().parent != (ROOT / "hui").resolve():
            raise ValueError("Expected a guide module, not a link")
        files[path.name] = path.read_text(encoding="utf-8").encode("utf-8")
    buffer = BytesIO()
    with ZipFile(buffer, "w") as package:
        for name, code in sorted(files.items()):
            compile(code, name, "exec")
            package.writestr(ZipInfo(name), code, compress_type=ZIP_DEFLATED, compresslevel=9)
    data = buffer.getvalue()
    digest = sha256(data).hexdigest()
    folder = ROOT / "local" / "r33" / "server"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / ("hui-" + digest[:12] + ".pyz")
    if not path.exists():
        with path.open("xb") as stream:
            stream.write(data)
    if path.read_bytes() != data:
        raise ValueError("Existing package does not match its digest")
    print(path.name, len(files), "files,", len(data), "bytes")
    print("SHA256", digest)
    return path


if __name__ == "__main__":
    build()
