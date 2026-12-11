#!/usr/bin/env python3
"""树洞留言板 — 零依赖后端（Python 3 标准库 + SQLite）.

部署：systemd 跑起来，监听 127.0.0.1:8899，Nginx 反代 /shudong/ 到它。
数据：SQLite，默认 /var/lib/treehole/messages.db（可用 TREEHOLE_DB 改）。
管理：删帖需要 TREEHOLE_ADMIN_KEY（systemd 里配），调 POST /api/admin/delete。
统计：MBTI 结果页测完后匿名发 POST /api/stats/result {code}，只计分型代码，
不记 IP、不记个人信息；GET /api/stats/results 读 64 型计数（全 0 也返回）。
"""
import hashlib
import json
import os
import sqlite3
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

DB_PATH = os.environ.get("TREEHOLE_DB", "/var/lib/treehole/messages.db")
ADMIN_KEY = os.environ.get("TREEHOLE_ADMIN_KEY", "")
LISTEN_HOST = os.environ.get("TREEHOLE_HOST", "127.0.0.1")
LISTEN_PORT = int(os.environ.get("TREEHOLE_PORT", "8899"))
HERE = os.path.dirname(os.path.abspath(__file__))

MAX_CONTENT = 500
MAX_NICK = 20
POST_COOLDOWN = 60  # 同一 IP 两次发帖至少间隔 60 秒
REPLY_COOLDOWN = 30  # 同一 IP 两次回复至少间隔 30 秒
RESULT_COOLDOWN = 60  # 同一 IP 两次计结果至少间隔 60 秒（防刷）
# 64 型合法代码：16 基本型 × 4 后缀
_BASES = [f"{a}{b}{c}{d}" for a in "EI" for b in "NS" for c in "TF" for d in "JP"]
VALID_RESULT_CODES = {f"{b}-{s}" for b in _BASES for s in ("AC", "AH", "OC", "OH")}
PAGE_SIZE = 20

MOODS = {"开心", "难过", "迷茫", "想说", "秘密", "加油"}

# 轻量脏话/广告拦截（只拦明显项，不过度审查）
BLOCKED = ["加微信", "加微", "vx:", "VX:", "微信号", "QQ:", "qq:", "兼职赚钱",
           "日赚", "月入过万", "博彩", "赌博", "办证", "发票", "贷款", "套现"]


def db():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("""CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nickname TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL,
        mood TEXT NOT NULL DEFAULT '',
        likes INTEGER NOT NULL DEFAULT 0,
        flagged INTEGER NOT NULL DEFAULT 0,
        hidden INTEGER NOT NULL DEFAULT 0,
        ip_hash TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL)""")
    conn.execute("""CREATE TABLE IF NOT EXISTS likes_log (
        message_id INTEGER NOT NULL,
        ip_hash TEXT NOT NULL,
        PRIMARY KEY (message_id, ip_hash))""")
    conn.execute("""CREATE TABLE IF NOT EXISTS replies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        message_id INTEGER NOT NULL,
        nickname TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL,
        ip_hash TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL)""")
    conn.execute("""CREATE TABLE IF NOT EXISTS results (
        code TEXT PRIMARY KEY,
        count INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL DEFAULT 0)""")
    conn.execute("""CREATE TABLE IF NOT EXISTS result_cooldown (
        ip_hash TEXT PRIMARY KEY,
        created_at INTEGER NOT NULL)""")
    conn.commit()
    return conn


def ip_hash(handler):
    ip = handler.client_address[0]
    salt = os.environ.get("TREEHOLE_SALT", "treehole")
    return hashlib.sha256((salt + "|" + ip).encode()).hexdigest()[:16]


def public_msg(row):
    return {
        "id": row["id"],
        "nickname": row["nickname"] or "匿名",
        "content": row["content"],
        "mood": row["mood"],
        "likes": row["likes"],
        "reply_count": row["reply_count"] if "reply_count" in row.keys() else 0,
        "created_at": row["created_at"],
    }


