"""Single-owner private note storage. Expose only through the site's HTTPS proxy."""

import argparse
from contextlib import closing
from datetime import datetime, timezone
import hashlib
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import secrets
import sqlite3
import tempfile
import threading
import time
from urllib.parse import unquote, urlsplit
import public_posts


API = "/api/private-notes"
COOKIE = "__Host-znz-notes"
SESSION_SECONDS = 180 * 24 * 60 * 60
CODE_SECONDS = 10 * 60
MIB = 1024 * 1024
MAX_BODY = 32 * MIB
MAX_CURRENT = 256 * MIB
MAX_HISTORY = 64 * MIB
MAX_RECORDS = 10000  # Includes tombstones, which old devices still need.
SCHEMA = """
CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY, rev INTEGER NOT NULL, payload BLOB, digest BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS history (
    seq INTEGER PRIMARY KEY, id TEXT NOT NULL, rev INTEGER NOT NULL, payload BLOB
);
CREATE INDEX IF NOT EXISTS history_by_note ON history(id, rev);
CREATE TABLE IF NOT EXISTS codes (digest BLOB PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (digest BLOB PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS pair_limit (
    singleton INTEGER PRIMARY KEY CHECK(singleton = 1), window INTEGER NOT NULL, attempts INTEGER NOT NULL
);
"""


class APIError(Exception):
    def __init__(self, status, message):
        self.status = status
        self.message = message


def encoded(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, allow_nan=False,
                      separators=(",", ":")).encode("utf-8")


def token_hash(token):
    return hashlib.sha256(token.encode("utf-8")).digest()


def connect(path):
    db = sqlite3.connect(path, timeout=12)
    db.row_factory = sqlite3.Row
    return db


