"""Anonymous publication. Private drafts never enter this table implicitly."""

import base64
import hashlib
import hmac
import json
import re
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlsplit
from uuid import UUID


SCHEMA = """
CREATE TABLE IF NOT EXISTS public_posts (
    seq INTEGER PRIMARY KEY, id TEXT UNIQUE NOT NULL, owner BLOB NOT NULL,
    rev INTEGER NOT NULL, category TEXT NOT NULL, title TEXT NOT NULL,
    content BLOB NOT NULL, plain_text TEXT NOT NULL,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS public_category ON public_posts(category, seq DESC);
CREATE INDEX IF NOT EXISTS public_created ON public_posts(created_at);
CREATE TABLE IF NOT EXISTS public_post_pins (
    slug TEXT PRIMARY KEY NOT NULL, pinned_at TEXT NOT NULL
);
"""
CATEGORIES = {"life", "study", "games", "anime", "reflections", "messages"}
SEED_CATEGORIES = {
    "third-background": "life",
    "game-jam-moments": "games",
    "saving-listening": "study",
}
MAX_BODY = 8 * 1024 * 1024
MAX_TOTAL = 96 * 1024 * 1024
PAGE_SIZE = 40
SUMMARY = ("id, rev, category, title, plain_text AS plainText, created_at AS createdAt, updated_at AS updatedAt, "
           "(SELECT pinned_at FROM public_post_pins WHERE slug=public_posts.id) AS pinnedAt")
BLOCKS = {"paragraph", "heading", "bulletList", "orderedList", "blockquote",
          "horizontalRule", "codeBlock", "image"}
CHILDREN = {
    "doc": BLOCKS, "blockquote": BLOCKS, "listItem": BLOCKS,
    "bulletList": {"listItem"}, "orderedList": {"listItem"},
    "paragraph": {"text", "hardBreak"}, "heading": {"text", "hardBreak"}, "codeBlock": {"text"},
}


class PostError(Exception):
    def __init__(self, status, message):
        self.status, self.message = status, message


def identifier(value):
    if not isinstance(value, str) or len(value) != 36 or str(UUID(value)) != value:
        raise PostError(400, "invalid_post_id")
    return value


def key_digest(value):
    if not isinstance(value, str) or not re.fullmatch(r"(?:[a-fA-F0-9]{64}|[A-Za-z0-9_-]{43})", value):
        return None
    return hashlib.sha256(value.encode("ascii")).digest()


def clean_image(src):
    if not isinstance(src, str):
        raise PostError(400, "invalid_image")
    header, _, data = src.partition(",")
    signatures = {
        "data:image/png;base64": (b"\x89PNG\r\n\x1a\n",),
        "data:image/jpeg;base64": (b"\xff\xd8\xff",),
        "data:image/gif;base64": (b"GIF89a", b"GIF87a"),
        "data:image/webp;base64": (b"RIFF",),
    }
    if header not in signatures:
        raise PostError(400, "invalid_image")
    try:
        raw = base64.b64decode(data, validate=True)
    except ValueError:
        raise PostError(400, "invalid_image") from None
    if not raw.startswith(signatures[header]) or (header == "data:image/webp;base64" and raw[8:12] != b"WEBP"):
        raise PostError(400, "invalid_image")
    return src


def clean_marks(marks):
    if not isinstance(marks, list) or len(marks) > 8:
        raise PostError(400, "invalid_format")
    result = []
    for mark in marks:
        if not isinstance(mark, dict):
            raise PostError(400, "invalid_format")
        kind = mark.get("type")
        if kind in ("bold", "italic", "strike", "underline", "code"):
            result.append({"type": kind})
        elif kind == "link":
            attrs = mark.get("attrs")
            href = attrs.get("href") if isinstance(attrs, dict) else None
            if isinstance(href, str) and len(href) <= 2048:
                parts = urlsplit(href)
                if parts.scheme in ("http", "https") and parts.hostname and not any(ord(c) < 32 for c in href):
                    result.append({"type": "link", "attrs": {"href": href, "target": "_blank", "rel": "noopener noreferrer"}})
        else:
            raise PostError(400, "invalid_format")
    return result


