"""Still's WSGI server. Journal contents are encrypted before they reach this process."""
import base64
import atexit
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import ssl
from socketserver import ThreadingMixIn
import time
import threading
import uuid
from contextlib import contextmanager
from pathlib import Path
from wsgiref.simple_server import make_server, WSGIServer, WSGIRequestHandler

ROOT = Path(__file__).resolve().parent
PUBLIC = (ROOT / os.environ.get("STILL_PUBLIC_DIR", "public")).resolve()
DATA = (ROOT / os.environ.get("DATA_DIR", "data")).resolve()
DATA.mkdir(parents=True, exist_ok=True, mode=0o700)
DB = DATA / "still.sqlite"
BACKUP_DIR = (ROOT / os.environ.get("STILL_BACKUP_DIR", str(DATA / "backups"))).resolve()
PRODUCTION = os.environ.get("STILL_ENV") == "production"
ORIGIN = os.environ.get("PUBLIC_ORIGIN")
if PRODUCTION and (not ORIGIN or not ORIGIN.startswith("https://")):
    raise RuntimeError("Production requires an HTTPS PUBLIC_ORIGIN")
MAX_BODY = 9 * 1024 * 1024
COOKIE = "still_session_v2"
CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; "
       "object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
FILES = {"/": "index.html", **{"/" + name: name for name in [
    "index.html", "app.js", "store.js", "trackers.js", "insights.js", "styles.css",
    "insight-charts.js", "insight-charts.css", "carpet.js", "carpet.css", "select-ui.js", "journal-art.js", "i18n.js", "tracker-language.js",
    "components.js", "motion.js", "home.js", "ritual.js", "check-in.js", "reflection.js", "cover.css",
    "manifest.webmanifest", "sw.js", "icon.png", "icon-512.png", "cover.jpg"
]}}
STATUS = {200:"OK",400:"Bad Request",401:"Unauthorized",403:"Forbidden",404:"Not Found",
          405:"Method Not Allowed",409:"Conflict",413:"Payload Too Large",
          415:"Unsupported Media Type",429:"Too Many Requests",500:"Internal Server Error"}

@contextmanager
def database():
    connection=sqlite3.connect(DB, timeout=15, isolation_level=None)
    connection.row_factory=sqlite3.Row
    connection.execute("PRAGMA foreign_keys=ON")
    connection.execute("PRAGMA synchronous=FULL")
    try:
        yield connection
    finally:
        connection.close()

with database() as db:
    db.executescript("""
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, verifier TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS records(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL, revision INTEGER NOT NULL, envelope TEXT NOT NULL, PRIMARY KEY(user_id,id));
    CREATE TABLE IF NOT EXISTS record_versions(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL, revision INTEGER NOT NULL, envelope TEXT NOT NULL, archived_at INTEGER NOT NULL, PRIMARY KEY(user_id,id,revision));
    CREATE TABLE IF NOT EXISTS attempts(key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
    """)

def sha(value):
    return hashlib.sha256(value.encode()).hexdigest()

def verifier(secret, salt):
    return hashlib.scrypt(secret.encode(), salt=bytes.fromhex(salt), n=2**15, r=8, p=1, maxmem=64*1024*1024).hex()

def cookie_token(env):
    match=re.search(rf"(?:^|;\s*){COOKIE}=([0-9a-f]{{64}})(?:;|$)",env.get("HTTP_COOKIE",""))
    return match.group(1) if match else None

def cookie(value, age):
    return (f"{COOKIE}={value}; Path=/; HttpOnly; SameSite=Strict; Max-Age={age}"
            + ("; Secure" if PRODUCTION else ""))

def create_session(db, user_id):
    token=secrets.token_hex(32)
    now=int(time.time())
    db.execute("DELETE FROM sessions WHERE expires<?",(now,))
    db.execute("INSERT INTO sessions VALUES(?,?,?)",(sha(token),user_id,now+30*86400))
    return cookie(token,30*86400)

def account(db, env):
    token=cookie_token(env)
    if not token:
        return None
    return db.execute("SELECT users.id,email FROM sessions JOIN users ON users.id=sessions.user_id WHERE token=? AND expires>?",(sha(token),int(time.time()))).fetchone()

