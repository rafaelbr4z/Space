// Receber do navegador: o que a extensão manda cai no Unsorted do Home; primeira vez pede para conectar; janela "Save from your browser".
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; process.on('exit', () => { if (!printed) for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); });
const PNG64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
await ctx.route(/^https?:\/\/(?!localhost)/, r => r.abort()); // sem internet: nada de prévia de verdade
await p.goto(url); await p.waitForTimeout(1300);
const ev = (f, a) => p.evaluate(f, a);
const EXT = 'chrome-extension://abcdefghijklmnopabcdefghijklmnop', EXT2 = 'chrome-extension://ponmlkjihgfedcbaponmlkjihgfedcba';
const inbox = () => ev(() => { const s = window.__space.S; return Object.values(s.els).filter(e => e.parentId === s.root && e.section === 'inbox' && !e.trashed).sort((a, b) => a.index - b.index).map(e => ({ id: e.id, type: e.type, c: e.content })); });
const modalOpen = () => ev(() => document.querySelector('#modal').classList.contains('open'));
const recv = (origin, body) => ev(([o, bd]) => window.__spaceCap.receive(o, bd), [origin, body]);
const n0 = (await inbox()).length;

// ---- quem pode mandar ----
for (const [name, origin] of [['a website', 'https://evil.example'], ['localhost', 'http://localhost:3000'], ['no origin', null], ['a malformed extension id', 'chrome-extension://short'], ['an id with a suffix', EXT + '.evil.example']])
  ok('refuses ' + name, (await recv(origin, { items: [{ kind: 'link', url: 'https://a.com' }] })) === false && !(await modalOpen()));
ok('refuses a body that is not JSON', (await recv(EXT, '{oops')) === false);
ok('nothing was added by refused senders', (await inbox()).length === n0);

// ---- primeira vez: pergunta ----
ok('unknown extension is accepted for review', (await recv(EXT, JSON.stringify({ items: [{ kind: 'link', url: 'https://example.com/first', title: 'First' }] }))) === true);
await p.waitForTimeout(150);
ok('asks to connect before saving anything', await ev(() => /Connect the browser extension\?/.test(document.querySelector('#modal-box h2')?.textContent || '')) && (await inbox()).length === n0);
await p.screenshot({ path: 'test/capture-ask.png' });
await p.click('#capno'); await p.waitForTimeout(150);
ok('Not now saves nothing and connects nothing', (await inbox()).length === n0 && await ev(() => window.__spaceCap.state().allowed.length === 0) && !(await modalOpen()));
await recv(EXT, { items: [{ kind: 'link', url: 'https://example.com/a', title: 'A page' }] }); await p.waitForTimeout(100);
await recv(EXT, { items: [{ kind: 'page', url: 'https://example.com/b', title: 'B page' }] }); await p.waitForTimeout(100);
ok('still asking while more items arrive', await ev(() => document.querySelectorAll('#capyes').length === 1));
await p.click('#capyes'); await p.waitForTimeout(400);
let box = await inbox();
ok('Connect saves everything that was waiting to Unsorted', box.length === n0 + 2 && box.slice(0, 2).every(e => e.type === 'link'), JSON.stringify(box.slice(0, 2)));
ok('newest item is on top', box[0].c.url === 'https://example.com/b' && box[1].c.url === 'https://example.com/a');
ok('extension is remembered and shown as connected', await ev(o => { const c = window.__spaceCap.state(); return c.allowed.includes(o) && window.__spaceCap.connected() && c.setupSeen === 1; }, EXT));
ok('tells the user it connected', await ev(() => /connected|Saved from your browser|saved from your browser/.test(document.querySelector('#toast')?.textContent || document.body.innerText)));

