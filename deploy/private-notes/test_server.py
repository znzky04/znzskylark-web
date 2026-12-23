import http.client
import json
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch

import server
import public_posts
from uuid import uuid4


class NotesAPI(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.db = Path(self.temp.name) / "store.sqlite"
        server.initialize(self.db)
        self.httpd = server.PrivateNotesServer(("127.0.0.1", 0), server.Handler)
        self.httpd.database = self.db
        self.httpd.origin = "https://journal.example"
        worker = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        worker.start()
        self.addCleanup(self.httpd.server_close)
        self.addCleanup(self.httpd.shutdown)
        with closing(server.connect(self.db)) as db, db:
            code = server.issue_code(db)["code"]
        status, headers, result = self.call("POST", "/pair", {"code": code})
        self.assertEqual((status, result), (200, {"paired": True}))
        self.cookie = headers["Set-Cookie"].split(";")[0]
        self.assertIn("HttpOnly; Secure; SameSite=Strict", headers["Set-Cookie"])
        self.code = code

    def call(self, method, path, body=None, *, cookie="", origin=None):
        with closing(http.client.HTTPConnection("127.0.0.1", self.httpd.server_port, timeout=5)) as client:
            client.request(method, server.API + path, body=json.dumps(body) if body is not None else None,
                           headers={"Content-Type": "application/json", "Origin": origin or self.httpd.origin,
                                    "Cookie": cookie})
            res = client.getresponse()
            return res.status, dict(res.getheaders()), json.loads(res.read())

    def write(self, revision, title, cookie=None):
        payload = None if title is None else {
            "note": {"id": "my note", "slug": "my-note", "category": "reflections", "title": title,
                     "content": {"type": "doc"}, "plainText": title, "isDraft": True,
                     "createdAt": "2026-12-03", "updatedAt": "2026-12-03"},
            "assets": [{"id": "image", "noteId": "my note", "mimeType": "image/png",
                        "dataUrl": "data:image/png;base64,AA==", "createdAt": "2026-12-03"}],
        }
        return self.call("PUT", "/notes/my%20note", {"baseRev": revision, "payload": payload},
                         cookie=cookie or self.cookie)

    def test_pair_privacy_and_expiry(self):
        self.assertEqual(self.call("GET", "/session")[2], {"paired": False})
        self.assertEqual(self.call("GET", "/notes")[0], 401)
        self.assertEqual(self.call("POST", "/pair", {"code": self.code})[0], 403)
        self.assertEqual(self.call("POST", "/codes", {}, cookie=self.cookie, origin="https://other.example")[0], 403)
        _, _, grant = self.call("POST", "/codes", {}, cookie=self.cookie)
        with patch("server.time.time", return_value=server.time.time() + server.CODE_SECONDS + 1):
            self.assertEqual(self.call("POST", "/pair", {"code": grant["code"]})[0], 403)
        self.assertEqual(self.call("POST", "/logout", {}, cookie=self.cookie)[0], 200)
        self.assertEqual(self.call("GET", "/notes", cookie=self.cookie)[0], 401)

    def test_two_devices_conflict_tombstone_restore(self):
        _, _, grant = self.call("POST", "/codes", {}, cookie=self.cookie)
        status, headers, _ = self.call("POST", "/pair", {"code": grant["code"].lower()})
        self.assertEqual(status, 200)
        phone = headers["Set-Cookie"].split(";")[0]
        self.assertEqual(self.write(0, "draft")[2], {"rev": 1})
        self.assertEqual(self.write(0, "draft")[2], {"rev": 1})
        self.assertEqual(self.call("GET", "/notes/my%20note", cookie=phone)[2]["payload"]["note"]["title"], "draft")
        with ThreadPoolExecutor(max_workers=2) as pool:
            writes = [pool.submit(self.write, 1, value, device) for value, device in
                      (("desktop", self.cookie), ("phone", phone))]
            self.assertEqual(sorted(w.result()[0] for w in writes), [200, 409])
        backup = Path(self.temp.name) / "backup.sqlite"
        server.snapshot(self.db, backup)
        with self.assertRaises(ValueError):
            server.snapshot(self.db, backup)
        self.assertEqual(self.write(2, None)[2], {"rev": 3})
        self.assertEqual(self.call("GET", "/notes", cookie=phone)[2], {"notes": [{"id":"my note","rev":3,"deleted":True}]})
        self.assertEqual(self.call("GET", "/notes/my%20note", cookie=phone)[2]["payload"], None)
        with closing(server.connect(backup)) as restored:
            row = restored.execute("SELECT rev,payload FROM notes").fetchone()
            self.assertEqual(row["rev"], 2)
            self.assertEqual(json.loads(row["payload"])["assets"][0]["dataUrl"], "data:image/png;base64,AA==")
            self.assertEqual(restored.execute("SELECT count(*) FROM history").fetchone()[0], 1)

    def test_quota_preserves_last_version(self):
        self.write(0, "previous")
        with patch("server.MAX_CURRENT", 1):
            self.assertEqual(self.write(1, "new")[0], 507)
        self.assertEqual(self.call("GET", "/notes/my%20note", cookie=self.cookie)[2]["payload"]["note"]["title"], "previous")
        for n in range(1, 11):
            self.assertEqual(self.write(n, str(n))[0], 200)
        with closing(server.connect(self.db)) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM history").fetchone()[0], 5)

    def test_anonymous_publication_owner_and_private_separation(self):
        self.write(0, "Only on paired devices")
        post_id = str(uuid4())
        key = "a" * 64
        path = "/public/posts/" + post_id
        png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+k0rUAAAAASUVORK5CYII="
        body = {"id": post_id, "editKey": key, "category": "messages", "title": "Message",
                "content": {"type": "doc", "content": [
                    {"type": "paragraph", "content": [{"type": "text", "text": "Hello!", "marks": [{"type": "bold"}]}]},
                    {"type": "image", "attrs": {"src": png}}]}}
        self.assertEqual(self.call("GET", "/public/posts")[2], {"posts": [], "nextCursor": None, "seedPins": {}})
        created = self.call("POST", "/public/posts", body)
        self.assertEqual(created[0], 200)
        self.assertEqual(self.call("POST", "/public/posts", body)[2], created[2])
        self.assertEqual(self.call("GET", path)[2]["post"]["content"], body["content"])
        item = self.call("GET", "/public/posts?category=messages")[2]["posts"][0]
        self.assertEqual((item["rev"], item["plainText"], item["slug"]), (1, "Hello!", post_id))
        self.assertEqual(set(item), {"id", "slug", "rev", "category", "title", "plainText", "createdAt", "updatedAt", "pinnedAt"})
        self.assertIsNone(item["pinnedAt"])
        self.assertEqual(self.call("GET", "/notes/" + post_id)[0], 401)
        edit = {**body, "baseRev": 1, "title": "Updated"}
        self.assertEqual(self.call("PUT", path, {**edit, "editKey": "b" * 64})[0], 403)
        self.assertEqual(self.call("POST", path + "/delete", {"baseRev": 1})[0], 403)
        self.assertEqual(self.call("POST", path + "/delete", {"baseRev": 1, "editKey": key})[0], 403)
        self.assertEqual(self.call("PUT", path, edit)[2]["post"]["rev"], 2)
        self.assertFalse(self.call("GET", path)[2]["canDelete"])
        self.assertTrue(self.call("GET", path, cookie=self.cookie)[2]["canDelete"])
        self.assertEqual(self.call("POST", path + "/delete", {"baseRev": 1}, cookie=self.cookie)[0], 409)
        self.assertEqual(self.call("POST", path + "/delete", {"baseRev": 2}, cookie=self.cookie,
                                   origin="https://other.example")[0], 403)
        self.assertEqual(self.call("PUT", path, {**edit, "title": "Outdated"})[0], 409)
        backup = Path(self.temp.name) / "public-backup.sqlite"
        server.snapshot(self.db, backup)
        with closing(server.connect(backup)) as db:
            self.assertEqual(public_posts.get_post(db, post_id)["post"]["content"], body["content"])
        self.assertEqual(self.call("POST", path + "/delete", {"baseRev": 2}, cookie=self.cookie)[0], 200)
        self.assertEqual(self.call("GET", path)[0], 404)
        self.assertEqual(self.call("GET", "/notes/my%20note", cookie=self.cookie)[2]["payload"]["note"]["title"], "Only on paired devices")

    def test_post_pin_permission_revision_and_edits(self):
        post_id = str(uuid4())
        path = "/public/posts/" + post_id
        pin = path + "/pin"
        change = {"baseRev": 1, "pinned": True}
        body = {"id": post_id, "editKey": "a" * 64, "category": "messages", "title": "Original",
                "content": {"type": "doc"}, "pinnedAt": "forged"}
        self.assertEqual(self.call("POST", pin, change, cookie=self.cookie)[0], 404)
        original = self.call("POST", "/public/posts", body)[2]["post"]
        self.assertIsNone(original["pinnedAt"])
        for cookie, paired in (("", False), (self.cookie, True)):
            status, headers, detail = self.call("GET", path, cookie=cookie)
            self.assertEqual((status, detail["canPin"], detail["canDelete"]), (200, paired, paired))
            self.assertEqual((headers["Cache-Control"], headers["Vary"]), ("private, no-store", "Cookie"))
        self.assertEqual(self.call("POST", pin, change)[0], 403)
        self.assertEqual(self.call("POST", pin, {**change, "editKey": body["editKey"]})[0], 403)
        self.assertEqual(self.call("POST", pin, change, cookie=self.cookie, origin="https://other.example")[0], 403)
        for invalid in ({"pinned": True}, {"baseRev": 1}, {**change, "pinned": 1}, {**change, "pinned": "false"}):
            self.assertEqual(self.call("POST", pin, invalid, cookie=self.cookie)[0], 400)
        self.assertEqual(self.call("POST", pin, {**change, "baseRev": True}, cookie=self.cookie)[0], 409)
        self.assertIsNone(self.call("GET", path)[2]["post"]["pinnedAt"])
        status, _, result = self.call("POST", pin, change, cookie=self.cookie)
        self.assertEqual(status, 200)
        stamp = result["pinnedAt"]
        self.assertRegex(stamp, r"^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}\+00:00$")
        self.assertEqual(self.call("POST", pin, change, cookie=self.cookie)[2], {"pinnedAt": stamp})
        self.assertEqual(self.call("GET", path)[2]["post"], {**original, "pinnedAt": stamp})
        self.assertEqual(self.call("GET", "/public/posts")[2]["posts"][0]["pinnedAt"], stamp)
        # Replaying the same publication is a no-op, even with its contributor's key.
        self.assertEqual(self.call("POST", "/public/posts", body)[2]["post"]["pinnedAt"], stamp)
        edit = {"id": post_id, "category": "messages", "title": "Owner edit", "content": {"type": "doc"}, "baseRev": 1}
        revised = self.call("PUT", path, edit, cookie=self.cookie)[2]["post"]
        self.assertEqual((revised["rev"], revised["pinnedAt"]), (2, stamp))
        for pinned in (True, False):
            self.assertEqual(self.call("POST", pin, {**change, "pinned": pinned}, cookie=self.cookie)[0], 409)
        edit = {**body, "title": "Contributor edit", "baseRev": 1}
        self.assertEqual(self.call("PUT", path, edit)[0], 409)
        self.assertEqual(self.call("GET", path)[2]["post"]["pinnedAt"], stamp)
        revised = self.call("PUT", path, {**edit, "baseRev": 2})[2]["post"]
        self.assertEqual((revised["rev"], revised["pinnedAt"]), (3, None))
        self.assertIsNone(self.call("GET", "/public/posts")[2]["posts"][0]["pinnedAt"])

    def test_post_pin_unpin_and_delete(self):
        post_id = str(uuid4())
        path = "/public/posts/" + post_id
        body = {"id": post_id, "editKey": "a" * 64, "category": "messages",
                "title": "Message", "content": {"type": "doc"}}
        self.assertEqual(self.call("POST", "/public/posts", body)[0], 200)
        for pinned in (True, False, False, True):
            status, _, result = self.call("POST", path + "/pin", {"baseRev": 1, "pinned": pinned}, cookie=self.cookie)
            self.assertEqual((status, result["pinnedAt"] is not None), (200, pinned))
            self.assertEqual(self.call("GET", path)[2]["post"]["pinnedAt"], result["pinnedAt"])
        server.initialize(self.db)
        self.assertEqual(self.call("GET", path)[2]["post"]["pinnedAt"], result["pinnedAt"])
        self.assertEqual(self.call("POST", path + "/delete", {"baseRev": 1}, cookie=self.cookie)[0], 200)
        self.assertIsNone(self.call("POST", "/public/posts", body)[2]["post"]["pinnedAt"])

    def test_static_pin_scope_and_permissions(self):
        seeds = {"third-background": "life", "game-jam-moments": "games", "saving-listening": "study"}
        pins = {}
        for slug in seeds:
            path = "/public/posts/" + slug + "/pin"
            self.assertEqual(self.call("GET", path)[2], {"pinnedAt": None, "canPin": False})
            self.assertEqual(self.call("POST", path, {"pinned": True})[0], 403)
            for invalid in ({"pinned": 1}, {"pinned": True, "baseRev": 1}, {}):
                self.assertEqual(self.call("POST", path, invalid, cookie=self.cookie)[0], 400)
            pins[slug] = self.call("POST", path, {"pinned": True}, cookie=self.cookie)[2]["pinnedAt"]
            self.assertIsNotNone(pins[slug])
            self.assertEqual(self.call("GET", path)[2], {"pinnedAt": pins[slug], "canPin": False})
            _, headers, detail = self.call("GET", path, cookie=self.cookie)
            self.assertEqual(detail, {"pinnedAt": pins[slug], "canPin": True})
            self.assertEqual((headers["Cache-Control"], headers["Vary"]), ("private, no-store", "Cookie"))
        for invalid in ("unknown", "life/third-background", "third-background/other"):
            path = "/public/posts/" + invalid + "/pin"
            self.assertEqual(self.call("GET", path)[0], 404)
            self.assertEqual(self.call("POST", path, {"pinned": True}, cookie=self.cookie)[0], 400)
        self.assertEqual(self.call("GET", "/public/posts")[2], {"posts": [], "nextCursor": None, "seedPins": pins})
        for slug, category in seeds.items():
            self.assertEqual(self.call("GET", "/public/posts?category=" + category)[2]["seedPins"], {slug: pins[slug]})
        for category in ("reflections", "messages", "anime"):
            self.assertEqual(self.call("GET", "/public/posts?category=" + category)[2]["seedPins"], {})
        path = "/public/posts/third-background/pin"
        self.assertEqual(self.call("POST", path, {"pinned": False})[0], 403)
        self.assertEqual(self.call("POST", path, {"pinned": False}, cookie=self.cookie)[2], {"pinnedAt": None})
        self.assertEqual(self.call("GET", path)[2], {"pinnedAt": None, "canPin": False})
        del pins["third-background"]
        self.assertEqual(self.call("GET", "/public/posts")[2]["seedPins"], pins)

    def test_public_category_cursor_and_projection(self):
        ids = []
        for category in ("study", "life", "reflections", "games", "anime", "messages"):
            post_id = str(uuid4())
            body = {"id": post_id, "editKey": "B" * 43, "category": category, "title": category,
                    "content": {"type": "doc", "content": [{"type": "paragraph"}]}}
            self.assertEqual(self.call("POST", "/public/posts", body, cookie=self.cookie)[0], 200)
            ids.append(post_id)
        for post_id in (ids[0], ids[2]):
            self.assertEqual(self.call("POST", "/public/posts/" + post_id + "/pin",
                                       {"baseRev": 1, "pinned": True}, cookie=self.cookie)[0], 200)
        with patch("public_posts.PAGE_SIZE", 2):
            cursor, seen = None, []
            while True:
                result = self.call("GET", "/public/posts?category=journal" + ("&cursor=" + cursor if cursor else ""))[2]
                for item in result["posts"]:
                    self.assertEqual(item["pinnedAt"] is not None, item["id"] == ids[0])
                seen.extend(p["id"] for p in result["posts"])
                cursor = result["nextCursor"]
                if not cursor:
                    break
            self.assertEqual(seen, [ids[i] for i in (5, 4, 3, 1, 0)])
        reflection = self.call("GET", "/public/posts?category=reflections")[2]["posts"][0]
        self.assertEqual(reflection["id"], ids[2])
        self.assertIsNotNone(reflection["pinnedAt"])
        for post_id in ids:
            path = "/public/posts/" + post_id + "/delete"
            self.assertEqual(self.call("POST", path, {"baseRev": 1, "editKey": "B" * 43})[0], 403)
            self.assertEqual(self.call("POST", path, {"baseRev": 1}, cookie=self.cookie)[0], 200)

    def test_guest_can_only_write_messages_even_with_a_previous_key(self):
        for category in ("life", "study", "games", "anime", "reflections"):
            post_id = str(uuid4())
            path = "/public/posts/" + post_id
            body = {"id": post_id, "editKey": "a" * 64, "category": category,
                    "title": "Test", "content": {"type": "doc"}}
            self.assertEqual(self.call("POST", "/public/posts", body)[0], 403)
            self.assertEqual(self.call("GET", path)[0], 404)
            self.assertEqual(self.call("POST", "/public/posts", body, cookie=self.cookie)[0], 200)
            self.assertEqual(self.call("POST", "/public/posts", body)[0], 403)
            edit = {**body, "title": "Edit", "baseRev": 1}
            self.assertEqual(self.call("PUT", path, edit)[0], 403)
            message = {**edit, "category": "messages"}
            self.assertEqual(self.call("PUT", path, message)[0], 403)
            self.assertEqual(self.call("GET", path)[2]["post"]["rev"], 1)
            self.assertEqual(self.call("PUT", path, message, cookie=self.cookie)[0], 200)
            self.assertEqual(self.call("PUT", path, {**edit, "baseRev": 2})[0], 403)
            self.assertEqual(self.call("GET", path)[2]["post"]["category"], "messages")

    def test_revoked_device_cannot_delete_even_with_edit_key(self):
        post_id = str(uuid4())
        body = {"id": post_id, "editKey": "c" * 64, "category": "life", "title": "Entry",
                "content": {"type": "doc", "content": [{"type": "paragraph"}]}}
        self.assertEqual(self.call("POST", "/public/posts", body, cookie=self.cookie)[0], 200)
        self.assertEqual(self.call("POST", "/logout", {}, cookie=self.cookie)[0], 200)
        path = "/public/posts/" + post_id
        self.assertEqual(self.call("POST", path + "/delete", {"baseRev": 1, "editKey": body["editKey"]},
                                   cookie=self.cookie)[0], 403)
        self.assertEqual(self.call("POST", path + "/pin", {"baseRev": 1, "pinned": True}, cookie=self.cookie)[0], 403)
        self.assertEqual(self.call("PUT", path, {**body, "baseRev": 1}, cookie=self.cookie)[0], 403)
        self.assertFalse(self.call("GET", path, cookie=self.cookie)[2]["canPin"])
        self.assertFalse(self.call("GET", path, cookie=self.cookie)[2]["canDelete"])


if __name__ == "__main__":
    unittest.main()
