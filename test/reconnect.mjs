// Extensão já instalada: depois de zerar o Space a janela só oferece Connect; e quando algo chega do navegador o sistema avisa, com som.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; const print = () => { if (printed) return; printed = true; for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); console.log(`\n${res.filter(r => r[0] === 'PASS').length}/${res.length} passed`); }; process.on('exit', print);
const fake = () => { window.__notes = []; const any = () => new Proxy(function () { }, { get: (_t, k) => k === 'then' ? undefined : any(), apply: () => Promise.resolve(undefined) });
  const T = { event: { listen: () => Promise.resolve(() => { }), emit: () => Promise.resolve() }, notification: { isPermissionGranted: async () => true, requestPermission: async () => 'granted', sendNotification: async o => { window.__notes.push(o); } } };
  window.__TAURI__ = new Proxy(T, { get: (t, k) => k in t ? t[k] : any() }); };
const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)' });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(fake);
await p.goto(url); await p.waitForTimeout(1000);
const ev = (f, a) => p.evaluate(f, a);
const A = 'chrome-extension://' + 'abcdefghijklmnop'.repeat(2);
const modalTxt = () => ev(() => document.querySelector('#modal.open .box')?.innerText || '');
// 1. Space novo, extensão nunca vista: a janela mostra os passos de instalação
await ev(() => window.__spaceCap.setup(true)); await p.waitForTimeout(250);
ok('with no extension ever seen the window shows the install steps', /Open the extensions page/.test(await modalTxt()) && !(await p.$('#caprec')));
await p.click('#capdone'); await p.waitForTimeout(150);
// 2. a extensão aparece, o Braz conecta
await ev(o => window.__spaceCap.receive(o, JSON.stringify({ items: [] })), A); await p.waitForTimeout(250);
await p.click('#capyes'); await p.waitForTimeout(250);
ok('the extension connects the usual way', (await ev(() => window.__spaceCap.state().allowed.length)) === 1 && (await ev(() => window.__spaceCap.known().length)) === 0);
// 3. Reset: o documento volta a zero, a anotação da extensão fica
await ev(() => { const s = window.__space; delete s.S.meta.capture; s.save(); }); await p.waitForTimeout(100);
ok('after a reset the app still knows that extension is in the browser', (await ev(() => window.__spaceCap.known())).join() === A && (await ev(() => window.__spaceCap.state().allowed.length)) === 0);
await ev(() => window.__spaceCap.setup(true)); await p.waitForTimeout(300);
const t3 = await modalTxt(); const btns = await ev(() => [...document.querySelectorAll('#modal.open .capacts .btn')].map(x => ({ t: x.textContent, h: Math.round(x.getBoundingClientRect().height), w: Math.round(x.getBoundingClientRect().width), y: Math.round(x.getBoundingClientRect().top) })));
ok('so the window only offers Connect, with no install steps', /already in your browser/.test(t3) && !/Developer mode/.test(t3) && btns.map(x => x.t).join('|') === 'Connect|Show the install steps|Do this later', btns.map(x => x.t).join('|'));
ok('the three actions are stacked, 36px tall, 8px apart, full width', btns.every(x => x.h === 36 && x.w === btns[0].w) && btns[1].y - btns[0].y === 44 && btns[2].y - btns[1].y === 44, JSON.stringify(btns));
await p.screenshot({ path: 'test/reconnect.png' });
await p.click('#capsteps2'); await p.waitForTimeout(250);
ok('the install steps are one click away', /Open the extensions page/.test(await modalTxt()));
await p.click('#capdone'); await p.waitForTimeout(150); await ev(() => window.__spaceCap.setup(false)); await p.waitForTimeout(250);
await p.click('#caprec'); await p.waitForTimeout(300);
const c5 = await ev(() => ({ c: window.__spaceCap.state(), open: document.querySelector('#modal').classList.contains('open'), on: window.__spaceCap.connected() }));
ok('Connect reconnects that extension at once and closes the window', c5.c.allowed.join() === A && !c5.open && c5.on && c5.c.setupSeen === 1, JSON.stringify(c5));
// 4. chegou do navegador com o app atrás: notificação do sistema com som
await ev(() => { document.hasFocus = () => false; }); const inbox0 = await ev(() => window.__space.inboxKids ? 0 : 0);
await ev(o => window.__spaceCap.receive(o, JSON.stringify({ items: [{ kind: 'page', url: 'https://example.com/a', title: 'A reference worth keeping' }] })), A); await p.waitForTimeout(500);
let n = await ev(() => window.__notes);
ok('saving from the browser with the app behind shows a system notification with a sound', n.length === 1 && n[0].title === 'Saved to Goat Space' && n[0].body === 'A reference worth keeping · In Unsorted, on Home' && n[0].sound === 'Glass', JSON.stringify(n));
await ev(o => window.__spaceCap.receive(o, JSON.stringify({ items: [{ kind: 'page', url: 'https://example.com/b', title: 'B' }, { kind: 'page', url: 'https://example.com/c', title: 'C' }] })), A); await p.waitForTimeout(500);
n = await ev(() => window.__notes);
ok('several at once make one notification', n.length === 2 && n[1].title === '2 items saved to Goat Space' && n[1].body === 'In Unsorted, on Home', JSON.stringify(n[1]));
await ev(() => { document.hasFocus = () => true; });
await ev(o => window.__spaceCap.receive(o, JSON.stringify({ items: [{ kind: 'page', url: 'https://example.com/d', title: 'D' }] })), A); await p.waitForTimeout(500);
ok('with Goat Space in front there is no system notification, only the notice inside the app', (await ev(() => window.__notes.length)) === 2);
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); print();