def allowed_attempt(db, env, email):
    now=int(time.time())
    db.execute("BEGIN IMMEDIATE")
    try:
        db.execute("DELETE FROM attempts WHERE expires<?",(now,))
        allowed=True
        for key, limit in [("ip:"+env.get("REMOTE_ADDR","unknown"),100),("email:"+email,12)]:
            db.execute("INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1",(key,now+600))
            if db.execute("SELECT count FROM attempts WHERE key=?",(key,)).fetchone()[0]>limit:
                allowed=False
        db.execute("COMMIT")
        return allowed
    except Exception:
        db.execute("ROLLBACK")
        raise

class RequestError(Exception):
    def __init__(self,status,message):
        self.status=status
        self.message=message

def body(env):
    if not env.get("CONTENT_TYPE","").startswith("application/json"):
        raise RequestError(415,"Expected JSON.")
    try:
        length=int(env.get("CONTENT_LENGTH") or "0")
    except ValueError:
        raise RequestError(400,"Invalid request length.") from None
    if not 0<length<=MAX_BODY:
        raise RequestError(413,"Request too large or empty.")
    try:
        data=json.loads(env["wsgi.input"].read(length))
        if not isinstance(data,dict):
            raise ValueError()
        return data
    except (ValueError,UnicodeDecodeError):
        raise RequestError(400,"Invalid JSON.") from None

def response(start,status,payload,headers=()):
    if isinstance(payload,bytes):
        data=payload
        content_type="application/octet-stream"
    else:
        data=json.dumps(payload,separators=(",",":"),ensure_ascii=False).encode()
        content_type="application/json; charset=utf-8"
    start(f"{status} {STATUS[status]}",
          [("Content-Type",content_type),("Content-Length",str(len(data))),
           ("Cache-Control","no-store"),("X-Content-Type-Options","nosniff"),
           ("Referrer-Policy","no-referrer"),("X-Frame-Options","DENY"),
           ("Content-Security-Policy",CSP)]+([("Strict-Transport-Security","max-age=31536000")] if PRODUCTION else [])+list(headers))
    return [data]

def json_error(start,status,error):
    return response(start,status,{"error":error})

def envelope_valid(value):
    if not isinstance(value,dict) or set(value)!={"iv","cipher"}:
        return False
    try:
        if not isinstance(value["iv"],str) or not isinstance(value["cipher"],str):
            return False
        iv=base64.b64decode(value["iv"],validate=True)
        cipher=base64.b64decode(value["cipher"],validate=True)
        return len(iv)==12 and 16<=len(cipher)<=6*1024*1024
    except (ValueError,TypeError):
        return False

def application(env,start):
    try:
        return dispatch(env,start)
    except RequestError as error:
        return json_error(start,error.status,error.message)
    except Exception as error:
        # Never log request bodies, secrets, or journal data.
        print("Still request error:",type(error).__name__,flush=True)
        return json_error(start,500,"Something went wrong. Your local draft is kept.")

