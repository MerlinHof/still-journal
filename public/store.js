import { forgetTrackers, trackerDeletionPrefix } from './trackers.js';
/* Password-derived end-to-end cryptography. No raw password or journal key is
   sent to the server. Separate HKDF domains isolate authentication, local cache,
   record encryption and opaque record identifiers. */
const unlockKey='still-release2-unlock';
const enc=new TextEncoder(),dec=new TextDecoder();
const bytes=b=>Array.from(new Uint8Array(b));
const hex=b=>bytes(b).map(x=>x.toString(16).padStart(2,'0')).join('');
function b64(b){const a=new Uint8Array(b);let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let dbp;
function getDb(){
 if(!dbp)dbp=new Promise((resolve,reject)=>{
  const r=indexedDB.open('still-release2',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('vaults');
  r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();dbp=null};resolve(r.result)};
  r.onerror=()=>{dbp=null;reject(r.error||Error('Cannot open device storage'))};
 });
 return dbp;
}
function writable(db){
 try{return db.transaction('vaults','readwrite',{durability:'strict'})}catch{return db.transaction('vaults','readwrite')}
}
function blank(){return Object.create(null)}
function recordMap(x){return Object.assign(blank(),x)}
function lockError(){return Error('Still is already open for this account in another tab. Lock that tab first.')}
async function holdWriter(email,wait=false){
 if(!navigator.locks?.request)throw Error('This browser cannot safely lock the local journal. Use a current Safari, Edge, or Firefox.');
 let release;
 const hold=new Promise(resolve=>{release=resolve});
 return new Promise((resolve,reject)=>{
  // Hold a single same-origin writer for this account until explicit lock,
  // sign-out or browser teardown. This prevents a second stale UI from
  // overwriting IndexedDB's only pending change index.
  navigator.locks.request('still-release2-writer:'+email,wait?{signal:AbortSignal.timeout(1200)}:{ifAvailable:true},async lock=>{
   if(!lock){reject(lockError());return}
   resolve(release);await hold;
  }).catch(reject)
 })
}
async function transaction(mode,action){const db=await getDb();return new Promise((resolve,reject)=>{const tx=mode==='readwrite'?writable(db):db.transaction('vaults',mode),r=action(tx.objectStore('vaults'));tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
const read=email=>transaction('readonly',s=>s.get(email));
async function readMany(keys){const db=await getDb();return new Promise((resolve,reject)=>{const tx=db.transaction('vaults','readonly'),store=tx.objectStore('vaults'),requests=keys.map(k=>store.get(k));tx.oncomplete=()=>resolve(requests.map(r=>r.result));tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Storage read aborted'))})}
async function writeMany(items){
 const db=await getDb();
 return new Promise((resolve,reject)=>{
  const tx=writable(db),store=tx.objectStore('vaults');
  tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);
  tx.onabort=()=>reject(tx.error||Error('Storage write aborted'));
  try{for(const [k,v] of items)store.put(v,k)}catch(error){tx.abort();reject(error)}
 })
}
async function importKeys(raw){return {device:await crypto.subtle.importKey('raw',new Uint8Array(raw.device),'AES-GCM',true,['encrypt','decrypt']),journal:await crypto.subtle.importKey('raw',new Uint8Array(raw.journal),'AES-GCM',true,['encrypt','decrypt']),index:await crypto.subtle.importKey('raw',new Uint8Array(raw.index),{name:'HMAC',hash:'SHA-256'},true,['sign'])}}
async function derive(email,password){
 if(password.length<12||password.length>256)throw Error('Use a password of 12–256 characters.');
 const source=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
 const master=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('still-e2ee-v1:'+email),iterations:600000},source,256);
 const hkdf=await crypto.subtle.importKey('raw',master,'HKDF',false,['deriveBits']);
 const sub=label=>crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:enc.encode('still-hkdf-v1'),info:enc.encode(label)},hkdf,256);
 const [auth,device,journal,index]=await Promise.all(['server-auth','device-vault','journal-record','record-index'].map(sub));
 new Uint8Array(master).fill(0);
 return {auth:hex(auth),keys:await importKeys({device:bytes(device),journal:bytes(journal),index:bytes(index)})};
}
async function encrypt(key,data,aad){const iv=crypto.getRandomValues(new Uint8Array(12));return {iv:b64(iv),cipher:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(aad)},key,enc.encode(JSON.stringify(data))))}}
async function decrypt(key,v,aad){return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(v.iv),additionalData:enc.encode(aad)},key,unb64(v.cipher))))}
export async function api(path,method='GET',data,accountId){let res;try{res=await fetch('/api/'+path,{method,headers:{...(method==='GET'?{}:{'Content-Type':'application/json'}),...(accountId?{'X-Still-Account':accountId}:{})},body:method==='GET'?undefined:JSON.stringify(data||{}),cache:'no-store',signal:AbortSignal.timeout(20000)})}catch{throw Object.assign(Error('Offline'),{offline:true})}let b;try{b=await res.json()}catch{throw Object.assign(Error('Server unavailable'),{offline:res.status>=500,status:res.status})}if(!res.ok)throw Object.assign(Error(b.error||'Request failed'),{status:res.status,body:b,offline:res.status>=500});return b}
export class Vault{
 constructor(onStatus,onUpdate){this.onStatus=onStatus;this.onUpdate=onUpdate;this.records=blank();this.pending=blank();this.conflicts=blank();this.persistChain=Promise.resolve();this.busy=false;this.closed=false;this.persisted=new Map();this.opaqueCache=new Map()}
 async opaqueId(id){if(!this.opaqueCache.has(id))this.opaqueCache.set(id,hex(await crypto.subtle.sign('HMAC',this.keys.index,enc.encode('still-record-v1:'+id))));return this.opaqueCache.get(id)}
 aad(id,rev){return 'still-record-v1:'+this.user.email+':'+id+':'+rev}
 async seal(id,data,revision){const opaque=await this.opaqueId(id);return {id:opaque,revision,envelope:await encrypt(this.keys.journal,{id,data},this.aad(opaque,revision+1))}}
 async unseal(row){const plain=await decrypt(this.keys.journal,row.envelope,this.aad(row.id,row.revision));if(typeof plain.id!=='string'||await this.opaqueId(plain.id)!==row.id||!plain.data||typeof plain.data!=='object')throw Error('Encrypted record integrity check failed');return {id:plain.id,revision:row.revision,data:plain.data}}
 async loadLocal(email){
 const v=await read(email);if(!v)return null;
 if(v.version!==2)throw Error('Unsupported device vault format');
 const meta=await decrypt(this.keys.device,v.envelope,'still-device-v2:'+email),items=await readMany(meta.index.map(x=>email+'\0'+x.opaque)),records=blank();
 for(let i=0;i<items.length;i++){const {id,opaque}=meta.index[i];if(!items[i])throw Error('Local encrypted record is missing');records[id]=await decrypt(this.keys.device,items[i],'still-cache-v2:'+email+':'+opaque);this.opaqueCache.set(id,opaque);this.persisted.set(id,{ref:records[id],revision:records[id].revision})}
 return {...meta,records}
 }
 hydrate(local){
  this.records=recordMap(local?.records);this.pending=recordMap(local?.pending);this.conflicts=recordMap(local?.conflicts);this.purgeDeletedTrackers()
 }
 async open(email,password,kind){
  email=email.trim().toLowerCase();
  this.releaseWriter=await holdWriter(email);
  try{
   const derived=await derive(email,password);this.keys=derived.keys;
   let local,localError;
   try{local=await this.loadLocal(email)}catch(error){localError=error}
   try{this.user=await api(kind,'POST',{email,auth:derived.auth});this.online=true}catch(e){
    if(!e.offline||kind!=='login'||!local)throw e;this.user=local.user;this.online=false
   }
   if(localError)throw Error('The saved journal could not be unlocked. Its local copy has not been overwritten.');
   if(local&&local.user.id!==this.user.id)throw Error('The server account has changed. Local records are preserved; restore the original server before continuing.');
   this.hydrate(local);
   await this.persist();if(this.online)await this.sync();else this.onStatus(Object.keys(this.conflicts).length?'Review sync conflicts':'Saved on device · offline');
   // Opt into stronger browser retention where offered; local storage can
   // still be explicitly deleted and is not a substitute for backups.
   if(navigator.storage?.persist)void navigator.storage.persist().catch(()=>{});
   return this.user;
  }catch(error){this.releaseWriter?.();this.releaseWriter=null;throw error}
 }
 async resume(){
  let raw;try{raw=JSON.parse(sessionStorage.getItem(unlockKey))}catch{}
  if(!raw)return false;
  try{
   this.releaseWriter=await holdWriter(raw.email,true);this.keys=await importKeys(raw.keys);
   const local=await this.loadLocal(raw.email);if(!local)throw Error('No local journal');
   this.user=local.user;this.hydrate(local);
   if(this.requiresPassword())throw Error('Unlock required');
   // A different device can turn on the lock. Never reveal cached journal
   // contents via automatic resume unless the current account has synced.
   await this.sync();
   if(!this.online||this.requiresPassword()||this.conflicts.settings?.rollback)throw Error('Unlock required');
   return true
  }catch{
   this.releaseWriter?.();this.releaseWriter=null;
   this.user=null;this.keys=null;this.hydrate(null);
   sessionStorage.removeItem(unlockKey);return false
  }
 }
 requiresPassword(){return this.get('settings')?.lockOnReload===true||this.conflicts.settings?.remote?.lockOnReload===true}
 async remember(){
  if(this.requiresPassword()){sessionStorage.removeItem(unlockKey);return}
  const keys={};for(const k of ['device','journal','index'])keys[k]=bytes(await crypto.subtle.exportKey('raw',this.keys[k]));
  if(!this.closed&&!this.closing&&!this.requiresPassword())sessionStorage.setItem(unlockKey,JSON.stringify({email:this.user.email,keys}))
 }
 persist(){
 // Snapshot references are immutable after set(); only newly changed records are encrypted.
 this.persistChain=this.persistChain.catch(()=>{}).then(async()=>{
  const email=this.user.email,key=this.keys.device,index=[],items=[],committed=[];
  const records=Object.entries(this.records),pending=structuredClone(this.pending),conflicts=structuredClone(this.conflicts);
  for(const [id,r] of records){if(!r)continue;const opaque=await this.opaqueId(id);index.push({id,opaque});const old=this.persisted.get(id);if(old?.ref===r&&old.revision===r.revision)continue;const snapshot=structuredClone(r);items.push([email+'\0'+opaque,await encrypt(key,snapshot,'still-cache-v2:'+email+':'+opaque)]);committed.push([id,{ref:r,revision:snapshot.revision}])}
  const meta={user:this.user,index,pending,conflicts};
  items.push([email,{version:2,envelope:await encrypt(key,meta,'still-device-v2:'+email)}]);
  await writeMany(items);for(const [id,value] of committed)this.persisted.set(id,value)
 });return this.persistChain
 }
 async exportEncrypted(){return {format:'still-encrypted-backup-v1',email:this.user.email,envelope:await encrypt(this.keys.journal,{records:this.records,conflicts:this.conflicts},'still-backup-v1:'+this.user.email)}}
 async importEncrypted(backup){if(backup.format!=='still-encrypted-backup-v1'||backup.email!==this.user.email)throw Error('This backup belongs to a different account.');const data=await decrypt(this.keys.journal,backup.envelope,'still-backup-v1:'+this.user.email);return data.records}

