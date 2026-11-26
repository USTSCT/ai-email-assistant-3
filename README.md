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
- [x] Select an inbox email and load its actual conversation in chronological order.
- [x] Load and save a reply draft for the selected email through the API.
- [x] Keep the local SQLite demo database out of Git; demo data can be recreated with the seed script.

### Still to build

Rough effort for one experienced full-stack developer, assuming access to required Google and AI-provider accounts:

- [ ] Add a safe send-reply flow with confirmation and idempotency — **1–2 days**.
- [ ] Connect Gmail authentication and message synchronization — **1–3 days**.
- [ ] Add the n8n automation workflows and connect them to the API — **4–8 hours**.
- [ ] Add the assistant's classification, summaries, action suggestions, and draft generation — **1–2 days**.
- [ ] Add automated API and browser-flow tests — **4–8 hours**.
- [ ] Review authentication, authorization, secret storage, and personal-data handling before connecting a real mailbox — **4–8 hours**.

**Estimated remaining hands-on work: about 5–10 focused working days.** This is a planning range, not a deadline; account setup, Google OAuth review, deployment, and troubleshooting can add calendar time.

## Run locally

From the repository root, start the API and web app:

```powershell
$env:APP_PORT = "8002"
python api/app.py
```

Open `http://127.0.0.1:8002` in a browser. The API also provides `GET /health`, `GET /emails`, `GET /emails/{id}/thread` for a selected message's conversation, and `GET`/`PUT /emails/{id}/draft` for its saved reply draft.

To create or refill the fictional demo inbox from a second terminal:

```powershell
python scripts/seed.py
```

The seed script is safe to rerun; it inserts only missing demo messages.