// ---- depois de conectada: cada tipo ----
await recv(EXT, { items: [{ kind: 'image', url: 'https://img.example.com/pic.jpg', pageUrl: 'https://example.com/p', title: 'P' }] }); await p.waitForTimeout(250);
box = await inbox();
ok('image arrives as an image card, no question asked', box[0].type === 'image' && (box[0].c.url === 'https://img.example.com/pic.jpg') && !(await modalOpen()), JSON.stringify(box[0]));
await recv(EXT, { items: [{ kind: 'image', url: 'data:image/png;base64,' + PNG64, pageUrl: 'https://www.google.com/search?q=x' }] }); await p.waitForTimeout(500);
box = await inbox();
ok('embedded image (data:) is stored as a real image', box[0].type === 'image' && !!box[0].c.blobId && box[0].c.w === 1 && box[0].c.h === 1, JSON.stringify(box[0]));
await ev(([o, d]) => { window.__spaceCap.receive(o, { items: [{ kind: 'image', url: d }] }); window.__spaceCap.receive(o, { items: [{ kind: 'link', url: 'https://example.com/right-after-image' }] }); }, [EXT, 'data:image/png;base64,' + PNG64]); await p.waitForTimeout(600);
box = await inbox();
ok('deliveries keep their order even when an image takes a moment', box[0].c.url === 'https://example.com/right-after-image' && box[1].type === 'image' && !!box[1].c.blobId, JSON.stringify(box.slice(0, 2)));
await recv(EXT, { items: [{ kind: 'text', text: 'First line\nSecond <img src=x onerror=alert(1)> line', pageUrl: 'https://example.com/article', title: 'An article' }] }); await p.waitForTimeout(250);
box = await inbox();
ok('selected text becomes a note with its source', box[0].type === 'note' && /<p>First line<\/p><p>Second/.test(box[0].c.html) && /An article/.test(box[0].c.html) && /example\.com\/article/.test(box[0].c.html), box[0].c.html);
ok('text from a page cannot inject HTML', !/<img/i.test(box[0].c.html) && /&lt;img/.test(box[0].c.html));
await recv(EXT, { items: [{ kind: 'video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', title: 'Video' }] }); await p.waitForTimeout(250);
box = await inbox();
ok('video page arrives as a link card', box[0].type === 'link' && /youtube\.com\/watch/.test(box[0].c.url));
const before = (await inbox()).length;
await recv(EXT, { items: [{ kind: 'link', url: 'javascript:alert(1)' }, { kind: 'image', url: 'blob:https://x/1' }, { kind: 'text', text: '' }, null, { kind: 'link' }] }); await p.waitForTimeout(250);
ok('unsafe or empty items are ignored', (await inbox()).length === before);
await recv(EXT, { items: Array.from({ length: 80 }, (_, i) => ({ kind: 'link', url: 'https://example.com/many/' + i })) }); await p.waitForTimeout(700);
ok('one delivery adds at most 50 items', (await inbox()).length === before + 50, String((await inbox()).length - before));
ok('a delivery is one undo step', await ev(() => { const s = window.__space.S; return s.undo.length > 0; }));

// ---- cai no Home mesmo com outro quadro aberto ----
const bid = await ev(() => { const s = window.__space; s.commit(); const e = s.mk('board', { content: { title: 'Elsewhere' } }); e.parentId = s.S.root; e.section = 'canvas'; e.x = 400; e.y = 300; s.S.els[e.id] = e; s.save(); s.render(); s.openBoard(e.id); return e.id; });
await p.waitForTimeout(300);
const cur = await ev(() => window.__space.S.cur);
await recv(EXT, { items: [{ kind: 'link', url: 'https://example.com/while-elsewhere' }] }); await p.waitForTimeout(300);
box = await inbox();
ok('lands in Home Unsorted even with another board open', cur === bid && box[0].c.url === 'https://example.com/while-elsewhere' && await ev(id => !Object.values(window.__space.S.els).some(e => e.parentId === id), bid));
await ev(() => window.__space.openBoard(window.__space.S.root)); await p.waitForTimeout(300);
await p.screenshot({ path: 'test/capture-unsorted.png' });

