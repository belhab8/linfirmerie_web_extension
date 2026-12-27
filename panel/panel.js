// Orchestration du panneau latéral : calendrier → jour → boxscores → cartes.
// Normal : réseau NBA + chrome.storage.local. Démo (?demo) : fixtures locales.

import { fetchJson, getSchedule, getBoxInfo, getMinutesIndex } from '../src/data/sources.js';
import { defaultDayIndex, dayLabel } from '../src/logic/schedule.js';
import { buildCard } from '../src/logic/card.js';
import { renderCard } from './render.js';
import { loadDemoDeps } from './demo.js';

const $ = (id) => document.getElementById(id);
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const isDemo = new URLSearchParams(location.search).has('demo');

let deps;
let days = [];
let minutes;
let current = -1;
let maxIndex = -1;
let renderToken = 0;

function message(text, withRetry = false) {
  const box = document.createElement('div');
  box.className = 'message';
  box.append(text);
  if (withRetry) {
    const btn = document.createElement('button');
    btn.className = 'primary';
    btn.type = 'button';
    btn.textContent = 'Réessayer';
    btn.addEventListener('click', init);
    box.append(document.createElement('br'), btn);
  }
  $('list').replaceChildren(box);
}

function note(text) {
  const p = document.createElement('p');
  p.className = 'note';
  p.textContent = text;
  $('notes').append(p);
}

function updateNav() {
  $('day').textContent = current >= 0 ? dayLabel(days[current].date) : '—';
  $('prev').disabled = current <= 0;
  $('next').disabled = current < 0 || current >= maxIndex;
}

async function showDay(i) {
  current = i;
  updateNav();
  const token = ++renderToken;
  message('Chargement…');
  const games = days[i].games;
  const infos = await Promise.allSettled(games.map((g) => getBoxInfo(deps, g.gameId)));
  if (token !== renderToken) return; // un autre jour a été demandé entre-temps
  const cards = games.map((g, k) =>
    renderCard(document, buildCard(g, infos[k].status === 'fulfilled' ? infos[k].value : null, minutes.index, timeZone)));
  $('list').replaceChildren(...cards);
}

async function init() {
  $('notes').replaceChildren();
  current = -1;
  updateNav();
  message('Chargement…');
  try {
    deps = isDemo ? await loadDemoDeps() : { area: chrome.storage.local, fetchJson, now: new Date() };
    if (isDemo) note('Mode démo : données enregistrées (25–28 déc. 2026). Le 2e match simule un match en cours.');
    [days, minutes] = await Promise.all([getSchedule(deps), getMinutesIndex(deps)]);
  } catch {
    message('Impossible de joindre les données NBA. Réessaie dans un instant.', true);
    return;
  }
  if (!minutes.ok) note('Pondération indisponible — tous les absents sont affichés.');
  const start = defaultDayIndex(days, deps.now);
  if (start === -1) {
    message('Aucun match programmé.');
    return;
  }
  maxIndex = Math.min(start + 1, days.length - 1);
  await showDay(start);
}

$('prev').addEventListener('click', () => current > 0 && showDay(current - 1));
$('next').addEventListener('click', () => current < maxIndex && showDay(current + 1));

init();
