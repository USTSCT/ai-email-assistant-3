import json
import os
import sqlite3
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parent.parent
DATABASE_PATH = Path(
    os.environ.get(
        "DATABASE_PATH",
        str(PROJECT_DIR / "data" / "mail-assistant.sqlite3"),
    )
)
SCHEMA_PATH = PROJECT_DIR / "api" / "schema.sql"


def connect_database():
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database():
    with connect_database() as connection:
        connection.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))


class MailAssistantHandler(BaseHTTPRequestHandler):
    def send_json(self, status_code, data):
        response = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(response)))
        self.end_headers()
        self.wfile.write(response)

    def do_GET(self):
        web_files = {
            "/": ("index.html", "text/html; charset=utf-8"),
            "/index.html": ("index.html", "text/html; charset=utf-8"),
            "/style.css": ("style.css", "text/css; charset=utf-8"),
            "/app.js": ("app.js", "text/javascript; charset=utf-8"),
        }

        if self.path in web_files:
            filename, content_type = web_files[self.path]
            content = (PROJECT_DIR / "web" / filename).read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)
            return

        if self.path == "/health":
            self.send_json(200, {"status": "ok"})
            return

        if self.path == "/emails":
            with connect_database() as connection:
                rows = connection.execute(
                    "SELECT * FROM emails ORDER BY received_at DESC"
                ).fetchall()
            self.send_json(200, {"emails": [dict(row) for row in rows]})
            return

        self.send_json(404, {"error": "Not found"})


if __name__ == "__main__":
    initialize_database()
    port = int(os.environ.get("APP_PORT", "8002"))
    server = ThreadingHTTPServer(("127.0.0.1", port), MailAssistantHandler)
    print(f"Mail Assistant API running at http://127.0.0.1:{port}")
    server.serve_forever()