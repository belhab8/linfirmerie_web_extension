// Page de vérification (dev/, exclue du paquet publié) : exerce src/data/sources.js
// dans Chrome, avec le vrai chrome.storage.local et la vraie règle d'en-têtes.

import { fetchJson, getSchedule, getBoxInfo, getMinutesIndex } from '../src/data/sources.js';
import { defaultDayIndex } from '../src/logic/schedule.js';

const rows = document.getElementById('rows');
const deps = () => ({ area: chrome.storage.local, fetchJson, now: new Date() });

async function timed(fn) {
  const t0 = performance.now();
  const value = await fn();
  return { value, ms: Math.round(performance.now() - t0) };
}

function row(label, a, b, result) {
  const tr = document.createElement('tr');
  for (const text of [label, `${a.ms} ms`, `${b.ms} ms`, result]) {
    const td = document.createElement('td');
    td.textContent = text;
    tr.append(td);
  }
  rows.append(tr);
}

async function showCache() {
  const all = await chrome.storage.local.get(null);
  const lines = Object.entries(all).map(([k, v]) => `${k}  (${JSON.stringify(v).length} octets)`);
  document.getElementById('cache').textContent = lines.join('\n') || '(vide)';
}

document.getElementById('go').addEventListener('click', async () => {
  rows.textContent = '';
  try {
    const s1 = await timed(() => getSchedule(deps()));
    const s2 = await timed(() => getSchedule(deps()));
    const days = s1.value;
    const i = defaultDayIndex(days, new Date());
    row('getSchedule', s1, s2, `${days.length} jours ; jour par défaut : ${days[i]?.date ?? '—'}`);

    for (const g of days[i]?.games ?? []) {
      const b1 = await timed(() => getBoxInfo(deps(), g.gameId));
      const b2 = await timed(() => getBoxInfo(deps(), g.gameId));
      const info = b1.value;
      row(`getBoxInfo ${g.away.tricode}@${g.home.tricode}`, b1, b2,
        info ? `état ${info.status}, ${info.absents.length} absents` : 'null (pas encore disponible)');
    }

    const m1 = await timed(() => getMinutesIndex(deps()));
    const m2 = await timed(() => getMinutesIndex(deps()));
    row('getMinutesIndex', m1, m2,
      m1.value.ok ? `ok — ${m1.value.index.current.size} / ${m1.value.index.previous.size} joueurs` : 'ÉCHEC (pondération indisponible)');
  } catch (e) {
    row('ERREUR', { ms: 0 }, { ms: 0 }, e.message);
  }
  await showCache();
});

document.getElementById('clear').addEventListener('click', async () => {
  await chrome.storage.local.clear();
  rows.textContent = '';
  await showCache();
});

showCache();
