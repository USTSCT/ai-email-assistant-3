# Mail Assistant

A web inbox with a Python API and n8n workflows.

## Progress checklist

### Working foundation

- [x] Serve the web inbox and API from one local Python server.
- [x] Initialize the SQLite schema for threads, emails, drafts, sent replies, and sync runs.
- [x] Seed 30 fictional demo emails across categories, priorities, statuses, and conversation threads.
- [x] Load inbox messages from `GET /emails` instead of hard-coded sample cards.
- [x] Show loading, result count, and API error feedback in the inbox.
- [x] Filter loaded messages by text, sender, category, priority, status, and date range.
- [x] Keep the local SQLite demo database out of Git; demo data can be recreated with the seed script.

### Still to build

- [ ] Select an inbox email and display its actual conversation in the conversation panel.
- [ ] Save drafts through the API and persist them in SQLite.
- [ ] Add a safe send-reply flow with confirmation and idempotency.
- [ ] Connect Gmail authentication and message synchronization.
- [ ] Add the n8n automation workflows and connect them to the API.
- [ ] Add the assistant's classification, summaries, action suggestions, and draft generation.
- [ ] Add automated API and browser-flow tests.
- [ ] Review authentication, authorization, secret storage, and personal-data handling before connecting a real mailbox.

## Run locally

From the repository root, start the API and web app:

```powershell
$env:APP_PORT = "8002"
python api/app.py
```

Open `http://127.0.0.1:8002` in a browser. The API also provides `GET /health` and `GET /emails`.

To create or refill the fictional demo inbox from a second terminal:

```powershell
python scripts/seed.py
```

The seed script is safe to rerun; it inserts only missing demo messages.