def dispatch(env,start):
    path=env.get("PATH_INFO","/")
    method=env.get("REQUEST_METHOD","GET")
    if not path.startswith("/api/"):
        if method not in ("GET","HEAD") or path not in FILES:
            return json_error(start,404,"Not found.")
        filename=PUBLIC/FILES[path]
        content=filename.read_bytes()
        content_type=mimetypes.guess_type(filename)[0] or "application/octet-stream"
        if filename.suffix==".js": content_type="text/javascript; charset=utf-8"
        if filename.suffix==".webmanifest": content_type="application/manifest+json"
        start("200 OK",[("Content-Type",content_type),("Content-Length",str(len(content))),
          ("Cache-Control","no-cache"),("X-Content-Type-Options","nosniff"),
          ("Referrer-Policy","no-referrer"),("X-Frame-Options","DENY"),("Content-Security-Policy",CSP)]
          +([("Strict-Transport-Security","max-age=31536000")] if PRODUCTION else []))
        return [content] if method=="GET" else [b""]
    if method not in ("GET","POST","PUT","DELETE"):
        return json_error(start,405,"Method not allowed.")
    expected=ORIGIN or env.get("wsgi.url_scheme","http")+"://"+env.get("HTTP_HOST","")
    if method!="GET" and env.get("HTTP_ORIGIN")!=expected:
        return json_error(start,403,"Invalid origin.")
    with database() as db:
        if method=="POST" and path in ("/api/register","/api/login"):
            data=body(env)
            email=data.get("email","")
            auth=data.get("auth","")
            if not isinstance(email,str) or not isinstance(auth,str):
                return json_error(start,400,"Invalid credentials.")
            email=email.strip().lower()
            if len(email)>254 or not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+",email) or not re.fullmatch(r"[a-f0-9]{64}",auth):
                return json_error(start,400,"Invalid email or authentication proof.")
            if not allowed_attempt(db,env,email):
                return json_error(start,429,"Too many attempts. Try again in ten minutes.")
            user=db.execute("SELECT * FROM users WHERE email=?",(email,)).fetchone()
            if path=="/api/register":
                if os.environ.get("DISABLE_REGISTRATION")=="1":
                    return json_error(start,403,"Registration is closed.")
                if user:
                    return json_error(start,409,"An account already exists. Sign in instead.")
                salt=secrets.token_hex(16)
                uid=str(uuid.uuid4())
                try:
                    db.execute("INSERT INTO users VALUES(?,?,?,?)",(uid,email,salt,verifier(auth,salt)))
                except sqlite3.IntegrityError:
                    return json_error(start,409,"Account already exists.")
            else:
                computed=verifier(auth,user["salt"] if user else "00"*16)
                if not user or not hmac.compare_digest(computed,user["verifier"]):
                    return json_error(start,401,"Incorrect email or password.")
                uid=user["id"]
            return response(start,200,{"id":uid,"email":email},[("Set-Cookie",create_session(db,uid))])
        user=account(db,env)
        if not user:
            return json_error(start,401,"Sign in to continue.")
        uid=user["id"]
        expected_account=env.get("HTTP_X_STILL_ACCOUNT")
        if expected_account and expected_account!=uid:
            return json_error(start,401,"Account changed. Unlock the correct journal.")
        if path=="/api/me" and method=="GET":
            return response(start,200,dict(user))
        if path=="/api/logout" and method=="POST":
            db.execute("DELETE FROM sessions WHERE token=?",(sha(cookie_token(env)),))
            return response(start,200,{"ok":True},[("Set-Cookie",cookie("",0))])
        if path=="/api/records/manifest" and method=="GET":
            rows=db.execute("SELECT id,revision FROM records WHERE user_id=?",(uid,)).fetchall()
            return response(start,200,[dict(r) for r in rows])
        history=re.fullmatch(r"/api/records/([a-f0-9]{64})/versions(?:/([1-9][0-9]{0,15}))?",path)
        if history and method=="GET":
            rid,revision=history.groups()
            if revision:
                row=db.execute("SELECT id,revision,envelope FROM record_versions WHERE user_id=? AND id=? AND revision=?",(uid,rid,int(revision))).fetchone()
                if not row:
                    return json_error(start,404,"Version not found.")
                return response(start,200,{"id":row["id"],"revision":row["revision"],"envelope":json.loads(row["envelope"])})
            before=env.get("QUERY_STRING","")
            boundary=re.fullmatch(r"before=([1-9][0-9]{0,15})",before)
            if before and not boundary:
                return json_error(start,400,"Invalid version cursor.")
            rows=db.execute("SELECT revision,archived_at FROM record_versions WHERE user_id=? AND id=? AND revision<? ORDER BY revision DESC LIMIT 101",(uid,rid,int(boundary[1]) if boundary else 2**53)).fetchall()
            return response(start,200,{"versions":[dict(row) for row in rows[:100]],
              "nextBefore":rows[99]["revision"] if len(rows)>100 else None})
        if path.startswith("/api/records/") and method=="GET":
            rid=path.rsplit("/",1)[-1]
            if not re.fullmatch("[a-f0-9]{64}",rid):
                return json_error(start,404,"Not found.")
            row=db.execute("SELECT id,revision,envelope FROM records WHERE user_id=? AND id=?",(uid,rid)).fetchone()
            if not row:
                return json_error(start,404,"Not found.")
            return response(start,200,{"id":row["id"],"revision":row["revision"],"envelope":json.loads(row["envelope"])})
        if path=="/api/records" and method=="GET":
            rows=db.execute("SELECT id,revision,envelope FROM records WHERE user_id=?",(uid,)).fetchall()
            return response(start,200,[{"id":r["id"],"revision":r["revision"],"envelope":json.loads(r["envelope"])} for r in rows])
        if path=="/api/records" and method=="PUT":
            data=body(env)
            rid=data.get("id")
            revision=data.get("revision")
            envelope=data.get("envelope")
            if not isinstance(rid,str) or not re.fullmatch("[a-f0-9]{64}",rid) or type(revision) is not int or not 0<=revision<2**53-1 or not envelope_valid(envelope):
                return json_error(start,400,"Invalid encrypted record.")
            db.execute("BEGIN IMMEDIATE")
            try:
                row=db.execute("SELECT revision,envelope FROM records WHERE user_id=? AND id=?",(uid,rid)).fetchone()
                rev=row["revision"] if row else 0
                if rev!=revision:
                    db.execute("ROLLBACK")
                    return response(start,409,{"error":"This record changed on another device.","id":rid,"revision":rev,"envelope":json.loads(row["envelope"]) if row else None})
                if row:
                    db.execute("INSERT INTO record_versions VALUES(?,?,?,?,?)",(uid,rid,rev,row["envelope"],int(time.time())))
                next_rev=rev+1
                db.execute("INSERT INTO records VALUES(?,?,?,?) ON CONFLICT(user_id,id) DO UPDATE SET revision=excluded.revision,envelope=excluded.envelope",(uid,rid,next_rev,json.dumps(envelope,separators=(",",":"))))
                db.execute("COMMIT")
            except Exception:
                db.execute("ROLLBACK")
                raise
            return response(start,200,{"revision":next_rev})
        return json_error(start,404,"Not found.")

