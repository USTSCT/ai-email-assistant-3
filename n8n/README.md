# Local n8n workflow

`gmail-inbox-sync.manual.json` is an importable, manual-only n8n workflow. It sends a `POST` to the local Mail Assistant `/sync` endpoint and returns the sync result. It does not send email or run on a schedule.

## Requirements

- Node.js **20.19 through 24.x**. Node.js 26 is not supported by this n8n release and can trigger native-module compilation errors on Windows.
- Mail Assistant running at `http://127.0.0.1:8003` with Gmail connected.
- This project's local n8n running at `http://127.0.0.1:5680`. A hosted n8n server cannot reach the PC's `127.0.0.1` address.

## Start local n8n

After installing a supported Node.js version, open a new PowerShell window and check it with `node --version`; it should show `v24.x` (or another supported version above). Then install n8n into a persistent project folder:

```powershell
cd "C:\Users\Dell\Documents\Codex\2026-11-23\l\work\mail-assistant-github-3\n8n"
npm.cmd install --prefix .\local n8n@2.49.7
```

After npm finishes successfully, start n8n with:

```powershell
& "C:\Users\Dell\Documents\Codex\2026-11-23\l\work\mail-assistant-github-3\n8n\start-n8n.ps1"
```

Keep the n8n PowerShell window open while using n8n. Press **Ctrl+C** in that window to stop it. Installed packages are in the ignored `n8n/local/` folder, and local n8n data is in the ignored `n8n/.data/` folder.

Open `http://127.0.0.1:5680` in your browser. Complete the local n8n owner setup yourself and keep your password private.

## Import

1. In local n8n, choose **Add workflow** → **Import from File**.
2. Select `C:\Users\Dell\Documents\Codex\2026-11-23\l\work\mail-assistant-github-3\n8n\gmail-inbox-sync.manual.json`.
3. Open the workflow and click **Test workflow**. The HTTP node should return `{ "synced": true, "imported": 0 }` when there are no new messages, or a positive import count.
4. Keep the workflow inactive until you intentionally add a schedule.

The workflow only works while Mail Assistant is running on port 8003. Keep both services bound to localhost; do not expose this prototype publicly because its local API does not require user authentication.

## Hosted n8n: protected relay option

Use this instead of the localhost workflow when n8n is hosted. The relay on port 8004 exposes only `GET /health` and token-protected `POST /sync`; it does not expose inbox, message, draft, or OAuth routes. The temporary Cloudflare Quick Tunnel gives the relay an HTTPS address. Keep the relay and tunnel terminals open only while using the workflow. The hosted n8n credential stores a one-time bearer token; never paste that token into chat or into the workflow URL.

1. Start Mail Assistant at port 8003 and confirm its local Gmail connection.
2. In a separate PowerShell window from the repository root, run `python api/sync_relay.py`. Copy its one-time bearer token directly from that window for the hosted n8n credential. Keep the window open.
3. In another PowerShell window, run `docker run --rm cloudflare/cloudflared:latest tunnel --url http://host.docker.internal:8004`. Copy the generated `https://…trycloudflare.com` address. Keep the window open; the address changes when the tunnel restarts.
4. Import `gmail-inbox-sync.hosted.json` as a separate workflow. Leave the existing unrelated workflow untouched. Replace `REPLACE_WITH_QUICK_TUNNEL_HOST` with the generated tunnel hostname, then configure an n8n **Header Auth** credential with header name `Authorization` and value `Bearer ` followed by the one-time token.
5. Keep the workflow unpublished/inactive until the URL and credential are set. Test it manually only after the credential and tunnel are configured.

The token is generated in memory each time the relay starts. Stop relay and tunnel windows with **Ctrl+C** when finished. The tunnel address is public, but the relay requires the secret bearer token to trigger synchronization. The hosted n8n service receives only the sync result, not inbox message contents.
