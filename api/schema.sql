PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS threads (
    id INTEGER PRIMARY KEY,
    gmail_thread_id TEXT NOT NULL UNIQUE,
    subject TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS emails (
    id INTEGER PRIMARY KEY,
    gmail_message_id TEXT NOT NULL UNIQUE,
    thread_id INTEGER NOT NULL REFERENCES threads(id),
    sender TEXT NOT NULL,
    recipients TEXT NOT NULL DEFAULT '',
    subject TEXT NOT NULL DEFAULT '',
    body_text TEXT NOT NULL DEFAULT '',
    received_at TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'autre',
    priority INTEGER NOT NULL DEFAULT 3 CHECK (priority BETWEEN 1 AND 3),
    summary TEXT NOT NULL DEFAULT '',
    expected_action TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'à traiter',
    needs_review INTEGER NOT NULL DEFAULT 0,
    UNIQUE (gmail_message_id)
);

CREATE TABLE IF NOT EXISTS drafts (
    id INTEGER PRIMARY KEY,
    email_id INTEGER NOT NULL UNIQUE REFERENCES emails(id),
    body_text TEXT NOT NULL,
    tone TEXT NOT NULL DEFAULT 'neutre',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sent_replies (
    id INTEGER PRIMARY KEY,
    email_id INTEGER NOT NULL REFERENCES emails(id),
    idempotency_key TEXT NOT NULL UNIQUE,
    body_text TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'en cours',
    gmail_message_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sync_runs (
    id INTEGER PRIMARY KEY,
    started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at TEXT,
    status TEXT NOT NULL,
    imported_count INTEGER NOT NULL DEFAULT 0,
    error_message TEXT
);

CREATE TABLE IF NOT EXISTS google_oauth_tokens (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    scope TEXT NOT NULL DEFAULT '',
    token_type TEXT NOT NULL DEFAULT 'Bearer',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_emails_received_at
    ON emails(received_at);

CREATE INDEX IF NOT EXISTS idx_emails_thread_id
    ON emails(thread_id);
