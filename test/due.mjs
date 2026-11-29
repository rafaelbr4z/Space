// Data de entrega nas tarefas. Regras conferidas no código do Milanote 3.46 (DueDateChip, TaskDueDatePopupContent,
// assignmentUiUtils, taskDueDateActions, friendlyDateFormatterIntl, components/datetime/Calendar).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; process.on('exit', () => { if (!printed) for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); });
await p.clock.setFixedTime(new Date(2026, 11, 10, 10, 0, 0));   // quinta, 10 de dezembro de 2026, 10:00
await p.goto(url); await p.waitForTimeout(700);
const ev = (f, a) => p.evaluate(f, a);
const ids = await ev(() => { const s = window.__space, S = s.S;
  const W = s.mk('board', { parentId: 'home', x: 2400, y: 2400, content: { title: 'Work', cover: null, emoji: null, bg: null } }); S.els[W.id] = W;
  const L = s.mk('tasks', { parentId: W.id, x: 200, y: 150, z: 3, content: { title: 'Delivery' } }); S.els[L.id] = L;
  const t = ['Send storyboard', 'Render', 'Invoice'].map((text, i) => { const k = s.mk('task', { parentId: L.id, section: 'list', index: i, content: { text, done: false } }); S.els[k.id] = k; return k.id; });
  S.cur = W.id; S.sel.clear(); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render();
  return { W: W.id, L: L.id, t1: t[0], t2: t[1], t3: t[2] }; });
await p.waitForTimeout(200);
const task = id => ev(id => { const e = window.__space.S.els[id]; return e ? JSON.parse(JSON.stringify(e.content)) : null; }, id);
const chip = id => ev(id => { const c = document.querySelector(`.task[data-tid="${id}"] .due`); return c ? { text: c.textContent.trim(), cls: c.className } : null; }, id);
const tools = () => ev(() => [...document.querySelectorAll('#tools [data-tool]')].map(x => x.dataset.tool + (x.classList.contains('on') ? '*' : '')));
const pop = () => ev(() => { const q = document.querySelector('.pop.duepop'); if (!q) return null; const r = q.getBoundingClientRect(); return { label: q.querySelector('.ml').textContent, cells: q.querySelectorAll('.dd').length, wd: [...q.querySelectorAll('.dw span')].map(x => x.textContent).join(''), on: [...q.querySelectorAll('.dd.on')].map(x => x.textContent).join(), now: [...q.querySelectorAll('.dd.now')].map(x => x.textContent + (x.disabled ? 'x' : '')).join(), prevOff: q.querySelector('.nav[data-m="-1"]').disabled, time: q.querySelector('.tin')?.value ?? null, addt: !!q.querySelector('.addt'), w: Math.round(r.width), l: r.left, t: r.top }; });
const day = async (n, out = false) => { await p.click(`.pop.duepop .dd${out ? '.out' : ':not(.out)'} >> text="${n}"`); await p.waitForTimeout(120); };
const setData = (id, c) => ev(({ id, c }) => { const s = window.__space; Object.assign(s.S.els[id].content, c); s.render(); }, { id, c });
const at = (y, m, d, h = 17, mi = 0) => new Date(y, m, d, h, mi, 0, 0).getTime();

