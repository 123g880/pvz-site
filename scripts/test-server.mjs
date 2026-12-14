import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,sep} from 'node:path';
import {once} from 'node:events';
import {request as httpRequest} from 'node:http';
import {openDatabase} from '../server/database.mjs';
import {createHTTPServer} from '../server/http.mjs';
import application from '../dist/server/index.js';

const directory=mkdtempSync(join(tmpdir(),'pvz-server-test-'));
const databaseFile=join(directory,'state.sqlite');
let database=openDatabase(databaseFile);
const realFetch=globalThis.fetch;let deliveries=0;
globalThis.fetch=async(url,options)=>{
 if(String(url).startsWith('https://api.telegram.org/')){deliveries++;return new Response(JSON.stringify({ok:true,result:{message_id:deliveries}}));}
 return realFetch(url,options);
};
const env={BOT_TOKEN:'123456789:TEST_ONLY_000000000000',MANAGER_IDS:'101,202',RATE_SALT:'local-test-salt',TELEGRAM_WEBHOOK_SECRET:'local-webhook-test',DB:database};
const server=createHTTPServer(application,env);
server.listen(0,'127.0.0.1');await once(server,'listening');
const port=server.address().port;
env.PUBLIC_ORIGIN='http://127.0.0.1:'+port;
// Recreate the server after configuring its allowed test host.
await new Promise(r=>server.close(r));
const live=createHTTPServer(application,env);live.listen(port,'127.0.0.1');await once(live,'listening');
const call=(path,options={})=>fetch(env.PUBLIC_ORIGIN+path,options);
const lead={name:'Локальная проверка',phone:'89991234567',consent:true,website:'',services:['Подготовка планировки']};
const post=(body=lead,headers={})=>call('/api/lead',{method:'POST',headers:{'Content-Type':'application/json',Origin:env.PUBLIC_ORIGIN,...headers},body:JSON.stringify(body)});
const raw=(headers,path='/')=>new Promise((resolve,reject)=>{
 const req=httpRequest({hostname:'127.0.0.1',port,path,headers},res=>{res.resume();res.once('end',()=>resolve(res.statusCode));});req.on('error',reject);req.end();
});
let checks=0;
const check=(condition,message)=>{assert.ok(condition,message);checks++;};
try{
 let r=await call('/');check(r.status===200,'HTML served through real HTTP server');
 check(r.headers.get('x-robots-tag')==='noindex','Preview not indexed');
 check((await call('/stoimost-remonta-pvz/')).status===200,'Planning page works');
 check((await call('/healthz')).status===200,'Health check works');
 check(await raw({Host:'evil.example'})===400,'Host header injection rejected');
 r=await post({...lead,name:'x'.repeat(10000)});check(r.status===413,'Oversized body rejected before buffering');
 r=await post(lead,{Origin:'https://evil.example'});check(r.status===403,'Foreign origin rejected');
 r=await post({...lead,consent:false});check(r.status===422,'Consent validated');
 const id=crypto.randomUUID();r=await post(lead,{'Idempotency-Key':id});check(r.status===200,'Lead accepted with mocked Telegram');
 check(deliveries===2,'Only two configured managers receive mocked lead');
 r=await post(lead,{'Idempotency-Key':id});check(r.status===200&&deliveries===2,'Idempotency preserved over HTTP');
 const row=await database.prepare('SELECT * FROM pvz_leads WHERE id=?').bind(id).first();
 check(row.status==='sent'&&!JSON.stringify(row).includes('89991234567')&&!JSON.stringify(row).includes(lead.name),'No customer details persisted');
 for(let i=0;i<5;i++)await post(lead,{'Idempotency-Key':crypto.randomUUID(),'cf-connecting-ip':'192.0.2.'+i,'x-real-ip':'192.0.2.'+i});
 r=await post();check(r.status===429,'Client cannot evade rate limit with forged proxy headers');
 r=await call('/api/telegram',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});check(r.status===403,'Webhook secret enforced');
 let rolledBack=false;
 try{await database.batch([database.prepare('INSERT INTO pvz_subscriptions(manager_id,enabled) VALUES (?,?) RETURNING manager_id').bind('303',1),database.prepare('INSERT INTO no_such_table(value) VALUES (1)')]);}catch{rolledBack=true;}
 check(rolledBack&&!await database.prepare('SELECT * FROM pvz_subscriptions WHERE manager_id=?').bind('303').first(),'Batch rolls back atomically');
 database.close();database=openDatabase(databaseFile);env.DB=database;
 check((await database.prepare('SELECT status FROM pvz_leads WHERE id=?').bind(id).first()).status==='sent','Data survives database reopen');
 check((await database.prepare('SELECT count(*) AS n FROM pvz_migrations').first()).n===1,'Migration applied once');
 console.log('PASS '+checks+' Node HTTP, SQLite persistence, CSRF, rate-limit and mocked Telegram checks.');
}finally{
 await new Promise(r=>live.close(r));database.close();globalThis.fetch=realFetch;
 const absolute=resolve(directory),expectedPrefix=resolve(tmpdir())+sep+'pvz-server-test-';
 if(!absolute.startsWith(expectedPrefix))throw Error('Unsafe test cleanup path');
 rmSync(absolute,{recursive:true,force:true});
}
