import { ECDH, randomUUID } from 'node:crypto';
import type { Express, Request } from 'express';
import type { Pool } from 'pg';
import { generateVAPIDKeys, sendNotification, type PushSubscription, type RequestOptions } from 'web-push';
import { z } from 'zod';
import type { User } from './app.ts';

export type PushTransport = (subscription: PushSubscription, payload: string, options: RequestOptions) => Promise<unknown>;

// Only canonical HTTPS delivery URLs. Reject credentials, ports, URL normalization
// tricks and unrelated paths on shared provider hosts. web-push does not redirect.
const endpoint = z.string().max(2048).refine(value => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  if (url.href !== value || url.protocol !== 'https:' || url.username || url.password || url.port || value.includes('#')) return false;
  switch (url.hostname) {
    case 'fcm.googleapis.com': return /^\/(?:fcm\/send|wp)\/[^/]+$/.test(url.pathname);
    case 'updates.push.services.mozilla.com': return /^\/wpush\/v[12]\/[^/]+$/.test(url.pathname);
    case 'web.push.apple.com': return /^\/[^/]+$/.test(url.pathname);
    default: return /^(?:[a-z0-9-]+\.)?notify\.windows\.com$/.test(url.hostname) &&
      url.pathname === '/w' && url.searchParams.has('token');
  }
});
const registration = z.strictObject({
  lang: z.enum(['he','en']),
  subscription: z.strictObject({
    endpoint,
    expirationTime: z.number().int().max(8640000000000000).refine(t => t > Date.now()).nullish(),
    keys: z.strictObject({
      auth: z.base64url().length(22),
      p256dh: z.base64url().length(87).refine(key => {
        try {
          const value = Buffer.from(key, 'base64url');
          return value.length === 65 && value[0] === 4 && ECDH.convertKey(value, 'prime256v1').length === 65;
        } catch { return false; }
      }),
    }),
  }),
});

async function persistentKeys(pool: Pool) {
  const sql = 'SELECT public_key AS "publicKey",private_key AS "privateKey" FROM private_push_keys';
  const existing = (await pool.query(sql)).rows[0];
  if (existing) return existing;
  const keys = generateVAPIDKeys();
  await pool.query('INSERT INTO private_push_keys(public_key,private_key) VALUES($1,$2) ON CONFLICT DO NOTHING',
    [keys.publicKey, keys.privateKey]);
  return (await pool.query(sql)).rows[0];
}

export async function privatePush(app: Express, pool: Pool, origin: string, auth: (req: Request) => Promise<User>,
  session: (req: Request) => string, generation: string, send: PushTransport = sendNotification) {
  const keys = await persistentKeys(pool);
  const subject = origin.startsWith('https:') ? origin : 'mailto:postmaster@localhost';
  await pool.query(`DELETE FROM private_push_subscriptions p WHERE auth_generation<>$1 OR expires<=now()
    OR NOT EXISTS (SELECT 1 FROM auth_sessions a WHERE a.hash=p.session_hash AND a.expires>now())`, [generation]);

  app.get('/api/private/push', async (req,res) => {
    await auth(req);
    res.json({publicKey:keys.publicKey});
  });
  app.post('/api/private/push', async (req,res) => {
    const user = await auth(req);
    const {subscription,lang} = registration.parse(req.body);
    const result = await pool.query(`INSERT INTO private_push_subscriptions(endpoint,session_hash,auth_generation,keys,lang,expires,registration)
      SELECT $1,hash,$3,$4,$5,$6,$7 FROM auth_sessions WHERE hash=$2 AND user_id=$8 AND expires>now() FOR KEY SHARE
      ON CONFLICT(endpoint) DO UPDATE SET session_hash=excluded.session_hash,auth_generation=excluded.auth_generation,
      keys=excluded.keys,lang=excluded.lang,expires=excluded.expires,registration=excluded.registration`,
      [subscription.endpoint,session(req),generation,subscription.keys,lang,
        subscription.expirationTime ? new Date(subscription.expirationTime) : null,randomUUID(),user.id]);
    if (!result.rowCount) return res.status(401).json({error:'Please sign in'});
    res.json({ok:true});
  });
  app.post('/api/private/push/off', async (req,res) => {
    await auth(req);
    const body = z.strictObject({endpoint}).parse(req.body);
    await pool.query('DELETE FROM private_push_subscriptions WHERE endpoint=$1 AND session_hash=$2',[body.endpoint,session(req)]);
    res.json({ok:true});
  });

  return async (actor: User, id: string) => {
    const targets = await pool.query(`SELECT p.endpoint,p.keys,p.lang,p.registration FROM private_push_subscriptions p
      JOIN auth_sessions a ON a.hash=p.session_hash JOIN pairs g ON g.id=$1
      WHERE a.user_id=CASE WHEN g.wife=$2 THEN g.husband WHEN g.husband=$2 THEN g.wife END
      AND a.expires>now() AND (p.expires IS NULL OR p.expires>now()) AND p.auth_generation=$3`,
      [actor.pair_id,actor.id,generation]);
    await Promise.all(targets.rows.map(async row => {
      if (!endpoint.safeParse(row.endpoint).success) return;
      try {
        await send({endpoint:row.endpoint,keys:row.keys},JSON.stringify({id,lang:row.lang}),
          {vapidDetails:{subject,...keys},TTL:60,timeout:5000,urgency:'high'});
      } catch (error:any) {
        // A delayed rejection must never remove a newer registration.
        if (error?.statusCode===404 || error?.statusCode===410)
          await pool.query('DELETE FROM private_push_subscriptions WHERE endpoint=$1 AND registration=$2',[row.endpoint,row.registration]);
      }
    }));
  };
}