def initialize(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with closing(connect(path)) as db:
        db.executescript(SCHEMA + public_posts.SCHEMA)


def issue_code(db):
    # 70 random bits in an alphabet that omits visually similar characters.
    alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"
    code = "".join(secrets.choice(alphabet) for _ in range(14))
    expiry = int(time.time()) + CODE_SECONDS
    db.execute("DELETE FROM codes WHERE expires <= ?", (int(time.time()),))
    db.execute("DELETE FROM codes WHERE rowid NOT IN (SELECT rowid FROM codes ORDER BY rowid DESC LIMIT 7)")
    db.execute("INSERT INTO codes VALUES (?,?)", (token_hash(code), expiry))
    return {"code": code[:7] + "-" + code[7:], "expiresAt": datetime.fromtimestamp(expiry, timezone.utc).isoformat()}


def redeem(db, code):
    now = int(time.time())
    code = code.upper().replace("-", "").replace(" ", "") if isinstance(code, str) and len(code) <= 64 else ""
    db.execute("BEGIN IMMEDIATE")
    attempts = db.execute("SELECT window, attempts FROM pair_limit WHERE singleton=1").fetchone()
    limited = attempts and attempts["window"] > now - 300
    if limited and attempts["attempts"] >= 30:
        raise APIError(429, "try_later")
    used = db.execute("DELETE FROM codes WHERE digest=? AND expires>?", (token_hash(code), now)).rowcount
    if not used:
        window, count = (attempts["window"], attempts["attempts"] + 1) if limited else (now, 1)
        db.execute("INSERT OR REPLACE INTO pair_limit VALUES (1,?,?)", (window, count))
        db.commit()  # A failed attempt must count even though the response is an error.
        raise APIError(403, "invalid_code")
    db.execute("DELETE FROM sessions WHERE expires<=?", (now,))
    token = secrets.token_urlsafe(32)
    db.execute("INSERT INTO sessions VALUES (?,?)", (token_hash(token), now + SESSION_SECONDS))
    db.execute("DELETE FROM pair_limit")
    return token


def valid_id(value):
    return (isinstance(value, str) and 0 < len(value) <= 256 and
            not any(ord(char) < 32 for char in value))


def payload_bytes(note_id, payload):
    if payload is None:
        return None
    if not isinstance(payload, dict):
        raise APIError(400, "invalid_payload")
    note, assets = payload.get("note"), payload.get("assets")
    if not isinstance(note, dict) or note.get("id") != note_id or not isinstance(assets, list):
        raise APIError(400, "invalid_payload")
    if not (all(isinstance(note.get(key), str) for key in
                ("slug", "category", "title", "plainText", "createdAt", "updatedAt")) and
            isinstance(note.get("isDraft"), bool) and isinstance(note.get("content"), dict)
            and note["content"].get("type") == "doc"):
        raise APIError(400, "invalid_note")
    ids = set()
    for asset in assets:
        if not isinstance(asset, dict) or asset.get("noteId") != note_id or not valid_id(asset.get("id")):
            raise APIError(400, "invalid_asset")
        mime, data = asset.get("mimeType"), asset.get("dataUrl")
        if (asset["id"] in ids or not isinstance(mime, str) or not mime.lower().startswith("image/")
                or not isinstance(data, str) or not data[:len(mime) + 13].lower().startswith("data:" + mime.lower() + ";base64,")
                or not isinstance(asset.get("createdAt"), str)):
            raise APIError(400, "invalid_asset")
        ids.add(asset["id"])
    return encoded(payload)


def write_note(db, note_id, change):
    base = change.get("baseRev")
    if type(base) is not int or base < 0 or "payload" not in change:
        raise APIError(400, "invalid_revision")
    data = payload_bytes(note_id, change["payload"])
    digest = hashlib.sha256(data if data is not None else b"null").digest()
    db.execute("BEGIN IMMEDIATE")
    old = db.execute("SELECT rev, digest, length(payload) AS size FROM notes WHERE id=?", (note_id,)).fetchone()
    if old and old["digest"] == digest:
        return old["rev"]
    rev = old["rev"] if old else 0
    if rev != base:
        raise APIError(409, "revision_conflict")
    total, count = db.execute("SELECT coalesce(sum(length(payload)),0), count(*) FROM notes").fetchone()
    if (not old and count >= MAX_RECORDS) or total - ((old["size"] or 0) if old else 0) + len(data or b"") > MAX_CURRENT:
        raise APIError(507, "storage_full")
    if old:
        db.execute("INSERT INTO history(id,rev,payload) SELECT id,rev,payload FROM notes WHERE id=?", (note_id,))
    db.execute("INSERT OR REPLACE INTO notes(id,rev,payload,digest) VALUES (?,?,?,?)", (note_id, rev + 1, data, digest))
    db.execute("DELETE FROM history WHERE id=? AND rev < ?", (note_id, rev - 4))
    size = db.execute("SELECT coalesce(sum(length(payload)),0) FROM history").fetchone()[0]
    if size > MAX_HISTORY:
        for seq, length in db.execute("SELECT seq, coalesce(length(payload),0) FROM history ORDER BY seq"):
            size -= length
            if size <= MAX_HISTORY:
                db.execute("DELETE FROM history WHERE seq<=?", (seq,))
                break
    return rev + 1


class PrivateNotesServer(ThreadingHTTPServer):
    # Bound active JSON uploads and idle client sockets on a small shared host.
    slots = threading.BoundedSemaphore(4)
    # Each large JSON upload is decoded and canonicalized in process. Serialize
    # authenticated document transfers so several devices cannot multiply that peak.
    documents = threading.BoundedSemaphore(1)
    public_writes = threading.BoundedSemaphore(1)

    def process_request(self, request, address):
        request.settimeout(30)
        self.slots.acquire()
        try:
            super().process_request(request, address)
        except BaseException:
            self.slots.release()
            raise

    def process_request_thread(self, request, address):
        try:
            super().process_request_thread(request, address)
        finally:
            self.slots.release()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # Private routes, request bodies, pairing codes and cookies stay out of logs.

    def send_json(self, status, value, cookie=None):
        body = value if isinstance(value, bytes) else encoded(value)
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("Vary", "Cookie")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(body)))
        if cookie is not None:
            lifetime = SESSION_SECONDS if cookie else 0
            self.send_header("Set-Cookie", f"{COOKIE}={cookie}; Path=/; Max-Age={lifetime}; HttpOnly; Secure; SameSite=Strict")
        self.end_headers()
        self.wfile.write(body)

    def request_body(self, limit):
        if self.headers.get_content_type() != "application/json":
            raise APIError(415, "expected_json")
        length = self.headers.get("Content-Length", "")
        if not length.isascii() or not length.isdecimal() or len(length) > 12:
            raise APIError(411, "missing_length")
        size = int(length)
        if size > limit:
            raise APIError(413, "too_large")
        raw = self.rfile.read(size)
        if len(raw) != size:
            raise APIError(400, "incomplete_body")
        value = json.loads(raw)
        if not isinstance(value, dict):
            raise APIError(400, "invalid_json")
        return value

    def dispatch(self, db):
        path = urlsplit(self.path).path
        if not path.startswith(API + "/"):
            raise APIError(404, "not_found")
        route = path[len(API):]
        if self.command != "GET" and self.headers.get("Origin") != self.server.origin:
            raise APIError(403, "invalid_origin")
        if self.headers.get("Sec-Fetch-Site") == "cross-site":
            raise APIError(403, "invalid_origin")
        if self.command == "POST" and route == "/pair":
            token = redeem(db, self.request_body(1024).get("code"))
            return 200, {"paired": True}, token
        jar = SimpleCookie()
        jar.load(self.headers.get("Cookie", ""))
        cookie = jar.get(COOKIE)
        hashed = token_hash(cookie.value) if cookie else b""
        paired = bool(db.execute("SELECT 1 FROM sessions WHERE digest=? AND expires>?",
                                 (hashed, int(time.time()))).fetchone())
        if route.startswith("/public/"):
            if self.command == "GET":
                return 200, public_posts.dispatch(self, db, route, paired), None
            if not self.server.public_writes.acquire(blocking=False):
                raise APIError(429, "try_later")
            try:
                result = public_posts.dispatch(self, db, route, paired)
            finally:
                self.server.public_writes.release()
            return 200, result, None
        if self.command == "GET" and route == "/session":
            return 200, {"paired": paired}, None
        if not paired:
            raise APIError(401, "unpaired")
        if self.command == "POST" and route == "/codes":
            self.request_body(1024)
            return 200, issue_code(db), None
        if self.command == "POST" and route == "/logout":
            self.request_body(1024)
            db.execute("DELETE FROM sessions WHERE digest=?", (hashed,))
            return 200, {"paired": False}, ""
        if self.command == "GET" and route == "/notes":
            rows = db.execute("SELECT id,rev,payload IS NULL AS deleted FROM notes ORDER BY id")
            return 200, {"notes": [dict(id=r["id"], rev=r["rev"], deleted=bool(r["deleted"])) for r in rows]}, None
        if route.startswith("/notes/"):
            raw_id = route[len("/notes/"):]
            note_id = unquote(raw_id, errors="strict")
            if "/" in raw_id or not valid_id(note_id):
                raise APIError(400, "invalid_id")
            if self.command == "PUT":
                with self.server.documents:
                    return 200, {"rev": write_note(db, note_id, self.request_body(MAX_BODY))}, None
            if self.command == "GET":
                row = db.execute("SELECT rev,payload FROM notes WHERE id=?", (note_id,)).fetchone()
                if row:
                    # The payload was serialized and validated before insertion.
                    # Avoid parsing a possibly large set of base64 images again.
                    header = encoded({"id": note_id, "rev": row["rev"]})
                    return 200, header[:-1] + b',"payload":' + (row["payload"] or b"null") + b"}", None
        raise APIError(404, "not_found")

    def handle_api(self):
        try:
            with closing(connect(self.server.database)) as db, db:
                reply = self.dispatch(db)
            self.send_json(*reply)
        except (APIError, public_posts.PostError) as exc:
            self.send_json(exc.status, {"error": exc.message})
        except (ValueError, UnicodeError, CookieError, RecursionError):
            self.send_json(400, {"error": "invalid_request"})
        except sqlite3.Error:
            self.send_json(503, {"error": "storage_unavailable"})

    do_GET = do_POST = do_PUT = handle_api


