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
- [x] Add a reply review/confirmation step with idempotent local demo recording; it does not deliver email.
- [x] Add the local Google OAuth connection flow for the Gmail send scope; this stores tokens locally and does not send messages.
- [x] Reauthorize Gmail with read-only inbox access and enable the Gmail API for the Mail Assistant Google Cloud project.
- [x] Synchronize real Gmail messages into the local inbox (the hosted n8n test imported 1 new message; 51 emails are currently loaded).
- [x] Show the Gmail read-only authorization status accurately and keep inbox sync disabled until that access is available.
- [x] Keep the local SQLite demo database out of Git; demo data can be recreated with the seed script.

### Still to build

Rough effort for one experienced full-stack developer, assuming access to required Google and AI-provider accounts:

- [ ] Connect the confirmed reply flow to actual Gmail delivery — **1–2 days**.
- [x] Connect Gmail authentication and message synchronization — completed for local development.
- [x] Prepare a manual Gmail sync workflow and isolated local n8n startup script.
- [x] Update the n8n launcher and instructions to use a persistent local install after the `npm exec` attempt exited during Windows cache cleanup (`EPERM`).
- [x] Identify the n8n install failure: the machine has Node.js 26.13.0, outside n8n 2.49.7's supported Node.js 20.19–24.x range; update the launcher to report unsupported versions clearly.
- [ ] Install supported Node.js 24.x, then reinstall n8n into its persistent local project folder — **20–40 minutes**.
- [ ] Start local n8n, import the workflow, and verify a sync — **10–20 minutes after installation**.
- [x] Prepare a separate hosted n8n workflow and bearer-token relay for the Docker Desktop tunnel; keep the unrelated hosted workflow untouched.
- [x] Import the separate hosted manual sync workflow into hosted n8n; it remains unpublished/inactive and uses a temporary tunnel URL for manual tests.
- [x] Fix the relay bind address for Docker Desktop and verify a hosted n8n manual Gmail sync; the latest run imported 1 message.
- [x] Replace the relay token in the hosted n8n Header Auth credential and verify another successful manual sync (0 new messages on repeat; first successful run imported 1). Stop the local relay and tunnel after testing so their temporary access ends.
- [x] Verify the Gmail connection status and local sync button in the running browser; the latest run completed and imported 0 new messages, with 51 emails loaded.
- [ ] Add scheduled and other n8n automation workflows and connect them to the API — **3–7 hours**.
- [x] Write the AI email assistant implementation brief, including data boundaries, user consent, and no-auto-send rules.
- [x] Add on-demand AI classification, summaries, next-step suggestions, and reply draft generation through an OpenAI-compatible API; each request requires explicit consent and drafts are never sent automatically.
- [ ] Choose/configure an OpenAI-compatible provider and add a private API key to the ignored local `.env`; approve sending selected conversation content to that provider — **15–30 minutes**, plus provider account setup.
- [ ] Verify AI actions with a configured key and a demo thread — **10–20 minutes**.
- [ ] Add automated API and browser-flow tests — **4–8 hours**.
- [ ] Review authentication, authorization, secret storage, and personal-data handling before connecting a real mailbox — **4–8 hours**.

**Estimated remaining hands-on work: about 4–8 focused working days.** This is a planning range, not a deadline; account setup, Google OAuth review, deployment, and troubleshooting can add calendar time.

## Run locally

From the repository root, start the API and web app:

```powershell
$env:APP_PORT = "8002"
python api/app.py
```

Open `http://127.0.0.1:8002` in a browser. The API also provides `GET /health`, `GET /emails`, `GET /emails/{id}/thread` for a selected message's conversation, `GET`/`PUT /emails/{id}/draft` for its saved reply draft, and `POST /emails/{id}/send` for the confirmation-protected local demo record. The demo endpoint does not deliver email.

### Local Gmail OAuth setup

The local OAuth callback is `http://127.0.0.1:8003/oauth/callback` when run with `APP_PORT=8003`. Add that exact URI to the web OAuth client's **Authorized redirect URIs**. The app requests `openid`, `email`, Gmail's `gmail.send` scope, and read-only Gmail access for inbox synchronization. In Google Auth Platform testing mode, the account connecting Gmail must be listed as a test user.

Copy `.env.example` to `.env` and enter the OAuth client ID and client secret there. `.env` is ignored by Git; do not commit or share it. The callback stores access and refresh tokens in the local SQLite database under `data/`, which is also ignored by Git. This prototype stores tokens unencrypted and is intended for local development only; add encrypted secret storage and account protections before connecting a real mailbox beyond a local demo.

The **Connect Gmail** link starts authorization. Inbox synchronization is connected and has imported real messages into the local database. The reply confirmation still records a demo reply and does not send email.

See [AI_FEATURE_BRIEF.md](AI_FEATURE_BRIEF.md) for the requirements and safety boundaries for future AI email assistance. No AI provider is connected yet.

### Optional AI email assistance

The conversation panel has on-demand classification, summary, next-step, and reply-draft actions. Before each request, check the consent box to share that selected conversation with the configured provider. Set `AI_API_KEY` in the ignored `.env` file; `AI_MODEL` and `AI_BASE_URL` can be changed for another OpenAI-compatible provider. The default model is `gpt-4o-mini`. Generated drafts only fill the editable reply box and are never sent automatically. Without a key, the app shows a configuration message.

To create or refill the fictional demo inbox from a second terminal:

```powershell
python scripts/seed.py
```

The seed script is safe to rerun; it inserts only missing demo messages.
