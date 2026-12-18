"""API integration and independent verification of the E2EE protocol."""
import base64
import hashlib
import hmac
import io
import json
import os
import re
import sqlite3
import tempfile
import unittest
from pathlib import Path
from wsgiref.util import setup_testing_defaults
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.exceptions import InvalidTag

TEMP=tempfile.TemporaryDirectory()
os.environ["DATA_DIR"]=TEMP.name
os.environ["PUBLIC_ORIGIN"]="http://localhost:3000"
import server
import maintenance

def client_keys(email,password):
    master=hashlib.pbkdf2_hmac("sha256",password.encode(),("still-e2ee-v1:"+email).encode(),600000,32)
    return {label: HKDF(algorithm=hashes.SHA256(),length=32,salt=b"still-hkdf-v1",info=label.encode()).derive(master)
            for label in ["server-auth","journal-record","record-index"]}

def seal(email,keys,record,data,revision):
    rid=hmac.new(keys["record-index"],("still-record-v1:"+record).encode(),hashlib.sha256).hexdigest()
    iv=os.urandom(12)
    cipher=AESGCM(keys["journal-record"]).encrypt(iv,json.dumps({"id":record,"data":data}).encode(),f"still-record-v1:{email}:{rid}:{revision+1}".encode())
    return {"id":rid,"revision":revision,"envelope":{"iv":base64.b64encode(iv).decode(),"cipher":base64.b64encode(cipher).decode()}}

def unseal(email,keys,stored):
    e=stored["envelope"]
    raw=AESGCM(keys["journal-record"]).decrypt(base64.b64decode(e["iv"]),base64.b64decode(e["cipher"]),f"still-record-v1:{email}:{stored['id']}:{stored['revision']}".encode())
    return json.loads(raw)

def request(path,method="GET",data=None,cookie=None,origin="http://localhost:3000"):
    env={}
    setup_testing_defaults(env)
    payload=json.dumps(data).encode() if data is not None else b""
    env.update(PATH_INFO="/api/"+path,REQUEST_METHOD=method,CONTENT_TYPE="application/json",CONTENT_LENGTH=str(len(payload)),HTTP_ORIGIN=origin,HTTP_HOST="localhost:3000")
    env["wsgi.input"]=io.BytesIO(payload)
    if cookie:env["HTTP_COOKIE"]=cookie
    result={}
    def start(status,headers):
        result["status"]=int(status.split()[0])
        result["headers"]=dict(headers)
    result["data"]=json.loads(b"".join(server.application(env,start)))
    result["cookie"]=result["headers"].get("Set-Cookie","").split(";")[0]
    return result

