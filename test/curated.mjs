// Templates: poucos e bons (decisão do Braz, 29/11). Três templates, cada um diferente, sem nada por cima de nada,
// com espaços de imagem na proporção certa.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 1000 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; process.on('exit', () => { if (!printed) for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); });
await p.goto(url); await p.waitForTimeout(900);
const ev = (f, a) => p.evaluate(f, a);
const shown = await ev(() => window.__spaceTpl.shown().map(t => t.id + ':' + t.name));
ok('three templates are offered: Moodboard, Storyboard and Project plan', JSON.stringify(shown) === JSON.stringify(['moodboard:Moodboard', 'storyboard:Storyboard', 'motion-plan:Project plan']), shown.join());
const apply = id => ev(id => { const s = window.__space, S = s.S; const W = s.mk('board', { parentId: 'home', x: 3000 + Math.random() * 500, y: 3000, content: { title: 'T ' + id, cover: null, emoji: null, bg: null } }); S.els[W.id] = W; S.cur = W.id; S.sel.clear(); window.__spaceTpl.apply(window.__spaceTpl.shown().find(t => t.id === id), W.id, { x: 40, y: 40 }); s.render(); const v = s.view(); v.x = 20; v.y = 70; v.z = 0.6; s.applyView(); return W.id; }, id);
const rects = W => ev(W => { const S = window.__space.S; return Object.values(S.els).filter(e => e.parentId === W && e.section === 'canvas').map(e => { const n = document.querySelector(`#world .el[data-id="${e.id}"]`); return { t: e.type, x: e.x, y: e.y, w: n.offsetWidth, h: n.offsetHeight, kids: Object.values(S.els).filter(k => k.parentId === e.id).map(k => k.type).join() }; }); }, W);
const overlaps = r => { const out = []; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i], c = r[j]; if (a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h) out.push(a.t + '@' + a.x + ',' + a.y + ' x ' + c.t + '@' + c.x + ',' + c.y); } return out; };
const minGap = r => { let m = 1e9; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i], c = r[j]; const dx = Math.max(c.x - (a.x + a.w), a.x - (c.x + c.w)), dy = Math.max(c.y - (a.y + a.h), a.y - (c.y + c.h)); const d = Math.max(dx, dy); if (d < m) m = d; } return m; };
const sig = {};
for (const id of ['moodboard', 'storyboard', 'motion-plan']) {
  const W = await apply(id); await p.waitForTimeout(500); const r = await rects(W); const ov = overlaps(r);
  ok(id + ': nothing sits on top of anything', ov.length === 0, ov.join(' | '));
  ok(id + ': at least 20 px of air between any two things', minGap(r) >= 20, String(minGap(r)));
  sig[id] = r.map(x => x.t).sort().join() + ' / ' + r.map(x => x.kids).filter(Boolean).sort().join(' ; ');
  await p.screenshot({ path: `test/template-${id}.png` });
  if (id === 'moodboard') { const im = r.filter(x => x.t === 'image'); ok('moodboard: six image frames of different shapes, a palette of four, notes and a link', im.length === 6 && new Set(im.map(x => x.h)).size >= 3 && r.filter(x => x.t === 'swatch').length === 4 && r.filter(x => x.t === 'note').length === 4 && r.filter(x => x.t === 'link').length === 1, JSON.stringify(im.map(x => x.h))); }
  if (id === 'storyboard') { const cols = r.filter(x => x.t === 'column'); ok('storyboard: six shots in a row, each with a frame, the action and the camera', cols.length === 6 && cols.every(c => c.kids === 'image,note,note') && new Set(cols.map(c => c.y)).size === 1 && cols.every((c, i) => i === 0 || c.x > cols[i - 1].x)); const fr = await ev(W => { const S = window.__space.S; const col = Object.values(S.els).find(e => e.parentId === W && e.type === 'column'); const img = Object.values(S.els).find(e => e.parentId === col.id && e.type === 'image'); const ph = document.querySelector(`.el[data-id="${img.id}"] .ph`); const q = ph.getBoundingClientRect(); return { ratio: q.width / q.height, text: ph.textContent }; }, W); ok('storyboard: the frame is 16:9 and says how to fill it', Math.abs(fr.ratio - 16 / 9) < 0.05 && /Double-click to add an image/.test(fr.text), JSON.stringify(fr)); }
  if (id === 'motion-plan') { const cols = r.filter(x => x.t === 'column'); ok('project plan: brief, steps and people, plus six stage boards', cols.length === 3 && cols.some(c => c.kids === 'tasks,tasks,tasks') && r.filter(x => x.t === 'board').length === 6, cols.map(c => c.kids).join(' | ')); ok('project plan: the steps are real to-dos', await ev(W => { const S = window.__space.S; return Object.values(S.els).filter(e => e.type === 'task' && S.els[S.els[e.parentId]?.parentId]?.parentId === W).length === 11; }, W)); }
}
ok('the three templates are different from each other', new Set(Object.values(sig)).size === 3, JSON.stringify(sig));
// seletor do canto e galeria mostram só esses
await ev(() => { const s = window.__space, S = s.S; const W = s.mk('board', { parentId: 'home', x: 5000, y: 3000, content: { title: 'Empty', cover: null, emoji: null, bg: null } }); S.els[W.id] = W; s.openBoard(W.id); }); await p.waitForTimeout(500);
const pick = await ev(() => [...document.querySelectorAll('#tplp .tpi')].map(x => x.textContent.trim()));
ok('the corner picker lists Empty board and the three', pick.length === 4 && /Empty board/.test(pick[0]) && /Moodboard/.test(pick[1]) && /Storyboard/.test(pick[2]) && /Project plan/.test(pick[3]), pick.join(' | '));
await p.click('#tplp .tpmore'); await p.waitForTimeout(400);
const gal = await ev(() => ({ nav: [...document.querySelectorAll('.galn button')].map(x => x.textContent.trim()), cards: [...document.querySelectorAll('.galg .galc b')].map(x => x.textContent), ph: document.querySelector('#galq').placeholder }));
ok('the gallery has two groups: Goat Space and My templates', gal.nav.length === 2 && /^Goat Space/.test(gal.nav[0]) && /^My templates/.test(gal.nav[1]), gal.nav.join(' | '));
ok('the gallery shows the three, not hundreds', JSON.stringify(gal.cards) === JSON.stringify(['Moodboard', 'Storyboard', 'Project plan']) && /Search 3 templates/.test(gal.ph), gal.cards.join() + ' / ' + gal.ph);
await p.screenshot({ path: 'test/template-gallery.png' });
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); printed = true;
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);
