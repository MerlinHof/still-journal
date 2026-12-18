# Still.

*A quiet place for your life.*

Still is a private, local-first daily journal. It is intentionally not a productivity tracker: no streaks, rankings, or pressure to answer every question.

## Run locally

Requires **Node.js 24+**. No third-party npm dependencies.

```sh
npm start
```

Open http://localhost:3000 and create an account with an email and a password of at least 12 characters. For local testing, use localhost (the PWA and Web Crypto need a secure context). Tests: `npm test`.

## Deploy your own private cloud

The app is self-hostable. GitHub stores source code only; it is not the journal server. To use it across iPhone, Mac and other computers, deploy one instance on a server with persistent storage and a domain pointing to it.

1. Clone this private repository onto the server.
2. Install Docker with Compose. Copy `.env.example` to `.env` and set `STILL_DOMAIN` to your real domain.
3. Allow inbound ports 80 and 443; keep application port 3000 private.
4. Run `docker compose up -d --build`. Caddy obtains and renews HTTPS certificates.
5. Open your HTTPS URL, create an account, and sign in with the same account on your other devices. On iPhone, use Safari's Share → Add to Home Screen for the standalone PWA.

Browser and Apple password managers can save and autofill the native username/password fields, and session cookies last up to 30 days. Password-manager prompts depend on browser settings. Still requires password unlock when opening a fresh tab, including for offline use.

For manual deployment, run Node behind an HTTPS reverse proxy with `NODE_ENV=production`, `PUBLIC_ORIGIN=https://your-domain`, and `DATA_DIR=/persistent/private/path`. Set `DISABLE_REGISTRATION=1` after creating your accounts if you don't want more registrations.

## Features
- Guided daily ritual: 36 built-in observations across emotional well-being, daily life, intimacy, connection and meaning; freely skip anything.
- Custom trackers with choice, numerical or duration answers, colours, private notes, enable/disable, plot visibility and archiving; existing recorded labels are preserved.
- Annual 12×31 carpet plots, previous-year comparisons and individual day navigation. No fabricated observations.
- Rotating reflection prompt, free writing, focus mode, photos, short voice notes and intentions.
- Calendar, searchable timeline, life chapters, future letters, monthly distributions, home/mood association and on-this-day memories.
- Light/dark/system appearance, responsive standalone PWA, JSON and Markdown export, printable journal.
- Accounts with server-side data separation, offline saving and version-aware multi-device synchronization. Explicit conflict resolution rather than silently dropping a conflicting draft.

## Privacy and operational limits

Passwords are salted and hashed with scrypt; sessions are opaque, hashed and stored server-side. The API checks the request origin for writes. Authentication has in-memory rate limiting. Journal records use AES-256-GCM at rest with a server-local key and per-record authenticated metadata. Offline cache records are encrypted with an AES-GCM key derived from the account password with PBKDF2; a tab-scoped sessionStorage unlock key allows reloading. The PWA caches static assets only. Sign-out clears the local encrypted cache after pending sync completes; Lock retains it for password unlock.

This is **not end-to-end encryption**: a server administrator who controls the runtime and encryption key can decrypt journals. Deploy only on infrastructure you trust. Use HTTPS in production; an untrusted browser extension or compromised device can read unlocked content. Future letters use a UI date seal, not a cryptographic time lock. Exports are plaintext.

Back up the entire persistent data directory, including `journal.key` and the SQLite database. Use an SQLite-consistent backup (stop the container or use SQLite's backup functionality); do not copy just the main database during active WAL writes. Store backups securely. Losing the server key renders records unreadable. Losing your password prevents access; email-based recovery and email verification are not implemented. Registration is open unless disabled. This release has not undergone an independent security audit. For a public service, add verified email/recovery, abuse monitoring, user data deletion and security review first.

Attachments are capped at five per day and 700 KB each; larger photos are resized where supported; voice notes limited to 20 seconds. Sync uses one record per journal day/settings/chapter/letter. Same-day simultaneous edits may require manual conflict resolution. Offline device storage is subject to browser quotas and eviction. Local AI and push reminders are not included.

## Project structure

- `server.mjs`: dependency-free HTTP API, SQLite, authentication, encryption
- `public/store.js`: encrypted IndexedDB vault, synchronization and conflict handling
- `public/trackers.js`: tracker defaults and date utilities
- `public/app.js`: journaling UI and views
- `public/styles.css`: shared theme and responsive layout
- `public/sw.js`: static offline application shell
- `test/server.test.mjs`: API integration test
- `Dockerfile`, `compose.yaml`, `Caddyfile`: HTTPS deployment

The generated woodland cover is an original illustration for Still. No external analytics or tracking scripts.