 deletedTrackers(){return new Set(Object.keys(this.records).filter(id=>id.startsWith(trackerDeletionPrefix)).map(id=>id.slice(trackerDeletionPrefix.length)))}
 purgeDeletedTrackers(){
  const deleted=this.deletedTrackers();if(!deleted.size)return false;
  let changed=false;
  for(const [id,r] of Object.entries(this.records)){
   const data=forgetTrackers(id,r.data,deleted);
   if(data!==r.data){this.records[id]={...r,data};this.pending[id]=true;changed=true}
  }
  for(const [id,c] of Object.entries(this.conflicts)){
   const local=forgetTrackers(id,c.local,deleted),remote=forgetTrackers(id,c.remote,deleted);
   if(local!==c.local||remote!==c.remote){
    // If deletion was the only difference, publish the cleaned branch.
    if(!c.rollback&&remote&&JSON.stringify(local)===JSON.stringify(remote)){
     this.records[id]={revision:c.revision,data:local};this.pending[id]=true;delete this.conflicts[id];
    }else this.conflicts[id]={...c,local,remote};
    changed=true;
   }
  }
  return changed;
 }
 deleteTracker(id,settings){
  if(this.closed||this.closing)throw Error('The journal is locked.');
  // Stage all changes before one encrypted IndexedDB transaction.
  const key=trackerDeletionPrefix+id;
  if(!this.records[key]){this.records[key]={revision:0,data:{deleted:true}};this.pending[key]=true}
  if(!this.records.settings)this.records.settings={revision:0,data:structuredClone(settings)};
  // Materialize defaults so dependent built-in questions are disabled too.
  if(!this.records.settings.data.trackers){
   const current=this.records.settings;
   this.records.settings={...current,data:{...current.data,trackers:structuredClone(settings.trackers)}};
   this.pending.settings=true;
  }
  this.purgeDeletedTrackers();
  return this.persistEdit();
 }
 get(id){return this.records[id]?.data}
 set(id,data){if(this.closed||this.closing)throw Error('The journal is locked.');data=forgetTrackers(id,data,this.deletedTrackers());const r=this.records[id]||{revision:0};this.records[id]={revision:r.revision,data:structuredClone(data)};this.pending[id]=true;if(this.conflicts[id])this.conflicts[id].local=structuredClone(data);if(id==='settings'&&this.requiresPassword())sessionStorage.removeItem(unlockKey);return this.persistEdit()}
 persistEdit(){this.onStatus('Saving on device…');const saved=this.persist();saved.then(()=>{if(this.closed||this.closing)return;this.onStatus(this.online?'Saved on device · syncing':'Saved on device · offline');clearTimeout(this.timer);this.timer=setTimeout(()=>this.sync(),500)}).catch(()=>this.onStatus('Device storage failed — keep this tab open'));return saved}
 sync(){if(this.closed||!this.user)return Promise.resolve();if(this.activeSync)return this.activeSync;this.activeSync=this.runSync().finally(()=>{this.activeSync=null});return this.activeSync}
 async runSync(){this.busy=true;let refreshed=false;try{
 await this.persistChain;
 const u=await api('me','GET',undefined,this.user.id);if(u.id!==this.user.id)throw Object.assign(Error('Account changed'),{status:401});this.online=true;
 const manifest=await api('records/manifest','GET',undefined,this.user.id),localByOpaque=new Map();for(const id of Object.keys(this.records))localByOpaque.set(await this.opaqueId(id),id);
 const changed=manifest.filter(item=>{const localId=localByOpaque.get(item.id);return !localId||this.records[localId]?.revision!==item.revision});
 for(let i=0;i<changed.length;i+=6){const batch=await Promise.all(changed.slice(i,i+6).map(async item=>this.unseal(await api('records/'+item.id,'GET',undefined,this.user.id))));for(const r of batch){const l=this.records[r.id];if(l&&l.revision>r.revision){
  this.conflicts[r.id]={remote:r.data,revision:r.revision,local:l.data,rollback:true};
 }else if(this.pending[r.id]||this.conflicts[r.id]){
  if(l&&l.revision!==r.revision){
   // A previous write may have succeeded but its acknowledgment gone missing.
   if(JSON.stringify(l.data)===JSON.stringify(r.data)){
    this.records[r.id]=r;delete this.pending[r.id];delete this.conflicts[r.id];
   }else this.conflicts[r.id]={remote:r.data,revision:r.revision,local:l.data,rollback:!!this.conflicts[r.id]?.rollback};
  }
 }else {this.records[r.id]=r;refreshed=true}}}
 const remoteIds=new Set(manifest.map(r=>r.id));
 for(const [id,r] of Object.entries(this.records)){
  if(r.revision>0&&!remoteIds.has(await this.opaqueId(id)))
   this.conflicts[id]={remote:null,revision:0,local:r.data,rollback:true};
 }
 refreshed=this.purgeDeletedTrackers()||refreshed;
 const ordered=Object.keys(this.pending).sort((a,b)=>Number(b.startsWith(trackerDeletionPrefix))-Number(a.startsWith(trackerDeletionPrefix)));
 for(const id of ordered){if(this.conflicts[id])continue;const r=this.records[id],data=structuredClone(r.data);try{const result=await api('records','PUT',await this.seal(id,data,r.revision),this.user.id);const current=this.records[id];this.records[id]={...current,revision:result.revision};if(current===r)delete this.pending[id]}catch(e){if(e.status===409){const remote=e.body.envelope?await this.unseal(e.body):{data:null,revision:0};
 if(id.startsWith(trackerDeletionPrefix)&&remote.data?.deleted===true){
  this.records[id]={revision:remote.revision,data:{deleted:true}};delete this.pending[id];continue;
 }
 this.conflicts[id]={remote:remote.data,local:this.records[id].data,revision:remote.revision};continue}throw e}}
 refreshed=this.purgeDeletedTrackers()||refreshed;
 if(this.requiresPassword())sessionStorage.removeItem(unlockKey);
 await this.persist();this.onStatus(Object.keys(this.conflicts).length?'Review sync conflicts':Object.keys(this.pending).length?'Saved on device · syncing':'Synced privately');if(refreshed)this.onUpdate();
 }catch(e){this.online=false;this.onStatus(e.status===401?'Session expired · sign in again':e.offline?'Saved on device · offline':'Sync error · local draft kept');try{await this.persist()}catch{this.onStatus('Device storage failed — keep this tab open')}}finally{this.busy=false;if(!this.closed&&!this.closing&&this.online&&Object.keys(this.pending).some(id=>!this.conflicts[id])){clearTimeout(this.timer);this.timer=setTimeout(()=>this.sync(),500)}}}
 resolve(id,choice){
 const c=this.conflicts[id];if(!c||!['remote','local'].includes(choice)||this.closed||this.closing)return;
 if(choice==='remote'){
  // Keep the losing local branch as a separate encrypted recovery record.
  // Unlike the remote version, it may never have reached the server before.
  this.keepDraft(id,c.local);
 }
 if(choice==='remote'&&!c.remote)delete this.records[id];else this.records[id]={revision:c.revision,data:choice==='remote'?c.remote:c.local};
 delete this.conflicts[id];
 if(choice==='remote')delete this.pending[id];else this.pending[id]=true;
 if(choice==='remote'&&this.deletedTrackers().size&&this.records[id]&&['entry:','settings','recovery:'].some(prefix=>id.startsWith(prefix)))this.pending[id]=true;
 this.purgeDeletedTrackers();
 this.persist().then(()=>this.sync()).catch(()=>this.onStatus('Device storage failed — keep this tab open'));this.onUpdate()
 }
 keepDraft(recordId,record){
  const key='recovery:'+crypto.randomUUID();
  this.records[key]={revision:0,data:{recordId,recoveredAt:Date.now(),record:structuredClone(record)}};
  this.pending[key]=true;
 }
 keepPendingBranch(id){
  if(this.pending[id]&&this.records[id])this.keepDraft(id,this.records[id].data)
 }
 recoveredDrafts(){
  return Object.entries(this.records).filter(([id])=>id.startsWith('recovery:')).map(([id,row])=>({id,recordId:row.data.recordId,recoveredAt:row.data.recoveredAt,record:structuredClone(row.data.record)})).sort((a,b)=>b.recoveredAt-a.recoveredAt)
 }
 restoreDraft(id){
  const r=id.startsWith('recovery:')?this.records[id]?.data:null;
  if(!r)throw Error('Recovery draft not found.');
  if(this.conflicts[r.recordId])throw Error('Resolve the sync conflict first.');
  if(this.closed||this.closing)throw Error('The journal is locked.');
  this.keepPendingBranch(r.recordId);
  return this.set(r.recordId,r.record)
 }
 async finish(signOut){
  if(this.closed)return;
  if(this.closing)throw Error('The journal is already closing.');
  this.closing=true;clearTimeout(this.timer);
  try{
   await this.activeSync;
   await this.persist();
   if(signOut){
    await this.sync();
    if(Object.keys(this.pending).length||Object.keys(this.conflicts).length)throw Error('Unsynced changes remain. Reconnect and resolve conflicts before signing out.');
    await api('logout','POST',{},this.user.id);
   }
   // Retain the encrypted offline copy; removing it on sign-out turns a
   // transient server outage into a loss of otherwise recoverable data.
   this.closed=true;sessionStorage.removeItem(unlockKey);
   this.releaseWriter?.();this.releaseWriter=null;
  }finally{
   this.closing=false;
   if(!this.closed&&this.online&&Object.keys(this.pending).some(id=>!this.conflicts[id]))this.timer=setTimeout(()=>this.sync(),500)
  }
 }
 lock(){return this.finish(false)}
 close(){return this.finish(true)}
}

