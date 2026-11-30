// Backup automático em arquivo (app de desktop): uma vez por dia, em Documentos/Goat Space Backups, mantendo os 5 últimos.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; process.on('exit', () => { if (!printed) for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); });
const fake = () => { const fsx = window.__fs = { files: {}, mkdirs: [], removed: [], revealed: [], fail: false };
  const any = () => new Proxy(function () { }, { get: (_t, k) => k === 'then' ? undefined : any(), apply: () => Promise.resolve(undefined) });
  const T = { event: { listen: () => Promise.resolve(() => { }), emit: () => Promise.resolve() },
    path: { documentDir: async () => '/Users/ana/Documents', appDataDir: async () => '/Users/ana/Library/x', join: async (...a) => a.join('/') },
    fs: { mkdir: async (d, o) => { fsx.mkdirs.push(d + (o && o.recursive ? ' (recursive)' : '')); }, writeFile: async (p, bytes) => { if (fsx.fail) throw new Error('disk is full'); fsx.files[p] = new TextDecoder().decode(bytes); }, readDir: async d => Object.keys(fsx.files).filter(p => p.startsWith(d + '/')).map(p => ({ name: p.slice(d.length + 1) })), remove: async p => { fsx.removed.push(p); delete fsx.files[p]; } },
    opener: { revealItemInDir: async p => { fsx.revealed.push(p); } } };
  window.__TAURI__ = new Proxy(T, { get: (t, k) => k in t ? t[k] : any() }); };
const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(fake); await p.clock.install({ time: new Date(2026, 11, 10, 10, 0, 0) });
await p.goto(url); await p.clock.runFor(1500);
const ev = (f, a) => p.evaluate(f, a);
const DIR = '/Users/ana/Documents/Goat Space Backups';
ok('nothing is written the instant the app opens', await ev(() => Object.keys(window.__fs.files).length === 0));
await p.clock.runFor(31000); await p.waitForTimeout(300);
let st = await ev(() => ({ files: Object.keys(window.__fs.files), mk: window.__fs.mkdirs, s: window.__spaceFB.state() }));
ok('half a minute later the first backup file exists, in Documents/Goat Space Backups', st.files.length === 1 && st.files[0] === DIR + '/goat-space-2026-12-10.json' && st.mk[0] === DIR + ' (recursive)', JSON.stringify(st.files));
const d = JSON.parse(await ev(p => window.__fs.files[p], st.files[0]));
ok('it is a complete backup, the same kind Import reads', d.app === 'space' && d.auto === true && d.els.home && typeof d.blobs === 'object' && Object.keys(d.els).length > 10, Object.keys(d).join());
const p3 = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); await p3.goto(url); await p3.waitForTimeout(1000);
await p3.evaluate(() => { const s = window.__space; s.commit(); for (const id of Object.keys(s.S.els)) if (s.S.els[id].parentId === 'home') delete s.S.els[id]; s.save(); s.render(); });
await p3.setInputFiles('#jsonpick', { name: 'goat-space-2026-12-10.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(d)) }); await p3.waitForTimeout(1200);
ok('Import a file brings everything back from that file', (await p3.evaluate(() => Object.keys(window.__space.S.els).length)) === Object.keys(d.els).length, Object.keys(d.els).length + ' items'); await p3.close();
ok('the app remembers when and where', st.s.day === '2026-12-10' && st.s.dir === DIR && st.s.at > 0 && !st.s.err, JSON.stringify(st.s));
ok('a second try the same day writes nothing', (await ev(() => window.__spaceFB.run(false))) === 'today');
await p.clock.setSystemTime(new Date(2026, 11, 11, 9, 0, 0));
ok('next day with nothing changed: no new file', (await ev(() => window.__spaceFB.run(false))) === 'unchanged' && (await ev(() => Object.keys(window.__fs.files).length)) === 1);
await ev(() => { const s = window.__space; s.commit(); const n = s.mk('note', { parentId: 'home', x: 900, y: 900, content: { html: '<p>new idea</p>' } }); s.S.els[n.id] = n; s.save(); });
ok('next day after a change: a new file', (await ev(() => window.__spaceFB.run(false))) === 'saved' && (await ev(() => Object.keys(window.__fs.files).sort().join())) === DIR + '/goat-space-2026-12-10.json,' + DIR + '/goat-space-2026-12-11.json');
for (let i = 12; i <= 17; i++) { await p.clock.setSystemTime(new Date(2026, 11, i, 9, 0, 0)); await ev(i => { const s = window.__space; const n = s.mk('note', { parentId: 'home', x: 900, y: 900 + i * 10, content: { html: '<p>day ' + i + '</p>' } }); s.S.els[n.id] = n; s.save(); }, i); await ev(() => window.__spaceFB.run(false)); }
const fin = await ev(() => ({ files: Object.keys(window.__fs.files).sort().map(x => x.slice(-15, -5)), removed: window.__fs.removed.length }));
ok('only the five most recent files are kept', JSON.stringify(fin.files) === JSON.stringify(['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']) && fin.removed === 3, JSON.stringify(fin));
// perfil
await p.click('#me'); await p.waitForTimeout(300);
const pf = await ev(() => ({ line: document.querySelector('.profpop .fbl:not(.mfl)')?.textContent, btns: [...document.querySelector('.profpop .prs:not(.prm)').querySelectorAll('button')].map(x => x.textContent).join('|') }));
ok('the profile says where the file goes and when the last one was made', /once a day to Documents › Goat Space Backups/.test(pf.line) && /Last one: today at 09:00/.test(pf.line), pf.line);
ok('and offers to show the folder', pf.btns === 'Export backup|Import a file|Restore a version…|Show the backup folder|Reset Goat Space…', pf.btns);
await p.screenshot({ path: 'test/filebackup-profile.png', clip: { x: 1040, y: 0, width: 360, height: 800 } });
await p.click('.profpop [data-pa="fbdir"]'); await p.waitForTimeout(200);
ok('Show the backup folder reveals it', (await ev(() => window.__fs.revealed[0])) === DIR);
// erro de disco: avisa e não quebra
await p.clock.setSystemTime(new Date(2026, 11, 18, 9, 0, 0));
await ev(() => { window.__fs.fail = true; const s = window.__space; const n = s.mk('note', { parentId: 'home', x: 100, y: 1500, content: { html: '<p>x</p>' } }); s.S.els[n.id] = n; s.save(); });
ok('if the file cannot be written the app says so instead of failing silently', (await ev(() => window.__spaceFB.run(false))) === 'error' && /could not be written \(disk is full\)/.test(await ev(() => window.__spaceFB.line())));
ok('no page errors', errs.length === 0, errs.join(' | '));
// no navegador (protótipo): não grava nada e explica
const p2 = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); await p2.goto(url); await p2.waitForTimeout(1200);
ok('in the browser preview nothing is written and the profile explains it is a desktop feature', (await p2.evaluate(() => window.__spaceFB.run(true))) === 'skip' && /In the desktop app, a backup file is also written once a day/.test(await p2.evaluate(() => window.__spaceFB.line())));
await b.close(); printed = true;
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);
