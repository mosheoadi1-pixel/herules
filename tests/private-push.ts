import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pg from 'pg';
import { generateRequestDetails, generateVAPIDKeys } from 'web-push';
import { createApp } from '../server/app.ts';
import { resetGame } from '../server/reset.ts';
import type { PushTransport } from '../server/private-push.ts';
import { startDatabase } from '../scripts/db/runtime.mjs';

process.env.HR_MODE='private';
delete process.env.HR_WIFE_KEY;
delete process.env.HR_HUSBAND_KEY;
const dir=await mkdtemp(join(tmpdir(),'her-rules-private-push-'));
const db=await startDatabase(dir,55695);
// A single connection also lets each test drain queued post-commit queries deterministically.
const pool=new pg.Pool({connectionString:db.url,max:1});
const sent:Parameters<PushTransport>[]=[];
let gone=false;
const pushTransport:PushTransport=async (...args)=>{
  sent.push(args);
  if(gone)throw Object.assign(new Error('Gone'),{statusCode:410});
};
const origin='http://localhost:45695';
let server:ReturnType<Awaited<ReturnType<typeof createApp>>['listen']>|undefined;
try {
  const start=async()=>{
    const app=await createApp(pool,origin,{},undefined,{pushTransport});
    server=app.listen(45695);
  };
  const call=async (path:string,cookie='',body?:unknown,status=200)=>{
    const response=await fetch(origin+'/api/'+path,{
      headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},
      method:body===undefined?'GET':'POST',body:JSON.stringify(body),
    });
    const data=await response.json() as any;
    assert.equal(response.status,status,`${path}: ${JSON.stringify(data)}`);
    return {data,cookie:response.headers.get('set-cookie')?.split(';')[0]??''};
  };
  const enter=async(role:string,cookie='')=>(await call('guest',cookie,{role,adult:true})).cookie;
  const count=async()=>Number((await pool.query('SELECT count(*) FROM private_push_subscriptions')).rows[0].count);
  const push='private/push';
  const subscription=(endpoint:string)=>({endpoint,expirationTime:null,keys:{
    auth:randomBytes(16).toString('base64url'),p256dh:generateVAPIDKeys().publicKey,
  }});
  const wifeDevice=subscription('https://web.push.apple.com/device-one');
  const husbandDevice=subscription('https://fcm.googleapis.com/fcm/send/device:two');
  await start();
  await call(push,'',undefined,401);
  await call(push,'',{},401);
  await call(push+'/off','',{},401);
  const wife=await enter('wife'),husband=await enter('husband');
  const session=(await call('state',wife)).data.sessions[0].id;
  const key=(await call(push,wife)).data;
  assert.deepEqual(Object.keys(key),['publicKey']);
  assert.equal(Buffer.from(key.publicKey,'base64url').length,65);
  await new Promise<void>(resolve=>server!.close(()=>resolve()));
  await start();
  assert.deepEqual((await call(push,husband)).data,key);
  for(const endpoint of ['http://fcm.googleapis.com/fcm/send/a','https://127.0.0.1/a','https://fcm.googleapis.com@localhost/fcm/send/a',
    'https://fcm.googleapis.com.evil.test/fcm/send/a','https://web.push.apple.com:9000/a','https://web.push.apple.com/a#x',
    'https://user@web.push.apple.com/a','https://fcm.googleapis.com/other']){
    await call(push,wife,{subscription:{...wifeDevice,endpoint},lang:'he'},400);
  }
  await call(push,wife,{subscription:{...wifeDevice,keys:{...wifeDevice.keys,p256dh:'A'.repeat(87)}},lang:'he'},400);
  await call(push,wife,{subscription:wifeDevice,lang:'fr'},400);
  await call(push,wife,{subscription:wifeDevice,lang:'he'});
  await call(push,husband,{subscription:husbandDevice,lang:'he'});
  await call(push,husband,{subscription:husbandDevice,lang:'en'});
  await call(push+'/off',wife,{endpoint:husbandDevice.endpoint});
  assert.equal(await count(),2);

  const action=async (actor:string,op:string,body:unknown,status=200)=>{
    const {data}=await call(`sessions/${session}/${op}`,actor,body,status);
    await pool.query('SELECT 1');
    return data;
  };
  const message={key:randomUUID(),text:'private text'};
  await Promise.all([action(wife,'message',message),action(wife,'message',message)]);
  const inbox=async(cookie:string)=>(await call(`sessions/${session}`,cookie)).data.session.inbox;
  assert.equal(sent.length,1);
  assert.equal(sent[0][0].endpoint,husbandDevice.endpoint);
  assert.deepEqual(JSON.parse(sent[0][1]),{id:(await inbox(husband)).at(-1).id,lang:'en'});
  // Build a real encrypted, signed request without contacting a provider.
  const request=generateRequestDetails(...sent[0]);
  assert.ok(request.body && !request.body.includes('private text'));
  assert.ok(String(request.headers.Authorization).includes(key.publicKey));
  await action(husband,'message',{key:randomUUID(),text:'reply'});
  assert.equal(sent[1][0].endpoint,wifeDevice.endpoint);
  assert.deepEqual(JSON.parse(sent[1][1]),{id:(await inbox(wife)).at(-1).id,lang:'he'});
  const draft=await action(wife,'mission',{key:randomUUID(),title:'secret',text:'content',secret:true,surprise:true,category:'gift'});
  assert.equal(sent.length,2,'A secret draft is silent');
  await action(wife,'deliver',{mission:draft.mission.id});
  assert.deepEqual(JSON.parse(sent[2][1]),{id:(await inbox(husband)).at(-1).id,lang:'en'});
  await action(wife,'read',{ids:[(await inbox(wife)).at(-1).id]});
  await action(wife,'message',{key:randomUUID(),text:''},400);
  assert.equal(sent.length,3,'only the arrival of the sealed envelope triggers an alert');
  await action(husband,'reveal',{mission:draft.mission.id});
  assert.equal(sent.length,4,'revealing does not resend hidden history');
  await call(push+'/off',husband,{endpoint:husbandDevice.endpoint});
  await action(wife,'message',{key:randomUUID(),text:'off'});
  assert.equal(sent.length,4);
  await call(push,husband,{subscription:husbandDevice,lang:'en'});
  gone=true;
  await action(wife,'message',{key:randomUUID(),text:'gone'});
  assert.equal(await count(),1);
  gone=false;
  await call(push,husband,{subscription:husbandDevice,lang:'en'});
  await enter('wife',husband);
  assert.equal(await count(),1,'switching roles removes the former browser registration');
  const reentered=await enter('wife',wife);
  assert.equal(await count(),1);
  await call('logout',reentered,{});
  assert.equal(await count(),0);
  const w=await enter('wife'),h=await enter('husband');
  await call(push,h,{subscription:husbandDevice,lang:'en'});
  await pool.query("UPDATE auth_sessions SET expires=now() WHERE user_id=(SELECT husband FROM pairs)");
  await action(w,'message',{key:randomUUID(),text:'expired'});
  assert.equal(sent.length,5);
  await resetGame(pool);
  assert.equal(await count(),0);
  assert.deepEqual((await call(push,await enter('wife'))).data,key);
  console.log('PASS private push: persistent keys, session scope, recipient visibility, replay, revocation and reset');
} finally {
  server?.close();
  await pool.end();
  await db.stop();
  await rm(dir,{recursive:true,force:true});
}
