// Sons de interface e hover das ferramentas. Momentos conferidos no código do Milanote 3.46 (client/sounds/soundMiddleware)
// e CSS medido no site (.Tool.hoverable:hover.animates-icon .icon). O teste lê window.__sndLog (o que tocaria).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; process.on('exit', () => { if (!printed) for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); });
await p.goto(url); await p.waitForTimeout(500);
await p.evaluate(() => localStorage.setItem('space.sounds', 'on')); await p.reload(); await p.waitForTimeout(700);   // os sons começam desligados; aqui ligados para testar os momentos
const ev = (f, a) => p.evaluate(f, a);
const take = () => ev(() => { const l = (window.__sndLog || []).slice(); window.__sndLog = []; return l.join(','); });
const ids = await ev(() => { const s = window.__space, S = s.S;
  const put = (type, parent, x, y, content, extra = {}) => { const e = s.mk(type, { parentId: parent, x, y, z: 5, content, ...extra }); S.els[e.id] = e; return e.id; };
  const W = put('board', 'home', 2600, 2600, { title: 'Work', cover: null, emoji: null, bg: null });
  const N1 = put('note', W, 150, 100, { html: '<p>one</p>' }), N2 = put('note', W, 150, 250, { html: '<p>two</p>' }), N3 = put('note', W, 150, 400, { html: '<p>three</p>' });
  const B = put('board', W, 650, 100, { title: 'Inside', cover: null, emoji: null, bg: null });
  const L = put('tasks', W, 650, 300, { title: 'List' }); const T = ['a', 'b'].map((text, i) => { const k = s.mk('task', { parentId: L, section: 'list', index: i, content: { text, done: false } }); S.els[k.id] = k; return k.id; });
  const LN = put('line', W, 0, 0, { a: { x: 150, y: 600, el: null }, b: { x: 350, y: 600, el: null }, arrowA: false, arrowB: true, dashed: false, weight: 2, label: '' });
  S.cur = W; S.sel.clear(); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render();
  // antes de qualquer clique ou tecla: nada toca
  const quiet = s.mk('note', { parentId: W, x: 1000, y: 600, content: { html: '<p>q</p>' } }); s.addEl(quiet);
  return { W, N1, N2, N3, B, L, T, LN, before: (window.__sndLog || []).length }; });
