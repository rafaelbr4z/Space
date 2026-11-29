// A extensão do Chrome de verdade, carregada num Chromium de teste, falando com a ponte de verdade (bridge.rs compilado),
// e o que a ponte repassa entrando no app. Só o "emit" do Tauri fica de fora (esse é conferido no app instalado).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn, execFileSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
const root = process.cwd(), ext = root + '/extension';
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; const print = () => { if (printed) return; printed = true; for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`); };
const wait = ms => new Promise(r => setTimeout(r, ms));

// ponte de verdade
const rustc = ['/root/.cargo/bin/rustc', 'rustc'].find(c => { try { execFileSync(c, ['--version']); return true; } catch { return false; } });
if (!rustc) { console.log('SKIP: rustc not found, the real bridge cannot be built here'); process.exit(0); }
execFileSync(rustc, ['--edition', '2021', '-A', 'dead_code', root + '/test/bridge_main.rs', '-o', '/tmp/goat_bridge_main']);
let bridge = null; const got = [];
const startBridge = async () => { bridge = spawn('/tmp/goat_bridge_main'); let buf = ''; bridge.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const [origin, body] = buf.slice(0, i).split('\t'); got.push({ origin, body }); buf = buf.slice(i + 1); } }); await wait(400); };
const stopBridge = async () => { if (bridge) { bridge.kill(); bridge = null; await wait(300); } };
// uma página comum da web (para o aviso na página e para provar que site nenhum fala com a ponte)
const site = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>Reference page</title><body style="font:16px sans-serif;padding:40px"><h1>Reference page</h1><p id="t">First paragraph.</p><p>Second paragraph.</p></body>'); });
await new Promise(r => site.listen(0, '127.0.0.1', r)); const SITE = 'http://127.0.0.1:' + site.address().port + '/';

const ctx = await chromium.launchPersistentContext('/tmp/goat-ext-profile-' + Date.now(), { channel: 'chromium', headless: true, viewport: { width: 1100, height: 700 }, args: ['--disable-extensions-except=' + ext, '--load-extension=' + ext] });
process.on('exit', () => { try { bridge && bridge.kill(); } catch { } print(); });
try {
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker', { timeout: 15000 });
  const ID = new URL(sw.url()).host, ORIGIN = 'chrome-extension://' + ID;
  const g = (f, a) => sw.evaluate(f, a);
  ok('extension loads in Chrome with no manifest errors', /^[a-p]{32}$/.test(ID), ID);
  const man = JSON.parse(fs.readFileSync(ext + '/manifest.json', 'utf8'));
  ok('it only asks to talk to this computer, not to read websites', man.host_permissions.length === 1 && man.host_permissions[0] === 'http://127.0.0.1:47471/*' && !man.permissions.includes('tabs') && !JSON.stringify(man).includes('<all_urls>'));
  await wait(600);

  // ---- o que cada clique do menu vira ----
  const tab = { id: 1, url: 'https://site.example/page', title: 'A page' };
  const it = (id, info) => g(([i, n, t]) => self.__goat.itemFrom(i, n, t), [id, info, tab]);
  ok('image → image with its page', JSON.stringify(await it('gs-image', { srcUrl: 'https://cdn.example/a.jpg', pageUrl: tab.url })) === JSON.stringify({ kind: 'image', url: 'https://cdn.example/a.jpg', pageUrl: tab.url, title: 'A page' }));
  ok('embedded image (Google Images thumbnail) is sent whole', (await it('gs-image', { srcUrl: 'data:image/jpeg;base64,AAAA', pageUrl: tab.url })).url === 'data:image/jpeg;base64,AAAA');
  ok('an image the extension cannot read falls back to the page', (await it('gs-image', { srcUrl: 'blob:https://site.example/1', pageUrl: tab.url })).kind === 'page');
  ok('a huge embedded image falls back to the page', (await it('gs-image', { srcUrl: 'data:image/png;base64,' + 'A'.repeat(1500000), pageUrl: tab.url })).kind === 'page');
  ok('video file → its address', (await it('gs-video', { srcUrl: 'https://cdn.example/v.mp4', pageUrl: tab.url })).url === 'https://cdn.example/v.mp4');
  ok('streamed video → the page it is on', JSON.stringify(await it('gs-video', { srcUrl: 'blob:https://www.youtube.com/x', pageUrl: 'https://www.youtube.com/watch?v=1' })) === JSON.stringify({ kind: 'video', url: 'https://www.youtube.com/watch?v=1', title: 'A page' }));
  ok('link → link', (await it('gs-link', { linkUrl: 'https://other.example/x', pageUrl: tab.url })).url === 'https://other.example/x');
  ok('a javascript: link is not saved', (await it('gs-link', { linkUrl: 'javascript:alert(1)', pageUrl: tab.url })) === null);
  ok('selection → text with its source', JSON.stringify(await it('gs-text', { selectionText: '  Hello world ', pageUrl: tab.url })) === JSON.stringify({ kind: 'text', text: 'Hello world', pageUrl: tab.url, title: 'A page' }));
  ok('page → page', JSON.stringify(await it('gs-page', { pageUrl: tab.url })) === JSON.stringify({ kind: 'page', url: tab.url, title: 'A page' }));
  ok('a Chrome internal page cannot be saved', (await g(() => self.__goat.itemFrom('gs-page', { pageUrl: 'chrome://extensions/' }, { id: 1, url: 'chrome://extensions/', title: 'Extensions' }))) === null);
  ok('big deliveries are split into small batches', JSON.stringify(await g(() => self.__goat.batches(Array.from({ length: 45 }, (_, i) => ({ kind: 'link', url: 'https://e.com/' + i }))).map(b => b.length))) === '[20,20,5]'
    && JSON.stringify(await g(() => self.__goat.batches([{ url: 'x'.repeat(900000) }, { url: 'y'.repeat(900000) }, { url: 'z' }]).map(b => b.length))) === '[1,2]');

  // ---- app fechado: guarda ----
  const state = () => g(async () => ({ queue: (await chrome.storage.local.get({ queue: [] })).queue, badge: await chrome.action.getBadgeText({}), alarm: !!(await chrome.alarms.get('gs-flush')) }));
  ok('with the app closed, saving keeps the item in the extension', (await g(() => self.__goat.save({ kind: 'link', url: 'https://example.com/while-closed-1' }))) === 'queued');
  await g(() => self.__goat.save({ kind: 'link', url: 'https://example.com/while-closed-2' }));
  let s = await state();
  ok('the icon shows how many are waiting and a retry is scheduled', s.queue.length === 2 && s.badge === '2' && s.alarm, JSON.stringify({ n: s.queue.length, badge: s.badge, alarm: s.alarm }));
  const pop = await ctx.newPage(); await pop.setViewportSize({ width: 300, height: 260 }); await pop.goto(ORIGIN + '/popup.html'); await pop.waitForTimeout(700);
  let pt = await pop.evaluate(() => ({ t: document.querySelector('#stt').textContent, s: document.querySelector('#sts').textContent, cls: document.querySelector('#st').className }));
  ok('popup says the app is closed and how many items wait', pt.t === 'Goat Space is closed' && /2 items are saved here/.test(pt.s) && /off/.test(pt.cls), JSON.stringify(pt));
  await pop.screenshot({ path: 'test/extension-popup-closed.png' });

  // ---- app abre: entrega ----
  await startBridge();
  ok('when the app opens, what was waiting is delivered', (await g(() => self.__goat.flush())) === 0);
  await wait(300); s = await state();
  const first = got.filter(x => x.body.includes('while-closed'));
  ok('the bridge received both items, in order, from this extension', first.length === 1 && first[0].origin === ORIGIN && JSON.stringify(JSON.parse(first[0].body).items.map(i => i.url)) === JSON.stringify(['https://example.com/while-closed-1', 'https://example.com/while-closed-2']), JSON.stringify(got));
  ok('nothing is left waiting, icon is clean, retry is off', s.queue.length === 0 && s.badge === '' && !s.alarm, JSON.stringify(s));
  ok('with the app open, saving goes straight through', (await g(() => self.__goat.save({ kind: 'image', url: 'https://cdn.example/now.jpg', pageUrl: 'https://site.example/' }))) === 'sent');
  const n1 = got.length;
  ok('two saves at the same moment are not duplicated or lost', JSON.stringify(await g(() => Promise.all([self.__goat.save({ kind: 'link', url: 'https://example.com/r1' }), self.__goat.save({ kind: 'link', url: 'https://example.com/r2' })]))) === '["sent","sent"]' && (await wait(200), got.slice(n1).flatMap(x => JSON.parse(x.body).items).length === 2));

  // ---- popup com o app aberto ----
  await pop.reload(); await pop.waitForTimeout(700);
  pt = await pop.evaluate(() => ({ t: document.querySelector('#stt').textContent, cls: document.querySelector('#st').className }));
  ok('popup says connected', pt.t === 'Connected to Goat Space' && /on/.test(pt.cls), JSON.stringify(pt));
  ok('opening the popup says hello to the app (that is what triggers Connect the first time)', got.some(x => x.origin === ORIGIN && x.body === '{}'));
  await pop.screenshot({ path: 'test/extension-popup-open.png' });
  const sp = await pop.evaluate(() => new Promise(r => chrome.runtime.sendMessage({ type: 'savePage', tab: { url: 'https://site.example/article', title: 'An article' } }, r)));
  await wait(200);
  ok('Save this page sends the page', sp.result === 'sent' && sp.connected && got.some(x => x.body.includes('"kind":"page"') && x.body.includes('site.example/article')), JSON.stringify(sp));
  await pop.click('#save'); await pop.waitForTimeout(500);
  ok('a page that cannot be saved says so', (await pop.evaluate(() => document.querySelector('#stt').textContent)) === "This page can't be saved");

  // ---- clique do menu com texto selecionado: a ponte recebe ----
  const n2 = got.length;
  ok('menu click on selected text is sent', (await g(() => self.__goat.onMenu({ menuItemId: 'gs-text', selectionText: 'Selected words', pageUrl: 'https://site.example/page' }, { id: 999999, url: 'https://site.example/page', title: 'A page' }))) === 'sent' && (await wait(200), got.slice(n2).some(x => x.body.includes('Selected words'))));

  // ---- site nenhum fala com a ponte ----
  const web = await ctx.newPage(); await web.goto(SITE); const n3 = got.length;
  const tried = await web.evaluate(async () => { try { const r = await fetch('http://127.0.0.1:47471/capture', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ items: [{ kind: 'link', url: 'https://evil.example' }] }) }); return 'status ' + r.status; } catch (e) { return 'blocked'; } });
  const tried2 = await web.evaluate(async () => { try { await fetch('http://127.0.0.1:47471/capture', { method: 'POST', mode: 'no-cors', body: JSON.stringify({ items: [{ kind: 'link', url: 'https://evil.example' }] }) }); return 'sent blind'; } catch (e) { return 'blocked'; } });
  await wait(300);
  ok('a website cannot push anything through the bridge', got.length === n3, tried + ' / ' + tried2 + ' / ' + JSON.stringify(got.slice(n3)));

  // ---- aviso na página ----
  const src = fs.readFileSync(ext + '/background.js', 'utf8'); const fn = /function pageToast[\s\S]*?\n}\n/.exec(src)[0];
  await web.evaluate(([f, text]) => { (0, eval)('(' + f.trim() + ')')(text, false); }, [fn, 'Saved to Goat Space']); await web.waitForTimeout(400);
  ok('the page shows a small confirmation', await web.evaluate(() => { const d = document.getElementById('goat-space-toast'); return !!d && d.textContent === 'Saved to Goat Space' && getComputedStyle(d).position === 'fixed' && getComputedStyle(d).opacity === '1'; }));
  await web.screenshot({ path: 'test/extension-toast.png' });
  await web.waitForTimeout(2700);
  ok('and it goes away by itself', await web.evaluate(() => !document.getElementById('goat-space-toast')));

  // ---- app fecha de novo no meio: nada se perde ----
  await stopBridge();
  ok('if the app closes again, new saves wait again', (await g(() => self.__goat.save({ kind: 'link', url: 'https://example.com/after-close' }))) === 'queued' && (await state()).badge === '1');
  await startBridge(); const st2 = await g(() => self.__goat.status()); await wait(300);
  ok('and the next check-in delivers them', st2.connected && st2.queued === 0 && got.some(x => x.body.includes('after-close')), JSON.stringify(st2));

  // ---- do começo ao fim: o que a ponte repassou entra no app ----
  const app = await ctx.newPage(); const errs = []; app.on('pageerror', e => errs.push(e.message));
  await app.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, r => r.abort());
  await app.setViewportSize({ width: 1400, height: 900 }); await app.goto('file://' + root + '/test/index.html'); await app.waitForTimeout(1300);
  for (const x of got) await app.evaluate(([o, bd]) => window.__spaceCap.receive(o, bd), [x.origin, x.body]);
  await app.waitForTimeout(200);
  ok('app asks to connect this extension', await app.evaluate(() => !!document.querySelector('#capyes') && document.querySelector('#modal').classList.contains('open')));
  await app.click('#capyes'); await app.waitForTimeout(600);
  const inbox = await app.evaluate(() => { const s = window.__space.S; return Object.values(s.els).filter(e => e.parentId === s.root && e.section === 'inbox' && !e.trashed).map(e => e.type + ':' + (e.content.url || e.content.srcUrl || e.content.html || '')); });
  const want = ['while-closed-1', 'while-closed-2', 'cdn.example/now.jpg', 'example.com/r1', 'example.com/r2', 'site.example/article', 'Selected words', 'after-close'];
  ok('everything saved in Chrome is in Unsorted', want.every(w => inbox.some(i => i.includes(w))), JSON.stringify(inbox));
  ok('nothing from the website attempt got in', !inbox.some(i => i.includes('evil.example')));
  await app.screenshot({ path: 'test/extension-end-to-end.png' });
  ok('no page errors in the app', errs.length === 0, errs.join(' | '));
} catch (e) { ok('test ran to the end', false, String(e && e.stack || e).slice(0, 600)); }
await stopBridge(); site.close(); await ctx.close(); print();
process.exit(res.some(r => r[0] === 'FAIL') ? 1 : 0);
