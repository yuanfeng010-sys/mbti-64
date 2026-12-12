"""Offline integration tests. Ephemeral loopback port, empty temporary SQLite DB."""
import http.client
import importlib.util
import json
from pathlib import Path
import secrets
import tempfile
import threading
import unittest

module = Path(__file__).resolve().parents[1] / "treehole/app.py"
spec = importlib.util.spec_from_file_location("board", module)
board = importlib.util.module_from_spec(spec)
spec.loader.exec_module(board)


class BoardTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        board.DB_PATH = str(Path(folder.name) / "test.db")
        board.ADMIN_KEY = secrets.token_hex(24)
        board.SALT = secrets.token_bytes(32)
        board.TRUST_PROXY = True
        board.init_db()
        self.server = board.ThreadingHTTPServer(("127.0.0.1", 0), board.Handler)
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        threading.Thread(target=self.server.serve_forever, kwargs={"poll_interval": .05},
                         daemon=True).start()

    def api(self, path, data=None, client="192.0.2.1", expected=200):
        c = http.client.HTTPConnection(*self.server.server_address, timeout=5)
        try:
            c.request("GET" if data is None else "POST", "/api/" + path,
                      json.dumps(data, ensure_ascii=False).encode("utf-8") if data is not None else None,
                      {"X-Real-IP": client, "Content-Type": "application/json"})
            r = c.getresponse()
            body = json.loads(r.read())
            self.assertEqual(r.status, expected)
            return body
        finally:
            c.close()

    def test_two_readers_and_cooldown(self):
        msg = {"content": "今天读了 O'Brien 的书。", "mood": "开心"}
        self.api("messages", msg)
        self.api("messages", msg, expected=429)
        self.api("messages", msg, "192.0.2.2")
        rows = self.api("messages")["messages"]
        self.assertEqual(len(rows), 2)
        self.assertEqual(rows[0]["content"], msg["content"])
        self.assertNotIn("ip_hash", rows[0])
        self.assertEqual(self.api("messages/1/like", {})["likes"], 1)
        self.assertTrue(self.api("messages/1/like", {})["already"])
        self.assertEqual(self.api("messages/1/like", {}, "192.0.2.2")["likes"], 2)

    def test_moderation(self):
        self.api("messages", {"content": "雨后散步"})
        self.api("messages/1/replies", {"content": "风景真好"})
        self.api("messages/1/report", {})
        self.assertEqual(len(self.api("messages/1/replies")["replies"]), 1)
        self.api("admin/delete", {"id": 1}, expected=403)
        self.assertEqual(self.api("stats")["total"], 1)
        self.api("admin/delete", {"id": 1, "key": board.ADMIN_KEY})
        self.assertEqual(self.api("stats")["total"], 0)
        self.api("messages/1/replies", expected=404)
        conn = board.db()
        try:
            self.assertEqual(tuple(conn.execute("SELECT hidden,content FROM messages").fetchone()),
                             (1, "雨后散步"))
            self.assertEqual(conn.execute("SELECT content FROM replies").fetchone()[0], "风景真好")
        finally:
            conn.close()

    def test_unicode_lengths_and_default_nicknames(self):
        message = self.api("messages", {"content": "😃" * 499 + "尾"})["message"]
        self.assertEqual(len(message["content"]), board.MAX_CONTENT)
        self.assertTrue(message["anonymous"])
        self.assertFalse(self.api("messages/1/replies", {"nickname": "匿名",
                             "content": "😊" * 500})["reply"]["anonymous"])
        self.assertTrue(self.api("messages/1/replies", {"content": "你好"},
                                 "192.0.2.2")["reply"]["anonymous"])
        self.assertFalse(self.api("messages", {"nickname": "😊" * 20,
                              "content": "你好"}, "192.0.2.2")["message"]["anonymous"])
        for path in ("messages", "messages/1/replies"):
            self.api(path, {"content": "😃" * 501}, expected=400)
            self.api(path, {"nickname": "😊" * 21, "content": "你好"}, expected=400)

    def test_cursor_after_a_previous_page_changes(self):
        # One older record remains even when the updated total equals the
        # number the client has already seen, because one note was hidden.
        size = board.PAGE_SIZE
        for i in range(1, 2 * size + 2):
            self.api("messages", {"content": str(i)}, f"192.0.2.{i}")
        first = self.api("messages")
        self.assertEqual(len(first["messages"]), size)
        self.assertTrue(first["has_more"])
        self.api("admin/delete", {"id": first["messages"][0]["id"], "key": board.ADMIN_KEY})
        second = self.api("messages?before=" + str(first["messages"][-1]["id"]))
        self.assertEqual(second["total"], 2 * size)
        self.assertTrue(second["has_more"])
        last = self.api("messages?before=" + str(second["messages"][-1]["id"]))
        self.assertEqual([msg["id"] for msg in last["messages"]], [1])
        self.assertFalse(last["has_more"])

    def test_aggregate(self):
        self.api("stats/result", {"code": "INFJ-OH"})
        self.api("stats/result", {"code": "INFJ-OH"}, expected=429)
        self.api("stats/result", {"code": "INTJ-AC"}, "192.0.2.2")
        summary = self.api("stats/results")
        self.assertEqual((len(summary["counts"]), summary["total"]), (64, 2))
        self.assertEqual(summary["total"], sum(summary["counts"].values()))

    def test_input_contract(self):
        self.api("messages", [], expected=400)
        self.api("messages", {"content": 12}, expected=400)
        self.api("stats/result", {"code": "unknown"}, expected=400)
        board.ADMIN_KEY = ""
        self.assertFalse(board.authorized(""))


if __name__ == "__main__":
    unittest.main()
