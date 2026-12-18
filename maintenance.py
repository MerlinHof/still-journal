"""Online encrypted SQLite snapshots and offline restore for Still.

No decryption key is required. Restore always creates a *new* database.
"""
import argparse
from datetime import datetime, timezone
import os
from pathlib import Path
import sqlite3
import tempfile
import uuid


def connect_readonly(path):
    return sqlite3.connect(Path(path).resolve().as_uri() + "?mode=ro", uri=True, timeout=30)


def verify(path):
    with connect_readonly(path) as db:
        if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise RuntimeError("SQLite integrity check failed")
        if db.execute("PRAGMA foreign_key_check").fetchone():
            raise RuntimeError("SQLite foreign key check failed")
        found = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if not {"users", "records", "sessions", "attempts"} <= found:
            raise RuntimeError("Not a Still database")
        return {"accounts": db.execute("SELECT count(*) FROM users").fetchone()[0],
                "records": db.execute("SELECT count(*) FROM records").fetchone()[0],
                "versions": db.execute("SELECT count(*) FROM record_versions").fetchone()[0]
                if "record_versions" in found else 0}


def sync_directory(path):
    if os.name == "posix":
        fd = os.open(path, os.O_RDONLY)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)


def copy_database(source, destination, restore=False):
    """Stage a consistent snapshot, verify, then publish without overwriting."""
    destination = Path(destination)
    descriptor, name = tempfile.mkstemp(prefix=".still-stage-", dir=destination.parent)
    os.close(descriptor)
    stage = Path(name)
    try:
        src = connect_readonly(source)
        try:
            dst = sqlite3.connect(stage, timeout=30)
            try:
                # Single SQLite read snapshot, including committed WAL pages.
                src.backup(dst)
                dst.execute("PRAGMA journal_mode=DELETE")
                if restore:
                    # Do not revive authentication sessions from a backup.
                    dst.execute("DELETE FROM sessions")
                    dst.execute("DELETE FROM attempts")
                    dst.commit()
            finally:
                dst.close()
        finally:
            src.close()
        counts = verify(stage)
        with stage.open("rb") as file:
            os.fsync(file.fileno())
        # Atomic publication; an existing destination is never overwritten.
        os.link(stage, destination)
        sync_directory(destination.parent)
        return counts
    finally:
        stage.unlink(missing_ok=True)


def snapshot(source, backup_dir, keep=28):
    backup_dir = Path(backup_dir)
    backup_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S.%fZ")
    destination = backup_dir / f"still-{stamp}-{uuid.uuid4().hex[:8]}.sqlite"
    copy_database(source, destination)
    # Rotate only automated snapshots, and only after a new verified snapshot.
    # Do not apply a retention policy to manually exported backups.
    if keep is not None:
        files = sorted(backup_dir.glob("still-????????T??????.??????Z-????????.sqlite"), reverse=True)
        for file in files[max(2, keep):]:
            if file != destination:
                file.unlink(missing_ok=True)
        sync_directory(backup_dir)
    return destination


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    backup = sub.add_parser("backup")
    backup.add_argument("database", type=Path)
    backup.add_argument("directory", type=Path)
    check = sub.add_parser("verify")
    check.add_argument("snapshot", type=Path)
    restore = sub.add_parser("restore")
    restore.add_argument("snapshot", type=Path)
    restore.add_argument("new_database", type=Path)
    args = parser.parse_args()
    if args.command == "backup":
        print(snapshot(args.database, args.directory, keep=None))
    elif args.command == "verify":
        print(verify(args.snapshot))
    else:
        new = args.new_database
        if any(Path(str(new) + suffix).exists() for suffix in ("", "-wal", "-shm", "-journal")):
            parser.error("Restore target must be a new database path.")
        new.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        print(copy_database(args.snapshot, new, restore=True))


if __name__ == "__main__":
    main()

