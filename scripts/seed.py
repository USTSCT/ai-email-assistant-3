import os
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parent.parent
DATABASE_PATH = Path(
    os.environ.get(
        "DATABASE_PATH",
        str(PROJECT_DIR / "data" / "mail-assistant.sqlite3"),
    )
)
SCHEMA_PATH = PROJECT_DIR / "api" / "schema.sql"

CATEGORIES = [
    "client",
    "facture",
    "rendez-vous",
    "newsletter",
    "spam probable",
    "autre",
]

STATUSES = ["à traiter", "brouillon prêt", "répondu", "ignoré"]

SENDERS = [
    "Alex Morgan <alex@example.com>",
    "Jamie Lee <jamie@example.com>",
    "Sam Taylor <sam@example.com>",
    "Morgan Chen <morgan@example.com>",
    "Riley Martin <riley@example.com>",
]

SUBJECTS = [
    "Project timeline",
    "October invoice",
    "Appointment confirmation",
    "Monthly newsletter",
    "Special offer",
    "Question about my order",
]


def main():
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)

    with sqlite3.connect(DATABASE_PATH) as connection:
        connection.execute("PRAGMA foreign_keys = ON")
        connection.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))

        inserted = 0
        now = datetime.now(timezone.utc)

        for number in range(1, 31):
            category = CATEGORIES[(number - 1) % len(CATEGORIES)]
            subject = SUBJECTS[(number - 1) % len(SUBJECTS)]
            sender = SENDERS[(number - 1) % len(SENDERS)]
            status = STATUSES[(number - 1) % len(STATUSES)]
            priority = ((number - 1) % 3) + 1

            # Two messages share each thread, to demonstrate conversations.
            thread_number = ((number - 1) // 2) + 1
            gmail_thread_id = f"demo-thread-{thread_number:03d}"

            connection.execute(
                """
                INSERT OR IGNORE INTO threads (gmail_thread_id, subject)
                VALUES (?, ?)
                """,
                (gmail_thread_id, subject),
            )
            thread = connection.execute(
                "SELECT id FROM threads WHERE gmail_thread_id = ?",
                (gmail_thread_id,),
            ).fetchone()

            received_at = (
                now - timedelta(days=(number - 1) % 20, hours=number)
            ).isoformat(timespec="seconds")

            result = connection.execute(
                """
                INSERT OR IGNORE INTO emails (
                    gmail_message_id, thread_id, sender, recipients, subject,
                    body_text, received_at, category, priority, summary,
                    expected_action, status, needs_review
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    f"demo-message-{number:03d}",
                    thread[0],
                    sender,
                    "you@example.com",
                    subject,
                    f"This is fictional demo email number {number}.",
                    received_at,
                    category,
                    priority,
                    f"Demo summary for email {number}.",
                    "Review and respond if needed.",
                    status,
                    1 if category == "autre" else 0,
                ),
            )
            inserted += result.rowcount

        total = connection.execute("SELECT COUNT(*) FROM emails").fetchone()[0]

    print(f"Inserted {inserted} new demo emails. Database now contains {total} emails.")


if __name__ == "__main__":
    main()
