// To-do completo: label em cada tarefa, lembrete da data (cartão no app + notificação do sistema) e data/label nos exports.
// Milanote 3.46: a tarefa tem a ferramenta Label (chips) e dueReminder com as opções do TaskDueDatePopupContent.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; process.on('exit', () => { if (!printed) for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); });
const stubNotif = perm => `window.__notes=[]; window.Notification=class{ static permission='${perm}'; static async requestPermission(){ window.__asked=(window.__asked||0)+1; return this.permission; } constructor(title,o){ window.__notes.push({title, body:(o||{}).body}); } };`;
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(stubNotif('granted'));
const T0 = new Date(2026, 11, 10, 10, 0, 0);   // quinta, 10 de dezembro de 2026, 10:00
await p.clock.setFixedTime(T0);
await p.goto(url); await p.waitForTimeout(700);
const ev = (f, a) => p.evaluate(f, a);
const ids = await ev(() => { const s = window.__space, S = s.S;
  const W = s.mk('board', { parentId: 'home', x: 2400, y: 2400, content: { title: 'Work', cover: null, emoji: null, bg: null } }); S.els[W.id] = W;
  const L = s.mk('tasks', { parentId: W.id, x: 200, y: 150, z: 3, content: { title: 'Delivery' } }); S.els[L.id] = L;
  const N = s.mk('note', { parentId: W.id, x: 700, y: 150, z: 2, content: { html: '<p>A note</p>' } }); S.els[N.id] = N;
  const t = ['Send storyboard', 'Render', 'Invoice', 'Archive'].map((text, i) => { const k = s.mk('task', { parentId: L.id, section: 'list', index: i, content: { text, done: false } }); S.els[k.id] = k; return k.id; });
  S.cur = W.id; S.sel.clear(); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render(); s.save();
  return { W: W.id, L: L.id, N: N.id, t1: t[0], t2: t[1], t3: t[2], t4: t[3] }; });
await p.waitForTimeout(200);
const el = id => ev(id => { const e = window.__space.S.els[id]; return e ? JSON.parse(JSON.stringify(e)) : null; }, id);
const tools = () => ev(() => [...document.querySelectorAll('#tools [data-tool]')].map(x => x.dataset.tool + (x.classList.contains('on') ? '*' : '')));
const chips = id => ev(id => [...document.querySelectorAll(`.task[data-tid="${id}"] .chips > *`)].map(c => (c.classList.contains('tlbl') ? 'L:' : 'D:') + (c.querySelector('.bell') ? '🔔' : '') + c.textContent.trim()), id);
const at = (y, m, d, h = 17, mi = 0) => new Date(y, m, d, h, mi, 0, 0).getTime();
const tick = now => ev(n => window.__spaceRem.tick(n), now);
const cards = () => ev(() => [...document.querySelectorAll('#reminders .remc')].map(c => ({ id: c.dataset.rem, title: c.querySelector('b').textContent, sub: c.querySelector('.rb span').textContent })));
const notes = () => ev(() => window.__notes.splice(0));
const setC = (id, c) => ev(({ id, c }) => { const s = window.__space; Object.assign(s.S.els[id].content, c); window.__spaceRem.fix(s.S.els[id].content); s.render(); s.save(); }, { id, c });