// ---- Unsorted cheio: os cartões não espremem, a lista rola ----
await p.click('#inbox-btn, #inboxbtn, [data-act="inbox"]', { timeout: 1500 }).catch(() => p.mouse.click(1336, 76)); await p.waitForTimeout(700);
const full = await ev(() => { const l = document.querySelector('#inbox .il'); const els = [...l.querySelectorAll('.el')]; return { n: els.length, squeezed: els.filter(e => e.scrollHeight - e.getBoundingClientRect().height > 1.5).length, scrolls: l.scrollHeight > l.clientHeight + 50, shown: !!l.offsetParent }; });
ok('a full Unsorted scrolls instead of squeezing the cards', full.shown && full.n > 50 && full.squeezed === 0 && full.scrolls, JSON.stringify(full));
await p.screenshot({ path: 'test/capture-unsorted.png' });
await p.keyboard.press('Escape'); await ev(() => { const c = [...document.querySelectorAll('#inbox .hbtn')].find(x => x.textContent === 'Close'); if (c && c.offsetParent) c.click(); }); await p.waitForTimeout(300);

// ---- outra extensão: pergunta de novo ----
await recv(EXT2, { items: [] }); await p.waitForTimeout(150);
ok('a different extension has to be approved too', await ev(() => !!document.querySelector('#capyes')) && await modalOpen());
await p.click('#capno'); await p.waitForTimeout(100);

// ---- janela "Save from your browser" ----
// (a segunda extensão já foi vista e recusada, então a janela abriria no modo "só Connect"; aqui pedimos os passos, como o botão Show the install steps)
await ev(() => { window.__spaceCap.state().lastSeen = 0; window.__spaceCap.setup(true, true); }); await p.waitForTimeout(200);
const st = await ev(() => ({ h: document.querySelector('.capset h2')?.textContent, steps: document.querySelectorAll('.capsteps li').length, later: document.querySelector('#capdone')?.textContent, done: document.querySelector('#capdone2')?.textContent, status: document.querySelector('.capst span')?.textContent, on: document.querySelector('.capst').classList.contains('on'), text: document.querySelector('.capset').innerText }));
ok('setup window explains the extension in 4 steps', st.h === 'Save from your browser' && st.steps === 4 && /chrome:\/\/extensions/.test(st.text) && /Developer mode/.test(st.text) && /Goat Space Extension/.test(st.text) && /Connect/.test(st.text), JSON.stringify(st));
ok('first run offers Do this later and Done', st.later === 'Do this later' && st.done === 'Done');
ok('in the browser preview it says the extension needs the desktop app', st.status === 'The extension connects in the desktop app' && !st.on, st.status);
await p.screenshot({ path: 'test/capture-setup.png' });
await p.click('#capcopy'); await p.waitForTimeout(150);
ok('Copy address answers with a hint', await ev(() => /chrome:\/\/extensions|Address copied/.test(document.querySelector('#toast')?.textContent || '')), await ev(() => document.querySelector('#toast')?.textContent));
await recv(EXT, { items: [] }); await p.waitForTimeout(150);
ok('status turns to connected when the extension says hello', await ev(() => document.querySelector('.capst')?.classList.contains('on') && document.querySelector('.capst span').textContent === 'Extension connected'));
await p.click('#capdone2'); await p.waitForTimeout(150);
ok('Done closes the window', !(await modalOpen()));

// ---- aparece depois das boas-vindas e fica no perfil ----
await ev(() => window.__spaceProf.welcome(false)); await p.waitForTimeout(200);
await p.fill('#welname', 'Ana'); await p.click('#welgo'); await p.waitForTimeout(600);
ok('after the welcome, the extension step opens by itself', await modalOpen() && await ev(() => document.querySelector('.capset h2')?.textContent === 'Save from your browser'));
await p.click('#capdone'); await p.waitForTimeout(150);
ok('Do this later closes it', !(await modalOpen()));
await p.click('#me'); await p.waitForTimeout(250);
const pb = await ev(() => [...document.querySelectorAll('.profpop button')].map(x => x.textContent));
ok('profile has a Browser extension button', pb.includes('Browser extension'), pb.join(','));
await p.screenshot({ path: 'test/capture-profile.png' });
await ev(() => [...document.querySelectorAll('.profpop button')].find(x => x.textContent === 'Browser extension').click()); await p.waitForTimeout(250);
ok('it reopens the setup with a single Close button', await ev(() => document.querySelector('#capdone')?.textContent === 'Close' && !document.querySelector('#capdone2')));
await ev(() => { document.documentElement.dataset.theme = 'dark'; }); await p.waitForTimeout(150);
await p.screenshot({ path: 'test/capture-setup-dark.png' });
await p.click('#capdone'); await ev(() => { delete document.documentElement.dataset.theme; });

