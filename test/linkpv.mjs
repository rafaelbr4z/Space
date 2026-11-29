// Prévia de link de qualquer site (v0.9.8). Simula os sites com window.__LPV_FETCH (o app usa o fetch do Tauri).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
const MOCK = () => {
  const img = async (w, h, color, type = 'image/png') => { const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(w * .1, h * .1, w * .3, h * .3); return await c.convertToBlob({ type }); };
  const html = (head, body = '') => `<!doctype html><html><head><meta charset="utf-8">${head}</head><body>${body}${'<p>filler</p>'.repeat(2000)}</body></html>`;
  window.__LPV_CALLS = [];
  window.__LPV_FETCH = async (u, init) => {
    const ua = (init && init.headers && init.headers['User-Agent']) || '';
    window.__LPV_CALLS.push([u, ua.slice(0, 20)]);
    const H = (t, body, d = 0) => new Promise(r => setTimeout(() => r(new Response(body, { status: 200, headers: { 'content-type': t } })), d));
    if (u === 'https://www.behance.net/gallery/1/lumina') return H('text/html; charset=utf-8', html('<title>Behance</title><meta property="og:title" content="Lumina — Brand film"><meta property="og:description" content="Filme de lançamento para a Predisul, com animação 3D."><meta property="og:image" content="/img/cover.jpg"><meta property="og:site_name" content="Behance"><link rel="icon" href="/fav16.png" sizes="16x16"><link rel="apple-touch-icon" href="/apple.png">'), 700);
    if (u === 'https://www.behance.net/img/cover.jpg') return H('image/jpeg', await img(2000, 1000, '#2a6', 'image/jpeg'));
    if (u === 'https://www.behance.net/apple.png') return H('image/png', await img(180, 180, '#1769ff'));
    if (u === 'https://example.org/article') return H('text/html', html('<title>Plain article &amp; notes</title><meta name="description" content="How   light shapes   architecture.">'));
    if (u === 'https://example.org/favicon.ico') return new Response('', { status: 404 });
    if (u.startsWith('https://www.youtube.com/oembed')) return H('application/json', JSON.stringify({ title: 'Nero Savassi — film', author_name: 'Capanema', thumbnail_url: 'https://i.ytimg.com/vi/abc123/hqdefault.jpg' }));
    if (u === 'https://i.ytimg.com/vi/abc123/hqdefault.jpg') return H('image/jpeg', await img(480, 360, '#c00', 'image/jpeg'));
    if (u === 'https://x.com/studio/status/1') return /facebookexternalhit/.test(ua) ? H('text/html', html('<meta property="og:title" content="Studio on X"><meta property="og:description" content="New reel is live.">')) : H('text/html', html('<title>X</title>'));
    if (u === 'https://x.com/favicon.ico') return new Response('', { status: 404 });
    if (u === 'https://cdn.example/photo.jpg') return H('image/jpeg', await img(1200, 800, '#a50', 'image/jpeg'));
    if (u === 'https://cdn.example/raw') return H('image/png', await img(300, 200, '#05a'));
    if (u === 'https://blog.example/post') return H('text/html', html('<title>Studio diary</title>', '<nav><img src="/menu.png" width="300" height="200"></nav><header><img src="/logo.png" alt="logo"></header><img src="/px.gif" width="1" height="1"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><main><p>Text</p><img class="hero" src="/tiny.jpg" srcset="/small.jpg 400w, /big.jpg 1600w" alt="Styleframe"><img src="/second.jpg"></main>'));
    if (u === 'https://blog.example/big.jpg') return H('image/jpeg', await img(1600, 900, '#639', 'image/jpeg'));
    if (u === 'https://blog.example/favicon.ico') return new Response('', { status: 404 });
    if (u === 'https://new.example/') return H('text/html', html('<meta property="og:title" content="Second site">'));
    if (u === 'https://new.example/favicon.ico') return new Response('', { status: 404 });
    throw new TypeError('Failed to fetch');
  };
};
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(MOCK);
await p.goto(url); await p.waitForTimeout(700);
const ev = (f, a) => p.evaluate(f, a);
await ev(() => { const s = window.__space; const S = s.S; const bd = s.mk('board', { x: 600, y: 600, content: { title: 'Links', cover: null, emoji: null, bg: null } }); S.els[bd.id] = bd; S.cur = bd.id; S.sel.clear(); s.render(); });
const mkLink = (x, y) => ev(([x, y]) => { const s = window.__space; const e = s.mk('link', { x, y }); s.addEl(e); s.render(); return e.id; }, [x, y]);
const typeUrl = async (id, u) => { await p.click(`#world .el[data-id="${id}"] .lin`); await p.keyboard.type(u); await p.keyboard.press('Enter'); };
const el = id => ev(id => JSON.parse(JSON.stringify(window.__space.S.els[id])), id);
const waitIdle = () => p.waitForFunction(() => window.__lpv.LPV.busy.size === 0 && window.__lpv.LPV.queue.length === 0, null, { timeout: 15000 }).catch(() => {});

