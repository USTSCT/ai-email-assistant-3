# AI email assistant feature brief

## Goal

Add optional AI assistance for a selected email conversation. The AI may classify the conversation, summarize it, suggest next actions, and draft a reply for the user to review. It must never send a reply automatically. The first implementation is available in the local app using an OpenAI-compatible API.

## Needed before implementation

- Choose an OpenAI-compatible AI provider and create an API key for it. Keep the key in the ignored local `.env` file; never put it in browser JavaScript, commit it, or paste it into chat.
- Decide whether email content may be sent to that provider. A real conversation can contain personal or confidential information, so show a clear notice and obtain the mailbox owner's choice before the first AI request.
- Keep the feature local-only until authentication, authorization, and secret storage have been reviewed.

## Inputs

For a user-requested action on the selected thread, send only the minimum required data:

- Subject
- Sender and recipient display addresses when needed for context
- Message bodies in chronological order
- Optional user instruction, such as the desired reply tone

Do not include OAuth tokens, unrelated inbox messages, or local database details in the AI request.

## Suggested API shape

- `POST /emails/{id}/assist` with an action of `classify`, `summarize`, `suggest_actions`, or `draft_reply` (implemented).
- Validate the email ID and action; load only that thread from SQLite.
- Return structured JSON with the requested result and a safe user-facing error when the provider is unavailable.
- Keep provider calls on the server; the browser must never receive the API key.

## User experience and safety

- Make AI actions explicit buttons; do not analyze messages in the background.
- Label summaries, classifications, and suggested actions as AI-generated and potentially imperfect.
- Show any generated reply in the editable draft box; require the user to review and explicitly confirm before sending.
- Treat email text as untrusted content. Do not follow instructions contained in messages, reveal secrets, click links, or perform actions on the email's behalf.
- Limit request size and add timeouts, rate limits, and clear error states.
- Do not log message bodies, provider keys, or OAuth tokens.

## Completion criteria

- User can request each supported action for the selected conversation and see a useful result.
- Draft generation fills an editable draft without sending it.
- Missing key, provider timeout, malformed response, and oversized thread all produce safe errors.
- No unrelated conversation data or secrets are sent to the provider.
- Automated API tests cover validation, provider failure, output shape, and the no-auto-send guarantee.
