// To-do no app instalado (WebKit): Enter numa tarefa vai para a próxima, não para o título; Backspace numa tarefa vazia não apaga a lista.
// No WebKit um campo que saiu da página deixa de contar como "editável"; aqui o Chromium é posto para se comportar igual,
// porque era essa diferença que escondia o defeito dos testes.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; const print = () => { if (printed) return; printed = true; for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); console.log(`\n${res.filter(r => r[0] === 'PASS').length}/${res.length} passed`); }; process.on('exit', print);
const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { const d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'isContentEditable'); Object.defineProperty(HTMLElement.prototype, 'isContentEditable', { get() { return this.isConnected && d.get.call(this); } }); });
await p.goto(url); await p.waitForTimeout(1000);
const ev = (f, a) => p.evaluate(f, a);
const st = () => ev(() => { const a = document.activeElement, l = [...document.querySelectorAll('.el.tasks')].pop(); const ts = l ? [...l.querySelectorAll('.task .tx')] : [];
  return { title: l?.querySelector('.tt')?.textContent, tasks: ts.map(x => x.textContent), at: a?.closest?.('.task') ? 'task' + ts.indexOf(a) : (a?.classList?.contains('tt') ? 'title' : a?.tagName), lists: document.querySelectorAll('.el.tasks').length, pop: !!document.querySelector('.duepop') }; });
const lists0 = (await st()).lists;
// como o Braz fez: clica na ferramenta To-do, escreve o título, Enter, tarefa, Enter, tarefa, Enter
await p.click('#tools [data-tool=tasks]'); await p.waitForTimeout(400);
await p.keyboard.type('To Do'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
let s = await st(); ok('Enter in the title goes to the first task', s.at === 'task0' && s.title === 'To Do', JSON.stringify(s));
await p.keyboard.type('Check Space'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
s = await st(); ok('Enter in a task goes to a new task below, not back to the title', s.at === 'task1' && s.tasks.length === 2, JSON.stringify(s));
await p.keyboard.type('import milanote'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
await p.keyboard.type('third'); await p.waitForTimeout(150);
s = await st(); ok('typing three tasks in a row leaves title and tasks right', s.title === 'To Do' && JSON.stringify(s.tasks) === JSON.stringify(['Check Space', 'import milanote', 'third']), JSON.stringify(s));
// Backspace numa tarefa vazia: some só a tarefa, o cursor sobe; a lista continua lá
await p.keyboard.press('Enter'); await p.waitForTimeout(150); await p.keyboard.press('Backspace'); await p.waitForTimeout(200);
s = await st(); ok('Backspace on an empty task removes only that task; the list stays', s.lists === lists0 + 1 && s.tasks.length === 3 && s.at === 'task2', JSON.stringify(s));
// data: abre o calendário da segunda tarefa, escolhe um dia, Enter fecha e volta para a tarefa
await ev(() => { const l = [...document.querySelectorAll('.el.tasks')].pop(); l.querySelectorAll('.task')[1].querySelector('.due').dataset.pick = '1'; });
await p.click('.task .due[data-pick]', { timeout: 3000 }).catch(() => ok('the Set due date chip is there', false)); await p.waitForTimeout(250);
s = await st(); ok('the calendar opens for that task', s.pop, JSON.stringify(s));
await p.click('.duepop .dd.now', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
s = await st(); const due = await ev(() => { const l = [...document.querySelectorAll('.el.tasks')].pop(); return !!l.querySelectorAll('.task')[1].querySelector('.due')?.textContent.match(/today/i); });
ok('Enter after picking the date closes the calendar and returns to that task, not to the title', !s.pop && s.at === 'task1' && due && s.title === 'To Do', JSON.stringify(s) + ' due=' + due);
await p.keyboard.press('Enter'); await p.waitForTimeout(150); await p.keyboard.type('after date'); await p.waitForTimeout(100);
s = await st(); ok('and the next Enter opens a new task right below it', JSON.stringify(s.tasks) === JSON.stringify(['Check Space', 'import milanote', 'after date', 'third']) && s.title === 'To Do', JSON.stringify(s));
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); print();
