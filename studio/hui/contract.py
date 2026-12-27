"""Same bounded input for local preview and the server's read-only chat endpoint."""
import json
import threading
import time
from collections import deque

from guide import ALLOWED, clean_context

MAX_BODY = 4096


def request_data(body):
    """Parse only the public UI's vocabulary. Never deserialize arbitrary history."""
    data = json.loads(body.decode("utf-8"))
    if not isinstance(data, dict) or set(data) - {"message", "lang", "page", "context", "cloud"}:
        raise ValueError()
    message = data.get("message")
    if not isinstance(message, str) or not message.strip() or len(message) > 240:
        raise ValueError()
    if any(ord(c) < 32 and c not in "\t\r\n" or 0xd800 <= ord(c) <= 0xdfff for c in message):
        raise ValueError()
    page, lang = data.get("page", "home"), data.get("lang", "zh")
    if not isinstance(page, str) or page not in ALLOWED or lang not in ("zh", "en"):
        raise ValueError()
    if type(data.get("cloud", False)) is not bool:
        raise ValueError()
    return (message, page, lang == "en", clean_context(data.get("context"))), data.get("cloud", False)


class Limits:
    """Rolling limits for a single server process. Store only monotonic times."""
    def __init__(self, per_minute, per_day):
        self.minute = per_minute
        self.day = per_day
        self.hits = deque()
        self.lock = threading.Lock()

    def allow(self):
        now = time.monotonic()
        with self.lock:
            while self.hits and self.hits[0] < now - 86400:
                self.hits.popleft()
            if len(self.hits) >= self.day or len(self.hits) >= self.minute and self.hits[-self.minute] > now-60:
                return False
            self.hits.append(now)
            return True
