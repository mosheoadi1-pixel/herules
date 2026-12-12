import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import express from 'express';
import pg from 'pg';
import { startDatabase } from '../scripts/db/runtime.mjs';
import { createApp } from '../server/app.ts';
import { auditAccessibility } from './accessibility-audit.ts';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/ovadia/Downloadsold/agent/.venv/Lib/site-packages/playwright/driver/package');
process.env.HR_MODE = 'private';
const protectedEntry=process.env.HR_TEST_PROTECTED==='1';
if(protectedEntry){
  process.env.HR_WIFE_KEY='test-only-wife-passphrase';
  process.env.HR_HUSBAND_KEY='test-only-husband-passphrase';
}
const directory = await mkdtemp(join(tmpdir(), 'her-rules-private-ux-'));
const db = await startDatabase(directory, Number(process.env.PRIVATE_UX_DB_PORT || 55452));
const pool = new pg.Pool({ connectionString: db.url });
let browser: any, server: Server | undefined;
const button = (page: any, name: string) => page.getByRole('button', { name, exact: true });
const noOverflow = async (page: any) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
const focused = async (page: any, id: string) => page.waitForFunction((value: string) => document.activeElement?.id === value, id);
const screenshots = process.env.HR_REVIEW_SCREENSHOTS;
const capture = async (page: any, name: string) => {
  if (screenshots) await page.screenshot({ path: join(screenshots, `${name}.png`), animations: 'disabled' });
};
const luminosity = (rgb: string) => rgb.match(/\d+/g)!.slice(0, 3).map(Number).map(channel => {
  const value = channel / 255;
  return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
}).reduce((sum, channel, i) => sum + channel * [.2126, .7152, .0722][i], 0);
const ratio = (a: string, b: string) => {
  const aa = luminosity(a), bb = luminosity(b);
  return (Math.max(aa, bb) + .05) / (Math.min(aa, bb) + .05);
};
const screenshotsWithContrast = async (page: any, name: string) => {
  const colors = await page.locator('.private-entrance .auth').evaluate((auth: HTMLElement) => {
    const enter = getComputedStyle(auth.querySelector('button')!);
    const note = getComputedStyle(auth.querySelector('.private-entry-note')!);
    return [enter.color, enter.backgroundColor, note.color, getComputedStyle(auth).backgroundColor];
  });
  const ratios = [ratio(colors[0], colors[1]), ratio(colors[2], colors[3])];
  assert.ok(ratios.every(value => value >= 4.5), `Entry text contrast ${ratios}`);
  await capture(page, name);
};

