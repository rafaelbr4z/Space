// Importar do Milanote: converte os elementos crus (posição ×10, textos, colunas, tarefas, linhas), não duplica ao importar
// de novo e baixa a mídia em fila (4 por vez). Os dados aqui são inventados; os endereços são de mentira (window.__LPV_FETCH).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; const print = () => { if (printed) return; printed = true; for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); console.log(`\n${res.filter(r => r[0] === 'PASS').length}/${res.length} passed`); }; process.on('exit', print);
const M = 'https://media.example.test/';
const el = (_id, elementType, parentId, pos, content, section) => ({ _id, elementType, location: { parentId, section: section || (pos.index != null && pos.x == null ? 'INBOX' : 'CANVAS'), position: pos }, content, meta: { createdTime: 1700000000000 } });
const pm = (...blocks) => ({ type: 'doc', content: blocks }); const para = (text, marks, attrs) => ({ type: 'paragraph', attrs, content: [{ type: 'text', text, marks }] });
const DUMP = { app: 'milanote-dump', v: 2, root: 'ROOT', elements: [
  el('ROOT', 'BOARD', undefined, {}, { title: 'Home' }),
  el('B1', 'BOARD', 'ROOT', { x: 10, y: 20, score: 5 }, { title: 'Campaign', color: 'RED', image: { regular: M + 'cover.png', width: 160, height: 160 } }),
  el('B2', 'BOARD', 'B1', { x: 0, y: 0, score: 1 }, { title: 'Refs', color: '#141b7d', background: { color: '#4a4a4a' } }),
  el('C1', 'CARD', 'B1', { x: 50, y: 7, score: 9 }, { textContent: pm(para('STRUCTURE', [{ type: 'bold' }], { textAlign: 'center' }), { type: 'bulletList', content: [{ type: 'listItem', content: [para('one <script>')] }] }, para('site', [{ type: 'link', attrs: { href: 'https://example.org/a' } }]), para('bad', [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }])), width: 19, background: { color: 'CYAN' }, color: 'RED' }),
  el('C2', 'CARD', 'B1', { x: 90, y: 7, score: 3 }, { textContent: { blocks: [{ text: 'Title', type: 'header-one', inlineStyleRanges: [], entityRanges: [] }, { text: 'bold and link', type: 'unstyled', inlineStyleRanges: [{ offset: 0, length: 4, style: 'BOLD' }], entityRanges: [{ offset: 9, length: 4, key: 0 }] }, { text: 'item', type: 'unordered-list-item', inlineStyleRanges: [], entityRanges: [] }], entityMap: { 0: { type: 'LINK', data: { url: 'https://example.org/b' } } } }, transparent: { enabled: true } }),
  el('COL', 'COLUMN', 'B1', { x: 120, y: 30, score: 2 }, { title: 'Music', width: 44, color: 'GREEN', collapsed: false }),
  el('K2', 'IMAGE', 'COL', { index: 1, score: 2 }, { image: { original: M + 'photo.jpg', width: 800, height: 600 }, caption: 'A caption', showCaption: true }),
  el('K1', 'FILE', 'COL', { index: 0, score: 1 }, { file: { type: 'AUDIO', ext: 'mp3', mime: 'audio/mpeg', filename: 'track.mp3', size: 2000, url: M + 'track.mp3' }, displayMode: 'DETAIL_VIEW' }),
  el('K3', 'CLONE', 'COL', { index: 2, score: 3 }, { linkTo: 'C1', clonedElementType: 'CARD' }),
  el('V1', 'FILE', 'B1', { x: 200, y: 30, score: 4 }, { file: { type: 'VIDEO', ext: 'mp4', mime: 'video/mp4', filename: 'take.mp4', size: 90000000, url: M + 'take.mp4' }, image: { regular: M + 'poster.png', width: 960, height: 540 }, displayMode: 'DETAIL_VIEW', width: 42 }),
  el('F0', 'FILE', 'B1', { x: 260, y: 30, score: 4 }, { file: null }),
  el('L1', 'LINK', 'B1', { x: 10, y: 60, score: 6 }, { url: null, link: { url: 'https://vimeo.com/123', title: 'A film' }, image: { regular: M + 'pv-r.jpg', large: M + 'pv.jpg', width: 676, height: 380 }, caption: 'desc', showCaption: false, provider: { display: 'Vimeo' }, color: 'DEEP_BLUE' }),
  el('L2', 'LINK', 'B1', { x: 10, y: 90, score: 7 }, { url: null, link: {}, textContent: pm(para('just text')) }),
  el('L3', 'LINK', 'B1', { index: 0, score: 0 }, { link: { url: 'https://example.org/inbox' } }),
  el('T1', 'TASK_LIST', 'B1', { x: 300, y: 5, score: 8 }, { title: 'Steps', showTitle: true }),
  el('TK2', 'TASK', 'T1', { index: 1, score: 2 }, { textContent: pm(para('second')), isComplete: true }),
  el('TK1', 'TASK', 'T1', { index: 0, score: 1 }, { textContent: { blocks: [{ text: 'first', type: 'unstyled', inlineStyleRanges: [], entityRanges: [] }] } }),
  el('TK3', 'TASK', 'TK1', { index: 0, score: 1 }, { textContent: null }),
  el('S1', 'COLOR_SWATCH', 'B1', { x: 300, y: 60, score: 10 }, { width: 17, color: { space: 'HEX', value: '#f8c830' }, caption: pm(para('Saffron')), showCaption: true }),
  el('CT1', 'COMMENT_THREAD', 'B1', { x: 340, y: 5, score: 11 }, { threadId: 'CT1' }),
  el('CT2', 'COMMENT_THREAD', 'C1', { x: 0, y: 0, score: 1 }, { threadId: 'CT2' }, 'ATTACHED'),
  el('CT3', 'COMMENT_THREAD', 'B1', { x: 340, y: 50, score: 12 }, { threadId: 'CT3' }),
  el('A1', 'ALIAS', 'B1', { x: 400, y: 5, score: 13 }, { linkTo: 'ELSEWHERE', originalTitle: 'Shared', originalColor: '#000000' }),
  el('LN1', 'LINE', 'B1', { x: 461, y: 6, score: 14 }, { start: { x: 0, y: 0 }, end: { x: 0, y: 130.8 }, startStyle: 'NONE', endStyle: 'ARROW', lineStyle: 'DASHED', lineWeight: 2, color: 'BLUE' }),
  el('LN2', 'LINE', 'B1', { x: 60, y: 10, score: 15 }, { start: { x: 5, y: 0, elementId: 'C1', snapped: true }, end: { x: 0, y: 3, elementId: 'K1', snapped: true }, startStyle: 'NONE', endStyle: 'NONE', lineStyle: 'SOLID', lineWeight: 4, control: { perpMag: -50, parallelRatio: 0.5 } }),
  el('LN3', 'LINE', 'B1', { x: 70, y: 80, score: 16 }, { start: { x: 9, y: 9, elementId: 'GONE' }, end: { x: 20, y: 0 }, startStyle: 'NONE', endStyle: 'NONE', lineStyle: 'SOLID', lineWeight: 2 }),
  el('TB', 'TABLE', 'B1', { x: 500, y: 5, score: 17 }, { tableContent: { data: [[{ value: '@@mn-draft-js:{"blocks":[{"text":"BLOCK","type":"unstyled","inlineStyleRanges":[],"entityRanges":[]}]}' }, { value: 'B' }], [{ value: 'only one' }]] }, title: 'Script', showTitle: true, width: 60 }),
  el('AN', 'ANNOTATION', 'B1', { x: 500, y: 60, score: 18 }, { width: 30, drawing: { width: 300, height: 90, paths: [{ size: 8 }], svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 90"><path d="M 10 10 L 100 40" stroke="#ff0000" stroke-width="6"/><path d="M0 0" onload="x()" stroke="red"/></svg>' } }),
  el('SK', 'SKELETON', 'B1', { x: 0, y: 300, score: 19 }, {}),
  el('D1', 'DOCUMENT', 'ROOT', { x: 40, y: 20, score: 6 }, { title: 'Voice over', textContent: pm(para('Long text')), displayMode: 'ICON_VIEW', color: 'ORANGE' }),
  el('I1', 'IMAGE', 'ROOT', { x: 60, y: 20, score: 7 }, { image: { original: M + 'broken.png', width: 100, height: 100 }, width: 25 }),
  el('ORPH', 'CARD', 'NOWHERE', { x: 0, y: 0, score: 1 }, { textContent: pm(para('lost')) }),
], comments: [{ threadId: 'CT1', at: 20, text: 'second comment' }, { threadId: 'CT1', at: 10, text: 'first comment' }, { threadId: 'CT2', createdAt: 5, text: { blocks: [{ text: 'on the card', type: 'unstyled', inlineStyleRanges: [], entityRanges: [] }] } }] };

const MOCK = () => { window.__LPV_CALLS = []; window.__LPV_PEAK = 0; let live = 0;
  const img = async (w, h, c) => { const cv = new OffscreenCanvas(w, h); const x = cv.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, w, h); return await cv.convertToBlob({ type: 'image/png' }); };
  window.__LPV_FETCH = async (u) => { if (!u.startsWith('https://media.example.test/')) return new Response('', { status: 404 });   // prévias dos links de exemplo da página: outra fila, não conta aqui
    window.__LPV_CALLS.push(u); live++; window.__LPV_PEAK = Math.max(window.__LPV_PEAK, live); await new Promise(r => setTimeout(r, 120)); live--;
    if (/broken/.test(u)) return new Response('', { status: 404 });
    if (/track\.mp3/.test(u)) return new Response(new Uint8Array(2000), { status: 200, headers: { 'content-type': 'audio/mpeg' } });
    if (/\.(png|jpg)$/.test(u)) return new Response(await img(/cover/.test(u) ? 160 : 800, /cover/.test(u) ? 160 : 600, '#369'), { status: 200, headers: { 'content-type': 'image/png' } });
    return new Response('', { status: 404 }); }; };
fs.writeFileSync('/tmp/mn-fixture.json', JSON.stringify(DUMP));
const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.route(/media\.example\.test/, r => r.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfz0AEAAUQAYB6mWxNAAAAAElFTkSuQmCC', 'base64') }));   // imagens por endereço (pôster, capa) carregam de verdade na tela
await p.goto(url); await p.waitForTimeout(900); const ev = (f, a) => p.evaluate(f, a);

// 1. conversão (pura)
const c = await ev(d => { const r = window.__spaceMn.convert(d, { home: 'HOME' }); const by = {}; r.els.forEach(e => by[e.id] = e); return { n: r.els.length, stats: r.stats, by }; }, DUMP);
const E = c.by;
ok('every supported element comes in, the rest is counted as left out', c.stats.boards === 2 && c.stats.skipped['file without data'] === 1 && c.stats.skipped['empty comment'] === 1 && c.stats.skipped.skeleton === 1 && c.stats.skipped.orphan === 1 && !E.mnSK && !E.mnORPH && !E.mnF0, JSON.stringify(c.stats));
ok('positions are Milanote units × 10, widths too, and top-level things land on Home', E.mnB1.parentId === 'HOME' && E.mnB1.x === 100 && E.mnB1.y === 200 && E.mnC1.parentId === 'mnB1' && E.mnC1.x === 500 && E.mnC1.y === 70 && E.mnC1.w === 190 && E.mnCOL.w === 440, JSON.stringify([E.mnB1.x, E.mnC1.x, E.mnC1.w]));
ok('stacking order follows the Milanote score', E.mnCOL.z < E.mnC2.z && E.mnC2.z < E.mnV1.z && E.mnC1.z > E.mnL1.z);
ok('board keeps title, colour and background; its picture is queued as a cover', E.mnB1.content.title === 'Campaign' && E.mnB1.color === '#ff5757' && E.mnB1.content.coverUrl === M + 'cover.png' && E.mnB2.color === '#141b7d' && E.mnB2.content.bg === '#4a4a4a');
const h1 = E.mnC1.content.html, h2 = E.mnC2.content.html;
ok('rich text: bold, centred, lists and links survive', /<p style="text-align:center"><b>STRUCTURE<\/b><\/p>/.test(h1) && /<ul><li>one &lt;script&gt;<\/li><\/ul>/.test(h1) && /<a href="https:\/\/example.org\/a">site<\/a>/.test(h1), h1);
ok('text is escaped and unsafe links are dropped', !/<script/.test(h1) && !/javascript:/.test(h1) && /<p>bad<\/p>/.test(h1));
ok('older (draft) text converts too', /<h1>Title<\/h1><p><b>bold<\/b> and <a href="https:\/\/example.org\/b">link<\/a><\/p><ul><li>item<\/li><\/ul>/.test(h2), h2);
ok('card colours: bar colour, fill and transparent', E.mnC1.color === '#ff5757' && E.mnC1.bg === '#62dbc8' && E.mnC2.bg === 'transparent');
ok('things inside a column keep their order', E.mnK1.section === 'list' && E.mnK1.parentId === 'mnCOL' && E.mnK1.index === 0 && E.mnK2.index === 1 && E.mnK3.index === 2 && E.mnCOL.color === '#7cd651');
ok('a cloned card becomes a normal copy', E.mnK3.type === 'note' && E.mnK3.content.html === h1);
ok('image points at the original file with its size and caption', E.mnK2.type === 'image' && E.mnK2.content.url === M + 'photo.jpg' && E.mnK2.content.w === 800 && E.mnK2.content.caption === 'A caption' && E.mnK2.content.showCaption === true);
ok('audio and video files keep name, size and address; video keeps its poster', E.mnK1.content.kind === 'audio' && E.mnK1.content.remote === M + 'track.mp3' && E.mnV1.content.kind === 'video' && E.mnV1.content.poster === M + 'poster.png' && E.mnV1.content.pw === 960 && E.mnV1.w === 420 && c.stats.videos === 1 && c.stats.files === 1);
ok('link keeps address, title and the stored preview picture', E.mnL1.content.url === 'https://vimeo.com/123' && E.mnL1.content.title === 'A film' && E.mnL1.content.preview.image === M + 'pv.jpg' && E.mnL1.content.preview.mn === true && E.mnL1.content.preview.fetchedAt > 0 && E.mnL1.color === '#5882f8' && E.mnL1.content.caption === 'desc' && E.mnL1.content.showCaption === false);
ok('a link card with only text becomes a note; an Unsorted item stays in Unsorted', E.mnL2.type === 'note' && /just text/.test(E.mnL2.content.html) && E.mnL3.section === 'inbox' && E.mnL3.parentId === 'mnB1');
ok('to-do list: tasks in order, sub-task flattened, done kept', E.mnT1.type === 'tasks' && E.mnT1.content.title === 'Steps' && E.mnTK1.index === 0 && E.mnTK3.index === 1 && E.mnTK2.index === 2 && E.mnTK1.content.text === 'first' && E.mnTK2.content.done === true && E.mnTK3.parentId === 'mnT1' && E.mnTK3.content.text === '');
ok('swatch keeps colour and caption', E.mnS1.content.hex === '#f8c830' && E.mnS1.content.caption === 'Saffron' && E.mnS1.w === 170);
ok('comments keep every reply in order; a comment pinned to a card stays pinned', E.mnCT1.content.text === 'first comment\n\nsecond comment' && E.mnCT1.content.at === 10 && E.mnCT2.section === 'attached' && E.mnCT2.parentId === 'mnC1' && E.mnCT2.content.collapsed === true && E.mnCT2.content.text === 'on the card' && E.mnCT2.content.at === 5 && !E.mnCT3);
ok('shortcut to a board that did not come keeps its name', E.mnA1.type === 'alias' && E.mnA1.content.linkTo === 'mnELSEWHERE' && E.mnA1.content.orig.title === 'Shared');
const l1 = E.mnLN1.content, l2 = E.mnLN2.content, l3 = E.mnLN3.content;
ok('free line: both ends in place, arrow, dashed and colour', l1.a.x === 4610 && l1.a.y === 60 && l1.b.x === 4610 && l1.b.y === 1368 && l1.arrowB && !l1.arrowA && l1.dashed && E.mnLN1.color === '#4ebafd');
ok('connected line: attached to the card, and to the column when the target is inside one', l2.a.el === 'mnC1' && l2.b.el === 'mnCOL' && l2.weight === 4 && !!l2.ctrl);
ok('an end tied to something missing stays where the line is', l3.a.el === null && l3.a.x === 700 && l3.a.y === 800 && l3.b.x === 900 && l3.b.y === 800);
ok('table comes with its cells as text, rows padded', E.mnTB.type === 'table' && JSON.stringify(E.mnTB.content.rows) === '[["BLOCK","B"],["only one",""]]' && E.mnTB.content.title === 'Script');
ok('drawing keeps safe strokes only', E.mnAN.type === 'drawing' && E.mnAN.content.paths.length === 2 && E.mnAN.content.paths[0].d === 'M 10 10 L 100 40' && E.mnAN.content.paths[0].color === '#ff0000' && E.mnAN.content.paths[1].color === '#1d1d1f' && E.mnAN.content.w === 300);
ok('document keeps title, text and icon view', E.mnD1.type === 'doc' && E.mnD1.content.title === 'Voice over' && E.mnD1.content.icon === true && E.mnD1.color === '#ff8d48');

// 2a. enquanto o backup não grava mídia em arquivos, nada do Milanote é baixado: fica tocando da internet
await ev(MOCK);
const off = await ev(async d => { const M = window.__spaceMn; const jobs = M.convert(d, { home: 'x' }).els.length; const S = window.__space.S; const keep = JSON.stringify(S.els); M.import(d); const cover = document.querySelector('.el[data-id="mnB1"] .ico img')?.getAttribute('src'); await new Promise(r => setTimeout(r, 500)); const r = { cover, local: M.q.local, jobs: M.jobs().length, calls: window.__LPV_CALLS.length, pill: !!document.querySelector('#mnq'), url: S.els.mnK2.content.url }; Object.keys(S.els).forEach(k => delete S.els[k]); Object.assign(S.els, JSON.parse(keep)); window.__space.render(); return r; }, DUMP);
ok('for now imported media stays online (board covers too): nothing is downloaded and no progress pill shows', off.cover === M + 'cover.png' && off.local === false && off.jobs === 0 && off.calls === 0 && !off.pill && off.url === M + 'photo.jpg', JSON.stringify(off));
await p.setInputFiles('#jsonpick', '/tmp/mn-fixture.json'); await p.waitForTimeout(400);
const offTxt = await ev(() => document.querySelector('#modal-box').innerText.replace(/\s+/g, ' '));
ok('and the summary says so in plain words', /4 images shown from Milanote for now/.test(offTxt) && /1 file \(.*kept on Milanote for now/.test(offTxt) && /1 video \(.*still playing from Milanote/.test(offTxt), offTxt);
await p.click('#mnno'); await p.waitForTimeout(200);
// 2b. com a gravação local ligada (próxima etapa): janela de resumo, importar, baixar em fila, não duplicar
await ev(() => { window.__spaceMn.q.local = true; });
const before = await ev(() => Object.keys(window.__space.S.els).length);
await p.setInputFiles('#jsonpick', '/tmp/mn-fixture.json'); await p.waitForTimeout(500);
const dlg = await ev(() => { const m = document.querySelector('#modal-box'); return { open: document.querySelector('#modal').classList.contains('open'), text: m.innerText.replace(/\s+/g, ' '), w: m.getBoundingClientRect().width, btns: [...m.querySelectorAll('.capacts button')].map(x => [x.textContent, Math.round(x.getBoundingClientRect().top)]) }; });
ok('choosing the Milanote file opens a summary before anything changes', dlg.open && /Import from Milanote/.test(dlg.text) && /2 boards and \d+ items/.test(dlg.text) && /4 images saved to this computer/.test(dlg.text) && /1 file \(/.test(dlg.text) && /1 video \(.* still playing from Milanote/.test(dlg.text) && /4 items left out/.test(dlg.text) && (await ev(() => Object.keys(window.__space.S.els).length)) === before, dlg.text);
ok('the window is roomy and the buttons are stacked', dlg.w >= 440 && dlg.btns.length === 2 && dlg.btns[0][0] === 'Import' && dlg.btns[1][1] > dlg.btns[0][1] + 20, JSON.stringify([dlg.w, dlg.btns]));
await p.screenshot({ path: 'test/mnimport-1.png' });
await p.click('#mngo'); await p.waitForTimeout(60);
const pill = await ev(() => document.querySelector('#mnq')?.innerText || null);
const st1 = await ev(() => { const S = window.__space.S; const mine = Object.values(S.els).filter(e => e.mn); const home = mine.filter(e => e.parentId === S.root); const other = Object.values(S.els).filter(e => !e.mn && e.parentId === S.root && e.section === 'canvas' && e.type !== 'line'); return { n: mine.length, home: home.map(e => e.type).sort().join(','), minX: Math.min(...home.map(e => e.x)), right: Math.max(...other.map(e => e.x + (e.w || 340))), cur: S.cur === S.root }; });
ok('Import adds everything to Home, to the right of what was already there', st1.n === c.n && st1.home === 'board,doc,image' && st1.minX >= st1.right + 300 && st1.cur, JSON.stringify(st1));
ok('a progress pill says media is being saved', /Saving media · \d+ of 5/.test(pill || ''), String(pill));
await p.waitForTimeout(1600);
const q = await ev(async () => { const S = window.__space.S, g = id => S.els[id].content; return { img: !!g('mnK2').blobId && g('mnK2').url === null, pv: !!g('mnL1').pvBlob, cover: !!g('mnB1').cover && !g('mnB1').coverUrl, audio: !!g('mnK1').blobId, video: g('mnV1').blobId, broken: g('mnI1').blobId, calls: window.__LPV_CALLS.map(u => u.split('/').pop()).sort().join(','), peak: window.__LPV_PEAK, pill: document.querySelector('#mnq')?.innerText || null, left: window.__spaceMn.jobs().length }; });
ok('images, link previews, board covers and audio are saved on this computer', q.img && q.pv && q.cover && q.audio, JSON.stringify(q));
ok('videos are not downloaded in this round', q.video === null && !/take\.mp4/.test(q.calls), q.calls);
ok('never more than four downloads at once', q.peak >= 2 && q.peak <= 4, 'peak ' + q.peak + ' ' + q.calls);
ok('a file that fails is reported once and not retried in a loop', q.broken === null && /1 could not be downloaded/.test(q.pill || '') && q.left === 0 && q.calls.split(',').filter(x => x === 'broken.png').length === 1, JSON.stringify([q.pill, q.left, q.calls]));
await p.setInputFiles('#jsonpick', '/tmp/mn-fixture.json'); await p.waitForTimeout(400); await p.click('#mngo'); await p.waitForTimeout(400);
const st2 = await ev(() => ({ n: Object.values(window.__space.S.els).filter(e => e.mn).length, toast: document.querySelector('#toast').textContent }));
ok('importing the same file again does not duplicate anything', st2.n === c.n && /already imported/.test(st2.toast), JSON.stringify(st2));

// 3. na tela: quadro aberto, vídeo tocando do endereço com pôster, coluna na ordem
await ev(() => window.__space.openBoard('mnB1')); await p.waitForTimeout(700);
const scr = await ev(async () => { const vc = document.querySelector('.el[data-id="mnV1"]'); const rest = { videos: document.querySelectorAll('#world video').length, img: vc.querySelector('.vp .vpi')?.getAttribute('src'), ar0: vc.querySelector('.vp')?.style.aspectRatio }; vc.querySelector('.vp .play').click(); await new Promise(r => setTimeout(r, 300)); const v = document.querySelector('.el[data-id="mnV1"] video'); const col = [...document.querySelectorAll('.el[data-id="mnCOL"] .items > .el')].map(n => n.dataset.id); const card = document.querySelector('.el[data-id="mnC1"]'); return { rest, src: v?.getAttribute('src'), ar: v?.style.aspectRatio, col, cardLeft: card.style.left, cardW: card.style.width, hasBg: card.classList.contains('has-bg'), tasks: [...document.querySelectorAll('.el[data-id="mnT1"] .task')].map(t => (t.querySelector('.tx')?.innerText.trim() || '') + (t.classList.contains('done') ? '✓' : '')), els: document.querySelectorAll('#world .el').length }; });
ok('at rest the video card is its poster picture with a play button, not a video', scr.rest.videos === 0 && scr.rest.img === M + 'poster.png' && /960\s*\/\s*540/.test(scr.rest.ar0), JSON.stringify(scr.rest));
ok('pressing play swaps in the video, playing from the web, same shape', scr.src === M + 'take.mp4' && /960\s*\/\s*540/.test(scr.ar), JSON.stringify(scr));
ok('the board draws: card in place with its fill, column in order, tasks in order', scr.cardLeft === '500px' && scr.cardW === '190px' && scr.hasBg && scr.col.join(',') === 'mnK1,mnK2,mnK3' && scr.tasks.join('|') === 'first||second✓', JSON.stringify(scr));
await p.keyboard.press('z'); await p.waitForTimeout(600); await p.screenshot({ path: 'test/mnimport-2.png' });
await ev(() => { const u = document.querySelector('#undo'); for (let i = 0; i < 3; i++) u.click(); }); await p.waitForTimeout(400);
ok('no errors on the page', errs.length === 0, errs.join(' | '));
await b.close();
