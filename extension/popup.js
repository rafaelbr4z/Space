/* popup da extensão: mostra se o app está aberto, quantos itens esperam e salva a página atual */
const $ = id => document.getElementById(id);
const ask = msg => new Promise(res => chrome.runtime.sendMessage(msg, r => res(chrome.runtime.lastError ? null : r)));

function paint(s, note) {
  const on = !!(s && s.connected), q = (s && s.queued) || 0;
  $('st').className = 'st ' + (on ? 'on' : 'off');
  $('stt').textContent = note || (on ? 'Connected to Goat Space' : 'Goat Space is closed');
  $('sts').textContent = on ? 'Whatever you save goes straight to Unsorted.'
    : q ? (q === 1 ? '1 item is' : q + ' items are') + ' saved here and will be sent when you open the app.'
    : 'Open the Goat Space app. You can still save: items wait here and are sent when the app opens.';
}

$('save').onclick = async () => {
  $('save').disabled = true;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const r = await ask({ type: 'savePage', tab: tab ? { url: tab.url, title: tab.title } : null });
  paint(r, !r || r.result === 'no' ? "This page can't be saved" : r.result === 'sent' ? 'Saved to Goat Space' : 'Saved for later');
  $('save').disabled = false;
};
ask({ type: 'status' }).then(s => paint(s));