try {
  const app = await createApp(pool, 'http://localhost:4194');
  app.use('/legacy', express.static('legacy'));
  app.use(express.static('dist'));
  const listener = app.listen(0);
  server = listener;
  await new Promise(resolve => listener.once('listening', resolve));
  const url = `http://localhost:${(listener.address() as AddressInfo).port}`;
  // The minimal headless shell denies notifications even after permission is granted.
  browser = await chromium.launch({ headless: true, channel:'chromium' });
  const desktop = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  const phone = await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: 'reduce' });
  const wife = await desktop.newPage(), husband = await phone.newPage();
  const errors: string[] = [];
  for (const page of [wife, husband]) page.on('pageerror', (error: Error) => errors.push(error.message));
  await Promise.all([wife.goto(url), husband.goto(url)]);
  await husband.locator('#private-entry-title').waitFor();
  await auditAccessibility(husband, 'Private entrance, Hebrew phone');
  assert.equal(await husband.locator('html').getAttribute('dir'), 'rtl');
  const curtain = (page: any) => page.locator('.masquerade-curtain').first();
  const animation = (el: HTMLElement) => getComputedStyle(el).animationName;
  assert.equal(await curtain(husband).evaluate(animation), 'none');
  await screenshotsWithContrast(husband, 'private-entry-375-he');
  await button(wife, 'English').click();
  await button(wife, 'Enter').waitFor();
  await screenshotsWithContrast(wife, 'private-entry-desktop-en');
  assert.equal(await curtain(wife).evaluate(animation), 'curtain-part');
  await wife.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await curtain(wife).evaluate(animation), 'none');

  const cover = button(wife, 'Cover screen');
  await cover.press('Enter');
  const veil = wife.getByRole('dialog', { name: 'Screen covered' });
  await veil.waitFor();
  assert.ok(await veil.evaluate((el: HTMLElement) => {
    const bounds = el.getBoundingClientRect();
    return bounds.left === 0 && bounds.top === 0 && bounds.width === innerWidth && bounds.height === innerHeight
      && el.contains(document.elementFromPoint(1, 1));
  }));
  await button(wife, 'Enter').evaluate((el: HTMLElement) => el.focus());
  assert.ok(await button(wife, 'Reveal screen').evaluate((el: Element) => el === document.activeElement));
  await wife.keyboard.press('Escape');
  assert.equal(await veil.isVisible(), true);
  await button(wife, 'Reveal screen').press('Enter');
  await veil.waitFor({ state: 'hidden' });
  assert.ok(await cover.evaluate((el: Element) => el === document.activeElement));

  for (const [page, names] of [[wife, ['Enter']], [husband, ['כניסה', 'Enter']]] as const) {
    for (const name of names) {
      if (page === husband && name === 'Enter') await button(page, 'English').click();
      const enter = button(page, name), box = await enter.boundingBox();
      assert.ok(box && box.height >= 44 && box.y >= 0 && box.y + box.height <= (page.viewportSize()?.height ?? 0), `Above-fold ${name}`);
      assert.equal(await page.evaluate(() => scrollY), 0);
      await noOverflow(page);
      assert.equal(await page.getByLabel('Email', { exact: true }).count(), 0);
      assert.equal(await page.getByRole('button', { name: /Google|Apple/ }).count(), 0);
    }
  }
  await capture(husband, 'private-entry-375-en');
  await button(husband, 'עברית').click();
  await button(wife, 'עברית').focus();
  await wife.keyboard.press('Tab');
  assert.ok(await wife.getByLabel('Role', { exact: true }).evaluate((el: Element) => el === document.activeElement && getComputedStyle(el).outlineWidth === '3px'));
  if(protectedEntry)await wife.getByLabel('Role passphrase').fill(process.env.HR_WIFE_KEY);
  await wife.keyboard.press('Tab');
  await wife.keyboard.press('Tab');
  assert.ok(await button(wife, 'Enter').evaluate((el: Element) => el === document.activeElement && getComputedStyle(el).outlineStyle === 'solid'));
  await wife.keyboard.press('Enter');
  assert.equal((await wife.request.get(`${url}/api/state`)).status(), 401, 'Adult participation checkbox remains required');
  await wife.getByRole('checkbox').check();
  await button(wife, 'Enter').press('Enter');
  await wife.getByRole('heading', { name: 'Waiting for the second player' }).waitFor();
  await focused(wife, 'private-game-title');
  await husband.locator('select[name="role"]').selectOption('husband');
  if(protectedEntry)await husband.getByLabel('סיסמת התפקיד').fill(process.env.HR_HUSBAND_KEY);
  await husband.getByRole('checkbox').check();
  await button(husband, 'כניסה').press('Enter');
  await husband.getByRole('region', { name: 'הצעד הבא' }).waitFor();
  await focused(husband, 'private-game-title');
  const invitations = await husband.getByRole('heading', { name: 'ההזמנות שלכם', exact: true }).boundingBox();
  assert.ok(invitations && invitations.y + invitations.height <= 667, 'Invitations heading fits on the first mobile screen');
  await capture(husband, 'private-game-375-he');
  await button(husband, 'English').click();
  await noOverflow(husband);
  await capture(husband, 'private-game-375-en');

  const controls = wife.getByRole('region', { name: 'Session controls' });
  const sessions = async () => (await (await wife.request.get(`${url}/api/state`)).json()).sessions as {
    id: string; status: string; started: boolean; approvals: string[]; points: number; missions: { status: string }[];
  }[];
  const snapshot = async () => (await sessions()).find(session => session.status === 'active')!;
  const session = await snapshot();
  // Disable the periodic fallback so this check can only pass with a live event.
  await wife.addInitScript(()=>{
    const original=window.setInterval.bind(window);
    window.setInterval=((fn:TimerHandler,ms?:number,...args:unknown[])=>ms===5000?0:original(fn,ms,...args)) as typeof window.setInterval;
  });
  await wife.reload();
  await controls.waitFor();
  const shortcut=button(wife,'Enable notifications');
  await shortcut.waitFor();
  assert.equal(await wife.locator('.private-preferences').evaluate((el:HTMLDetailsElement)=>el.open),false);
  await desktop.grantPermissions(['notifications'],{origin:url});
  await shortcut.click();
  await shortcut.waitFor({state:'hidden'});
  assert.equal(await wife.evaluate(()=>Notification.permission),'granted');
  await wife.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    const post=ServiceWorker.prototype.postMessage;
    (window as any).alertIds=[];
    ServiceWorker.prototype.postMessage=function(data:any,...args:any[]){
      if(data.type==='private-update')(window as any).alertIds.push(data.id);
      return post.call(this,data,args[0]);
    };
  });
  const sendMessage=async(page:any,text:string)=>{
    const result=await page.request.post(`${url}/api/sessions/${session.id}/message`,{
      headers:{Origin:url},data:{text,key:crypto.randomUUID()},
    });
    assert.equal(result.status(),200);
  };
  await sendMessage(husband,'A private message that must not appear on the lock screen');
  await wife.waitForFunction(()=>(window as any).alertIds.length>0,undefined,{timeout:4500,polling:100});
  const alert=await wife.evaluate(async()=>{
    const registration=await navigator.serviceWorker.ready;
    for(let i=0;i<60;i++){
      const [note]=await registration.getNotifications({tag:'hr-private-update'});
      if(note)return {title:note.title,body:note.body,id:note.data.id};
      await new Promise(resolve=>setTimeout(resolve,30));
    }
    throw new Error('The browser did not display the live alert');
  });
  assert.equal(alert.title,'New update');
  assert.equal(alert.body,'Open the site to view it.');
  assert.ok(alert.id);
  await sendMessage(wife,'My own reply');
  await wife.getByRole('navigation').getByRole('button',{name:'Messages'}).click();
  await wife.getByText('My own reply',{exact:true}).waitFor();
  assert.deepEqual(await wife.evaluate(()=>(window as any).alertIds),[alert.id]);
  await button(wife,'Tonight').click();
  console.log('PASS private live notifications: Chromium service worker, no polling, discreet alert, no self-notification');
  assert.equal(session.status, 'active');
  assert.equal(session.started, true);
  assert.deepEqual(session.approvals, []);
  await controls.getByRole('button', { name: 'Pause my play' }).waitFor();
  await wife.getByText('There’s no active invitation.', { exact: true }).waitFor();
  await capture(wife, 'private-game-desktop-en');
  await auditAccessibility(wife, 'Private dashboard, English desktop');
  const title = wife.getByLabel('Title', { exact: true });

  const plannerName = 'Plan tonight’s invitation';
  const planner = wife.getByRole('region', { name: plannerName, exact: true });
  await planner.getByRole('heading', { name: plannerName, exact: true }).waitFor();
  await button(planner,'Three more ideas').click();
  await planner.getByRole('button',{name:/^Just how I like it/}).waitFor();
  await button(planner,'Previous ideas').click();
  await button(planner,'How are we right now?').click();
  await wife.getByLabel('Available minutes',{exact:true}).waitFor();
  await wife.locator('#mission-composer > summary').click();
  await title.waitFor();
  await wife.locator('#mission-composer > summary').click();
  await planner.waitFor();
  await wife.setViewportSize({ width: 375, height: 667 });
  await button(wife, 'עברית').click();
  await wife.locator('.storybook-choice').first().waitFor();
  assert.equal(await wife.locator('html').getAttribute('dir'), 'rtl');
  await noOverflow(wife);
  await capture(wife, 'private-tonight-375-he');
  await button(wife, 'English').click();
  await wife.setViewportSize({ width: 1365, height: 900 });

  await planner.getByRole('button', { name: /^Only when I say so/ }).press('Enter');
  assert.ok(await title.evaluate((el: Element) => el === document.activeElement));
  const missionText = wife.getByLabel('Mission text and boundaries');
  const presetTitle = await title.inputValue();
  const presetText = await missionText.inputValue();
  assert.ok(!presetText.includes('['), 'A first invitation needs no placeholder editing');
  assert.ok(presetTitle.trim(), 'Selecting a story prefills the mission title');
  assert.ok(presetText.trim(), 'Selecting a story prefills the mission text');
  assert.deepEqual((await snapshot()).missions, [], 'Selecting a story does not create or send a mission');

  const editedTitle = `${presetTitle} (our version)`;
  const editedText = `${presetText}\nLet’s choose a time together.`;
  await title.fill(editedTitle);
  await missionText.fill(editedText);
  await wife.getByText('Advanced options', { exact: true }).click();
  assert.equal(await wife.locator('#mission-composer select[name="completionStyle"]').inputValue(), 'simple');
  await wife.getByLabel('Points on approved completion', { exact: true }).fill('5');
  await wife.getByLabel('Secret until sent explicitly', { exact: false }).check();
  await button(wife, 'Save draft only').click();
  await wife.getByRole('heading', { name: editedTitle, exact: true }).waitFor();
  assert.equal((await snapshot()).missions[0].status, 'draft', 'Saving a story draft does not send it');
  const current = husband.getByRole('region', { name: 'Current invitation', exact: true });
  assert.equal(await husband.getByRole('heading', { name: editedTitle, exact: true }).count(), 0);
  await button(wife, 'Send now').click();
  await button(husband, 'Reveal invitation').waitFor();
  assert.equal(await button(husband, 'Accept invitation').count(), 0);
  await button(husband, 'Reveal invitation').click();
  await current.getByRole('heading', { name: editedTitle, exact: true }).waitFor();
  assert.ok((await current.innerText()).includes('Let’s choose a time together.'), 'The recipient sees the edited mission text');
  assert.equal((await snapshot()).missions[0].status, 'pending');
  assert.equal(await button(husband, 'Done').count(), 0);
  const nav = husband.getByRole('navigation');
  const more = nav.getByRole('button', { name: /^More\b/ });
  const updates = nav.getByRole('button', { name: /^Updates\b/ });
  assert.equal(await more.getAttribute('aria-expanded'), 'false');
  assert.equal(await updates.isVisible(), false);
  await more.press('Enter');
  await updates.press('Enter');
  assert.equal(await updates.getAttribute('aria-current'), 'page');
  await husband.getByRole('heading', { name: 'Session history', exact: true }).waitFor();
  await nav.getByRole('button', { name: 'Messages', exact: true }).click();
  assert.equal(await more.getAttribute('aria-expanded'), 'false');
  assert.equal(await nav.getByRole('button', { name: 'Messages', exact: true }).getAttribute('aria-current'), 'page');
  await button(husband, 'View current invitation').press('Enter');
  const article = current.locator('article');
  const articleId = await article.getAttribute('id');
  assert.ok(articleId);
  await focused(husband, articleId);
  assert.equal(await article.evaluate((el: Element) => getComputedStyle(el).outlineStyle), 'solid');
  await button(husband, 'Accept invitation').click();
  await button(husband, 'Done').waitFor();
  assert.equal((await snapshot()).missions[0].status, 'acknowledged');
  await button(husband, 'Pause my play').click();
  await button(husband, 'Release my pause').waitFor();
  assert.equal(await button(husband, 'Done').isDisabled(), true);
  await button(husband, 'Release my pause').click();
  await button(husband, 'Done').click();
  const wifeNav = wife.getByRole('navigation');
  await wife.getByRole('navigation').getByRole('button', { name: 'Dashboard', exact: true }).click();
  const review = wife.locator('.dashboard-attention');
  await review.getByText('Needs attention', { exact: true }).waitFor();
  await review.getByText('Return for revision',{exact:true}).click();
  await review.locator('textarea[name=reason]').fill('Please tell me which song you chose.');
  await button(review,'Send revision request').click();
  await husband.getByText('Please tell me which song you chose.',{exact:true}).waitFor();
  assert.equal((await snapshot()).points,0);
  await button(husband,'Done').click();
  await review.getByRole('button', { name: 'Approve and award once', exact: true }).click();
  await button(husband,'Loved it').click();
  await husband.getByText('Feedback saved: Loved it',{exact:true}).waitFor();
  await husband.locator('a[href="#reflection-repeat"]').click();
  await husband.locator('#reflection-repeat').waitFor();
  await wife.getByRole('navigation').getByRole('button', { name: 'Rewards & wishes', exact: true }).click();
  await wife.getByText('His points to spend on rewards: 5', { exact: true }).waitFor();
  assert.equal((await snapshot()).points, 5);
  await button(wifeNav, 'Tonight').click();
  const bookmark = wife.getByRole('region', { name: 'Last approved invitation' });
  await bookmark.getByRole('button', { name: /Keep .* in the trophy case/i }).click();
  await bookmark.getByRole('button', { name: 'Dismiss', exact: true }).click();
  await bookmark.waitFor({ state: 'hidden' });
  await planner.getByRole('button', { name: /^Use a favorite as a draft/ }).waitFor();
  for (const page of [wife, husband]) {
    await page.getByRole('navigation').getByRole('button', { name: 'Dashboard', exact: true }).click();
    await noOverflow(page);
  }
  await capture(wife, 'private-dashboard-desktop-en');
  await capture(husband, 'private-dashboard-375-en');
  await husband.getByText('Preferences', { exact: true }).click();
  await button(husband, 'High contrast').press('Enter');
  assert.equal(await button(husband, 'High contrast').getAttribute('aria-pressed'), 'true');
  await button(wife, 'Archive & new session').click();
  const archive = wife.getByRole('dialog', { name: 'Archive and start a new session?' });
  const restarted = wife.waitForResponse((response: any) => response.url().endsWith('/restart') && response.request().method() === 'POST');
  await archive.getByRole('button', { name: 'Archive and start a new session', exact: true }).click();
  assert.equal((await restarted).status(), 200);
  const fresh = await snapshot();
  assert.notEqual(fresh.id, session.id);
  assert.deepEqual(fresh.missions, []);
  assert.equal(fresh.points, 5);
  assert.equal((await sessions()).find(item => item.id === session.id)?.status, 'stopped');
  await button(husband, 'Sign out').click();
  await focused(husband, 'private-entry-title');
  assert.equal(await husband.evaluate(() => scrollY), 0);
  assert.equal((await husband.request.get(`${url}/api/state`)).status(), 401);
  const demo = await phone.newPage();
  await demo.setViewportSize({ width: 320, height: 640 });
  await demo.goto(`${url}/legacy/`);
  await demo.getByRole('link', { name: 'Skip to main content' }).press('Enter');
  await focused(demo, 'demo-content');
  await demo.getByLabel('Session name', { exact: true }).waitFor();
  await auditAccessibility(demo, 'Archived demo: session setup');
  const views = demo.getByRole('navigation', { name: 'Demo views' });
  await button(views, 'Her Command Center').press('Enter');
  assert.equal(await button(views, 'Her Command Center').getAttribute('aria-current'), 'true');
  assert.ok(await demo.getByRole('heading', { name: 'Her Command Center' }).evaluate((element: Element) => element === document.activeElement));
  await demo.getByLabel('Category', { exact: true }).waitFor();
  await auditAccessibility(demo, 'Archived demo: mission authoring');
  await button(views, 'Agreements & Boundaries').press('Enter');
  await demo.getByLabel('Proposed change', { exact: true }).waitFor();
  await auditAccessibility(demo, 'Archived demo: boundaries');
  await noOverflow(demo);
  await demo.getByRole('link', { name: 'Accessibility statement' }).press('Enter');
  const demoStatement = demo.getByRole('dialog', { name: 'Accessibility statement' });
  await demoStatement.waitFor();
  await demo.keyboard.press('Escape');
  await demoStatement.waitFor({ state: 'hidden' });
  assert.ok(await button(demo, 'Accessibility statement').evaluate((element: Element) => element === document.activeElement));
  assert.deepEqual(errors, []);
  console.log('PASS private UX: desktop + 375px Hebrew/English, above-fold role entry, keyboard/focus, entry contrast, reduced motion, screen veil, role pairing, story preset draft/send/accept, pause, review/points and sign-out');
} finally {
  if (browser) await browser.close();
  if (server) { server.closeAllConnections(); await new Promise<void>(resolve => server!.close(() => resolve())); }
  await pool.end();
  await db.stop();
  await rm(directory, { recursive: true, force: true });
}
