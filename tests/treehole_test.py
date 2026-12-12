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
                      json.dumps(data) if data is not None else None,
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

    def test_aggregate(self):
        self.api("stats/result", {"code": "INFJ-OH"})
        self.api("stats/result", {"code": "INFJ-OH"}, expected=429)
        self.api("stats/result", {"code": "INTJ-AC"}, "192.0.2.2")
        summary = self.api("stats/results")
        self.assertEqual((len(summary["counts"]), summary["total"]), (64, 2))

    def test_input_contract(self):
        self.api("messages", [], expected=400)
        self.api("messages", {"content": 12}, expected=400)
        self.api("stats/result", {"code": "unknown"}, expected=400)
        board.ADMIN_KEY = ""
        self.assertFalse(board.authorized(""))


if __name__ == "__main__":
    unittest.main()