ok('app can fetch previews (mock fetch present, not hosted)', await ev(() => window.__lpv.lpvCan()));
// 1. Behance com og:*
const L1 = await mkLink(80, 80);
const undo0 = await ev(() => window.__space.S.undo.length);
await typeUrl(L1, 'https://www.behance.net/gallery/1/lumina');
await p.waitForTimeout(250);
ok('spinner on the card while fetching', await ev(id => !!document.querySelector(`#world .el.lpv-busy[data-id="${id}"] .fav`), L1));
await p.screenshot({ path: '/tmp/space-test-lpv-busy.png', clip: { x: 0, y: 0, width: 700, height: 500 } });
await waitIdle(); await p.waitForTimeout(300);
let e = await el(L1);
ok('title from og:title', e.content.preview.title === 'Lumina — Brand film' && (await ev(id => document.querySelector(`#world .el[data-id="${id}"] .lt`).textContent, L1)) === 'Lumina — Brand film', e.content.preview.title);
ok('description becomes the caption (shown)', e.content.caption === 'Filme de lançamento para a Predisul, com animação 3D.' && e.content.showCaption === true && (await ev(id => document.querySelector(`#world .el[data-id="${id}"] .cap`)?.textContent, L1)) === e.content.caption);
ok('image resolved from relative og:image and saved offline', !!e.content.pvBlob && e.content.preview.image === 'https://www.behance.net/img/cover.jpg');
ok('big image shrunk to 1400px wide', e.content.preview.iw === 1400 && e.content.preview.ih === 700, e.content.preview.iw + 'x' + e.content.preview.ih);
ok('card shows the saved image', await ev(id => { const im = document.querySelector(`#world .el[data-id="${id}"] img.pv`); return !!im && im.src.startsWith('blob:') && im.naturalWidth === 1400; }, L1));
ok('favicon = biggest icon (apple-touch-icon), stored as data URL', /^data:image\//.test(e.content.preview.favicon) && await ev(id => /^data:/.test(document.querySelector(`#world .el[data-id="${id}"] .fav img`)?.src || ''), L1));
ok('spinner gone after fetch', await ev(id => !document.querySelector(`#world .el[data-id="${id}"]`).classList.contains('lpv-busy'), L1));
ok('fetch does not add undo steps', (await ev(() => window.__space.S.undo.length)) === undo0, String(await ev(() => window.__space.S.undo.length)) + ' vs ' + undo0);
// 2. página sem og:
const L2 = await mkLink(500, 80); await typeUrl(L2, 'https://example.org/article'); await waitIdle(); await p.waitForTimeout(200);
e = await el(L2);
ok('no og: title from <title>, entities decoded', e.content.preview.title === 'Plain article & notes', e.content.preview.title);
ok('no og: description from meta description, spaces cleaned', e.content.caption === 'How light shapes architecture.', e.content.caption);
ok('no image → no image block, Add Image still offered', !e.content.pvBlob && await ev(id => !document.querySelector(`#world .el[data-id="${id}"] .pvw`), L2));
// 3. YouTube (oEmbed)
const L3 = await mkLink(900, 80); await typeUrl(L3, 'https://www.youtube.com/watch?v=abc123'); await waitIdle(); await p.waitForTimeout(200);
e = await el(L3);
ok('YouTube: title from oEmbed', e.content.preview.title === 'Nero Savassi — film', e.content.preview.title);
ok('YouTube: video → caption hidden (Milanote)', e.content.showCaption === false);
ok('YouTube: thumbnail saved offline', !!e.content.pvBlob && e.content.preview.iw === 480);
// 4. X: só robô de prévia recebe as tags
const L4 = await mkLink(80, 520); await typeUrl(L4, 'https://x.com/studio/status/1'); await waitIdle(); await p.waitForTimeout(200);
e = await el(L4);
ok('X: retries as preview bot when the page has no tags', e.content.preview.title === 'Studio on X' && (await ev(() => window.__LPV_CALLS.filter(c => c[0] === 'https://x.com/studio/status/1').length)) === 2, e.content.preview.title);
// 5. falha
const L5 = await mkLink(500, 520); await typeUrl(L5, 'https://broken.example/x'); await waitIdle(); await p.waitForTimeout(200);
e = await el(L5);
ok('broken site: card keeps the domain, marked failed, no spinner', e.content.preview.failed === true && (await ev(id => document.querySelector(`#world .el[data-id="${id}"] .lt`).textContent, L5)) === 'broken.example' && await ev(id => !document.querySelector(`#world .el[data-id="${id}"]`).classList.contains('lpv-busy'), L5));
// 6. link direto de imagem
const L6 = await mkLink(900, 520); await typeUrl(L6, 'https://cdn.example/photo.jpg'); await p.waitForTimeout(800);
e = await el(L6);
ok('typed image URL becomes an image card, downloaded', e.type === 'image' && !!e.content.blobId && e.content.w === 1200 && e.content.srcUrl === 'https://cdn.example/photo.jpg', JSON.stringify({ t: e.type, w: e.content.w }));
const L7 = await mkLink(80, 900); await typeUrl(L7, 'https://cdn.example/raw'); await waitIdle(); await p.waitForTimeout(800);
e = await el(L7);
ok('link that answers with an image (no extension) becomes an image card', e.type === 'image' && !!e.content.blobId && e.content.w === 300, e.type);
// 7. colar URL de imagem
const pid = await ev(() => { const s = window.__space; const before = new Set(Object.keys(s.S.els)); document.dispatchEvent(Object.assign(new Event('paste', { bubbles: true, cancelable: true }), { clipboardData: { getData: t => t === 'text/plain' ? 'https://cdn.example/photo.jpg' : '', items: [], files: [], types: ['text/plain'] } })); return Object.keys(s.S.els).find(k => !before.has(k)); });
await p.waitForTimeout(900);
e = pid ? await el(pid) : null;
ok('pasted image URL is downloaded into Space', !!e && e.type === 'image' && !!e.content.blobId, JSON.stringify(e && e.content));
// 8. legenda editada não é sobrescrita; Refresh preview busca de novo
await ev(id => { const S = window.__space.S; const x = S.els[id]; x.content.caption = 'My note'; x.content.capTouched = true; }, L1);
await ev(id => window.__lpv.lpvEnqueue(id, true), L1); await waitIdle(); await p.waitForTimeout(200);
e = await el(L1);
ok('refresh keeps a caption the user wrote', e.content.caption === 'My note' && e.content.preview.title === 'Lumina — Brand film');
// 10. menu: Add Image só quando o link não tem imagem
await p.click(`#world .el[data-id="${L1}"] .lt`, { button: 'right' }); await p.waitForTimeout(150);
const m1 = await ev(() => [...document.querySelectorAll('#cmenu button .lb')].map(x => x.textContent)); await p.keyboard.press('Escape');
await p.click(`#world .el[data-id="${L2}"] .lt`, { button: 'right' }); await p.waitForTimeout(150);
const m2 = await ev(() => [...document.querySelectorAll('#cmenu button .lb')].map(x => x.textContent)); await p.keyboard.press('Escape');
ok('Add Image hidden when the preview has an image, shown when not', !m1.includes('Add Image') && m2.includes('Add Image'), m1.join('|') + ' // ' + m2.join('|'));
// 11. links antigos (sem prévia) são completados ao abrir
const old = await ev(() => { const s = window.__space; const e = s.mk('link', { x: 500, y: 900, content: { url: 'https://new.example/', title: '', preview: null } }); s.addEl(e); s.render(); return e.id; });
const recentFail = await ev(() => { const s = window.__space; const e = s.mk('link', { x: 900, y: 900, content: { url: 'https://broken.example/y', title: '', preview: { host: 'broken.example', fetchedAt: Date.now(), failed: true } } }); s.addEl(e); s.render(); return e.id; });
const callsBefore = await ev(() => window.__LPV_CALLS.length);
await ev(() => window.__lpv.lpvBackfill()); await waitIdle(); await p.waitForTimeout(300);
e = await el(old);
ok('backfill fills old links', e.content.preview.title === 'Second site');
ok('backfill skips a recent failure (retries after 3 days)', await ev(n => !window.__LPV_CALLS.slice(n).some(c => c[0] === 'https://broken.example/y'), callsBefore));
ok('backfill does not refetch links that already have a preview', await ev(n => !window.__LPV_CALLS.slice(n).some(c => c[0] === 'https://www.behance.net/gallery/1/lumina'), callsBefore));
await ev(() => { window.__space.S.sel.clear(); window.__space.render(); });
await p.waitForTimeout(400);
await p.screenshot({ path: '/tmp/space-test-lpv-board.png' });
// 12. continua depois de reabrir (IndexedDB), sem rede
await p.waitForTimeout(500);
// site sem imagem de compartilhamento: usa a primeira imagem de conteúdo da página
await p.keyboard.press('Escape'); await ev(() => { const s = window.__space; s.S.sel.clear(); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render(); }); await p.waitForTimeout(150);
const LF = await mkLink(700, 620); await typeUrl(LF, 'https://blog.example/post'); await waitIdle(); await p.waitForTimeout(300);
const lf = await el(LF); const lfCalls = await ev(() => window.__LPV_CALLS.map(c => c[0]).filter(u => /blog\.example/.test(u)));
ok('a site with no share image gets the first content image of the page as preview', lf.content.preview?.title === 'Studio diary' && !!lf.content.pvBlob && lfCalls.includes('https://blog.example/big.jpg') && !lfCalls.some(u => /logo|menu|px\.gif|tiny|second/.test(u)), JSON.stringify([lf.content.preview?.title, !!lf.content.pvBlob, lfCalls]));
const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push(e.message));
await p2.goto(url); await p2.waitForTimeout(900);
const after = await p2.evaluate(id => { const S = window.__space.S; S.cur = S.els[id].parentId; window.__space.render(); return new Promise(r => setTimeout(() => { const n = document.querySelector(`#world .el[data-id="${id}"]`); const im = n && n.querySelector('img.pv'); r({ t: n && n.querySelector('.lt').textContent, img: !!im && im.src.startsWith('blob:') && im.naturalWidth > 0, can: window.__lpv.lpvCan() }); }, 700)); }, L1);
ok('after reopening without internet: title and image still there', after.t === 'Lumina — Brand film' && after.img && after.can === false, JSON.stringify(after));
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close();
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);