def public_reply(row):
    return {
        "id": row["id"],
        "message_id": row["message_id"],
        "nickname": row["nickname"] or "匿名",
        "content": row["content"],
        "created_at": row["created_at"],
    }


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    # ---------- helpers ----------
    def send_json(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = 0
        if n <= 0:
            return {}  # 无 body 的 POST（如点赞/举报）视为合法空对象
        if n > 8192:
            return None
        try:
            return json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            return None

    def serve_index(self):
        try:
            with open(os.path.join(HERE, "index.html"), "rb") as f:
                body = f.read()
        except FileNotFoundError:
            self.send_response(404)
            self.end_headers()
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    # ---------- routes ----------
    def do_GET(self):
        u = urlparse(self.path)
        if u.path in ("/", "/index.html"):
            self.serve_index()
            return
        if u.path == "/api/messages":
            q = parse_qs(u.query)
            try:
                before = int(q.get("before", ["0"])[0])
            except ValueError:
                before = 0
            limit = PAGE_SIZE
            conn = db()
            try:
                if before > 0:
                    rows = conn.execute(
                        "SELECT m.*, (SELECT COUNT(*) FROM replies "
                        "WHERE message_id=m.id) AS reply_count "
                        "FROM messages m WHERE m.hidden=0 AND m.id<? "
                        "ORDER BY m.id DESC LIMIT ?", (before, limit)).fetchall()
                else:
                    rows = conn.execute(
                        "SELECT m.*, (SELECT COUNT(*) FROM replies "
                        "WHERE message_id=m.id) AS reply_count "
                        "FROM messages m WHERE m.hidden=0 "
                        "ORDER BY m.id DESC LIMIT ?", (limit,)).fetchall()
                total = conn.execute(
                    "SELECT COUNT(*) FROM messages WHERE hidden=0").fetchone()[0]
            finally:
                conn.close()
            self.send_json({"messages": [public_msg(r) for r in rows],
                            "total": total})
            return
        if u.path.startswith("/api/messages/") and u.path.endswith("/replies"):
            parts = u.path.split("/")
            try:
                mid = int(parts[3])
            except (IndexError, ValueError):
                self.send_json({"error": "id 不对"}, 400)
                return
            conn = db()
            try:
                parent = conn.execute(
                    "SELECT id FROM messages WHERE id=? AND hidden=0",
                    (mid,)).fetchone()
                if not parent:
                    self.send_json({"error": "这条留言已经不在了"}, 404)
                    return
                rows = conn.execute(
                    "SELECT * FROM replies WHERE message_id=? "
                    "ORDER BY id ASC", (mid,)).fetchall()
            finally:
                conn.close()
            self.send_json({"replies": [public_reply(r) for r in rows]})
            return
        if u.path == "/api/stats/results":
            conn = db()
            try:
                rows = conn.execute("SELECT code, count FROM results").fetchall()
                total = conn.execute(
                    "SELECT COALESCE(SUM(count),0) FROM results").fetchone()[0]
            finally:
                conn.close()
            counts = {c: 0 for c in sorted(VALID_RESULT_CODES)}
            for r in rows:
                counts[r["code"]] = r["count"]
            self.send_json({"total": total, "counts": counts})
            return
        if u.path == "/api/stats":
            conn = db()
            try:
                total = conn.execute(
                    "SELECT COUNT(*) FROM messages WHERE hidden=0").fetchone()[0]
            finally:
                conn.close()
            self.send_json({"total": total})
            return
        self.send_json({"error": "not found"}, 404)

    def do_POST(self):
        u = urlparse(self.path)
        data = self.read_json()
        if data is None:
            self.send_json({"error": "请求体不对"}, 400)
            return

        if u.path == "/api/messages":
            content = (data.get("content") or "").strip()
            nickname = (data.get("nickname") or "").strip()
            mood = (data.get("mood") or "").strip()
            if not content:
                self.send_json({"error": "内容不能为空"}, 400)
                return
            if len(content) > MAX_CONTENT:
                self.send_json({"error": f"最多 {MAX_CONTENT} 字"}, 400)
                return
            if len(nickname) > MAX_NICK:
                self.send_json({"error": "昵称最多 20 字"}, 400)
                return
            if mood and mood not in MOODS:
                mood = ""
            if any(b in content for b in BLOCKED):
                self.send_json({"error": "内容里有不让发的东西，换个说法吧"}, 400)
                return
            h = ip_hash(self)
            now = int(time.time())
            conn = db()
            try:
                last = conn.execute(
                    "SELECT created_at FROM messages WHERE ip_hash=? "
                    "ORDER BY id DESC LIMIT 1", (h,)).fetchone()
                if last and now - last["created_at"] < POST_COOLDOWN:
                    self.send_json({"error": "发得太快了，歇一分钟再说"}, 429)
                    return
                cur = conn.execute(
                    "INSERT INTO messages (nickname, content, mood, ip_hash, created_at)"
                    " VALUES (?,?,?,?,?)", (nickname, content, mood, h, now))
                conn.commit()
                row = conn.execute(
                    "SELECT * FROM messages WHERE id=?", (cur.lastrowid,)).fetchone()
            finally:
                conn.close()
            self.send_json({"ok": True, "message": public_msg(row)})
            return

        if u.path.startswith("/api/messages/") and u.path.endswith("/like"):
            try:
                mid = int(u.path.split("/")[3])
            except (IndexError, ValueError):
                self.send_json({"error": "id 不对"}, 400)
                return
            h = ip_hash(self)
            conn = db()
            try:
                row = conn.execute(
                    "SELECT id, likes FROM messages WHERE id=? AND hidden=0",
                    (mid,)).fetchone()
                if not row:
                    self.send_json({"error": "这条已经不在了"}, 404)
                    return
                cur = conn.execute(
                    "INSERT OR IGNORE INTO likes_log (message_id, ip_hash) VALUES (?,?)",
                    (mid, h))
                if cur.rowcount == 0:
                    self.send_json({"ok": True, "likes": row["likes"],
                                    "already": True})
                    return
                conn.execute("UPDATE messages SET likes=likes+1 WHERE id=?", (mid,))
                conn.commit()
                likes = conn.execute(
                    "SELECT likes FROM messages WHERE id=?", (mid,)).fetchone()["likes"]
            finally:
                conn.close()
            self.send_json({"ok": True, "likes": likes})
            return

        if u.path.startswith("/api/messages/") and u.path.endswith("/report"):
            try:
                mid = int(u.path.split("/")[3])
            except (IndexError, ValueError):
                self.send_json({"error": "id 不对"}, 400)
                return
            conn = db()
            try:
                conn.execute("UPDATE messages SET flagged=1 WHERE id=?", (mid,))
                conn.commit()
            finally:
                conn.close()
            self.send_json({"ok": True})
            return

        if u.path.startswith("/api/messages/") and u.path.endswith("/replies"):
            try:
                mid = int(u.path.split("/")[3])
            except (IndexError, ValueError):
                self.send_json({"error": "id 不对"}, 400)
                return
            content = (data.get("content") or "").strip()
            nickname = (data.get("nickname") or "").strip()
            h = ip_hash(self)
            now = int(time.time())
            conn = db()
            try:
                parent = conn.execute(
                    "SELECT id FROM messages WHERE id=? AND hidden=0",
                    (mid,)).fetchone()
                if not parent:
                    self.send_json({"error": "这条留言已经不在了"}, 404)
                    return
                if not content:
                    self.send_json({"error": "内容不能为空"}, 400)
                    return
                if len(content) > MAX_CONTENT:
                    self.send_json({"error": f"最多 {MAX_CONTENT} 字"}, 400)
                    return
                if len(nickname) > MAX_NICK:
                    self.send_json({"error": "昵称最多 20 字"}, 400)
                    return
                if any(b in content for b in BLOCKED):
                    self.send_json({"error": "内容里有不让发的东西，换个说法吧"}, 400)
                    return
                last = conn.execute(
                    "SELECT created_at FROM replies WHERE ip_hash=? "
                    "ORDER BY id DESC LIMIT 1", (h,)).fetchone()
                if last and now - last["created_at"] < REPLY_COOLDOWN:
                    self.send_json({"error": "回得太快了，歇 30 秒再说"}, 429)
                    return
                cur = conn.execute(
                    "INSERT INTO replies (message_id, nickname, content, ip_hash, created_at)"
                    " VALUES (?,?,?,?,?)", (mid, nickname, content, h, now))
                conn.commit()
                row = conn.execute(
                    "SELECT * FROM replies WHERE id=?", (cur.lastrowid,)).fetchone()
            finally:
                conn.close()
            self.send_json({"ok": True, "reply": public_reply(row)})
            return

        if u.path == "/api/stats/result":
            if not isinstance(data, dict):
                self.send_json({"error": "请求体不对"}, 400)
                return
            code = (data.get("code") or "").strip().upper()
            if code not in VALID_RESULT_CODES:
                self.send_json({"error": "分型代码不对"}, 400)
                return
            h = ip_hash(self)
            now = int(time.time())
            conn = db()
            try:
                last = conn.execute(
                    "SELECT created_at FROM result_cooldown WHERE ip_hash=?",
                    (h,)).fetchone()
                if last and now - last["created_at"] < RESULT_COOLDOWN:
                    self.send_json({"error": "计得太快了"}, 429)
                    return
                conn.execute(
                    "INSERT INTO result_cooldown (ip_hash, created_at) VALUES (?,?) "
                    "ON CONFLICT(ip_hash) DO UPDATE SET created_at=excluded.created_at",
                    (h, now))
                conn.execute(
                    "INSERT INTO results (code, count, updated_at) VALUES (?,?,?) "
                    "ON CONFLICT(code) DO UPDATE SET count=count+1, "
                    "updated_at=excluded.updated_at",
                    (code, 1, now))
                conn.commit()
            finally:
                conn.close()
            self.send_json({"ok": True, "code": code})
            return

        if u.path == "/api/admin/delete":
            if not ADMIN_KEY or data.get("key") != ADMIN_KEY:
                self.send_json({"error": "口令不对"}, 403)
                return
            try:
                mid = int(data.get("id"))
            except (TypeError, ValueError):
                self.send_json({"error": "id 不对"}, 400)
                return
            conn = db()
            try:
                conn.execute("UPDATE messages SET hidden=1 WHERE id=?", (mid,))
                conn.commit()
            finally:
                conn.close()
            self.send_json({"ok": True})
            return

        self.send_json({"error": "not found"}, 404)


if __name__ == "__main__":
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    db().close()
    srv = ThreadingHTTPServer((LISTEN_HOST, LISTEN_PORT), Handler)
    print(f"treehole listening on {LISTEN_HOST}:{LISTEN_PORT} db={DB_PATH}", flush=True)
    srv.serve_forever()