// ---- sobrevive a recarregar ----
await p.waitForTimeout(700); await p.reload(); await p.waitForTimeout(1300);
ok('connection and items survive a reload', await ev(o => window.__spaceCap.state().allowed.includes(o), EXT) && (await inbox()).length >= before + 51);
ok('no page errors', errs.length === 0, errs.join(' | '));

// ---- no app de desktop: escuta o evento e avisa que está pronto (Tauri simulado) ----
const p2 = await (await b.newContext({ viewport: { width: 1200, height: 800 } })).newPage(); const errs2 = []; p2.on('pageerror', e => errs2.push(e.message));
await p2.addInitScript(() => {
  const log = window.__tlog = { listen: [], emit: [], reveal: [] };
  const any = () => new Proxy(function () { }, { get: (_t, k) => k === 'then' ? undefined : any(), apply: () => Promise.resolve(undefined) });
  const T = { event: { listen: (n, cb) => { log.listen.push(n); (window.__tcb = window.__tcb || {})[n] = cb; return Promise.resolve(() => { }); }, emit: n => { log.emit.push(n); return Promise.resolve(); } }, path: { appDataDir: async () => '/Users/ana/Library/Application Support/com.rafaelbraz.space', join: async (...a) => a.join('/') }, opener: { revealItemInDir: async x => { log.reveal.push(x); }, openUrl: async () => { } } };
  window.__TAURI__ = new Proxy(T, { get: (t, k) => k in t ? t[k] : any() });
});
await p2.goto(url); await p2.waitForTimeout(1500);
const t = await p2.evaluate(() => window.__tlog);
ok('desktop: listens for captures, then says it is ready', t.listen.includes('capture') && t.emit.includes('capture-ready'), JSON.stringify(t));
await p2.evaluate(o => window.__tcb.capture({ payload: { origin: o, body: JSON.stringify({ items: [{ kind: 'link', url: 'https://example.com/from-bridge' }] }) } }), EXT); await p2.waitForTimeout(200);
ok('desktop: an event from the bridge opens the connect question', await p2.evaluate(() => !!document.querySelector('#capyes')));
await p2.click('#capyes'); await p2.waitForTimeout(300);
ok('desktop: the item lands in Unsorted', await p2.evaluate(() => { const s = window.__space.S; return Object.values(s.els).some(e => e.parentId === s.root && e.section === 'inbox' && e.type === 'link' && e.content.url === 'https://example.com/from-bridge'); }));
await p2.evaluate(() => window.__spaceCap.setup(false)); await p2.waitForTimeout(200);
ok('desktop: setup has a Show the folder button and live status', await p2.evaluate(() => !!document.querySelector('#capfolder') && document.querySelector('.capst span').textContent === 'Extension connected'));
await p2.click('#capfolder'); await p2.waitForTimeout(200);
ok('desktop: Show the folder reveals the extension folder', (await p2.evaluate(() => window.__tlog.reveal))[0] === '/Users/ana/Library/Application Support/com.rafaelbraz.space/Goat Space Extension', JSON.stringify(await p2.evaluate(() => window.__tlog.reveal)));
await p2.screenshot({ path: 'test/capture-setup-desktop.png' });
ok('desktop: no page errors', errs2.length === 0, errs2.join(' | '));

await b.close(); printed = true;
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);
