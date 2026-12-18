/* Password-derived end-to-end cryptography. No raw password or journal key is
   sent to the server. Separate HKDF domains isolate authentication, local cache,
   record encryption and opaque record identifiers. */
const enc=new TextEncoder(),dec=new TextDecoder();
const bytes=b=>Array.from(new Uint8Array(b));
const hex=b=>bytes(b).map(x=>x.toString(16).padStart(2,'0')).join('');
function b64(b){const a=new Uint8Array(b);let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const dbp=new Promise((resolve,reject)=>{const r=indexedDB.open('still-e2ee-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('vaults');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
async function transaction(mode,action){const db=await dbp;return new Promise((resolve,reject)=>{const tx=db.transaction('vaults',mode),r=action(tx.objectStore('vaults'));tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
const read=email=>transaction('readonly',s=>s.get(email));
const write=(email,obj)=>transaction('readwrite',s=>s.put(obj,email));
async function readMany(keys){const db=await dbp;return new Promise((resolve,reject)=>{const tx=db.transaction('vaults','readonly'),store=tx.objectStore('vaults'),requests=keys.map(k=>store.get(k));tx.oncomplete=()=>resolve(requests.map(r=>r.result));tx.onerror=()=>reject(tx.error)})}
async function writeMany(items){const db=await dbp;return new Promise((resolve,reject)=>{const tx=db.transaction('vaults','readwrite'),store=tx.objectStore('vaults');for(const [k,v] of items)store.put(v,k);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
async function remove(email){const db=await dbp;return new Promise((resolve,reject)=>{const tx=db.transaction('vaults','readwrite'),store=tx.objectStore('vaults'),r=store.getAllKeys();r.onsuccess=()=>{for(const k of r.result)if(k===email||String(k).startsWith(email+'\0'))store.delete(k)};tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)})}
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
export async function api(path,method='GET',data,accountId){let res;try{res=await fetch('/api/'+path,{method,headers:{...(method==='GET'?{}:{'Content-Type':'application/json'}),...(accountId?{'X-Still-Account':accountId}:{})},body:method==='GET'?undefined:JSON.stringify(data||{}),cache:'no-store'})}catch{throw Object.assign(Error('Offline'),{offline:true})}let b;try{b=await res.json()}catch{throw Object.assign(Error('Server unavailable'),{offline:res.status>=500,status:res.status})}if(!res.ok)throw Object.assign(Error(b.error||'Request failed'),{status:res.status,body:b,offline:res.status>=500});return b}
export class Vault{
 constructor(onStatus,onUpdate){this.onStatus=onStatus;this.onUpdate=onUpdate;this.records={};this.pending={};this.conflicts={};this.persistChain=Promise.resolve();this.busy=false;this.closed=false;this.persisted=new Map();this.opaqueCache=new Map()}
 async opaqueId(id){if(!this.opaqueCache.has(id))this.opaqueCache.set(id,hex(await crypto.subtle.sign('HMAC',this.keys.index,enc.encode('still-record-v1:'+id))));return this.opaqueCache.get(id)}
 aad(id,rev){return 'still-record-v1:'+this.user.email+':'+id+':'+rev}
 async seal(id,data,revision){const opaque=await this.opaqueId(id);return {id:opaque,revision,envelope:await encrypt(this.keys.journal,{id,data},this.aad(opaque,revision+1))}}
 async unseal(row){const plain=await decrypt(this.keys.journal,row.envelope,this.aad(row.id,row.revision));if(typeof plain.id!=='string'||await this.opaqueId(plain.id)!==row.id||!plain.data||typeof plain.data!=='object')throw Error('Encrypted record integrity check failed');return {id:plain.id,revision:row.revision,data:plain.data}}
 async loadLocal(email){
 const v=await read(email);if(!v)return null;
 if(v.version!==2)return decrypt(this.keys.device,v,'still-device-v1:'+email);
 const meta=await decrypt(this.keys.device,v.envelope,'still-device-v2:'+email),items=await readMany(meta.index.map(x=>email+'\0'+x.opaque)),records={};
 for(let i=0;i<items.length;i++){const {id,opaque}=meta.index[i];if(!items[i])throw Error('Local encrypted record is missing');records[id]=await decrypt(this.keys.device,items[i],'still-cache-v2:'+email+':'+opaque);this.opaqueCache.set(id,opaque);this.persisted.set(id,{ref:records[id],revision:records[id].revision})}
 return {...meta,records}
 }
 async open(email,password,kind){email=email.trim().toLowerCase();const derived=await derive(email,password);this.keys=derived.keys;let local;try{local=await this.loadLocal(email)}catch{}
 try{this.user=await api(kind,'POST',{email,auth:derived.auth});this.online=true}catch(e){if(!e.offline||kind!=='login'||!local)throw e;this.user=local.user;this.online=false}
 if(local&&local.user.id===this.user.id){this.records=local.records||{};this.pending=local.pending||{};this.conflicts=local.conflicts||{}}
 await this.persist();if(this.online)await this.sync();else this.onStatus('Saved on device · offline');return this.user;
 }
 async resume(){let raw;try{raw=JSON.parse(sessionStorage.getItem('still-unlock-v1'))}catch{}if(!raw)return false;try{this.keys=await importKeys(raw.keys);const local=await this.loadLocal(raw.email);if(!local)return false;this.user=local.user;this.records=local.records;this.pending=local.pending;this.conflicts=local.conflicts||{};try{const u=await api('me','GET',undefined,this.user.id);if(u.id!==this.user.id)throw Error('Different account');this.online=true}catch(e){if(!e.offline)throw e;this.online=false}if(this.online)await this.sync();else this.onStatus('Saved on device · offline');return true}catch{sessionStorage.removeItem('still-unlock-v1');return false}}
 async remember(){const keys={};for(const k of ['device','journal','index'])keys[k]=bytes(await crypto.subtle.exportKey('raw',this.keys[k]));sessionStorage.setItem('still-unlock-v1',JSON.stringify({email:this.user.email,keys}))}
 persist(){
 // Snapshot references are immutable after set(); only newly changed records are encrypted.
 this.persistChain=this.persistChain.catch(()=>{}).then(async()=>{
  const email=this.user.email,key=this.keys.device,keys=Object.keys(this.records),index=[],items=[],committed=[];
  for(const id of keys){const r=this.records[id];if(!r)continue;const opaque=await this.opaqueId(id);index.push({id,opaque});const old=this.persisted.get(id);if(old?.ref===r&&old.revision===r.revision)continue;const snapshot=structuredClone(r);items.push([email+'\0'+opaque,await encrypt(key,snapshot,'still-cache-v2:'+email+':'+opaque)]);committed.push([id,{ref:r,revision:snapshot.revision}])}
  const meta={user:this.user,index,pending:structuredClone(this.pending),conflicts:structuredClone(this.conflicts)};
  items.push([email,{version:2,envelope:await encrypt(key,meta,'still-device-v2:'+email)}]);
  await writeMany(items);for(const [id,value] of committed)this.persisted.set(id,value)
 });return this.persistChain
 }
 async exportEncrypted(){return {format:'still-encrypted-backup-v1',email:this.user.email,envelope:await encrypt(this.keys.journal,{records:this.records},'still-backup-v1:'+this.user.email)}}
 async importEncrypted(backup){if(backup.format!=='still-encrypted-backup-v1'||backup.email!==this.user.email)throw Error('This backup belongs to a different account.');const data=await decrypt(this.keys.journal,backup.envelope,'still-backup-v1:'+this.user.email);return data.records}

 get(id){return this.records[id]?.data}
 set(id,data){if(this.closed)return;const r=this.records[id]||{revision:0};this.records[id]={revision:r.revision,data:structuredClone(data)};this.pending[id]=true;if(this.conflicts[id])this.conflicts[id].local=structuredClone(data);this.onStatus('Saving on device…');this.persist().then(()=>{if(this.closed)return;this.onStatus(this.online?'Saved on device · syncing':'Saved on device · offline');clearTimeout(this.timer);this.timer=setTimeout(()=>this.sync(),500)}).catch(()=>this.onStatus('Device storage failed — keep this tab open'))}
 async sync(){if(this.busy||this.closed||!this.user)return;this.busy=true;try{
 const u=await api('me','GET',undefined,this.user.id);if(u.id!==this.user.id)throw Object.assign(Error('Account changed'),{status:401});this.online=true;
 const manifest=await api('records/manifest','GET',undefined,this.user.id),localByOpaque=new Map();for(const id of Object.keys(this.records))localByOpaque.set(await this.opaqueId(id),id);
 const changed=manifest.filter(item=>{const localId=localByOpaque.get(item.id);return !localId||this.records[localId]?.revision!==item.revision});
 for(let i=0;i<changed.length;i+=6){const batch=await Promise.all(changed.slice(i,i+6).map(async item=>this.unseal(await api('records/'+item.id,'GET',undefined,this.user.id))));for(const r of batch){const l=this.records[r.id];if(this.pending[r.id]){if(l.revision!==r.revision)this.conflicts[r.id]={remote:r.data,revision:r.revision,local:l.data}}else this.records[r.id]=r}}
 for(const id of Object.keys(this.pending)){if(this.conflicts[id])continue;const r=this.records[id],data=structuredClone(r.data);try{const result=await api('records','PUT',await this.seal(id,data,r.revision),this.user.id);const current=this.records[id];this.records[id]={...current,revision:result.revision};if(JSON.stringify(current.data)===JSON.stringify(data))delete this.pending[id]}catch(e){if(e.status===409){const remote=e.body.envelope?await this.unseal(e.body):{data:null,revision:0};this.conflicts[id]={remote:remote.data,local:this.records[id].data,revision:remote.revision};continue}throw e}}
 await this.persist();this.onStatus(Object.keys(this.conflicts).length?'Review sync conflicts':Object.keys(this.pending).length?'Saved on device · syncing':'Synced privately');this.onUpdate();
 }catch(e){this.online=false;this.onStatus(e.status===401?'Session expired · sign in again':e.offline?'Saved on device · offline':'Sync error · local draft kept');try{await this.persist()}catch{this.onStatus('Device storage failed — keep this tab open')}}finally{this.busy=false;if(!this.closed&&this.online&&Object.keys(this.pending).some(id=>!this.conflicts[id])){clearTimeout(this.timer);this.timer=setTimeout(()=>this.sync(),500)}}}
 resolve(id,choice){const c=this.conflicts[id];if(!c)return;if(choice==='remote'&&!c.remote)delete this.records[id];else this.records[id]={revision:c.revision,data:choice==='remote'?c.remote:c.local};delete this.conflicts[id];if(choice==='remote')delete this.pending[id];else this.pending[id]=true;this.persist().then(()=>this.sync());this.onUpdate()}
 async lock(){clearTimeout(this.timer);this.closed=true;await this.persist();sessionStorage.removeItem('still-unlock-v1')}
 async close(){clearTimeout(this.timer);await this.sync();if(Object.keys(this.pending).length||Object.keys(this.conflicts).length)throw Error('Unsynced changes remain. Reconnect and resolve conflicts before signing out.');await api('logout','POST',{},this.user.id);this.closed=true;await this.persistChain;await remove(this.user.email);sessionStorage.removeItem('still-unlock-v1')}
}