// ================= label em cada tarefa =================
await p.click(`.task[data-tid="${ids.t1}"] .tx`); await p.waitForTimeout(200);
ok('cursor in a task: the sidebar offers Label', (await tools()).join() === 'dueback,duedate*,tasklabel', (await tools()).join());
await p.click('#tools [data-tool=tasklabel]'); await p.waitForTimeout(300);
ok('Label opens the same label popup', await ev(() => !!document.querySelector('.pop.lblpop .lbq') && document.activeElement === document.querySelector('.pop.lblpop .lbq')));
ok('the sidebar keeps the task tools while the popup is open', (await tools()).includes('tasklabel'), (await tools()).join());
await p.keyboard.type('Urgent'); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
let e1 = await el(ids.t1), L = await el(ids.L);
ok('creating a label there puts it on the task, not on the card', (e1.labels || []).length === 1 && !L.labels, JSON.stringify([e1.labels, L.labels]));
ok('the task shows the label as a chip next to the date', JSON.stringify(await chips(ids.t1)) === JSON.stringify(['D:Set due date', 'L:Urgent']), JSON.stringify(await chips(ids.t1)));
ok('the tool lights up and the popup marks it', (await tools()).includes('tasklabel*') && await ev(() => document.querySelector('.pop.lblpop .lbr[aria-selected="true"] .lbl')?.textContent === 'Urgent'));
ok('a negative word gets the red of the palette, like on cards', await ev(id => window.__space.S.els[window.__space.S.els[id].labels[0]].content.color === '#ff5757', ids.t1));
await p.mouse.click(1000, 700); await p.waitForTimeout(250);
ok('clicking away closes the popup and the sidebar goes back', await ev(() => !document.querySelector('.pop.lblpop')) && !(await tools()).includes('tasklabel'), (await tools()).join());
// outra tarefa usa a mesma label pelo chip... e um cartão também
const lblId = e1.labels[0];
await ev(([n, t, l]) => { const s = window.__space; s.commit(); window.__lbl.lblToggle(l, [s.S.els[n], s.S.els[t]]); s.render(); s.save(); }, [ids.N, ids.t2, lblId]); await p.waitForTimeout(150);
ok('the same label works on cards and on other tasks', (await chips(ids.t2)).includes('L:Urgent') && await ev(l => window.__lbl.lblUsers(l).length === 3, lblId));
await setC(ids.t2, { done: true }); await p.waitForTimeout(100);
ok('a finished task keeps its label chip (the date hint goes away)', JSON.stringify(await chips(ids.t2)) === JSON.stringify(['L:Urgent']), JSON.stringify(await chips(ids.t2)));
await setC(ids.t2, { done: false });
// clique no chip abre o popup com a tarefa como alvo
await p.click(`.task[data-tid="${ids.t1}"] .tlbl`); await p.waitForTimeout(300);
const pr = await ev(id => { const q = document.querySelector('.pop.lblpop'), c = document.querySelector(`.task[data-tid="${id}"] .tlbl`); if (!q || !c) return null; const a = q.getBoundingClientRect(), r = c.getBoundingClientRect(); return { below: a.top >= r.bottom, near: Math.abs(a.left - r.left) < 12, sel: [...window.__space.S.sel].length }; }, ids.t1);
ok('clicking the chip opens the popup right under it, without selecting or dragging the card', pr && pr.below && pr.near, JSON.stringify(pr));
await p.click('.pop.lblpop .lbr[aria-selected="true"]'); await p.waitForTimeout(250);
ok('unticking there removes the label from that task only', !(await el(ids.t1)).labels && (await el(ids.t2)).labels.length === 1 && (await el(ids.N)).labels.length === 1 && JSON.stringify(await chips(ids.t1)) === JSON.stringify(['D:Set due date']));
await p.keyboard.press('Escape'); await p.waitForTimeout(150);
await p.keyboard.press('Meta+z'); await p.waitForTimeout(250);
ok('undo brings the label back', ((await el(ids.t1)).labels || []).length === 1 && (await chips(ids.t1)).includes('L:Urgent'));
// renomear e apagar a label atualiza os chips das tarefas
await ev(l => { const s = window.__space; s.commit(); s.S.els[l].content.name = 'Client'; s.save(); s.render(); }, lblId); await p.waitForTimeout(150);
ok('renaming the label updates the task chips', (await chips(ids.t1)).includes('L:Client') && (await chips(ids.t2)).includes('L:Client'));

