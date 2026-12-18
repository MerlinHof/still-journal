# Still.

*A quiet place for your life.*

Still is a private, local-first daily journal. No streaks, rankings, or pressure to answer every question.

## Run locally

Requires **Python 3.12+**. The local server uses only the Python standard library. The frontend is native browser HTML, CSS and JavaScript; **no Node.js or npm are required**.

```sh
python server.py
```

Open http://localhost:3000 and create an account. Use a strong password of at least 12 characters. For local testing, use localhost because Web Crypto and the offline PWA require a secure context.

Tests:

```sh
python -m pip install -r requirements-dev.txt
python -m unittest discover -s test -v
```

## Deploy your own private cloud

GitHub stores source code only; it is not the journal server. To use it across iPhone, Mac and other computers, deploy one instance on a server with persistent storage and a domain pointing to it.

1. Clone this private repository onto the server.
2. Install Docker with Compose. Copy `.env.example` to `.env` and set `STILL_DOMAIN` to your real domain.
3. Allow inbound ports 80 and 443; keep application port 3000 private.
4. Run `docker compose up -d --build`. Caddy obtains and renews HTTPS certificates; Gunicorn runs the Python WSGI backend.
5. Open your HTTPS URL, create an account, and sign in with the same account on your other devices. On iPhone, use Safari's Share → Add to Home Screen for the standalone PWA.

Browser and Apple password managers can save and autofill the native username/password fields, and session cookies last up to 30 days. Password-manager prompts depend on browser settings. Still separately unlocks the client-side journal keys with your password when opening a fresh tab, including for offline use.

For manual deployment, install the production dependency with `python -m pip install -r requirements.txt`, then run Gunicorn behind an HTTPS reverse proxy with `STILL_ENV=production`, `PUBLIC_ORIGIN=https://your-domain`, and `DATA_DIR=/persistent/private/path`. Set `DISABLE_REGISTRATION=1` after creating your accounts if you don't want more registrations. The built-in wsgiref server is for local development only.

## Features
- Guided daily ritual: 36 built-in observations across emotional well-being, everyday life, intimacy, connection and meaning; 24 enabled by default.
- Custom trackers with choice, numerical or duration answers, colours, private notes, enable/disable, plot visibility and archiving; existing recorded labels are preserved.
- Annual 12×31 carpet plots, previous-year comparisons and individual day navigation. No fabricated observations.
- Rotating reflection prompt, free writing, focus mode, photos, short voice notes and intentions.
- Calendar, searchable timeline, life chapters, future letters, monthly distributions, home/mood association and on-this-day memories.
- Light/dark/system appearance, responsive standalone PWA, JSON and Markdown export, printable journal.
- Accounts, end-to-end encrypted synchronization, encrypted offline saving, explicit conflict resolution.

## End-to-end encryption

**The raw password, journal encryption key, tracker answers and journal text never leave an unlocked browser in plaintext.** No server-side journal decryption key exists.

The browser uses PBKDF2-HMAC-SHA-256 (600,000 iterations) with an email-specific domain salt to derive a 256-bit master key. HKDF-SHA-256 generates four independent, domain-separated subkeys:
- A server authentication proof (only this proof is sent at login; the server stores a separately salted scrypt verifier).
- AES-256-GCM key for local IndexedDB snapshots.
- AES-256-GCM key for server-bound journal records, with a new random 96-bit nonce for each encryption and authenticated account, record ID and revision.
- HMAC-SHA-256 key for opaque server record identifiers. Even journal dates and record categories are inside the encrypted records, not server record keys.

The Python API only accepts opaque authenticated ciphertext envelopes, handles per-user authorization and versioned writes, and never decrypts entries. An administrator with the database, an authenticated session cookie or the server authentication proof alone does not have the journal encryption key. The server still sees account email, opaque IDs, record sizes, counts, versions and access timing.

The unlocked tab stores its derived keys in sessionStorage to allow reloads. Offline data is encrypted in IndexedDB and can be reopened with the same email/password. Lock retains encrypted drafts; sign-out removes the local encrypted cache after pending sync completes. The service worker caches static assets only.

**Trust and limitations:** a malicious or compromised server can serve altered frontend JavaScript to capture a password or key during unlock. Browser extensions, malware and someone with access to an unlocked device can also access decrypted data. A stolen database permits password-guessing attempts against the verifier, so use a strong unique password/passphrase. Protect hosting and source access, review updates, and use HTTPS. This implementation has not received an independent security audit.

There is deliberately no password reset or recovery key yet. **If you forget your password, neither the server operator nor the developers can recover your entries.** Keep it in a trusted password manager and make periodic exports. Exports are plaintext and should be kept securely. Future letters use a UI date seal, not a cryptographic time lock.

Back up the entire persistent data directory with an SQLite-consistent backup: stop the service or use SQLite's backup functionality rather than copying the main file during active WAL writes. Cloud backups contain encrypted journals. Registration is open unless disabled; for a public service, add verified email, abuse monitoring, user data deletion and security review first. No analytics or third-party tracking scripts.

Attachments are capped at five per day and 700 KB each; larger photos are resized where supported; voice notes limited to 20 seconds. Sync uses one encrypted record per journal day/settings/chapter/letter. Same-day simultaneous edits may require manual conflict resolution. Offline device storage is subject to browser quotas and eviction. Local AI and push reminders are not included.

## Project structure

- `server.py`: Python WSGI API, SQLite, authentication, opaque encrypted record storage
- `public/store.js`: browser cryptography, encrypted IndexedDB vault, synchronization and conflict handling
- `public/trackers.js`: tracker defaults and date utilities
- `public/app.js`: journaling UI and views
- `public/styles.css`: shared theme and responsive layout
- `public/sw.js`: static offline application shell
- `test/test_server.py`: API and independent encryption protocol integration test
- `Dockerfile`, `compose.yaml`, `Caddyfile`: HTTPS deployment

The generated woodland cover is an original illustration for Still.
