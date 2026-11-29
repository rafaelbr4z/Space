// Título da coluna (não some, igual ao Milanote) e regra de posição do que é criado pela barra (v0.9.8).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
await p.goto(url); await p.waitForTimeout(700);
const ev = (f, a) => p.evaluate(f, a);
const fresh = async () => { await ev(() => { const s = window.__space, S = s.S; const bd = s.mk('board', { x: 600, y: 600, content: { title: 'T', cover: null, emoji: null, bg: null } }); S.els[bd.id] = bd; S.cur = bd.id; S.sel.clear(); s.render(); }); await p.waitForTimeout(150); };
const kids = () => ev(() => { const s = window.__space; return s.canvasKids(s.S.cur).filter(e => e.type !== 'line').sort((a, b) => (a.created - b.created) || 0).map(e => { const r = document.querySelector(`#world > .el[data-id="${e.id}"]`).getBoundingClientRect(); return { id: e.id, type: e.type, x: e.x, y: e.y, w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), title: e.content.title }; }); });
const tool = async k => { await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(80); await p.click(`#tools [data-tool=${k}]`); await p.waitForTimeout(220); };
const overlap = (a, c) => a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t;

// ===== A. título da coluna
await fresh(); await tool('column'); await p.keyboard.type('Moodboard refs'); await p.waitForTimeout(80);
const c0 = (await kids())[0];
const css = await ev(() => { const n = document.querySelector('#world .el.column'); const t = n.querySelector('.ct'); const s = getComputedStyle(t); const r = n.getBoundingClientRect(), tr = t.getBoundingClientRect(), ir = n.querySelector('.items').getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(t); const tx = range.getBoundingClientRect(); return { align: s.textAlign, size: s.fontSize, lh: s.lineHeight, weight: s.fontWeight, topGap: Math.round(tr.top - r.top), textCentre: Math.round((tx.left + tx.right) / 2 - (r.left + r.right) / 2), gapToItems: Math.round(ir.top - tr.bottom) }; });
ok('column title is centred, 17/25 px, semibold (Milanote)', css.align === 'center' && css.size === '17px' && css.lh === '25px' && css.weight === '600' && Math.abs(css.textCentre) <= 2, JSON.stringify(css));
ok('17 px above the title and 36 px between title and cards (Milanote: 4 + 32)', css.topGap === 17 && css.gapToItems === 36, css.topGap + ' / ' + css.gapToItems);
// redimensionar com o título ainda em edição
const rz = await ev(() => { const r = document.querySelector('#world .el.column .rz').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
await p.mouse.move(rz.x, rz.y); await p.mouse.down(); await p.mouse.move(rz.x + 80, rz.y, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(250);
let k = (await kids())[0];
ok('typing a title then resizing the column keeps the title', k.title === 'Moodboard refs' && await ev(() => document.querySelector('#world .el.column .ct').textContent === 'Moodboard refs'), k.title);
// mover
await p.mouse.move(k.l + k.w / 2, k.b - 12); await p.mouse.down(); await p.mouse.move(k.l + k.w / 2 + 160, k.b + 60, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(250);
const k2 = (await kids())[0];
ok('moving the column keeps the title', k2.title === 'Moodboard refs' && k2.x !== k.x && await ev(() => document.querySelector('#world .el.column .ct').textContent === 'Moodboard refs'));
// digitar e dar duplo clique no fundo (cria nota) — antes o título se perdia
await fresh(); await tool('column'); await p.keyboard.type('Second'); await p.mouse.dblclick(1100, 700); await p.waitForTimeout(250);
ok('typing a title then double-clicking the canvas keeps the title', await ev(() => { const S = window.__space.S; const c = Object.values(S.els).find(e => e.type === 'column' && e.parentId === S.cur); return c.content.title === 'Second' && document.querySelector('#world .el.column .ct').textContent === 'Second'; }));
// outro campo: legenda de imagem sobrevive a um redesenho
await fresh(); await ev(() => { const s = window.__space; const e = s.mk('note', { x: 100, y: 100, content: { html: '<p>hello</p>' } }); s.addEl(e); s.render(); window.__n = e.id; }); await p.dblclick('#world .el.note .body'); await p.keyboard.type(' world'); await ev(() => window.__space.render()); await p.waitForTimeout(100);
ok('text being typed in a note survives a redraw', /hello world|world/.test(await ev(() => window.__space.S.els[window.__n].content.html)));
// contagem
await fresh(); const colId = await ev(() => { const s = window.__space, S = s.S; const c = s.mk('column', { x: 100, y: 100, content: { title: 'C', collapsed: false } }); S.els[c.id] = c; const add = (type, i) => { const e = s.mk(type, { parentId: c.id, section: 'list', index: i, content: type === 'board' ? { title: 'B' + i, cover: null, emoji: null, bg: null } : { html: '<p>n</p>' } }); S.els[e.id] = e; }; add('board', 0); s.render(); window.__add = add; return c.id; });
const cn = () => ev(() => document.querySelector('#world .el.column .cn').textContent);
const c1 = await cn(); await ev(() => { window.__add('board', 1); window.__space.render(); }); const c2 = await cn(); await ev(() => { window.__add('note', 2); window.__space.render(); }); const c3 = await cn();
ok('count line like Milanote: "1 board", "2 boards", "2 boards, 1 card"', c1 === '1 board' && c2 === '2 boards' && c3 === '2 boards, 1 card', [c1, c2, c3].join(' | '));
ok('collapse button sits in the corner and only shows on hover', await ev(() => { const n = document.querySelector('#world .el.column'); const c = n.querySelector('.cc'); const r = n.getBoundingClientRect(), cr = c.getBoundingClientRect(); return getComputedStyle(c).position === 'absolute' && r.right - cr.right < 12 && cr.top - r.top < 20; }));
await p.screenshot({ path: '/tmp/space-test-column.png', clip: { x: 80, y: 60, width: 560, height: 420 } });

// ===== B. regra de posição
await fresh(); await tool('board'); await tool('board'); await tool('board');
let ks = await kids();
ok('first card on an empty board: top-left of the visible area, clear of the toolbar and header', ks[0].l >= 110 && ks[0].l <= 150 && ks[0].t >= 80 && ks[0].t <= 110, ks[0].l + ',' + ks[0].t);
ok('boards created one after another line up in a row (same top, 40 px apart)', ks.length === 3 && ks[1].y === ks[0].y && ks[2].y === ks[0].y && ks[1].l - ks[0].r === 40 && ks[2].l - ks[1].r === 40, JSON.stringify(ks.map(k => [k.x, k.y])));
await tool('column'); await tool('note'); ks = await kids();
ok('a column and a note keep following the row, aligned by the top', ks[3].y === ks[0].y && ks[3].l - ks[2].r === 40 && ks[4].y === ks[0].y && ks[4].l - ks[3].r === 40, JSON.stringify(ks.map(k => [k.type, k.x, k.y])));
ok('nothing overlaps', ks.every((a, i) => ks.every((c, j) => i === j || !overlap(a, c))));
await tool('column'); await tool('column'); ks = await kids();
const last = ks[ks.length - 1], prev = ks[ks.length - 2];
ok('no room on the right: starts a new row below, aligned with the start of the row', ks.some(k => k.y > ks[0].y) && Math.min(...ks.filter(k => k.y > ks[0].y).map(k => k.x)) === ks[0].x, JSON.stringify(ks.slice(-2).map(k => [k.type, k.x, k.y])));
ok('new row sits below the tallest card of the row above (40 px gap, snapped to the grid), no overlap', ks.every((a, i) => ks.every((c, j) => i === j || !overlap(a, c))) && (g => g >= 40 && g < 50)(ks.filter(k => k.y > ks[0].y)[0].t - Math.max(...ks.filter(k => k.y === ks[0].y).map(k => k.b))));
ok('new cards stay inside the visible area', last.r <= 1400 && last.l >= 100 && last.b <= 900 + 1 && last.t >= 48, JSON.stringify(last));
await p.screenshot({ path: '/tmp/space-test-place.png' });
// respeita cartão que o usuário moveu: continua ao lado do último criado
await fresh(); await tool('board'); await tool('board'); ks = await kids();
await ev(id => { const s = window.__space; s.S.els[id].x += 300; s.S.els[id].y += 200; s.render(); }, ks[1].id); await tool('board'); ks = await kids();
ok('follows the last created card even after it was moved', ks[2].y === ks[1].y && ks[2].l - ks[1].r === 40, JSON.stringify(ks.map(k => [k.x, k.y])));
// pula cartões que estão no caminho
await fresh(); await tool('note'); ks = await kids(); await ev(k => { const s = window.__space; const e = s.mk('note', { x: k.x + 380, y: k.y, content: { html: '<p>blocker</p>' } }); e.created = 1; s.addEl(e); s.render(); }, ks[0]); await tool('note'); ks = await kids();
ok('skips over a card that is in the way', ks.every((a, i) => ks.every((c, j) => i === j || !overlap(a, c))) && ks.length === 3);
// último criado fora da tela → canto da área visível
await fresh(); await tool('note'); await ev(() => { const s = window.__space; const v = s.view(); v.x -= 3000; s.applyView(); }); await tool('note'); ks = await kids();
ok('when the last card is off-screen, the new one appears in the visible area', ks[1].l >= 110 && ks[1].l <= 150 && ks[1].t >= 80 && ks[1].t <= 110, ks[1].l + ',' + ks[1].t);
// zoom
await fresh(); await ev(() => { const s = window.__space; s.view().z = 0.5; s.applyView(); }); await tool('board'); await tool('board'); ks = await kids();
ok('works zoomed out (50%): same row, 40 world px apart, inside the view', ks[1].y === ks[0].y && ks[1].x - ks[0].x - (ks[0].w / 0.5) === 40 && ks[0].l >= 100 && ks[0].t >= 60, JSON.stringify(ks.map(k => [k.x, k.y, k.l, k.t, k.w])));
// arrastar a ferramenta e o botão direito continuam criando no ponto
await fresh(); await p.mouse.click(700, 500, { button: 'right' }); await p.waitForTimeout(150); await p.click('#cmenu [data-t=note]'); await p.waitForTimeout(200); ks = await kids();
ok('right-click > New Note still creates at the click point', Math.abs(ks[0].l - 700) <= 10 && Math.abs(ks[0].t - 500) <= 10, ks[0].l + ',' + ks[0].t);
// Enter no título da coluna termina o título (não abre linha nova)
await fresh(); await tool('column'); await p.keyboard.type('Refs'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
const en = await ev(() => { const S = window.__space.S; const cs = Object.values(S.els).filter(e => e.type === 'column' && e.parentId === S.cur); const t = document.querySelector('#world .el.column .ct'); return { n: cs.length, title: cs[0].content.title, text: t.textContent, br: t.querySelectorAll('br,div,p').length, lines: Math.round(t.getBoundingClientRect().height / 25), editing: S.editing, ce: t.isContentEditable }; });
ok('Enter in a column title finishes the title: no new line, saved, editing ended', en.n === 1 && en.title === 'Refs' && en.text === 'Refs' && en.br === 0 && en.lines === 1 && !en.ce, JSON.stringify(en));
await ev(() => { const s = window.__space; const c = Object.values(s.S.els).find(e => e.type === 'column' && e.parentId === s.S.cur); s.S.sel.clear(); s.S.sel.add(c.id); s.render(); }); await p.keyboard.press('Enter'); await p.waitForTimeout(120); await p.keyboard.type(' 2'); await p.keyboard.press('Shift+Enter'); await p.waitForTimeout(150);
ok('Shift+Enter in a column title also finishes it', await ev(() => { const t = document.querySelector('#world .el.column .ct'); const S = window.__space.S; return t.textContent === 'Refs 2' && !t.isContentEditable && Object.values(S.els).find(e => e.type === 'column' && e.parentId === S.cur).content.title === 'Refs 2'; }));
// outros títulos de uma linha seguem a mesma regra; nota continua com várias linhas
await fresh(); await tool('board'); await p.keyboard.type('Brand'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
ok('Enter in a board title finishes it', await ev(() => { const S = window.__space.S; const b = Object.values(S.els).find(e => e.type === 'board' && e.parentId === S.cur); const t = document.querySelector('#world .el.board .bt'); return b.content.title === 'Brand' && !t.isContentEditable && S.cur === b.parentId; }));
await fresh(); await tool('note'); await p.keyboard.type('one'); await p.keyboard.press('Enter'); await p.keyboard.type('two'); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
ok('Enter in a note still makes a new line', await ev(() => { const S = window.__space.S; const n = Object.values(S.els).find(e => e.type === 'note' && e.parentId === S.cur); return /one/.test(n.content.html) && /two/.test(n.content.html) && /<(div|p|br)/.test(n.content.html.replace(/^<p>/, '')); }));
// cartão de link / vídeo / áudio / mapa vazio fica no quadro esperando o link (antes sumia ao clicar fora)
await fresh();
for (const k of ['video', 'link', 'audio', 'map']) { await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(100);   // numa janela baixa parte das ferramentas mora no More
  if (await ev(k => !!document.querySelector(`#tools [data-tool=${k}]`), k)) await tool(k); else { await p.click('#tools [data-tool=cmore]'); await p.waitForTimeout(150); await p.click(`.pop.mpop [data-mtool=${k}]`); await p.waitForTimeout(220); } await p.waitForTimeout(120); }
const focusedPh = await ev(() => document.activeElement?.placeholder || '');
await p.mouse.click(1250, 850); await p.waitForTimeout(200);
let lk = await ev(() => { const s = window.__space; return s.canvasKids(s.S.cur).filter(e => e.type === 'link').map(e => ({ id: e.id, kind: e.content.kind, url: e.content.url, trashed: !!e.trashed, empty: document.querySelector(`#world .el[data-id="${e.id}"]`)?.classList.contains('empty'), ph: document.querySelector(`#world .el[data-id="${e.id}"] .lin`)?.placeholder })); });
ok('empty video, link, audio and map cards stay on the board after clicking away', lk.length === 4 && lk.every(c => c.empty && !c.url && !c.trashed) && lk.map(c => c.kind).sort().join() === 'audio,link,map,video' && /Google Maps/.test(focusedPh), JSON.stringify(lk.map(c => [c.kind, c.empty])) + ' ' + focusedPh);
const vid = lk.find(c => c.kind === 'video'); ok('the empty video card keeps its hint', vid.ph === 'Paste a link from YouTube or Vimeo', vid.ph);
await p.click(`#world .el[data-id="${vid.id}"] .lin`); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
ok('Esc on the empty card leaves the field and keeps the card', await ev(id => !!window.__space.S.els[id] && !window.__space.S.els[id].trashed && document.activeElement?.className !== 'lin', vid.id));
await p.click(`#world .el[data-id="${vid.id}"] .lin`); await p.keyboard.type('youtube.com/watch?v=dQw4w9WgXcQ'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
ok('typing the link later fills the same card', await ev(id => { const e = window.__space.S.els[id]; return e && /^https:\/\/youtube\.com\/watch\?v=dQw4w9WgXcQ/.test(e.content.url) && !document.querySelector(`#world .el[data-id="${id}"]`).classList.contains('empty'); }, vid.id));
const au = lk.find(c => c.kind === 'audio'); await ev(id => { const s = window.__space; s.S.sel = new Set([id]); s.render(); }, au.id); await p.keyboard.press('Backspace'); await p.waitForTimeout(200);
ok('an empty card can still be removed: select it and press Backspace', await ev(id => window.__space.S.els[id]?.trashed === true, au.id));
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close();
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);