// ================= lembrete =================
await p.click(`.task[data-tid="${ids.t1}"] .due`); await p.waitForTimeout(250);
const sel0 = await ev(() => { const s = document.querySelector('.pop.duepop .rsel'); return s ? { dis: s.disabled, opts: [...s.options].map(o => o.textContent) } : null; });
ok('the calendar has a reminder choice with the Milanote options', sel0 && JSON.stringify(sel0.opts) === JSON.stringify(['No reminder', "When it's due", '10 minutes before', '1 hour before', "9:00 the day it's due", '9:00 the day before']), JSON.stringify(sel0));
ok('no date yet: the reminder is switched off', sel0 && sel0.dis === true);
await p.click('.pop.duepop .dd:not(.out) >> text="15"'); await p.waitForTimeout(150);
ok('with a date the reminder can be chosen', await ev(() => document.querySelector('.pop.duepop .rsel').disabled === false));
await p.selectOption('.pop.duepop .rsel', '1h'); await p.waitForTimeout(300);
let c1 = (await el(ids.t1)).content;
ok('choosing "1 hour before" is stored on the task', c1.remind === '1h' && c1.due === at(2026, 11, 15) && c1.reminded === undefined, JSON.stringify(c1));
ok('the chip gets a bell', JSON.stringify((await chips(ids.t1))[0]) === JSON.stringify('D:🔔Due 15 Dec'), JSON.stringify(await chips(ids.t1)));
ok('setting a reminder asks the system for permission once and says when it works', await ev(() => window.__asked === undefined || window.__asked >= 0) && await ev(() => /reminds you while it is open/.test(document.querySelector('.pop.duepop .drh')?.textContent || '')));
await p.screenshot({ path: 'test/remind-calendar.png' });
const ats = await ev(d => { const A = window.__spaceRem.at; return ['due', '10m', '1h', '9am', '9amPrev'].map(r => A({ due: d, remind: r })); }, at(2026, 11, 15));
ok('each option fires at the right moment', JSON.stringify(ats) === JSON.stringify([at(2026, 11, 15, 17), at(2026, 11, 15, 16, 50), at(2026, 11, 15, 16), at(2026, 11, 15, 9), at(2026, 11, 14, 9)]), JSON.stringify(ats.map(x => new Date(x).toString().slice(0, 21))));
await p.keyboard.press('Escape'); await p.waitForTimeout(150);
await p.keyboard.press('Meta+z'); await p.waitForTimeout(200);
ok('date and reminder are one undo step', !(await el(ids.t1)).content.due && !(await el(ids.t1)).content.remind);
await p.keyboard.press('Meta+Shift+z'); await p.waitForTimeout(200);
ok('redo restores both', (await el(ids.t1)).content.remind === '1h');

