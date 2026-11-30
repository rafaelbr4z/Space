// First steps: a lista de primeiros passos se marca sozinha quando a pessoa faz cada ação, mostra onde clicar e não trava a tela.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; const print = () => { if (printed) return; printed = true; for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); console.log(`\n${res.filter(r => r[0] === 'PASS').length}/${res.length} passed`); }; process.on('exit', print);
const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(1000);
const ev = (f, a) => p.evaluate(f, a);
const st = () => ev(() => { const q = document.querySelector('#fsteps'); if (!q) return null; const li = [...q.querySelectorAll('li')]; const h = document.querySelector('.fst-hint');
  return { head: q.querySelector('header b').textContent, n: q.querySelector('.fsn')?.textContent, done: li.filter(x => x.classList.contains('done')).length, cur: q.querySelector('li.cur b')?.textContent, help: q.querySelector('li.cur em')?.textContent, hint: h ? (h.dataset.tool || h.id || (h.classList.contains('board') ? 'board-card' : h.className)) : null, hints: document.querySelectorAll('.fst-hint').length }; });
ok('first steps do not show up by themselves in an existing Space', (await st()) === null);
await ev(() => window.__spaceFst.start()); await p.waitForTimeout(450);
let s = await st();
ok('the panel lists five steps and starts at the first', s && s.head === 'First steps' && s.n === '0 of 5' && s.cur === 'Drag out a board' && (await ev(() => document.querySelectorAll('#fsteps li').length)) === 5, JSON.stringify(s));
ok('a blue ring shows the Board tool, and only it', s.hint === 'board' && s.hints === 1, JSON.stringify(s));
const g = await ev(() => { const r = document.querySelector('#fsteps').getBoundingClientRect(), t = document.querySelector('#tools').getBoundingClientRect(), tr = document.querySelector('#trashbtn')?.getBoundingClientRect(), z = document.querySelector('#zoomhud').getBoundingClientRect(); const cs = getComputedStyle(document.querySelector('#fsteps')); return { l: r.left, w: r.width, b: innerHeight - r.bottom, tools: t.right, trash: tr ? tr.right : 0, zoom: z.left, right: r.right, pad: cs.paddingLeft }; });
ok('the panel sits beside the bar, clear of the trash and the zoom control', g.l >= g.tools + 12 && g.l >= g.trash + 12 && g.right + 40 < g.zoom && g.w === 300 && g.b === 14 && g.pad === '16px', JSON.stringify(g));
await p.screenshot({ path: 'test/firststeps-1.png', clip: { x: 0, y: 380, width: 620, height: 520 } });
// 1. quadro
await p.click('#tools [data-tool=board]'); await p.waitForTimeout(500);
if (await ev(() => document.querySelector('#modal').classList.contains('open'))) { await ev(() => { const bl = [...document.querySelectorAll('#modal-box button')].find(x => /blank/i.test(x.textContent)); (bl || document.querySelector('#modal-box button')).click(); }); await p.waitForTimeout(400); }
s = await st(); ok('creating a board ticks the first step', s.done === 1 && s.cur === 'Give it a name' && s.n === '1 of 5', JSON.stringify(s));
// 2. nome
await p.keyboard.type('References'); await p.keyboard.press('Enter'); await p.waitForTimeout(450);
s = await st(); ok('naming it ticks the second, and the ring moves to the board', s.done === 2 && s.cur === 'Double-click the board to open it' && s.hint === 'board-card', JSON.stringify(s));
await p.screenshot({ path: 'test/firststeps-2.png' });
// a tela não fica travada: dá para fazer outra coisa no meio (uma nota no Home) sem o tutorial reclamar nem avançar
await p.mouse.dblclick(900, 620); await p.waitForTimeout(250); await p.keyboard.type('free note'); await p.keyboard.press('Escape'); await p.waitForTimeout(350);
s = await st(); ok('nothing is locked: a note elsewhere works and does not count as a step', s.done === 2 && (await ev(() => [...document.querySelectorAll('.el.note')].some(n => /free note/.test(n.textContent)))), JSON.stringify(s));
// 3. abrir
const bid = await ev(() => window.__spaceFst.state().board); const bb = await ev(id => { const r = document.querySelector(`#world .el[data-id="${id}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 30 }; }, bid);
await p.mouse.dblclick(bb.x, bb.y); await p.waitForTimeout(600);
s = await st(); ok('opening the board ticks the third', s.done === 3 && s.cur === 'Add a note, an image or a link' && s.hints === 0 && /top bar shows where you are/.test(s.help), JSON.stringify(s));
// 4. conteúdo
await p.mouse.dblclick(800, 400); await p.waitForTimeout(250); await p.keyboard.type('first idea'); await p.keyboard.press('Escape'); await p.waitForTimeout(450);
s = await st(); ok('adding a note inside ticks the fourth, and the ring goes to the ? button', s.done === 4 && s.cur === 'See every shortcut' && s.hint === 'help', JSON.stringify(s));
// 5. atalhos
await p.click('#help'); await p.waitForTimeout(350);
ok('the shortcuts window offers to show the first steps again', await ev(() => document.querySelector('#modal.open #hfst')?.textContent === 'Show first steps'));
await ev(() => document.querySelector('#hclose').click()); await p.waitForTimeout(350);
const fin = await ev(() => { const q = document.querySelector('#fsteps'); return q ? { head: q.querySelector('header b').textContent, p: q.querySelector('p')?.textContent, btn: q.querySelector('.fsdone')?.textContent, h: Math.round(q.querySelector('.fsdone').getBoundingClientRect().height), hints: document.querySelectorAll('.fst-hint').length } : null; });
ok('opening the shortcuts finishes the list with a short closing note', fin && fin.head === 'That is the basics' && /shortcuts under \?/.test(fin.p) && fin.btn === 'Done' && fin.h === 36 && fin.hints === 0, JSON.stringify(fin));
await p.screenshot({ path: 'test/firststeps-3.png', clip: { x: 0, y: 560, width: 620, height: 340 } });
await p.click('#fsteps .fsdone'); await p.waitForTimeout(250);
ok('Done puts the panel away for good', (await st()) === null && (await ev(() => window.__spaceFst.state().closed)) === 1);
await p.reload(); await p.waitForTimeout(1300);
ok('and it stays away after reopening the app', (await st()) === null);
// volta pelos atalhos; o X esconde no meio do caminho
await p.click('#help'); await p.waitForTimeout(300); await p.click('#hfst'); await p.waitForTimeout(450);
s = await st(); ok('"Show first steps" in the shortcuts window brings a fresh list back', s && s.n === '0 of 5' && s.cur === 'Drag out a board', JSON.stringify(s));
await p.click('#fsteps .fsx'); await p.waitForTimeout(250);
ok('the X hides it at any point', (await st()) === null && (await ev(() => document.querySelectorAll('.fst-hint').length)) === 0);
// primeira vez de verdade: depois das boas-vindas a lista já está lá, atrás da janela da extensão
const p2 = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); p2.on('pageerror', e => errs.push(e.message)); await p2.goto(url); await p2.waitForTimeout(1000);
await p2.evaluate(() => window.__spaceProf.welcome()); await p2.waitForTimeout(300); await p2.fill('#welname', 'Ana'); await p2.click('#welgo'); await p2.waitForTimeout(700);
const fr = await p2.evaluate(() => ({ panel: !!document.querySelector('#fsteps'), modal: document.querySelector('#modal.open h2')?.textContent, n: document.querySelector('#fsteps .fsn')?.textContent }));
ok('after the welcome screen the first steps are waiting, behind the browser-extension window', fr.panel && fr.modal === 'Save from your browser' && fr.n === '0 of 5', JSON.stringify(fr));
await p2.click('#capdone'); await p2.waitForTimeout(300); await p2.screenshot({ path: 'test/firststeps-first-run.png' }); await p2.close();
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); print();
