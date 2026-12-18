import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash,createCipheriv,createDecipheriv} from 'node:crypto';
import {promisify} from 'node:util';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url)), dir=process.env.DATA_DIR||join(root,'data');
mkdirSync(dir,{recursive:true,mode:0o700});
const keyPath=join(dir,'journal.key');
if(!existsSync(keyPath)) {try{writeFileSync(keyPath,randomBytes(32),{mode:0o600,flag:'wx'})}catch(e){if(e.code!=='EEXIST')throw e}}
const key=readFileSync(keyPath);
if(key.length!==32)throw Error('Invalid encryption key');
const db=new DatabaseSync(join(dir,'still.sqlite'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS records(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL, revision INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(user_id,id));`);
const derive=promisify(scrypt), hash=v=>createHash('sha256').update(v).digest('hex');
const secure=process.env.NODE_ENV==='production', origin=process.env.PUBLIC_ORIGIN;
if(secure && (!origin||!origin.startsWith('https://'))) throw Error('Production requires HTTPS PUBLIC_ORIGIN');
const encrypt=(data,aad)=>{const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);c.setAAD(Buffer.from(aad));return Buffer.concat([iv,c.update(JSON.stringify(data),'utf8'),c.final(),c.getAuthTag()]).toString('base64')};
const decrypt=(value,aad)=>{const b=Buffer.from(value,'base64'),c=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));c.setAAD(Buffer.from(aad));c.setAuthTag(b.subarray(-16));return JSON.parse(Buffer.concat([c.update(b.subarray(12,-16)),c.final()]).toString())};
const tokenOf=req=>(req.headers.cookie||'').match(/(?:^|; )still_session=([a-f0-9]{64})(?:;|$)/)?.[1];
function account(req){const token=tokenOf(req);return token&&db.prepare('SELECT users.id,email FROM sessions JOIN users ON users.id=sessions.user_id WHERE token=? AND expires>?').get(hash(token),Date.now())}
function session(res,id){const t=randomBytes(32).toString('hex');db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(t),id,Date.now()+30*86400000);res.setHeader('Set-Cookie',`still_session=${t}; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000${secure?'; Secure':''}`)}
const reply=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
async function body(req){if(!(req.headers['content-type']||'').startsWith('application/json'))throw Object.assign(Error('Expected JSON'),{status:415});let size=0,parts=[];for await(const chunk of req){size+=chunk.length;if(size>8*1024*1024)throw Object.assign(Error('Request too large'),{status:413});parts.push(chunk)}try{return JSON.parse(Buffer.concat(parts))}catch{throw Object.assign(Error('Invalid JSON'),{status:400})}}
const limits=new Map();
function rate(req,email){const now=Date.now();for(const [k,v] of limits)if(v.until<now)limits.delete(k);for(const k of ['ip:'+req.socket.remoteAddress,'email:'+email]){const v=limits.get(k)||{n:0,until:now+600000};v.n++;limits.set(k,v);if(v.n>(k.startsWith('ip:')?100:12))return false}return true}
const files={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/store.js':'store.js','/trackers.js':'trackers.js','/styles.css':'styles.css','/manifest.webmanifest':'manifest.webmanifest','/sw.js':'sw.js','/icon.png':'icon.png','/icon-512.png':'icon-512.png','/cover.jpg':'cover.jpg'};
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',webmanifest:'application/manifest+json',png:'image/png',jpg:'image/jpeg'};
const server=http.createServer(async(req,res)=>{
res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");if(secure)res.setHeader('Strict-Transport-Security','max-age=31536000');
try{
const path=new URL(req.url,'http://localhost').pathname;
if(!path.startsWith('/api/')){if(!['GET','HEAD'].includes(req.method)||!files[path])return reply(res,404,{error:'Not found'});const b=readFileSync(join(root,'public',files[path]));res.writeHead(200,{'Content-Type':mime[files[path].split('.').pop()],'Cache-Control':'no-cache'});return res.end(req.method==='HEAD'?undefined:b)}
if(!['GET','POST','PUT','DELETE'].includes(req.method))return reply(res,405,{error:'Method not allowed'});
if(req.method!=='GET'&&(req.headers.origin!==(origin||'http://'+req.headers.host)))return reply(res,403,{error:'Invalid origin'});
if(req.method==='POST'&&['/api/register','/api/login'].includes(path)){
 const b=await body(req),email=String(b.email||'').trim().toLowerCase(),password=b.password;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||typeof password!=='string'||password.length<12||password.length>256)return reply(res,400,{error:'Enter a valid email and a password of 12–256 characters.'});
 if(!rate(req,email))return reply(res,429,{error:'Too many attempts. Try again in ten minutes.'});
 let user=db.prepare('SELECT * FROM users WHERE email=?').get(email);
 if(path==='/api/register'){
 if(process.env.DISABLE_REGISTRATION==='1')return reply(res,403,{error:'Registration is closed.'});
 if(user)return reply(res,409,{error:'An account already exists. Sign in instead.'});
 const salt=randomBytes(16).toString('hex'),derived=await derive(password,salt,64);
 user={id:randomUUID(),email};try{db.prepare('INSERT INTO users VALUES(?,?,?,?)').run(user.id,email,salt,derived.toString('hex'))}catch{return reply(res,409,{error:'Account already exists.'})}
 }else{const derived=await derive(password,user?.salt||'dummy-fixed-salt',64);if(!user||!timingSafeEqual(derived,Buffer.from(user.hash,'hex')))return reply(res,401,{error:'Incorrect email or password.'})}
 session(res,user.id);return reply(res,200,{id:user.id,email:user.email});
}
const user=account(req);if(!user)return reply(res,401,{error:'Sign in to continue.'});
if(path==='/api/me'&&req.method==='GET')return reply(res,200,user);
if(path==='/api/logout'&&req.method==='POST'){db.prepare('DELETE FROM sessions WHERE token=?').run(hash(tokenOf(req)));res.setHeader('Set-Cookie','still_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'+(secure?'; Secure':''));return reply(res,200,{ok:true})}
if(path==='/api/records'&&req.method==='GET'){const rows=db.prepare('SELECT id,revision,payload FROM records WHERE user_id=?').all(user.id);return reply(res,200,rows.map(r=>({id:r.id,revision:r.revision,data:decrypt(r.payload,user.id+':'+r.id+':'+r.revision)})))}
if(path==='/api/records'&&req.method==='PUT'){
 const b=await body(req);if(typeof b.id!=='string'||! /^(entry:\d{4}-\d{2}-\d{2}|settings|chapter:[a-zA-Z0-9-]+|letter:[a-zA-Z0-9-]+)$/.test(b.id)||!Number.isSafeInteger(b.revision)||b.revision<0||!b.data||typeof b.data!=='object'||Array.isArray(b.data))return reply(res,400,{error:'Invalid record'});
 const row=db.prepare('SELECT revision,payload FROM records WHERE user_id=? AND id=?').get(user.id,b.id),rev=row?.revision||0;
 if(rev!==b.revision)return reply(res,409,{error:'This record changed on another device.',revision:rev,data:row?decrypt(row.payload,user.id+':'+b.id+':'+rev):null});
 const next=rev+1;db.prepare('INSERT INTO records VALUES(?,?,?,?) ON CONFLICT(user_id,id) DO UPDATE SET revision=excluded.revision,payload=excluded.payload').run(user.id,b.id,next,encrypt(b.data,user.id+':'+b.id+':'+next));return reply(res,200,{revision:next});
}
return reply(res,404,{error:'Not found'});
}catch(e){console.error('Request error:',e.code||e.status||e.name);if(!res.headersSent)reply(res,e.status||500,{error:e.status?e.message:'Something went wrong. Your local draft is kept.'});else res.end()}
});
server.listen(Number(process.env.PORT)||3000,process.env.HOST||'0.0.0.0',()=>console.log('Still is listening on port '+server.address().port));