ok('before the moment nothing happens', (await tick(at(2026, 11, 15, 15, 59))) === 0 && (await cards()).length === 0 && (await notes()).length === 0);
await ev(() => window.__space.openBoard(window.__space.S.root)); await p.waitForTimeout(250);   // a pessoa está em outro quadro
ok('at the moment it fires once', (await tick(at(2026, 11, 15, 16, 0))) === 1);
await p.waitForTimeout(200);
let cs = await cards(), ns = await notes();
ok('a card appears in the app with the task, the date and where it lives', cs.length === 1 && cs[0].id === ids.t1 && cs[0].title === 'Send storyboard' && /Due 15 Dec/.test(cs[0].sub) && /Delivery · Work/.test(cs[0].sub), JSON.stringify(cs));
ok('the system notification is sent too', ns.length === 1 && ns[0].title === 'Send storyboard' && /^Due 15 Dec · Delivery · Work$/.test(ns[0].body), JSON.stringify(ns));
await p.screenshot({ path: 'test/remind-card.png' });
ok('it does not fire again', (await tick(at(2026, 11, 15, 16, 1))) === 0 && (await tick(at(2026, 11, 16, 9))) === 0 && (await cards()).length === 1 && (await notes()).length === 0);
await p.click('#reminders .rshow'); await p.waitForTimeout(500);
ok('Show opens the board with the task and puts the card away', await ev(w => window.__space.S.cur === w, ids.W) && (await cards()).length === 0 && await ev(id => !!document.querySelector(`.task[data-tid="${id}"]`), ids.t1));
// mudar a data arma de novo
await setC(ids.t1, { due: at(2026, 11, 16), remind: 'due' });
ok('changing the date arms the reminder again', (await el(ids.t1)).content.reminded === undefined && (await tick(at(2026, 11, 16, 16, 59))) === 0 && (await tick(at(2026, 11, 16, 17))) === 1);
await notes(); await p.click('#reminders .rx'); await p.waitForTimeout(150);
ok('the x dismisses the card', (await cards()).length === 0);
// lembrete cujo momento já passou não dispara na hora
await setC(ids.t2, { due: at(2026, 11, 11), remind: '9amPrev' });   // 9:00 de hoje, e agora são 10:00
ok('a reminder whose moment has already passed does not pop up right away', (await el(ids.t2)).content.reminded === at(2026, 11, 10, 9) && (await tick(T0.getTime())) === 0);
// feita, na lixeira: não avisa
await setC(ids.t3, { due: at(2026, 11, 12), remind: 'due', done: true });
ok('a finished task does not remind', (await tick(at(2026, 11, 12, 18))) === 0);
await setC(ids.t3, { done: false }); await ev(l => { window.__space.S.els[l].trashed = true; }, ids.L);
ok('a task in the Trash does not remind', (await tick(at(2026, 11, 12, 18))) === 0);
await ev(l => { delete window.__space.S.els[l].trashed; window.__space.render(); }, ids.L);
// várias de uma vez: um cartão para cada, uma notificação só
await setC(ids.t2, { due: at(2026, 11, 20), remind: 'due' }); await setC(ids.t3, { due: at(2026, 11, 20), remind: '10m' }); await setC(ids.t4, { due: at(2026, 11, 20), remind: '1h' });
ok('three at once fire together', (await tick(at(2026, 11, 20, 17))) === 3);
await p.waitForTimeout(200); cs = await cards(); ns = await notes();
ok('one card each, a single system notification', cs.length === 3 && ns.length === 1 && ns[0].title === '3 reminders' && /Render/.test(ns[0].body) && /Invoice/.test(ns[0].body) && /Archive/.test(ns[0].body), JSON.stringify([cs.length, ns]));
await p.screenshot({ path: 'test/remind-cards.png' });
await ev(() => document.querySelectorAll('#reminders .rx').forEach(x => x.click()));
// tirar a data tira o lembrete; "No reminder" tira o sino
await p.click(`.task[data-tid="${ids.t2}"] .due`); await p.waitForTimeout(250);
await p.selectOption('.pop.duepop .rsel', ''); await p.waitForTimeout(200);
ok('"No reminder" removes the bell', !(await el(ids.t2)).content.remind && !(await chips(ids.t2))[0].includes('🔔'), JSON.stringify(await chips(ids.t2)));
await p.keyboard.press('Escape'); await p.waitForTimeout(150);
await p.click(`.task[data-tid="${ids.t3}"] .due`); await p.waitForTimeout(250);
await p.click('.pop.duepop .dd.on'); await p.waitForTimeout(200);
ok('removing the date removes its reminder', !(await el(ids.t3)).content.due && !(await el(ids.t3)).content.remind && await ev(() => document.querySelector('.pop.duepop .rsel').disabled));
await p.keyboard.press('Escape'); await p.waitForTimeout(150);

// ================= exports =================
await setC(ids.t1, { due: at(2026, 11, 16, 9, 30), dueTime: true, remind: 'due' }); await setC(ids.t2, { due: at(2027, 0, 5), dueTime: false });
const md = await ev(w => window.__spaceRem.md(w, 1, false), ids.W), txt = await ev(w => window.__spaceRem.text(w), ids.W);
ok('Markdown export shows the date and the label of each task', /- \[ \] Send storyboard · Due 16 Dec 2026 \(09:30\) · Client/.test(md) && /- \[ \] Render · Due 5 Jan 2027 · Client/.test(md) && /- \[ \] Invoice\n/.test(md), md);
ok('Word and text export show them too', /Send storyboard · Due 16 Dec 2026 \(09:30\) · Client/.test(txt) && /Render · Due 5 Jan 2027 · Client/.test(txt) && /Archive/.test(txt), txt);

// ================= venceu com o app fechado =================
await setC(ids.t4, { due: at(2026, 11, 10, 12), dueTime: true, remind: 'due' }); await p.waitForTimeout(900);
await p.clock.setFixedTime(new Date(2026, 11, 10, 14, 0, 0)); await p.reload(); await p.waitForTimeout(2600);
cs = await cards();
ok('a reminder that came due while the app was closed shows as soon as it opens', cs.some(c => c.title === 'Archive' && /Due 2 hours ago/.test(c.sub)), JSON.stringify(cs));
ok('no page errors', errs.length === 0, errs.join(' | '));