def article_fields(body):
    title, category = body.get("title"), body.get("category")
    if not isinstance(title, str) or not title.strip() or len(title) > 240 or category not in tuple(CATEGORIES):
        raise PostError(400, "invalid_title_or_category")
    fragments = []
    nodes = 0

    def clean(node, allowed, depth):
        nonlocal nodes
        nodes += 1
        if not isinstance(node, dict) or nodes > 6000 or depth > 32:
            raise PostError(400, "invalid_document")
        kind = node.get("type")
        if not isinstance(kind, str) or kind not in allowed:
            raise PostError(400, "invalid_document")
        out = {"type": kind}
        attrs = node.get("attrs") or {}
        if not isinstance(attrs, dict):
            raise PostError(400, "invalid_format")
        if kind == "text":
            text = node.get("text")
            if not isinstance(text, str) or not text:
                raise PostError(400, "invalid_document")
            out["text"] = text
            fragments.append(text)
            if node.get("marks"):
                out["marks"] = clean_marks(node["marks"])
        elif kind == "image":
            out["attrs"] = {"src": clean_image(attrs.get("src"))}
            for key in ("alt", "title"):
                if isinstance(attrs.get(key), str):
                    out["attrs"][key] = attrs[key][:512]
        elif kind == "heading":
            level = attrs.get("level", 2)
            if type(level) is not int or not 1 <= level <= 6:
                raise PostError(400, "invalid_format")
            out["attrs"] = {"level": level}
        elif kind == "orderedList":
            start = attrs.get("start", 1)
            if type(start) is int and 1 <= start <= 100000:
                out["attrs"] = {"start": start}
        elif kind == "codeBlock" and isinstance(attrs.get("language"), str):
            out["attrs"] = {"language": attrs["language"][:48]}
        children = node.get("content", [])
        if not isinstance(children, list):
            raise PostError(400, "invalid_document")
        if children:
            out["content"] = [clean(child, CHILDREN.get(kind, ()), depth + 1) for child in children]
        return out

    content = clean(body.get("content"), {"doc"}, 0)
    plain = " ".join(fragments)
    if len(plain) > 80000:
        raise PostError(413, "post_text_too_long")
    data = json.dumps(content, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return category, title.strip(), data, plain


def summary(row):
    out = dict(row)
    out["slug"] = out["id"]
    return out


def get_post(db, post_id, category=None):
    query = f"SELECT {SUMMARY}, content FROM public_posts WHERE id=?"
    if category is None:
        row = db.execute(query, (post_id,)).fetchone()
    else:
        row = db.execute(query + " AND category=?", (post_id, category)).fetchone()
    if row is None:
        raise PostError(404, "post_not_found")
    out = summary(row)
    out["content"] = json.loads(out["content"])
    return {"post": out}


def pinned_at(db, slug):
    row = db.execute("SELECT pinned_at FROM public_post_pins WHERE slug=?", (slug,)).fetchone()
    return row[0] if row else None


def clear_pin(db, slug):
    db.execute("DELETE FROM public_post_pins WHERE slug=?", (slug,))


def set_pin(db, slug, body, paired):
    if not paired:
        raise PostError(403, "owner_pairing_required")
    seed = slug in SEED_CATEGORIES
    if not seed:
        identifier(slug)
    fields = {"pinned"} if seed else {"pinned", "baseRev"}
    if body.keys() != fields or type(body["pinned"]) is not bool:
        raise PostError(400, "invalid_pin")
    db.execute("BEGIN IMMEDIATE")
    if not seed:
        row = db.execute("SELECT rev FROM public_posts WHERE id=?", (slug,)).fetchone()
        if row is None:
            raise PostError(404, "post_not_found")
        if type(body["baseRev"]) is not int or body["baseRev"] != row["rev"]:
            raise PostError(409, "revision_conflict")
    if body["pinned"]:
        now = datetime.now(timezone.utc).isoformat(timespec="microseconds")
        db.execute("INSERT INTO public_post_pins(slug,pinned_at) VALUES(?,?) ON CONFLICT(slug) DO NOTHING",
                   (slug, now))
        return {"pinnedAt": pinned_at(db, slug)}
    clear_pin(db, slug)
    return {"pinnedAt": None}


def list_posts(db, query):
    params = parse_qs(query, max_num_fields=8)
    category = params.get("category", ["journal"])[0]
    cursor = params.get("cursor", [None])[0]
    if category not in CATEGORIES and category != "journal":
        raise PostError(400, "invalid_category")
    if cursor is not None and not re.fullmatch(r"[1-9][0-9]{0,17}", cursor):
        raise PostError(400, "invalid_cursor")
    where = "category != ?" if category == "journal" else "category = ?"
    args = ["reflections" if category == "journal" else category]
    if cursor is not None:
        where += " AND seq < ?"
        args.append(int(cursor))
    rows = db.execute(f"SELECT seq,{SUMMARY} FROM public_posts WHERE {where} ORDER BY seq DESC LIMIT ?",
                      (*args, PAGE_SIZE + 1)).fetchall()
    posts = []
    for row in rows[:PAGE_SIZE]:
        out = summary(row)
        del out["seq"]
        posts.append(out)
    seed_pins = {}
    for slug, section in SEED_CATEGORIES.items():
        if category in ("journal", section):
            stamp = pinned_at(db, slug)
            if stamp is not None:
                seed_pins[slug] = stamp
    return {"posts": posts, "seedPins": seed_pins,
            "nextCursor": str(rows[PAGE_SIZE - 1]["seq"]) if len(rows) > PAGE_SIZE else None}


def mutate(db, method, post_id, body, paired):
    deleting = method == "DELETE"
    creating = method == "POST"
    # A contributor's edit key never grants moderation rights.
    if deleting and not paired:
        raise PostError(403, "owner_pairing_required")
    if not deleting and body.get("id") != post_id:
        raise PostError(400, "invalid_post_id")
    owner = key_digest(body.get("editKey"))
    if creating and owner is None:
        raise PostError(400, "invalid_edit_key")
    db.execute("BEGIN IMMEDIATE")
    previous = db.execute("SELECT owner,rev,category,title,content FROM public_posts WHERE id=?", (post_id,)).fetchone()
    # Check both categories under the write lock, including retries with old edit keys.
    if not paired and (body.get("category") != "messages" or
                       (previous and previous["category"] != "messages")):
        raise PostError(403, "owner_pairing_required")
    if not creating and previous is None:
        raise PostError(404, "post_not_found")
    if previous and not (paired and not creating) and not (owner and hmac.compare_digest(owner, previous["owner"])):
        raise PostError(403, "not_post_owner")
    if deleting:
        if type(body.get("baseRev")) is not int or previous["rev"] != body["baseRev"]:
            raise PostError(409, "revision_conflict")
        clear_pin(db, post_id)
        db.execute("DELETE FROM public_posts WHERE id=?", (post_id,))
        return {"deleted": True}
    if creating and not previous and not paired:
        since = (datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat(timespec="microseconds")
        burst = db.execute("SELECT count(*) FROM public_posts WHERE created_at>=?", (since,)).fetchone()[0]
        if burst >= 30:
            raise PostError(429, "retry_later")
    category, title, data, plain = article_fields(body)
    if previous and (previous["category"], previous["title"], previous["content"]) == (category, title, data):
        return get_post(db, post_id)
    if previous and (creating or type(body.get("baseRev")) is not int or previous["rev"] != body["baseRev"]):
        raise PostError(409, "revision_conflict")
    total, count = db.execute("SELECT coalesce(sum(length(content)),0),count(*) FROM public_posts").fetchone()
    if total - (len(previous["content"]) if previous else 0) + len(data) > MAX_TOTAL or (not previous and count >= 5000):
        raise PostError(507, "public_storage_full")
    now = datetime.now(timezone.utc).isoformat(timespec="microseconds")
    if previous:
        # A contributor cannot replace content the site owner chose to feature.
        if not paired:
            clear_pin(db, post_id)
        db.execute("UPDATE public_posts SET rev=rev+1,category=?,title=?,content=?,plain_text=?,updated_at=? WHERE id=?",
                   (category, title, data, plain, now, post_id))
    else:
        db.execute("INSERT INTO public_posts(id,owner,rev,category,title,content,plain_text,created_at,updated_at) VALUES(?,?,1,?,?,?,?,?,?)",
                   (post_id, owner, category, title, data, plain, now, now))
    return get_post(db, post_id)


def dispatch(handler, db, route, paired):
    method = handler.command
    if route == "/public/posts":
        if method == "GET":
            return list_posts(db, urlsplit(handler.path).query)
        if method == "POST":
            body = handler.request_body(MAX_BODY)
            return mutate(db, "POST", identifier(body.get("id")), body, paired)
    elif route.startswith("/public/posts/"):
        tail = route.removeprefix("/public/posts/")
        if tail.endswith("/pin"):
            slug = tail.removesuffix("/pin")
            if method == "GET" and slug in SEED_CATEGORIES:
                return {"pinnedAt": pinned_at(db, slug), "canPin": paired}
            if method == "POST":
                return set_pin(db, slug, handler.request_body(1024), paired)
            raise PostError(404, "not_found")
        if tail.endswith("/delete") and method == "POST":
            return mutate(db, "DELETE", identifier(tail.removesuffix("/delete")), handler.request_body(1024), paired)
        post_id = identifier(tail)
        if method == "GET":
            query = parse_qs(urlsplit(handler.path).query, max_num_fields=8)
            result = get_post(db, post_id, query.get("category", [None])[0])
            return {**result, "canDelete": paired, "canPin": paired}
        if method == "PUT":
            return mutate(db, "PUT", post_id, handler.request_body(MAX_BODY), paired)
    raise PostError(404, "not_found")
