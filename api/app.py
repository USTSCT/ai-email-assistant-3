import json
import os
import sqlite3
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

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
        request_path = urlsplit(self.path).path
        web_files = {
            "/": ("index.html", "text/html; charset=utf-8"),
            "/index.html": ("index.html", "text/html; charset=utf-8"),
            "/style.css": ("style.css", "text/css; charset=utf-8"),
            "/app.js": ("app.js", "text/javascript; charset=utf-8"),
        }

        if request_path in web_files:
            filename, content_type = web_files[request_path]
            content = (PROJECT_DIR / "web" / filename).read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)
            return

        if request_path == "/health":
            self.send_json(200, {"status": "ok"})
            return

        if request_path == "/emails":
            with connect_database() as connection:
                rows = connection.execute(
                    "SELECT * FROM emails ORDER BY received_at DESC"
                ).fetchall()
            self.send_json(200, {"emails": [dict(row) for row in rows]})
            return

        path_parts = request_path.strip("/").split("/")
        if (
            len(path_parts) == 3
            and path_parts[0] == "emails"
            and path_parts[2] in {"thread", "draft"}
        ):
            try:
                email_id = int(path_parts[1])
            except ValueError:
                self.send_json(400, {"error": "Email ID must be an integer"})
                return

            with connect_database() as connection:
                if path_parts[2] == "thread":
                    rows = connection.execute(
                        """
                        SELECT id, thread_id, sender, recipients, subject, body_text,
                               received_at, category, priority, summary,
                               expected_action, status, needs_review
                        FROM emails
                        WHERE thread_id = (
                            SELECT thread_id FROM emails WHERE id = ?
                        )
                        ORDER BY received_at ASC, id ASC
                        """,
                        (email_id,),
                    ).fetchall()
                    if not rows:
                        self.send_json(404, {"error": "Email or conversation not found"})
                        return
                    self.send_json(200, {"emails": [dict(row) for row in rows]})
                    return

                email_exists = connection.execute(
                    "SELECT 1 FROM emails WHERE id = ?", (email_id,)
                ).fetchone()
                if not email_exists:
                    self.send_json(404, {"error": "Email not found"})
                    return
                draft = connection.execute(
                    """
                    SELECT id, email_id, body_text, tone, updated_at
                    FROM drafts WHERE email_id = ?
                    """,
                    (email_id,),
                ).fetchone()
            self.send_json(200, {"draft": dict(draft) if draft else None})
            return

        self.send_json(404, {"error": "Not found"})

    def do_PUT(self):
        path_parts = urlsplit(self.path).path.strip("/").split("/")
        if (
            len(path_parts) != 3
            or path_parts[0] != "emails"
            or path_parts[2] != "draft"
        ):
            self.send_json(404, {"error": "Not found"})
            return

        try:
            email_id = int(path_parts[1])
        except ValueError:
            self.send_json(400, {"error": "Email ID must be an integer"})
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_json(400, {"error": "Invalid Content-Length"})
            return
        if content_length <= 0 or content_length > 25_000:
            self.send_json(400, {"error": "Draft request must be under 25 KB"})
            return

        try:
            payload = json.loads(self.rfile.read(content_length))
        except (json.JSONDecodeError, UnicodeDecodeError):
            self.send_json(400, {"error": "Request body must be valid JSON"})
            return
        if not isinstance(payload, dict) or not isinstance(payload.get("body_text"), str):
            self.send_json(400, {"error": "body_text must be a string"})
            return
        if len(payload["body_text"]) > 20_000:
            self.send_json(400, {"error": "Draft must be 20,000 characters or fewer"})
            return

        with connect_database() as connection:
            email_exists = connection.execute(
                "SELECT 1 FROM emails WHERE id = ?", (email_id,)
            ).fetchone()
            if not email_exists:
                self.send_json(404, {"error": "Email not found"})
                return
            connection.execute(
                """
                INSERT INTO drafts (email_id, body_text)
                VALUES (?, ?)
                ON CONFLICT(email_id) DO UPDATE SET
                    body_text = excluded.body_text,
                    updated_at = CURRENT_TIMESTAMP
                """,
                (email_id, payload["body_text"]),
            )
            draft = connection.execute(
                """
                SELECT id, email_id, body_text, tone, updated_at
                FROM drafts WHERE email_id = ?
                """,
                (email_id,),
            ).fetchone()
        self.send_json(200, {"draft": dict(draft)})


if __name__ == "__main__":
    initialize_database()
    port = int(os.environ.get("APP_PORT", "8002"))
    server = ThreadingHTTPServer(("127.0.0.1", port), MailAssistantHandler)
    print(f"Mail Assistant API running at http://127.0.0.1:{port}")
    server.serve_forever()
