# Still.

*A quiet place for your life.*

Still is a private, local-first daily journal. An evening ritual to understand yourself, and a personal archive that grows with you. No streaks, rankings, or pressure to answer every question.

> The screenshots below show the previous edition. Run the synthetic browser test with `--screenshots` to refresh them.

![Still's daily dashboard — a calm, natural interface](docs/screenshots/today.jpg)

## A little ritual, every day

Start by answering a few questions about how your day felt, whether you went out, cried, showered, ate well, spent time with people you love and much more. Skip any question. Reflect, write freely, preserve one memory, and close the day with an optional intention. Every answer becomes part of a visual record of your life.

| Guided check-in | Free writing |
| --- | --- |
| ![Daily mood question](docs/screenshots/ritual.jpg) | ![Distraction-free journal writing](docs/screenshots/writing.jpg) |

## A year in tiny squares

Each tracker has a 12-month × 31-day carpet plot. Open individual days, expand a plot, compare years, or create a tracker that reflects your own life. Blank squares mean no answer, not failure.

![Yearly carpet plots](docs/screenshots/year.jpg)

## The archive

Search the timeline, revisit a day, explore the calendar, create life chapters, or write a letter to your future self. Monthly reflections and descriptive charts provide perspective, without pretending that correlations demonstrate causes.

| Journal timeline | Monthly insights |
| --- | --- |
| ![Journal timeline](docs/screenshots/journal.jpg) | ![Monthly insights](docs/screenshots/insights.jpg) |

## Made for quiet evenings

| Dark appearance | Mobile |
| --- | --- |
| ![Dark appearance](docs/screenshots/dark.jpg) | <img src="docs/screenshots/mobile.jpg" alt="Mobile journal dashboard" width="270"> |

<details>
<summary>Sign-in and account creation</summary>

![Still's login screen](docs/screenshots/login.jpg)

</details>

All screenshots are real captures of the running application with **synthetic demonstration data**. Still never inserts fake journal entries into a real account.

## Run locally — just Python

Requires **Python 3.12+**. The server and application need **no runtime packages, Node.js, npm, containers, or build step**.

```sh
python server.py
```

Open [http://localhost:3000](http://localhost:3000), create an account, and use a strong password of at least 12 characters. On iPhone, once you host Still at a trusted HTTPS address, use Safari's Share → Add to Home Screen to install it as a PWA. Browser/Apple Passwords can save and autofill the native username and password fields.

### Your own cloud server

GitHub contains source code only. To sync between devices, run the same Python server on a computer that stays online. Use a persistent data folder and a trusted TLS certificate/domain. **HTTPS is required on non-localhost devices** for browser encryption and offline functionality.

For direct HTTPS using the built-in Python server, supply a valid certificate and key. For example, on Linux or macOS:

```sh
export HOST=0.0.0.0
export PORT=8443
export STILL_ENV=production
export PUBLIC_ORIGIN=https://journal.example.com:8443
export TLS_CERT=/path/to/fullchain.pem
export TLS_KEY=/path/to/privkey.pem
export DATA_DIR=/path/to/private/still-data
python server.py
```

On Windows, set the same environment variables in PowerShell using `$env:NAME = "value"`, then run `python server.py`. Do not expose a plain HTTP instance to the internet. The built-in threaded standard-library server is appropriate for local use and private testing; for a publicly exposed service, use a hardened TLS reverse proxy, a production Python WSGI server (the WSGI callable is `server:application`), rate limits, and security monitoring. No containers are necessary.

Set `DISABLE_REGISTRATION=1` after creating your accounts if you don't want more registrations.

## Features

- More than 40 built-in observations across emotional well-being, everyday life, intimacy, connection and meaning. Enable only the ones personally useful to you.
- Custom choice, numerical and duration trackers with individual colors, conditional follow-up questions, notes, enable/disable, plot visibility and archiving; existing recorded labels are preserved.
- Guided daily ritual with resume, skip, stage navigation, rotating reflection questions, writing focus mode, photos, short voice notes and intentions.
- Annual 12×31 carpet plots, category filters, expanded plots, yearly comparisons and clickable individual days.
- Searchable timeline, calendar, life chapters, future letters, New Year’s resolutions, trash/restore, on-this-day memories and monthly reflection history.
- Local mood trails, recent writing activity, weekday rhythms, month comparisons, categorical distributions, mood associations, recurring words and optional on-device AI reflection (on supporting browsers only; never falls back to a remote service).
- Light/dark/system appearance, responsive standalone PWA, optional recurring calendar reminder, JSON/Markdown/print exports and password-encrypted backup/restore.
- Accounts, end-to-end encrypted synchronization, encrypted offline saving, explicit conflict resolution. Sync checks a lightweight opaque revision manifest and fetches only changed records; local cache writes encrypted per-record data.

In **Settings → Daily trackers**, turn a question off to stop asking it while keeping its history and chart. To remove it altogether, open **Edit → Delete tracker** and confirm. This removes its answers, private tracker notes and chart from the journal, including trashed entries. Dependent questions are turned off without deleting their history. Previously downloaded files and outside backups are not changed.

Still’s light theme pairs ivory paper and moss ink with a lake illustration in the same palette. Dark mode retains the original twilight scene. Choose either theme or follow your device in Settings.

In **Journal → New Year’s resolutions**, keep one goal per line; edits save automatically to your encrypted journal. Today keeps next year’s goals within reach all December, and dismissing the banner hides it for the rest of that day. Outside December, Today offers this year’s goals if you haven’t written any yet. During the year, Still occasionally resurfaces one line in Today; there are no notifications or progress scores. Today also shows a rolling seven-day strip on both mobile and desktop, and an occasional Saturday prompt for future letters, chapters, or looking back. December stays focused on resolutions.

**Life** brings together the bucket list, New Year’s resolutions, future letters and personal notes, with dedicated views for each; Journal remains the daily archive and life chapters. Notes support free-form text, lists and checklists with immediate encrypted autosave, cross-device sync, search and backups. Existing dreams, goals and letters keep their original record IDs and contents.

**Bucket list** is a private place for experiences you would love to have. Check off a wish, edit or remove its optional completion date, and revisit dated milestones in Your Year, monthly Insights and the corresponding journal day. Undated completions count on the bucket list but not in date-based statistics. Every wish is its own encrypted record, synced and backed up like your journal. Today occasionally surfaces an actual wish or note, invites new letters or entries, and prominently announces a letter once its open date arrives. December keeps its resolutions banner, with a compact additional notice for a due letter.

In **Settings → Account & privacy**, **Lock on every reload** makes Still require your journal password on every launch and refresh. The preference syncs as part of your encrypted settings. Automatic unlock checks the synced preference and asks for your password if the device cannot check it online; password unlock still works offline with an existing encrypted copy.

## End-to-end encryption

**The raw password, journal encryption key, tracker answers and journal text never leave an unlocked browser in plaintext.** No server-side journal decryption key exists.

The browser uses PBKDF2-HMAC-SHA-256 (600,000 iterations) with an email-specific domain salt to derive a 256-bit master key. HKDF-SHA-256 generates four independent, domain-separated subkeys:

- A server authentication proof (only this proof is sent at login; the server stores a separately salted scrypt verifier).
- AES-256-GCM key for local IndexedDB snapshots and per-record cache.
- AES-256-GCM key for server-bound journal records, with a new random 96-bit nonce for each encryption and authenticated account, record ID and revision.
- HMAC-SHA-256 key for opaque server record identifiers. Even journal dates and record categories are inside the encrypted records, not server record keys.

The Python API only accepts opaque authenticated ciphertext envelopes, handles per-user authorization and revision-checked writes, and never decrypts entries. An administrator with the database, an authenticated session cookie or the server authentication proof alone does not have the journal encryption key. The server still sees account email, opaque IDs, record sizes, counts, revision numbers and access timing.

When reload locking is off, the unlocked tab stores its derived keys in sessionStorage to allow reloads. Offline data is encrypted in IndexedDB and can be reopened with the same email/password. Lock and sign-out retain encrypted drafts; they clear the unlocked keys, not the encrypted cache. The service worker caches static assets only.

**Trust and limitations:** a malicious or compromised server can serve altered frontend JavaScript to capture a password or key during unlock. Browser extensions, malware and someone with access to an unlocked device can also access decrypted data. A stolen database permits password-guessing attempts against the verifier, so use a strong unique password/passphrase. Protect hosting and source access, review updates, and use HTTPS. This implementation has not received an independent security audit.

There is deliberately no password reset or recovery key yet. **If you forget your password, neither the server operator nor the developers can recover your entries.** Keep it in a trusted password manager and make periodic backups. Encrypted backups require the same email/password and restore only missing records. JSON, Markdown and printed exports are plaintext and should be kept securely. Future letters use a UI date seal, not a cryptographic time lock.

The standalone server creates verified SQLite snapshots at startup and every six hours, retaining the latest 28. Sync conflicts preserve losing device drafts; routine edits no longer create per-page history. Existing encrypted database history is not deleted by the upgrade. Keep an encrypted backup away from this server too. See the [recovery runbook](docs/RECOVERY.md) for deployment settings and a restore drill. Cloud backups contain encrypted journals. Registration is open unless disabled; for a public service, add verified email, abuse monitoring, user data deletion and security review first. No analytics or third-party tracking scripts.

Attachments are capped at five per day and 700 KB each; larger photos are resized where supported; voice notes limited to 20 seconds. Sync uses one encrypted record per journal day/settings/chapter/letter/monthly reflection/resolution year. Same-day simultaneous edits may require manual conflict resolution. Offline device storage is subject to browser quotas and eviction. Calendar reminders are imported into the user's calendar rather than delivered by a server. Optional local AI uses the browser's built-in model if available; compatible hardware and a model download may be required. On other browsers, descriptive insights still work. See the [Chrome Prompt API documentation](https://developer.chrome.com/docs/ai/prompt-api) for availability.

## Tests

```sh
python -m pip install -r requirements-dev.txt
python -m unittest discover -s test -v
```

The Python integration test independently implements the encryption protocol to verify authentication, user isolation, encrypted persistence, revision manifests, conflict handling and logout.

For a real browser flow (test-only dependencies):

```sh
python -m pip install playwright
python -m playwright install chromium
python test/browser_test.py
python test/browser_test.py --screenshots
python test/browser_storage.py
```

The browser test uses a disposable database and synthetic account; it exercises login, conditional questions, writing, annual plots, monthly reflection, customization, backups, theme switching and offline edits synced to a second browser context. Pass `CHROMIUM_EXECUTABLE` to use an existing compatible Chromium binary.

## Project structure

- `AGENTS.md`: vision, design language, privacy architecture and rules for future development.
- `server.py`: Python WSGI API, SQLite, authentication, opaque encrypted record storage.
- `public/store.js`: browser cryptography, per-record encrypted IndexedDB vault, synchronization and conflict handling.
- `public/trackers.js`: tracker defaults and date utilities.
- `public/insights.js`: private, descriptive analytics and optional on-device model.
- `public/app.js` coordinates routes, edits, and account actions.
- `public/home.js`, `public/check-in.js` and `public/reflection.js` render the main journal views. Shared controls and entry previews live in `public/components.js`.
- `public/ritual.js` resolves conditional questions and restores saved positions.
- `public/motion.js` handles transitions and respects reduced motion.
- `public/carpet.js` and `public/carpet.css` render the year grids.
- `public/styles.css`: shared theme and responsive layout.
- `public/sw.js`: static offline application shell.
- `test/test_server.py`, `test/browser_test.py`: API and browser tests.
- `docs/screenshots/`: real screenshots of the application.

The generated woodland cover is an original illustration for Still.

### Still 2.0 · December 2026

A fresh release with an open, quieter daily ritual, optional trackers, multiple
emotion selections, a closing gratitude prompt, and sortable annual plots.
Writing plots show that something was recorded, not the private text. English,
German and French follow browser preference unless overridden in Settings.
The server deployment uses a new data directory; it does not migrate old
accounts, entries, or browser caches. Old encrypted server data is left untouched.

To add a language, extend `public/i18n.js` for interface text and
`public/tracker-language.js` for the default tracker catalog and reflection
prompts. Keep tracker IDs and canonical option values stable; translate only
at the point of display.

### Still 2.1

Check-in, Write and Close are the three daily steps. Existing reflections remain
available in the journal and exports. The sidebar carries date and sync status.
Highlights is the default year view; in **Your order**, use the grip or arrow
buttons to reorder charts. This preference syncs inside the encrypted vault.
The sign-in form supports browser Password AutoFill and a show/hide control;
the browser or password manager decides whether to offer to save a password.

### Still 2.2 · The journal edition

Still is a book you return to: one place to write today, find past days, and
notice patterns in your year. The visual system uses a shared rhythm, control
height, and warm paper/ink palette. The logged-out screens and Today use original
journal illustrations drawn in `public/journal-art.js`, not reused photography.
The release keeps the existing account, encrypted database, and offline vault.

### Twilight edition

The cover draws a local SVG lake at dusk. The artwork lives in a separate,
size-contained layer. Only the text and controls determine the height.
Use the annual grids with the arrow keys and press Enter to open a date.
Search includes private notes and translated answers. No vault migration
or server configuration change is needed.

The installed web app checks for a new offline shell when it returns to the foreground or reconnects. A complete new cache takes over without reloading open pages; annual views and journals use the updated interface on the next launch or reload. The update does not clear local journal storage.
