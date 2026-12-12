import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pg from 'pg';
import { startDatabase } from '../scripts/db/runtime.mjs';
import { createApp, type Session } from '../server/app.ts';

process.env.HR_MODE='private';
const directory=await mkdtemp(join(tmpdir(),'her-rules-private-safety-'));
const db=await startDatabase(directory,55691);
const pool=new pg.Pool({connectionString:db.url});
let server: Server | undefined;
try {
  server=(await createApp(pool,'http://localhost:3000')).listen(0,'127.0.0.1');
  await new Promise<void>(resolve=>server!.once('listening',resolve));
  const addr=server.address();assert.ok(addr&&typeof addr!=='string');
  const origin=`http://127.0.0.1:${addr.port}`;
  async function player(role:'wife'|'husband'){
    let cookie='';
    async function call(path:string,body?:object,status=200){
      const response=await fetch(`${origin}/api${path}`,{
        method:body?'POST':'GET',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},
        body:JSON.stringify(body),
      });
      const data=await response.json();
      assert.equal(response.status,status,`${role} ${path}: ${data.error}`);
      cookie=response.headers.get('set-cookie')?.split(';')[0]??cookie;
      return data;
    }
    const {user}=await call('/register',{role,adult:true,email:`${role}@example.com`,password:randomUUID()});
    return {call,id:user.id};
  }
  const w=await player('wife'),h=await player('husband');
  let id=(await w.call('/sessions',{minutes:10})).session.id;
  const act=(p:typeof w,op:string,body={},status=200)=>p.call(`/sessions/${id}/${op}`,body,status);
  const view=async(p:typeof w):Promise<Session>=>(await p.call(`/sessions/${id}`)).session;
  async function queueDueSecret(expire=false){
    const {mission}=await act(w,'mission',{key:randomUUID(),title:'Private',text:'Do not deliver',secret:true});
    await act(w,'queue',{mission:mission.id,scheduledAt:Date.now()+60000,repeat:'daily'});
    const s=await view(w);
    s.missions.find(m=>m.id===mission.id)!.scheduledAt=Date.now()-1000;
    if(expire){s.last=Date.now()-2000;s.remaining=1;}
    await pool.query('UPDATE sessions SET data=$2 WHERE id=$1',[id,JSON.stringify(s)]);
    return mission.id;
  }

  const secret=await queueDueSecret(true);
  const expired=await view(h);
  assert.equal(expired.status,'expired');
  assert.ok(!expired.missions.some(m=>m.id===secret));
  assert.deepEqual((await view(w)).missions.map(m=>m.status),['cancelled']);

  id=(await w.call('/sessions',{})).session.id;
  const {mission}=await act(w,'quick',{title:'Offer',text:'Optional',points:5,key:randomUUID()});
  const target={mission:mission.id};
  await act(h,'ack',target);
  await act(h,'complete',{...target,expectedVersion:0,key:randomUUID()});
  const queued=await queueDueSecret();
  await act(h,'pause');
  await act(w,'pause');
  assert.ok(!(await view(h)).missions.some(m=>m.id===queued));
  await act(w,'refuse',target,403);
  await act(h,'refuse',target);
  assert.equal((await view(w)).missions.find(m=>m.id===mission.id)?.status,'refused');
  const previous=id;
  const [restart]=await Promise.all([act(w,'restart'),h.call('/state')]);
  id=restart.session;
  const archived:Session=(await w.call(`/sessions/${previous}`)).session;
  assert.equal(archived.status,'stopped');
  assert.equal(archived.points,0);
  assert.equal(archived.missions.find(m=>m.id===queued)?.deliveredAt,undefined);
  assert.deepEqual((await view(w)).pauses,[h.id,w.id]);
  await act(w,'resume');
  const offer={title:'Next',text:'Optional',key:randomUUID()};
  await act(w,'quick',offer,409);
  await act(w,'stop');
  await w.call('/sessions',{},409);
  const live=(await h.call('/state')).sessions.filter((s:Session)=>s.status==='active');
  assert.equal(live.length,1);
  id=live[0].id;
  await act(w,'resume');
  assert.deepEqual((await view(w)).pauses,[h.id]);
  await act(w,'quick',offer,409);
  await act(h,'resume');
  await act(w,'quick',offer);
  assert.equal((await view(h)).missions.length,1);
  console.log('PASS private session safety: expiry, scheduled secrets, paused refusal, restart and stop');
} finally {
  if(server)await new Promise(resolve=>server!.close(resolve));
  await pool.end();
  await db.stop();
  await rm(directory,{recursive:true,force:true});
}