await p.waitForTimeout(200);
ok('nothing plays before the first click or key', ids.before === 0);
const rect = id => ev(id => { const n = document.querySelector(`#world .el[data-id="${id}"]`); const r = n.getBoundingClientRect(); return { l: r.left, t: r.top, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id);
const dragTo = async (fx, fy, tx, ty) => { await p.mouse.move(fx, fy); await p.mouse.down(); await p.mouse.move(fx + 8, fy + 8, { steps: 3 }); await p.mouse.move(tx, ty, { steps: 8 }); await p.waitForTimeout(60); await p.mouse.up(); await p.waitForTimeout(200); };

// 1. arrastar e soltar no quadro
let r = await rect(ids.N1); await take(); await dragTo(r.l + 40, r.t + 14, r.l + 240, r.t + 30);
let lg = await take();
ok('dragging a card: pickup when it starts moving, drop when released', lg === 'pickup,drop', lg);
// 2. soltar dentro de um quadro
r = await rect(ids.N2); const rb = await rect(ids.B); await dragTo(r.l + 40, r.t + 14, rb.x, rb.t + 40); lg = await take();
ok('dropping into a board icon plays the board drop (not the plain drop)', lg === 'pickup,boardDrop' && await ev(({ n, b2 }) => window.__space.S.els[n].parentId === b2, { n: ids.N2, b2: ids.B }), lg);
// 3. tarefas
await p.click(`.task[data-tid="${ids.T[0]}"] .cb`); await p.waitForTimeout(100); const t1 = await take();
await p.click(`.task[data-tid="${ids.T[0]}"] .cb`); await p.waitForTimeout(100); const t2 = await take();
ok('ticking a task plays tick, unticking plays untick', t1 === 'tick' && t2 === 'untick', t1 + ' / ' + t2);
await p.click(`.task[data-tid="${ids.T[1]}"] .tx`); await p.keyboard.press('End'); await take(); await p.keyboard.press('Enter'); await p.waitForTimeout(200); const t3 = await take();
await p.click(`.el.tasks[data-id="${ids.L}"] .add`); await p.waitForTimeout(200); const t4 = await take();
ok('a new task (Enter or + add task) plays the new-task sound', t3 === 'task' && t4 === 'task', t3 + ' / ' + t4);
await p.keyboard.press('Backspace'); await p.waitForTimeout(200); const t5 = await take();
ok('deleting an empty task with Backspace plays delete', t5 === 'delete', t5);
await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(150); await take();
// 4. lixeira: um som só para vários cartões
await ev(({ a, c }) => { const s = window.__space; s.S.sel = new Set([a, c]); s.render(); }, { a: ids.N1, c: ids.N3 }); await p.keyboard.press('Backspace'); await p.waitForTimeout(250); lg = await take();
ok('moving several cards to the trash plays delete once', lg === 'delete' && await ev(a => window.__space.S.els[a].trashed === true, ids.N1), lg);
await p.keyboard.press('Control+z'); await p.waitForTimeout(250); await take();
// 5. criar no lugar, duplicar, colar
await p.mouse.dblclick(1050, 300); await p.waitForTimeout(250); lg = await take();
ok('double-click creates a note with a drop sound', lg === 'drop', lg);
await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); r = await rect(ids.N1); await p.mouse.click(r.l + 40, r.t + 14); await take(); await p.keyboard.press('Control+d'); await p.waitForTimeout(250); lg = await take();
ok('duplicate plays a drop', lg === 'drop', lg);
await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await take();
await ev(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'pasted text'); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }); await p.waitForTimeout(250); lg = await take();
ok('pasting plays a drop', lg.split(',').includes('drop'), lg);
await ev(() => { const s = window.__space; s.S.inboxOpen = false; s.S.sel.clear(); s.render(); }); await p.waitForTimeout(150); await take();
// 6. arrastar uma ferramenta da barra
const tb = await ev(() => { const r2 = document.querySelector('#tools [data-tool=note]').getBoundingClientRect(); return { x: r2.left + r2.width / 2, y: r2.top + r2.height / 2 }; });
await p.mouse.move(600, 700); await take(); await dragTo(tb.x, tb.y, 1000, 750); lg = await take();
ok('dragging a tool out of the sidebar: rollover, pickup and a single drop', lg === 'roll,pickup,drop', lg);
await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(150); await take();
// 7. passar o mouse na barra
await p.hover('#tools [data-tool=link]'); await p.waitForTimeout(120); const h1 = await take();
await p.mouse.move(...Object.values(await ev(() => { const r2 = document.querySelector('#tools [data-tool=link]').getBoundingClientRect(); return { x: r2.left + 8, y: r2.top + 8 }; }))); await ev(() => window.__space.render()); await p.waitForTimeout(120); const h2 = await take();
await p.hover('#tools [data-tool=swatch]'); await p.waitForTimeout(120); const h3 = await take();
ok('hovering a create tool plays the rollover once; the Color tool plays the double one', h1 === 'roll' && h2 === '' && h3 === 'roll2', [h1, h2, h3].join(' / '));
// hover: o ícone desliza 5 px, sobe e inclina
await p.hover('#tools [data-tool=board]'); await p.waitForTimeout(450);
const hv = await ev(() => { const i = document.querySelector('#tools [data-tool=board] i'), sp = document.querySelector('#tools [data-tool=board] span'); const ci = getComputedStyle(i); const m = new DOMMatrix(ci.transform); return { ti: ci.translate, ts: getComputedStyle(sp).translate, rot: Math.round(Math.atan2(m.b, m.a) * 18000 / Math.PI) / 100, up: m.f, shadow: ci.filter, other: getComputedStyle(document.querySelector('#tools [data-tool=note] i')).transform }; });
ok('hovered tool: content slides 5 px, icon lifts 1 px and tilts -2.25°, with a shadow; other tools stay still', hv.ti === '5px' && hv.ts === '5px' && hv.rot === -2.25 && hv.up === -1 && /drop-shadow/.test(hv.shadow) && hv.other === 'none', JSON.stringify(hv));
await p.screenshot({ path: '/tmp/space-test-toolhover.png', clip: { x: 0, y: 50, width: 200, height: 420 } });
await p.mouse.move(900, 800); await p.waitForTimeout(200); await take();
// 8. popups
r = await rect(ids.N1); await p.mouse.click(r.l + 40, r.t + 14); await p.waitForTimeout(150); await take(); await p.click('#tools [data-tool=color]'); await p.waitForTimeout(200); lg = await take();
ok('opening a sidebar popup plays the popup sound', lg === 'popup', lg);
await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(100); await take();
// 9. ponta de linha conectando num cartão
await ev(l => { const s = window.__space; s.S.sel = new Set([l]); s.render(); }, ids.LN); await p.waitForTimeout(150);
const hd = await ev(() => { const h = document.querySelector('[data-end="b"]'); if (!h) return null; const r2 = h.getBoundingClientRect(); return { x: r2.left + r2.width / 2, y: r2.top + r2.height / 2 }; });
if (hd) { r = await rect(ids.L); await take(); await p.mouse.move(hd.x, hd.y); await p.mouse.down(); await p.mouse.move(hd.x + 10, hd.y - 10, { steps: 3 }); await p.mouse.move(r.x, r.y, { steps: 8 }); await p.waitForTimeout(80); await p.mouse.up(); await p.waitForTimeout(250); lg = await take();
  const snapped = await ev(l => !!window.__space.S.els[l].content.b.el, ids.LN);
  ok('dragging a line end onto a card: pickup, then connect', snapped && lg === 'pickup,connect', lg + ' snapped=' + snapped);
  await ev(l => { const s = window.__space; s.S.sel = new Set([l]); s.render(); }, ids.LN); await p.waitForTimeout(150);
  const ha = await ev(() => { const h = document.querySelector('[data-end="a"]'); const r2 = h.getBoundingClientRect(); return { x: r2.left + r2.width / 2, y: r2.top + r2.height / 2 }; });
  await take(); await p.mouse.move(ha.x, ha.y); await p.mouse.down(); await p.mouse.move(ha.x + 10, ha.y + 10, { steps: 3 }); await p.mouse.move(ha.x + 60, ha.y + 120, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(250); lg = await take();
  const ln = await ev(l => { const c = window.__space.S.els[l].content; return { ax: c.a.x, ay: c.a.y, ael: c.a.el, bel: !!c.b.el }; }, ids.LN);
  ok('a line end released on empty canvas: pickup, then drop', lg === 'pickup,drop' && ln.bel && !ln.ael && (ln.ax !== 150 || ln.ay !== 600), lg + ' ' + JSON.stringify(ln));
} else ok('line end handle found', false, 'no [data-end] handle');
await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(100); await take();
// 10. menu do fundo toca o popup; o liga/desliga não mora mais ali
await p.mouse.click(1100, 500, { button: 'right' }); await p.waitForTimeout(200); lg = await take();
ok('right-click menu plays popup; the sound switch is not in this menu', lg === 'popup' && await ev(() => !document.querySelector('#cmenu button[data-a=sounds]')), lg);
await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(100);
// 11. configurador na barra de cima; começa desligado
await ev(() => { localStorage.removeItem('space.sounds'); localStorage.removeItem('space.sounds.vol'); }); await p.reload(); await p.waitForTimeout(700);
await p.mouse.click(1250, 850); await p.mouse.dblclick(1050, 520); await p.waitForTimeout(250); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
const st0 = await ev(() => { const b2 = document.querySelector('#sndbtn'); const h = document.querySelector('#hdr').getBoundingClientRect(), r2 = b2.getBoundingClientRect(); return { dim: b2.classList.contains('dim'), svg: b2.querySelectorAll('svg').length, inHdr: r2.top >= h.top && r2.bottom <= h.bottom, title: b2.title }; });
ok('sounds start off: nothing plays, and the top bar has a dimmed speaker button', (await take()) === '' && st0.dim && st0.svg === 1 && st0.inHdr && /off/.test(st0.title), JSON.stringify(st0));
await p.click('#sndbtn'); await p.waitForTimeout(200);
const pop0 = await ev(() => { const q = document.querySelector('.pop.sndpop'); if (!q) return null; const b2 = document.querySelector('#sndbtn').getBoundingClientRect(), r2 = q.getBoundingClientRect(); return { label: q.querySelector('.sr .lb').textContent, on: q.querySelector('.sw').classList.contains('on'), dis: q.querySelector('input[type=range]').disabled, val: q.querySelector('input[type=range]').value, pv: q.querySelector('.pv').textContent, under: r2.top >= b2.bottom && Math.abs(r2.right - b2.right) <= 2 }; });
ok('the button opens a small panel under it: switch off, volume 50% and disabled', pop0?.label === 'Interface sounds' && pop0.on === false && pop0.dis === true && pop0.val === '50' && pop0.pv === '50%' && pop0.under, JSON.stringify(pop0));
await p.click('.pop.sndpop .sw'); await p.waitForTimeout(200); lg = await take();
const st1 = await ev(() => ({ on: document.querySelector('.pop.sndpop .sw').classList.contains('on'), dis: document.querySelector('.pop.sndpop input[type=range]').disabled, dim: document.querySelector('#sndbtn').classList.contains('dim'), ls: localStorage.getItem('space.sounds'), gain: window.__sndGain }));
ok('turning the switch on plays the switch sound, lights the button and enables the volume', lg === 'switchOn' && st1.on && !st1.dis && !st1.dim && st1.ls === 'on' && Math.abs(st1.gain - 0.18) < 1e-9, lg + ' ' + JSON.stringify(st1));
await ev(() => { const i = document.querySelector('.pop.sndpop input[type=range]'); i.value = '20'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(150); lg = await take();
const st2 = await ev(() => ({ pv: document.querySelector('.pop.sndpop .pv').textContent, gain: window.__sndGain, ls: localStorage.getItem('space.sounds.vol') }));
ok('moving the volume changes the level, shows the number and plays a sample', lg === 'drop' && st2.pv === '20%' && st2.ls === '20' && Math.abs(st2.gain - 0.72 * 0.04) < 1e-9, lg + ' ' + JSON.stringify(st2));
await ev(() => { const i = document.querySelector('.pop.sndpop input[type=range]'); i.value = '0'; i.dispatchEvent(new Event('input', { bubbles: true })); }); const mute = await ev(() => window.__sndGain);
await ev(() => { const i = document.querySelector('.pop.sndpop input[type=range]'); i.value = '100'; i.dispatchEvent(new Event('input', { bubbles: true })); }); const full = await ev(() => window.__sndGain);
ok('volume goes from silent (0%) to 0.72 (100%)', mute === 0 && Math.abs(full - 0.72) < 1e-9, mute + ' .. ' + full);
await ev(() => { const i = document.querySelector('.pop.sndpop input[type=range]'); i.value = '35'; i.dispatchEvent(new Event('input', { bubbles: true })); });
await p.screenshot({ path: '/tmp/space-test-sndpop.png', clip: { x: 900, y: 0, width: 500, height: 150 } });
await p.click('#sndbtn'); await p.waitForTimeout(200); const closed = await ev(() => !document.querySelector('.pop.sndpop'));
await p.click('#sndbtn'); await p.waitForTimeout(200); const reopened = await ev(() => !!document.querySelector('.pop.sndpop'));
ok('clicking the button again closes the panel, and once more reopens it', closed && reopened);
await take(); await p.reload(); await p.waitForTimeout(700); await p.mouse.click(1250, 850); await p.mouse.dblclick(1050, 620); await p.waitForTimeout(250); lg = await take();
const st3 = await ev(() => ({ dim: document.querySelector('#sndbtn').classList.contains('dim'), gain: window.__sndGain }));
ok('the choice and the volume are remembered after reloading', lg === 'drop' && !st3.dim && Math.abs(st3.gain - 0.72 * 0.35 * 0.35) < 1e-9, lg + ' ' + JSON.stringify(st3));
await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.click('#sndbtn'); await p.waitForTimeout(150); await take(); await p.click('.pop.sndpop .sw'); await p.waitForTimeout(150); lg = await take();
await p.mouse.click(1250, 850); await p.mouse.dblclick(1050, 720); await p.waitForTimeout(250); const silent = await take();
ok('turning sounds off plays the switch-off and then everything is silent', lg === 'switchOff' && silent === '' && await ev(() => localStorage.getItem('space.sounds') === 'off'), lg + ' / ' + silent);
await ev(() => { localStorage.removeItem('space.sounds'); localStorage.removeItem('space.sounds.vol'); });
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); printed = true;
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);
