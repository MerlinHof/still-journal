import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
let proc,dir;const port=18764,base='http://127.0.0.1:'+port, password='a very long test password';
before(async()=>{dir=mkdtempSync(join(tmpdir(),'still-test-'));proc=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port),DATA_DIR:dir,NODE_ENV:'test',PUBLIC_ORIGIN:base},stdio:['ignore','pipe','pipe']});await new Promise((resolve,reject)=>{proc.stdout.on('data',d=>{if(String(d).includes('listening'))resolve()});proc.on('error',reject);proc.on('exit',c=>reject(Error('server exited '+c)));setTimeout(()=>reject(Error('server startup timeout')),5000).unref()})});
after(()=>{proc?.kill();rmSync(dir,{recursive:true,force:true})});
async function req(path,method='GET',data,cookie,origin=base){const r=await fetch(base+'/api/'+path,{method,headers:{'Content-Type':'application/json',Origin:origin,...(cookie?{Cookie:cookie}:{})},body:data===undefined?undefined:JSON.stringify(data)});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0],headers:r.headers}}
test('authentication, isolation, encrypted persistence, version conflicts and logout',async()=>{
 assert.equal((await req('records')).status,401);
 let a=await req('register','POST',{email:'first@example.test',password});assert.equal(a.status,200);assert.match(a.headers.get('set-cookie'),/HttpOnly/);
 let b=await req('register','POST',{email:'second@example.test',password});assert.equal(b.status,200);
 assert.equal((await req('login','POST',{email:'first@example.test',password:'incorrect-password'})).status,401);
 const data={text:'PRIVATE-TEST-SENTENCE-991',answers:{cry:'No'}};
 let x=await req('records','PUT',{id:'entry:2026-12-18',revision:0,data},a.cookie);assert.equal(x.data.revision,1);
 assert.deepEqual((await req('records','GET',undefined,b.cookie)).data,[]);
 let other=await req('login','POST',{email:'first@example.test',password});assert.equal(other.status,200);
 assert.deepEqual((await req('records','GET',undefined,other.cookie)).data[0].data,data);
 assert.equal((await req('records','PUT',{id:'entry:2026-12-18',revision:0,data:{text:'conflict'}},other.cookie)).status,409);
 assert.equal((await req('records','PUT',{id:'entry:2026-12-18',revision:1,data},a.cookie,'https://evil.example')).status,403);
 assert.equal((await req('records','PUT',{id:'entry:2026-12-18',revision:1,data},other.cookie)).data.revision,2);
 assert.equal(readFileSync(join(dir,'still.sqlite-wal')).includes(Buffer.from(data.text)),false);
 assert.equal((await req('logout','POST',{},a.cookie)).status,200);assert.equal((await req('records','GET',undefined,a.cookie)).status,401);
});