class StillTest(unittest.TestCase):
    def test_offline_shell_serves_every_import(self):
        worker = (server.PUBLIC / "sw.js").read_text()
        assets = set(re.findall(r"['\"](/[^'\"]*)['\"]", worker.split("self.addEventListener", 1)[0]))
        self.assertTrue({"/", "/index.html", "/app.js", "/styles.css"} <= assets)
        for path in sorted(assets):
            with self.subTest(path=path):
                env = {}
                setup_testing_defaults(env)
                env["PATH_INFO"] = path
                response = {}
                def start(status, headers):
                    response.update(status=status, headers=dict(headers))
                content = b"".join(server.application(env, start))
                self.assertEqual(response["status"], "200 OK")
                self.assertTrue(content)
                if path.endswith(".js"):
                    self.assertIn("javascript", response["headers"]["Content-Type"])
                    imports = re.findall(r"""from\s+['"]\./([^'"]+)['"]""", content.decode())
                    self.assertTrue({"/" + name for name in imports} <= assets)
                if path == "/":
                    self.assertTrue(set(re.findall(r'(?:src|href)="(/[^"]+)"', content.decode())) <= assets)

    def test_account_isolation_encryption_conflict_logout(self):
        email="first@example.test"
        password="a very long private test password"
        keys=client_keys(email,password)
        auth=keys["server-auth"].hex()
        other_email="other@example.test"
        other_keys=client_keys(other_email,"different long test password")
        first=request("register","POST",{"email":email,"auth":auth})
        self.assertEqual(first["status"],200)
        self.assertIn("HttpOnly",first["headers"]["Set-Cookie"])
        other=request("register","POST",{"email":other_email,"auth":other_keys["server-auth"].hex()})
        self.assertEqual(other["status"],200)
        self.assertEqual(request("records")["status"],401)
        self.assertEqual(request("login","POST",{"email":email,"auth":"00"*32})["status"],401)
        raw={"text":"PRIVATE_TEST_SENTENCE_991","answers":{"cry":"No"}}
        encrypted=seal(email,keys,"entry:2026-12-18",raw,0)
        first_write=request("records","PUT",encrypted,first["cookie"])
        self.assertEqual(first_write["data"]["revision"],1)
        self.assertEqual(request("records","GET",cookie=other["cookie"])["data"],[])
        manifest=request("records/manifest","GET",cookie=first["cookie"])["data"]
        self.assertEqual(manifest,[{"id":encrypted["id"],"revision":1}])
        self.assertEqual(request("records/"+encrypted["id"],"GET",cookie=other["cookie"])["status"],404)
        self.assertEqual(request("records/"+encrypted["id"],"GET",cookie=first["cookie"])["data"]["envelope"],encrypted["envelope"])
        second_device=request("login","POST",{"email":email,"auth":auth})
        rows=request("records","GET",cookie=second_device["cookie"])["data"]
        self.assertEqual(unseal(email,keys,rows[0])["data"],raw)
        with self.assertRaises(InvalidTag):
            unseal(email,other_keys,rows[0])
        # Neither the raw data nor the date/record identifier appears in server responses.
        self.assertNotIn(raw["text"],json.dumps(rows))
        self.assertNotIn("2026-12-18",json.dumps(rows))
        with sqlite3.connect(server.DB) as db:
            dump="".join(db.iterdump())
        self.assertNotIn(raw["text"],dump)
        self.assertNotIn(password,dump)
        self.assertNotIn(keys["journal-record"].hex(),dump)
        self.assertNotIn(auth,dump)
        self.assertEqual(request("records","PUT",encrypted,second_device["cookie"])["status"],409)
        updated=seal(email,keys,"entry:2026-12-18",{"text":"new"},1)
        self.assertEqual(request("records","PUT",updated,first["cookie"],"https://evil.example")["status"],403)
        self.assertEqual(request("records","PUT",updated,second_device["cookie"])["data"]["revision"],2)
        base="records/"+encrypted["id"]+"/versions"
        history=request(base,"GET",cookie=first["cookie"])["data"]
        self.assertEqual([x["revision"] for x in history["versions"]],[1])
        self.assertIsNone(history["nextBefore"])
        self.assertEqual(request(base+"/1","GET",cookie=other["cookie"])["status"],404)
        self.assertEqual(request(base,"GET",cookie=other["cookie"])["data"]["versions"],[])
        self.assertEqual(unseal(email,keys,request(base+"/1","GET",cookie=first["cookie"])["data"])["data"],raw)
        self.assertEqual(request("logout","POST",{},first["cookie"])["status"],200)
        self.assertEqual(request("records","GET",cookie=first["cookie"])["status"],401)

    def test_backup_copies_committed_wal_and_never_overwrites_restore(self):
        with tempfile.TemporaryDirectory() as work:
            folder=Path(work)
            auth="12"*32
            account=request("register","POST",{"email":"restore@example.test","auth":auth})
            self.assertEqual(account["status"],200)
            enc={"id":"13"*32,"revision":0,"envelope":{"iv":base64.b64encode(b"1"*12).decode(),"cipher":base64.b64encode(b"1"*16).decode()}}
            with sqlite3.connect(server.DB) as held:
                held.execute("BEGIN")
                held.execute("SELECT id FROM users").fetchall()
                self.assertEqual(request("records","PUT",enc,account["cookie"])["status"],200)
                backup=maintenance.snapshot(server.DB,folder/"backups")
                restored=folder/"still.sqlite"
                counts=maintenance.copy_database(backup,restored,restore=True)
            self.assertEqual(maintenance.verify(restored),counts)
            with sqlite3.connect(restored) as db:
                self.assertEqual(db.execute("SELECT count(*) FROM sessions").fetchone()[0],0)
                self.assertEqual(db.execute("SELECT revision FROM records WHERE id=?",(enc["id"],)).fetchone()[0],1)
            with self.assertRaises(FileExistsError):
                maintenance.copy_database(backup,restored,restore=True)
            corrupt=folder/"bad.sqlite"
            corrupt.write_bytes(b"not sqlite")
            failed=folder/"failed.sqlite"
            with self.assertRaises(sqlite3.DatabaseError):
                maintenance.copy_database(corrupt,failed)
            self.assertFalse(failed.exists())

if __name__=="__main__":
    unittest.main()