class ThreadedWSGIServer(ThreadingMixIn, WSGIServer):
    daemon_threads=True

class QuietHandler(WSGIRequestHandler):
    def get_environ(self):
        env=super().get_environ()
        if isinstance(self.connection,ssl.SSLSocket):env["HTTPS"]="on"
        return env

    def log_message(self, format, *args):
        # Opaque record IDs and authentication events need not be logged.
        pass

if __name__=="__main__":
    port=int(os.environ.get("PORT",os.environ.get("SERVER_PORT","3000")))
    host=os.environ.get("HOST","127.0.0.1")
    cert,key=os.environ.get("TLS_CERT"),os.environ.get("TLS_KEY")
    if bool(cert)!=bool(key):
        raise RuntimeError("Set both TLS_CERT and TLS_KEY or neither.")
    # The standalone launcher backs up independently of requests. A WSGI-managed
    # installation can run maintenance.py backup from its own scheduler.
    from maintenance import snapshot
    if os.environ.get("STILL_BACKUPS","1")!="0":
        # Fail before listening if persistence/backup is misconfigured.
        snapshot(DB,BACKUP_DIR)
        stop=threading.Event()
        atexit.register(stop.set)
        def backup_loop():
            while not stop.wait(6*3600):
                try:
                    snapshot(DB,BACKUP_DIR)
                except (OSError,sqlite3.Error,RuntimeError) as error:
                    print("Still backup failed:",type(error).__name__,flush=True)
        threading.Thread(target=backup_loop,daemon=True,name="still-backup").start()
    with make_server(host,port,application,server_class=ThreadedWSGIServer,handler_class=QuietHandler) as server:
        if cert:
            context=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            context.minimum_version=ssl.TLSVersion.TLSv1_2
            context.load_cert_chain(cert,key)
            server.socket=context.wrap_socket(server.socket,server_side=True)
        print(f"Still is listening on port {port}",flush=True)
        server.serve_forever()

