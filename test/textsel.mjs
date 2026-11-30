// Seleção de texto nunca sai do campo em edição (no app instalado, WebKit, uma seleção chegou a cobrir o quadro inteiro).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; const print = () => { if (printed) return; printed = true; for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); console.log(`\n${res.filter(r => r[0] === 'PASS').length}/${res.length} passed`); }; process.on('exit', print);
// 1. toda regra user-select do CSS tem o par -webkit- (o WebKit do app instalado só entende essa forma em várias versões do macOS)
const css = fs.readFileSync('src/style.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const plain = (css.match(/(?<![-\w])user-select:(none|text)/g) || []).length, paired = (css.match(/-webkit-user-select:(none|text);user-select:\1/g) || []).length;
ok('every user-select rule in the stylesheet has its -webkit- pair', plain > 20 && plain === paired, plain + ' rules, ' + paired + ' paired');
ok('the board background and Unsorted cannot start a text selection', /#stage,#inbox\{-webkit-user-select:none;user-select:none\}/.test(css));
const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(1000);
const ev = (f, a) => p.evaluate(f, a);
const sel = () => ev(() => { const s = getSelection(); return { text: String(s), n: s.rangeCount, collapsed: s.isCollapsed }; });
// um to-do com título e duas tarefas, e uma nota
await p.click('#tools [data-tool=tasks]'); await p.waitForTimeout(300); await p.keyboard.type('To Do'); await p.keyboard.press('Enter'); await p.keyboard.type('Check Space'); await p.keyboard.press('Enter'); await p.keyboard.type('import milanote'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
// 2. sem nada em edição, uma seleção que cobre o quadro (como a do print) é desfeita
await ev(() => { document.activeElement?.blur?.(); const st = document.querySelector('#stage'); const last = [...document.querySelectorAll('.el.tasks .task .tx')].pop(); getSelection().setBaseAndExtent(st, 0, last.firstChild, 3); }); await p.waitForTimeout(150);
let s = await sel(); ok('with nothing being edited, a text selection across the board is removed', s.collapsed || s.n === 0, JSON.stringify(s));
// 3. editando o título: uma seleção que começa lá em cima e termina no título vira seleção só dentro do título
const lb = await ev(() => { const r = [...document.querySelectorAll('.el.tasks')].pop().getBoundingClientRect(); return { x: r.right - 12, y: r.top + 14 }; }); await p.mouse.click(lb.x, lb.y); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
ok('the title is being edited', await ev(() => document.activeElement?.classList.contains('tt')));
await ev(() => { const t = document.activeElement; getSelection().setBaseAndExtent(document.querySelector('#stage'), 0, t.firstChild, 2); }); await p.waitForTimeout(150);
s = await sel(); ok('a selection reaching the title from far above is cut to the title itself', s.text === 'To', JSON.stringify(s));
// 4. Select All que escapa do campo (o que o WebKit fez) volta a ser "tudo do campo"
await ev(() => { const st = document.querySelector('#stage'); const r = document.createRange(); r.selectNodeContents(st); const g = getSelection(); g.removeAllRanges(); g.addRange(r); }); await p.waitForTimeout(150);
s = await sel(); ok('a select-all that escapes the field becomes "all of this field"', s.text === 'To Do', JSON.stringify(s));
// 5. seleção normal dentro do campo fica como está, e digitar por cima funciona
await ev(() => { const t = document.activeElement; getSelection().setBaseAndExtent(t.firstChild, 0, t.firstChild, 2); }); await p.waitForTimeout(120);
s = await sel(); await p.keyboard.type('Must'); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
ok('an ordinary selection inside the field is left alone', s.text === 'To' && (await ev(() => [...document.querySelectorAll('.el.tasks .tt')].pop().textContent)) === 'Must Do', JSON.stringify(s));
// 6. nota: selecionar um trecho e aplicar negrito continua funcionando (o foco vai e volta da barra)
await ev(() => { const s = window.__space; s.commit(); const n = s.mk('note', { parentId: s.S.cur, section: 'canvas', x: 900, y: 500, content: { html: '<p>alpha beta gamma</p>' } }); s.S.els[n.id] = n; s.save(); s.render(); window.__nid = n.id; }); const nb = await ev(() => { const r = document.querySelector(`.el[data-id="${window.__nid}"]`).getBoundingClientRect(); return { x: r.right - 10, y: r.top + 8 }; }); await p.mouse.click(nb.x, nb.y); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
await ev(() => { const t = document.activeElement.querySelector('p').firstChild; getSelection().setBaseAndExtent(t, 6, t, 10); }); await p.waitForTimeout(120);
await p.keyboard.press('Control+b'); await p.waitForTimeout(150); const html = await ev(() => document.activeElement.innerHTML);
ok('selecting words in a note and making them bold still works', /<b>beta<\/b>|<strong>beta<\/strong>|font-weight/.test(html) && (await sel()).text === 'beta', html);
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); print();
