"""Expose only an authenticated Gmail sync relay for hosted n8n tunnel tests."""

import hmac
import json
import secrets
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

RELAY_PORT = 8004
RELAY_HOST = "0.0.0.0"  # Docker Desktop's host.docker.internal route cannot reach loopback-only listeners.
APP_SYNC_URL = "http://127.0.0.1:8003/sync"
SYNC_TOKEN = secrets.token_urlsafe(36)


class SyncRelayHandler(BaseHTTPRequestHandler):
    def send_json(self, status, payload):
        response = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(response)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(response)

    def do_GET(self):
        if self.path == "/health":
            self.send_json(200, {"status": "ok"})
        else:
            self.send_json(404, {"error": "Not found"})

    def do_POST(self):
        if self.path != "/sync":
            self.send_json(404, {"error": "Not found"})
            return
        authorization = self.headers.get("Authorization", "")
        if not hmac.compare_digest(authorization, f"Bearer {SYNC_TOKEN}"):
            self.send_json(401, {"error": "Unauthorized"})
            return
        try:
            request = urllib.request.Request(APP_SYNC_URL, method="POST")
            with urllib.request.urlopen(request, timeout=60) as response:
                payload = json.loads(response.read(64 * 1024).decode("utf-8"))
                self.send_json(response.status, payload)
        except urllib.error.HTTPError as error:
            # Do not relay upstream error bodies that may reveal account details.
            self.send_json(502, {"error": f"Mail Assistant sync failed (HTTP {error.code})"})
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
            self.send_json(502, {"error": "Mail Assistant is unavailable or returned an invalid sync response"})

    def log_message(self, format_string, *args):
        # Avoid logging authorization headers or request payloads.
        super().log_message(format_string, *args)


if __name__ == "__main__":
    server = ThreadingHTTPServer((RELAY_HOST, RELAY_PORT), SyncRelayHandler)
    server.daemon_threads = True
    print(f"Authenticated Gmail sync relay listening on {RELAY_HOST}:{RELAY_PORT}")
    print("This listener is reachable on host network interfaces; keep the one-time token private.")
    print("Copy this one-time token directly into the hosted n8n credential; do not post it in chat:")
    print(SYNC_TOKEN)
    print("Keep this window open while testing. Press Ctrl+C to stop the relay.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("Stopping sync relay.")
    finally:
        server.server_close()
