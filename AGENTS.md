# Still — project vision and working agreement

**Still is a quiet place for your life.** A guided evening ritual and enduring personal archive, not a productivity app or a system for scoring a person's worth. The owner should look forward to spending a few minutes here every day and be able to rediscover their life decades later.

## Non-negotiables
- Plain Python backend and browser-native HTML/CSS/JavaScript. Launch with `python server.py`. No Node.js runtime, no Docker, no mandatory frontend build system.
- End-to-end encryption: journal text, dates, tracker values, settings, photos, and letters are encrypted in the browser. The server sees only authentication proofs, account/traffic metadata, and opaque ciphertext. Never add a server decryption key or send journal content to remote AI/analytics services.
- Preserve offline drafts, account isolation, historical tracker data and all export formats. Never overwrite another device's conflicting edits silently.
- Keep the interface accessible and responsive from iPhone to desktop. Use the existing shared theme, components, and design tokens, not one-off styles.
- Never add streaks, leaderboards, guilt-based reminders, or red/green moral judgments about observations. Crying, staying home, intimacy, and food patterns are observations, not failures.

## Daily experience
1. A gentle check-in, one question at a time: mood, crying, stress, showering, going out, eating habits, sleep, energy, intimacy, relationships, freedom, nature and meaning.
2. Configurable trackers (choice, numeric, duration), conditional questions, notes and colors. Skipping and returning later are always okay.
3. Rotating reflection prompts, distraction-free free writing, photos/voice notes, one memory and an optional intention.
4. Save locally immediately and sync encrypted records when connected.
5. A visual yearly fingerprint: 12 months × 31 days, clickable squares, no fictitious entries, comparison across years and per-tracker palettes.
6. Timeline, calendar, search, life chapters, on-this-day memories, monthly reflections and future letters. Descriptive insights and optional explicitly initiated on-device AI; no external AI upload.

## Visual language
Warm paper, sage and forest green, muted earthy tones, elegant serif headings, readable body text, restful natural photography, minimal chrome, generous but purposeful spacing. Dark mode should feel like an evening journal, not a generic inverted theme. No filler UI text or unnecessary widgets. Keep motions subtle and honor reduced-motion settings.

## Development
`server.py` is the Python WSGI server; `public/store.js` owns crypto, offline storage and sync; `public/trackers.js` defines questions; `public/insights.js` handles local descriptive statistics; `public/app.js` coordinates views; `public/styles.css` is the shared theme. Keep these boundaries clear. Update the README and test both desktop and mobile flows after UI changes. Use synthetic data for screenshots; never expose real journals. Run Python integration tests and browser smoke tests before pushes. Explain any security or deployment limits honestly.