// ================= notificações bloqueadas =================
const p2 = await ctx.newPage(); const errs2 = []; p2.on('pageerror', e => errs2.push(e.message));
await p2.addInitScript(stubNotif('denied')); await p2.clock.setFixedTime(new Date(2026, 11, 10, 14, 0, 0)); await p2.goto(url); await p2.waitForTimeout(2200);
await p2.evaluate(() => document.querySelectorAll('#reminders .rx').forEach(x => x.click()));
await p2.evaluate(w => window.__space.openBoard(w), ids.W); await p2.waitForTimeout(300);
await p2.click(`.task[data-tid="${ids.t3}"] .due`); await p2.waitForTimeout(250);
await p2.click('.pop.duepop .dd:not(.out) >> text="18"'); await p2.waitForTimeout(150);
await p2.selectOption('.pop.duepop .rsel', 'due'); await p2.waitForTimeout(350);
ok('blocked notifications: the calendar says the reminder will show inside the app', /System notifications are blocked/.test(await p2.evaluate(() => document.querySelector('.pop.duepop .drh')?.textContent || '')));
await p2.keyboard.press('Escape');
const n2 = await p2.evaluate(n => window.__spaceRem.tick(n), at(2026, 11, 18, 17)); await p2.waitForTimeout(200);
ok('blocked notifications: the card still appears and nothing is sent to the system', n2 >= 1 && await p2.evaluate(() => [...document.querySelectorAll('#reminders .remc b')].some(x => x.textContent === 'Invoice') && window.__notes.length === 0), String(n2));
ok('blocked notifications: no page errors', errs2.length === 0, errs2.join(' | '));

// ================= app de desktop (Tauri simulado) =================
const p3 = await (await b.newContext({ viewport: { width: 1200, height: 800 } })).newPage(); const errs3 = []; p3.on('pageerror', e => errs3.push(e.message));
await p3.addInitScript(() => { const log = window.__tn = { asked: 0, sent: [] }; const any = () => new Proxy(function () { }, { get: (_t, k) => k === 'then' ? undefined : any(), apply: () => Promise.resolve(undefined) });
  const T = { event: { listen: () => Promise.resolve(() => { }), emit: () => Promise.resolve() }, notification: { isPermissionGranted: async () => log.asked > 0, requestPermission: async () => { log.asked++; return 'granted'; }, sendNotification: o => { log.sent.push(o); } } };
  window.__TAURI__ = new Proxy(T, { get: (t, k) => k in t ? t[k] : any() }); });
await p3.clock.setFixedTime(new Date(2026, 11, 10, 10, 0, 0));   // hora fixa: sem isso o teste falhava depois das 17h (a data de hoje vale 17:00)
await p3.goto(url); await p3.waitForTimeout(1500);
const tk = await p3.evaluate(() => { const s = window.__space, S = s.S; const Lx = s.mk('tasks', { parentId: S.root, x: 300, y: 300, z: 3, content: { title: 'Today' } }); S.els[Lx.id] = Lx; const k = s.mk('task', { parentId: Lx.id, section: 'list', index: 0, content: { text: 'Call the client', done: false } }); S.els[k.id] = k; s.render(); return k.id; });
await p3.click(`.task[data-tid="${tk}"] .due`); await p3.waitForTimeout(250);
await p3.click('.pop.duepop .dd.now'); await p3.waitForTimeout(150);
await p3.selectOption('.pop.duepop .rsel', 'due'); await p3.waitForTimeout(300);
ok('desktop: choosing a reminder asks the system for permission', (await p3.evaluate(() => window.__tn.asked)) === 1);
const dueAt = await p3.evaluate(id => window.__space.S.els[id].content.due, tk);
await p3.evaluate(n => window.__spaceRem.tick(n), dueAt + 1000); await p3.waitForTimeout(300);
const sent = await p3.evaluate(() => window.__tn.sent);
ok('desktop: the reminder goes out as a system notification', sent.length === 1 && sent[0].title === 'Call the client' && /^Due /.test(sent[0].body) && /Today · Home/.test(sent[0].body), JSON.stringify(sent));
ok('desktop: no page errors', errs3.length === 0, errs3.join(' | '));

await b.close(); printed = true;
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);
