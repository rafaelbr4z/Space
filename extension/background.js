/* Goat Space — extensão do Chrome.
   Clique direito em imagem, vídeo, link, texto selecionado ou na página → "Save to Goat Space".
   Tudo vai para o app de desktop, que escuta só neste computador (127.0.0.1:47471) e põe no Unsorted.
   Se o app estiver fechado, o item fica guardado aqui e é enviado quando o app abrir. Nada vai para a internet. */
const APP = 'http://127.0.0.1:47471';
const MAX_QUEUE = 200;
const MAX_DATA = 1400000; // imagem embutida (data:) maior que isso vira link da página
const MENUS = [
  ['gs-image', 'Save image to Goat Space', ['image']],
  ['gs-video', 'Save video to Goat Space', ['video']],
  ['gs-link', 'Save link to Goat Space', ['link']],
  ['gs-text', 'Save selected text to Goat Space', ['selection']],
  ['gs-page', 'Save this page to Goat Space', ['page']],
];
const isWeb = u => /^https?:\/\//i.test(u || '');

function setupMenus() {
  chrome.contextMenus.removeAll(() => { for (const [id, title, contexts] of MENUS) chrome.contextMenus.create({ id, title, contexts }); });
}

/* transforma o clique do menu num item que o app entende */
function itemFrom(menuId, info, tab) {
  const pageUrl = isWeb(info.pageUrl) ? info.pageUrl : (isWeb(tab && tab.url) ? tab.url : '');
  const title = (tab && tab.title) || '';
  const page = pageUrl ? { kind: 'page', url: pageUrl, title } : null;
  if (menuId === 'gs-image') {
    const src = info.srcUrl || '';
    if (isWeb(src)) return { kind: 'image', url: src, pageUrl, title };
    if (/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(src) && src.length <= MAX_DATA) return { kind: 'image', url: src, pageUrl, title };
    return page;
  }
  if (menuId === 'gs-video') return isWeb(info.srcUrl) ? { kind: 'video', url: info.srcUrl, pageUrl, title } : (page && { ...page, kind: 'video' });
  if (menuId === 'gs-link') return isWeb(info.linkUrl) ? { kind: 'link', url: info.linkUrl, pageUrl } : null;
  if (menuId === 'gs-text') { const text = String(info.selectionText || '').trim(); return text ? { kind: 'text', text, pageUrl, title } : null; }
  return page;
}

/* envio em lotes pequenos; para no primeiro lote que falhar e devolve o que não foi */
function batches(items) {
  const out = []; let cur = [], size = 0;
  for (const it of items) { const s = JSON.stringify(it).length; if (cur.length && (cur.length >= 20 || size + s > 1500000)) { out.push(cur); cur = []; size = 0; } cur.push(it); size += s; }
  if (cur.length) out.push(cur); return out;
}
async function post(path, body) {
  try { const r = await fetch(APP + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(4000) }); return r.ok; }
  catch { return false; }
}
async function sendAll(items) {
  const groups = batches(items);
  for (let i = 0; i < groups.length; i++) { if (!(await post('/capture', { items: groups[i] }))) return groups.slice(i).flat(); }
  return [];
}

const getQueue = async () => (await chrome.storage.local.get({ queue: [] })).queue;
async function setQueue(queue) {
  await chrome.storage.local.set({ queue });
  await chrome.action.setBadgeBackgroundColor({ color: '#ff4a2b' });
  await chrome.action.setBadgeText({ text: queue.length ? String(queue.length) : '' });
  if (queue.length) chrome.alarms.create('gs-flush', { periodInMinutes: 1 }); else chrome.alarms.clear('gs-flush');
}

/* uma coisa por vez: salvar e reenviar nunca se atropelam (senão duplica) */
let chain = Promise.resolve();
const locked = fn => (chain = chain.then(fn, fn));

/* devolve 'sent' (o app recebeu) ou 'queued' (app fechado: fica guardado) */
function save(item) {
  return locked(async () => {
    const left = await sendAll([...(await getQueue()), item]);
    await setQueue(left.slice(-MAX_QUEUE));
    return left.length ? 'queued' : 'sent';
  });
}
function flush() {
  return locked(async () => { const q = await getQueue(); if (!q.length) return 0; const left = await sendAll(q); await setQueue(left); return left.length; });
}

/* aviso pequeno na própria página, para a pessoa ver que funcionou */
function pageToast(text, warn) {
  const old = document.getElementById('goat-space-toast'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'goat-space-toast'; d.textContent = text;
  d.style.cssText = 'all:initial;position:fixed;z-index:2147483647;right:20px;bottom:20px;max-width:320px;padding:11px 16px 11px 14px;border-radius:12px;background:#0a0a0a;color:#fff;font:500 13px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.28);border-left:4px solid ' + (warn ? '#ff4a2b' : '#fff') + ';opacity:0;transform:translateY(8px);transition:opacity .18s ease,transform .18s ease';
  document.documentElement.appendChild(d);
  requestAnimationFrame(() => { d.style.opacity = '1'; d.style.transform = 'none'; });
  setTimeout(() => { d.style.opacity = '0'; setTimeout(() => d.remove(), 250); }, warn ? 4200 : 2200);
}
async function tell(tabId, result) {
  const text = result === 'sent' ? 'Saved to Goat Space' : result === 'queued' ? 'Goat Space is closed. Saved here and sent when you open the app.' : "This can't be saved to Goat Space";
  try { await chrome.scripting.executeScript({ target: { tabId }, func: pageToast, args: [text, result !== 'sent'] }); } catch { /* páginas do Chrome não aceitam: o número no ícone avisa */ }
}

/* o texto do menu vem sem quebras de linha; a página devolve o texto como foi selecionado */
async function selectedText(tabId, fallback) {
  try { const [r] = await chrome.scripting.executeScript({ target: { tabId }, func: () => String(getSelection()).slice(0, 20000) }); return (r && r.result && r.result.trim()) || fallback; }
  catch { return fallback; }
}

async function onMenu(info, tab) {
  const item = itemFrom(info.menuItemId, info, tab);
  if (item && item.kind === 'text' && tab && tab.id != null) item.text = await selectedText(tab.id, item.text);
  const result = item ? await save(item) : 'no';
  if (tab && tab.id != null) await tell(tab.id, result);
  return result;
}
async function savePage(tab) {
  const item = itemFrom('gs-page', {}, tab);
  return item ? save(item) : 'no';
}
/* estado para o popup; o "olá" também faz o app perguntar se quer conectar, na primeira vez */
async function status() {
  const connected = await post('/hello');
  if (connected) await flush();
  return { connected, queued: (await getQueue()).length };
}

chrome.runtime.onInstalled.addListener(() => { setupMenus(); status(); });
chrome.runtime.onStartup.addListener(() => { setupMenus(); flush(); });
chrome.contextMenus.onClicked.addListener((info, tab) => { onMenu(info, tab); });
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'gs-flush') flush(); });
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  const run = msg && msg.type === 'status' ? status() : msg && msg.type === 'savePage' ? savePage(msg.tab).then(async result => ({ result, ...(await status()) })) : null;
  if (!run) return false;
  run.then(reply, () => reply(null)); return true;
});

self.__goat = { itemFrom, batches, save, flush, onMenu, status }; // para os testes
