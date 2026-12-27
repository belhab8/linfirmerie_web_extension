// Orchestration du panneau latéral : calendrier → jour → boxscores → cartes.
// Normal : réseau NBA + chrome.storage.local. Démo (?demo) : fixtures locales.

import { fetchJson, getSchedule, getBoxInfo, getMinutesIndex } from '../src/data/sources.js';
import { defaultDayIndex, dayIndexFor, dayLabel } from '../src/logic/schedule.js';
import { buildCard } from '../src/logic/card.js';
import { renderCard } from './render.js';
import { loadDemoDeps } from './demo.js';
import { gamesDayUrl, pickGamesTab, dateFromGamesUrl, takeEcho } from '../src/logic/links.js';

const $ = (id) => document.getElementById(id);
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const isDemo = new URLSearchParams(location.search).has('demo');

let deps;
let days = [];
let minutes;
let current = -1;
let maxIndex = -1;
let renderToken = 0;
const pendingSync = new Set(); // URLs posées par syncNbaTab : leur écho onUpdated est ignoré une fois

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
  const date = $('date');
  $('cal').disabled = current < 0;
  if (current >= 0) {
    date.min = days[0].date;
    date.max = days[maxIndex].date;
    date.value = days[current].date;
  }
}

/** Jour affiché pour une date choisie : celui-ci, sinon le prochain avec des matchs, borné à maxIndex. */
function indexForDate(date) {
  const i = dayIndexFor(days, date);
  return i === -1 || i > maxIndex ? maxIndex : i;
}

/** Date ouverte sur nba.com/games dans l'onglet actif, sinon null. */
async function activeTabDate() {
  if (isDemo) return null;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return dateFromGamesUrl(tab?.url);
  } catch {
    return null;
  }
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
  // Ouvert depuis nba.com/games?date=… : le panneau s'aligne sur cette date.
  const tabDate = await activeTabDate();
  await showDay(tabDate ? indexForDate(tabDate) : start);
}

/** F2 : si un onglet nba.com/games est ouvert dans cette fenêtre, il passe au même jour. */
async function syncNbaTab(date) {
  if (isDemo) return;
  try {
    const tabs = await chrome.tabs.query({ currentWindow: true, url: 'https://www.nba.com/games*' });
    const tab = pickGamesTab(tabs);
    const url = gamesDayUrl(date);
    if (tab && tab.url !== url) {
      pendingSync.add(url);
      await chrome.tabs.update(tab.id, { url }).catch((err) => { pendingSync.delete(url); throw err; });
    }
  } catch (err) {
    console.warn('Synchro nba.com impossible', err);
  }
}

function goTo(i) {
  showDay(i);
  syncNbaTab(days[i].date);
}

$('prev').addEventListener('click', () => current > 0 && goTo(current - 1));
$('next').addEventListener('click', () => current < maxIndex && goTo(current + 1));

// Calendrier : le bouton ouvre le sélecteur natif du champ date caché.
$('cal').addEventListener('click', () => {
  try { $('date').showPicker(); } catch { $('date').focus(); }
});
$('date').addEventListener('change', (e) => {
  if (current < 0 || !e.target.value) return;
  const i = indexForDate(e.target.value);
  if (i !== current) goTo(i);
  else updateNav(); // date sans match ramenée sur le jour affiché
});

// Date changée sur nba.com/games pendant que le panneau est ouvert : on suit.
if (!isDemo) {
  chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
    if (!info.url || !tab.active || current < 0) return;
    if (takeEcho(pendingSync, info.url)) return;
    const date = dateFromGamesUrl(info.url);
    if (!date) return;
    const i = indexForDate(date);
    if (i !== current) showDay(i);
  });
}

// F1 : « Ouvrir le match » ouvre le replay dans l'onglet courant, à côté du panneau.
// En mode démo (panneau ouvert dans un onglet), on ouvre un nouvel onglet.
$('list').addEventListener('click', (e) => {
  const link = e.target.closest('a.open-game');
  if (!link) return;
  e.preventDefault();
  const url = link.dataset.url;
  if (isDemo) window.open(url, '_blank', 'noopener');
  else chrome.tabs.update({ url });
});

init();
