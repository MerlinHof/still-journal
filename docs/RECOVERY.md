# Recovery runbook

Still stores journal records and past revisions as opaque ciphertext. You still need the same account email and journal password to decrypt them. **No system can promise zero data loss.** Export a password-encrypted backup and keep a copy somewhere separate from the server. Keep the password in a trusted password manager.

## Server protection

Writes check the current revision in a durable SQLite transaction. A conflict does not replace the record. Still does not keep per-page edit history; existing legacy encrypted history is left untouched by upgrades. The service never uploads a plaintext journal.

The standalone launcher takes an online, WAL-consistent SQLite backup on startup and every six hours, retaining the newest 28 verified automatic snapshots. Store DATA_DIR outside the code/release directory. Set STILL_BACKUP_DIR to a private, persistent path, preferably on another disk. Copy verified snapshots to a separately controlled, encrypted off-site backup; local snapshots do not protect you from server/disk loss. Monitor free space. A failed automatic backup is logged; it never prunes the previous copies. Do not copy the live database file by itself.

For a managed WSGI server (or an extra manual protected copy), use its scheduler to run:

    python maintenance.py backup /path/still.sqlite /private/backup-folder
    python maintenance.py verify /private/backup-folder/still-...sqlite

Manual backups do not auto-expire. Confirm counts against expectations and do periodic recovery drills.

## Recovery drill

Restore to a **new** database in an empty folder. Restore removes old sessions and requires users to sign back in; it does not change account IDs, encryption or records.

    python maintenance.py restore /private/backup-folder/still-...sqlite /new-data-dir/still.sqlite

Start a separate instance pointed at the recovered DATA_DIR, log in with the original credentials, and check a known entry. For a real incident, stop the original service only after this check; keep its original volume intact, then point the service at the verified recovered directory. Any edits newer than the backup need to be recovered from surviving encrypted local copies or exports.

## Browser protection

Still keeps the encrypted local copy on sign-out. Only one tab can write a given account's local journal at a time; reopen it in the first tab or lock that tab before opening another. Stay open until the status confirms the draft is saved. Browser storage can still be cleared or evicted. The app preserves a local copy it cannot decrypt or whose server account ID no longer matches, instead of overwriting it. If the server has an older or missing copy, Still keeps your newer local copy and asks you to resolve the conflict. Choosing the other device’s copy preserves the losing local draft in encrypted recovery records, and those records sync and export alongside the rest of the journal.

Server snapshots contain only edits that reached the server, not transient browser drafts. Export an encrypted backup especially before changing browser/device or clearing site data.

