// Zoom nítido: acima de 100% o quadro não fica numa camada guardada (no WebKit do app instalado ela é pintada em 100% e esticada, e o texto borra).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(1000);
const wc = () => p.evaluate(() => ({ z: document.querySelector('#zpct').textContent, wc: getComputedStyle(document.querySelector('#world')).willChange }));
let s = await wc(); ok('at 100% the board keeps its cached layer (dragging stays light)', s.z === '100%' && s.wc === 'transform', JSON.stringify(s));
for (let i = 0; i < 8; i++) { await p.click('#zin'); await p.waitForTimeout(40); }
s = await wc(); ok('at 300% the cached layer is dropped, so the board is drawn sharp at that size', s.z === '300%' && s.wc === 'auto', JSON.stringify(s));
await p.click('#zpct'); await p.waitForTimeout(80); await p.click('#zin'); await p.waitForTimeout(80);
s = await wc(); ok('one step above 100% is already sharp', s.z === '120%' && s.wc === 'auto', JSON.stringify(s));
await p.click('#zpct'); await p.waitForTimeout(80); for (let i = 0; i < 3; i++) { await p.click('#zout'); await p.waitForTimeout(40); }
s = await wc(); ok('zoomed out, the layer is back', parseInt(s.z) < 100 && s.wc === 'transform', JSON.stringify(s));
await p.click('#zpct'); await p.waitForTimeout(80);
s = await wc(); ok('back at 100% the layer is back too', s.z === '100%' && s.wc === 'transform', JSON.stringify(s));
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close();
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); console.log(`\n${res.filter(r => r[0] === 'PASS').length}/${res.length} passed`);
