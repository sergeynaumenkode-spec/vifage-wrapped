import { mountWrapped } from '/src/player.js';

const tg = window.Telegram?.WebApp;
const root = document.querySelector('#viewer');
tg?.ready();
if (!tg?.initData) {
  root.querySelector('p').textContent = 'Открой итоги из личного чата с ботом.';
} else {
  try {
    const response = await fetch('/api/wrapped', {
      method: 'POST', headers:{ 'Content-Type': 'application/json' },
      cache: 'no-store', credentials:'omit', redirect:'error',
      body: JSON.stringify({initData:tg.initData}),
      signal: AbortSignal.timeout(12_000)
    });
    if (!response.ok) throw new Error('Unavailable');
    const data = await response.json();
    root.replaceChildren();
    const player = mountWrapped(root, data, { locale:'ru', onClose: () => tg.close() });
    window.addEventListener('pagehide', () => player.destroy(), {once:true});
  } catch {
    const p = document.createElement('p');
    p.setAttribute('role','alert');
    p.textContent = 'Не удалось открыть итоги. Запусти /wrapped заново.';
    root.replaceChildren(p);
  }
}