def snapshot(path, output):
    # A snapshot also works as a standalone replacement database. Require a new
    # destination so a failed or mistyped command cannot overwrite a good copy.
    if path.resolve() == output.resolve() or output.exists():
        raise ValueError("snapshot destination already exists")
    output.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary = tempfile.mkstemp(dir=output.parent, prefix=".snapshot-")
    os.close(fd)
    try:
        with closing(connect(path)) as source, closing(connect(temporary)) as target:
            source.backup(target)
            if target.execute("PRAGMA integrity_check").fetchall()[0][0] != "ok":
                raise ValueError("snapshot integrity check failed")
        os.link(temporary, output)
    finally:
        os.unlink(temporary)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--db", type=Path, required=True)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("pair-code")
    backup = commands.add_parser("snapshot")
    backup.add_argument("--output", type=Path, required=True)
    serve = commands.add_parser("serve")
    serve.add_argument("--bind", default="127.0.0.1")
    serve.add_argument("--port", default=18083, type=int)
    serve.add_argument("--origin", required=True)
    args = parser.parse_args()
    os.umask(0o077)
    if args.command == "snapshot":
        if not args.db.is_file():
            parser.error("database does not exist")
        snapshot(args.db, args.output)
        return
    initialize(args.db)
    if args.command == "pair-code":
        with closing(connect(args.db)) as db, db:
            print(issue_code(db)["code"])
        return
    with PrivateNotesServer((args.bind, args.port), Handler) as server:
        server.origin = args.origin.rstrip("/")
        server.database = args.db
        server.serve_forever()


if __name__ == "__main__":
    main()