// 0. toda tarefa aberta com texto já mostra "Set due date" embaixo, sem ir na barra
const c0 = [await chip(ids.t1), await chip(ids.t2), await chip(ids.t3)];
ok('every open task with text already shows "Set due date" underneath', c0.every(c => c && c.text === 'Set due date' && /\bph\b/.test(c.cls)) && (await task(ids.t1)).showDue === undefined, JSON.stringify(c0));
await setData(ids.t3, { done: true }); const hidDone = !(await chip(ids.t3)); await setData(ids.t3, { done: false, text: '' }); const hidEmpty = !(await chip(ids.t3)); await setData(ids.t3, { text: 'Invoice' });
ok('no hint under a finished task or an empty one', hidDone && hidEmpty && !!(await chip(ids.t3)));
// 1. cursor numa tarefa: a barra mostra Due date
await p.click(`.task[data-tid="${ids.t1}"] .tx`); await p.waitForTimeout(200);
let tl = await tools();
ok('with the cursor in a task the sidebar shows Done, Due date and Label', tl.join() === 'dueback,duedate*,tasklabel', tl.join());
// 2. clicar no "Set due date" abre o calendário
await p.click(`.task[data-tid="${ids.t1}"] .due`); await p.waitForTimeout(250);
let c1 = await chip(ids.t1), pp = await pop();
ok('clicking "Set due date" under the task opens the calendar', c1?.text === 'Set due date' && /\bph\b/.test(c1.cls) && /\bsel\b/.test(c1.cls) && !!pp, JSON.stringify(c1));
ok('calendar: December 2026, 6 weeks, week starts on Sunday, 290 px wide', pp.label === 'December 2026' && pp.cells === 42 && pp.wd === 'SMTWTFS' && pp.w === 290, JSON.stringify(pp));
ok('today is marked and can be picked; past days are disabled; cannot go to a past month', pp.now === '10' && pp.prevOff === true && await ev(() => { const q = document.querySelector('.pop.duepop'); const d9 = [...q.querySelectorAll('.dd:not(.out)')].find(x => x.textContent === '9'); return d9.disabled && d9.classList.contains('past'); }), JSON.stringify(pp));
ok('the calendar opens under the chip, centred on it', await ev(id => { const c = document.querySelector(`.task[data-tid="${id}"] .due`).getBoundingClientRect(), q = document.querySelector('.pop.duepop').getBoundingClientRect(); return Math.abs((q.left + q.width / 2) - (c.left + c.width / 2)) <= 2 && q.top >= c.bottom && q.top - c.bottom <= 10; }, ids.t1));
ok('the tool is lit while the task has a due date chip', (await tools()).includes('duedate*'), (await tools()).join());
await p.screenshot({ path: '/tmp/space-test-due.png' });
// 3. escolher o dia
await day(11); c1 = await chip(ids.t1);
ok('picking tomorrow: "Due tomorrow", green, calendar stays open', c1.text === 'Due tomorrow' && /\bfuture\b/.test(c1.cls) && (await pop())?.on === '11' && (await task(ids.t1)).due === at(2026, 11, 11) && !(await task(ids.t1)).dueTime, JSON.stringify(c1) + ' ' + (await task(ids.t1)).due);
// 4. hora
await p.click('.pop.duepop .addt'); await p.waitForTimeout(150);
ok('Add due time… shows 17:00 and the chip gets the time', (await pop()).time === '17:00' && (await chip(ids.t1)).text === 'Due tomorrow (17:00)' && (await task(ids.t1)).dueTime === true, (await chip(ids.t1)).text);
await p.fill('.pop.duepop .tin', '09:30'); await p.dispatchEvent('.pop.duepop .tin', 'change'); await p.waitForTimeout(150);
ok('changing the time updates the chip', (await chip(ids.t1)).text === 'Due tomorrow (09:30)' && (await task(ids.t1)).due === at(2026, 11, 11, 9, 30), (await chip(ids.t1)).text);
await p.click('.pop.duepop .clr'); await p.waitForTimeout(150);
ok('Clear removes the time and keeps the day', (await chip(ids.t1)).text === 'Due tomorrow' && (await task(ids.t1)).dueTime === false && (await pop()).addt);
// 5. outro mês / outro ano
await p.click('.pop.duepop .nav[data-m="1"]'); await p.waitForTimeout(120); pp = await pop();
ok('next month: January 2027, previous month is allowed again', pp.label === 'January 2027' && pp.prevOff === false, JSON.stringify(pp.label));
await day(15);
ok('a date in another year shows the year: "Due 15 Jan 2027"', (await chip(ids.t1)).text === 'Due 15 Jan 2027', (await chip(ids.t1)).text);
// 6. clicar no dia marcado tira a data
await day(15); c1 = await chip(ids.t1);
ok('clicking the selected day removes the date; chip and calendar stay', c1.text === 'Set due date' && (await task(ids.t1)).due === null && (await task(ids.t1)).showDue === true && !!(await pop()), JSON.stringify(c1));
// 7. Esc fecha
await p.keyboard.press('Escape'); await p.waitForTimeout(150);
ok('Esc closes the calendar and keeps the chip', !(await pop()) && !!(await chip(ids.t1)) && !/\bsel\b/.test((await chip(ids.t1)).cls));
// 8. clique no chip abre e fecha; não arrasta nada
const before = await ev(id => { const e = window.__space.S.els[id]; return [e.x, e.y]; }, ids.L);
await p.click(`.task[data-tid="${ids.t1}"] .due`); await p.waitForTimeout(200);
const open1 = !!(await pop()) && /\bsel\b/.test((await chip(ids.t1)).cls);
await p.click(`.task[data-tid="${ids.t1}"] .due`); await p.waitForTimeout(200);
ok('clicking the chip opens the calendar; clicking it again closes', open1 && !(await pop()));
ok('clicking the chip does not move the card or reorder tasks', JSON.stringify(await ev(id => { const e = window.__space.S.els[id]; return [e.x, e.y]; }, ids.L)) === JSON.stringify(before) && await ev(({ a, b2 }) => window.__space.S.els[a].index < window.__space.S.els[b2].index, { a: ids.t1, b2: ids.t2 }));
// 9. um desfazer por sessão do calendário
await p.click(`.task[data-tid="${ids.t1}"] .due`); await p.waitForTimeout(200); await day(12); await day(14); await p.keyboard.press('Escape'); await p.waitForTimeout(120);
const mid = (await chip(ids.t1)).text; await p.keyboard.press('Control+z'); await p.waitForTimeout(250);
ok('one undo brings back what was there before the calendar was opened', mid === 'Due 14 Dec' && (await task(ids.t1)).due === null && (await chip(ids.t1)).text === 'Set due date', mid + ' → ' + (await chip(ids.t1))?.text);
// 10. textos e cores por situação
await setData(ids.t2, { showDue: true, due: at(2026, 11, 10), dueTime: false });
ok('due today without a time: "Due today", orange (not overdue yet)', (await chip(ids.t2)).text === 'Due today' && /\btoday\b/.test((await chip(ids.t2)).cls), JSON.stringify(await chip(ids.t2)));
await setData(ids.t2, { due: at(2026, 11, 10, 8, 0), dueTime: true });
ok('due today with a time that passed: "Due 2 hours ago", red', (await chip(ids.t2)).text === 'Due 2 hours ago' && /\boverdue\b/.test((await chip(ids.t2)).cls), JSON.stringify(await chip(ids.t2)));
await setData(ids.t2, { due: at(2026, 11, 10, 15, 0), dueTime: true });
ok('due later today with a time: "Due today (15:00)", orange', (await chip(ids.t2)).text === 'Due today (15:00)' && /\btoday\b/.test((await chip(ids.t2)).cls), JSON.stringify(await chip(ids.t2)));
await setData(ids.t2, { due: at(2026, 11, 9), dueTime: false });
ok('yesterday: "Due yesterday", red', (await chip(ids.t2)).text === 'Due yesterday' && /\boverdue\b/.test((await chip(ids.t2)).cls), JSON.stringify(await chip(ids.t2)));
await setData(ids.t2, { due: at(2026, 11, 20), dueTime: false });
ok('later this year: "Due 20 Dec", green', (await chip(ids.t2)).text === 'Due 20 Dec' && /\bfuture\b/.test((await chip(ids.t2)).cls), JSON.stringify(await chip(ids.t2)));
await setData(ids.t2, { due: at(2026, 11, 1), done: true });
ok('a finished task is never overdue: grey chip', (await chip(ids.t2)).text === 'Due 1 Dec' && /\bcompleted\b/.test((await chip(ids.t2)).cls) && !/\boverdue\b/.test((await chip(ids.t2)).cls), JSON.stringify(await chip(ids.t2)));
await setData(ids.t2, { due: at(2026, 11, 1), done: false }); const red = /\boverdue\b/.test((await chip(ids.t2)).cls);
await p.click(`.task[data-tid="${ids.t2}"] .cb`); await p.waitForTimeout(150);
ok('ticking an overdue task turns its chip grey right away', red && /\bcompleted\b/.test((await chip(ids.t2)).cls) && (await task(ids.t2)).done === true, JSON.stringify(await chip(ids.t2)));
await p.screenshot({ path: '/tmp/space-test-due-states.png' });
// 11. Backspace com o chip selecionado tira o chip
await p.click(`.task[data-tid="${ids.t2}"] .due`); await p.waitForTimeout(200); await p.keyboard.press('Backspace'); await p.waitForTimeout(200);
const t2 = await task(ids.t2);
ok('Backspace with the chip selected removes the chip, not the task', !!t2 && t2.showDue === false && t2.due === undefined && !(await chip(ids.t2)) && !(await pop()) && t2.text === 'Render', JSON.stringify(t2));
// 12. a ferramenta desliga
await ev(id => { const s = window.__space; Object.assign(s.S.els[id].content, { showDue: true, due: new Date(2026, 11, 20, 17).getTime(), dueTime: false }); s.render(); }, ids.t3);
await p.click(`.task[data-tid="${ids.t3}"] .tx`); await p.waitForTimeout(200);
const lit = (await tools()).includes('duedate*'); await p.click('#tools [data-tool=duedate]'); await p.waitForTimeout(200);
ok('the tool hides the due date of that task', lit && (await task(ids.t3)).showDue === false && (await task(ids.t3)).due === undefined && !(await chip(ids.t3)) && (await tools()).includes('duedate'), (await tools()).join());
ok('turning it off keeps the cursor in the task', await ev(id => document.activeElement === document.querySelector(`.task[data-tid="${id}"] .tx`), ids.t3));
// 13. digitar continua normal; Enter cria tarefa sem data; Done sai
await p.click('#tools [data-tool=duedate]'); await p.waitForTimeout(200); await day(11); await p.keyboard.press('Escape'); await p.waitForTimeout(120);
await p.click(`.task[data-tid="${ids.t3}"] .tx`); await p.keyboard.press('End'); await p.keyboard.type(' now'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
const kids = await ev(l => window.__space.listKids(l).map(k => ({ text: k.content.text, showDue: k.content.showDue })), ids.L);
ok('typing still works with a chip; Enter makes a new task without a due date', kids.length === 4 && kids[2].text === 'Invoice now' && kids[2].showDue === true && kids[3].text === '' && kids[3].showDue === undefined && (await chip(ids.t3)).text === 'Due tomorrow', JSON.stringify(kids));
await p.click('#tools [data-tool=dueback]'); await p.waitForTimeout(200);
ok('Done leaves the task and the normal sidebar comes back', !(await tools()).includes('duedate') && (await tools()).length > 3 && await ev(() => !document.activeElement.closest?.('.task')), (await tools()).join());
// 14. fluxo do Braz: criar o to-do, título + Enter vai para a primeira tarefa; tarefa + Enter mostra o "Set due date" embaixo dela
await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(100); await p.click('#tools [data-tool=tasks]'); await p.waitForTimeout(300);
await p.keyboard.type('A fazer hoje'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
const f1 = await ev(() => { const s = window.__space; const a = document.activeElement; const tk = a.closest?.('.task'); const L = tk ? s.S.els[s.S.els[tk.dataset.tid].parentId] : null; return { inTask: !!tk && a.classList.contains('tx'), title: L?.content.title, n: L ? s.listKids(L.id).length : 0, first: L ? s.listKids(L.id)[0].id === tk.dataset.tid : false, L: L?.id }; });
ok('Enter in the to-do title goes straight to the first task', f1.inTask && f1.title === 'A fazer hoje' && f1.n === 1 && f1.first, JSON.stringify(f1));
await p.keyboard.type('Checar e-mails'); await p.keyboard.press('Enter'); await p.waitForTimeout(250); await p.keyboard.type('Responder cliente');
const f2 = await ev(l => { const s = window.__space; const ks = s.listKids(l); const a = document.activeElement; return { n: ks.length, t0: ks[0].content.text, chip0: document.querySelector(`.task[data-tid="${ks[0].id}"] .due`)?.textContent.trim(), chip1: !!document.querySelector(`.task[data-tid="${ks[1].id}"] .due`), focus2: a.closest?.('.task')?.dataset.tid === ks[1].id }; }, f1.L);
ok('Enter on a task goes to the next one and "Set due date" appears under the one just written', f2.n === 2 && f2.t0 === 'Checar e-mails' && f2.chip0 === 'Set due date' && !f2.chip1 && f2.focus2, JSON.stringify(f2));
await p.mouse.click(1250, 850); await p.waitForTimeout(250);
ok('leaving the last task shows its hint too', await ev(l => { const s = window.__space; const k = s.listKids(l)[1]; return k.content.text === 'Responder cliente' && document.querySelector(`.task[data-tid="${k.id}"] .due`)?.textContent.trim() === 'Set due date'; }, f1.L));
await p.screenshot({ path: '/tmp/space-test-due-flow.png' });
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); printed = true;
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);
