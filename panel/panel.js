// Orchestration du panneau latéral : calendrier → jour → boxscores → cartes.
// Normal : réseau NBA + chrome.storage.local. Démo (?demo) : fixtures locales.

import { fetchJson, getSchedule, getBoxInfo, getMinutesIndex } from '../src/data/sources.js';
import { dayIndexFor, dayLabel, navBounds, dayAfterRefresh, needsBoxscore } from '../src/logic/schedule.js';
import { buildCard } from '../src/logic/card.js';
import { renderCard } from './render.js';
import { loadDemoDeps } from './demo.js';
import { gamesDayUrl, pickGamesTab, dateFromGamesUrl, takeEcho, ISSUES_URL } from '../src/logic/links.js';
import { loadErrorInfo, boxErrorsNote, BLOCKED_RETRY_MS } from '../src/logic/errors.js';
import { mapSettled } from '../src/logic/limit.js';

const $ = (id) => document.getElementById(id);
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const isDemo = new URLSearchParams(location.search).has('demo');

let deps;
let days = [];
let minutes;
let current = -1;
let maxIndex = -1;
let startIndex = -1; // jour par défaut au dernier chargement
let loadedAt = 0;
let retryTimer = null;
let blockedNote = null; // note de blocage nba.com (403 sur des feuilles de match), sinon null
let boxRetryTimer = null;
const MAX_PARALLEL = 3; // pas de rafale : l'anti-robots de nba.com surveille le rythme
const NAV_SETTLE_MS = 400; // navigation rapide (◀ ◀ ◀) : seul le jour d'arrivée est chargé
const REFRESH_MS = 60 * 60 * 1000; // rafraîchissement automatique toutes les heures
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

/**
 * `quiet` : rafraîchissement, sans « Chargement… » et en gardant les cartes dépliées.
 * `settle` : navigation, on attend que l'utilisateur s'arrête sur un jour avant de charger.
 */
async function showDay(i, { quiet = false, settle = false } = {}) {
  const sameDay = i === current;
  current = i;
  updateNav();
  const token = ++renderToken;
  const openIds = quiet && sameDay
    ? new Set([...$('list').querySelectorAll('details.card[open]')].map((d) => d.dataset.gameId))
    : new Set();
  if (!quiet) message('Chargement…');
  if (settle) {
    await new Promise((r) => setTimeout(r, NAV_SETTLE_MS));
    if (token !== renderToken) return; // l'utilisateur a continué à naviguer
  }
  if (!isDemo) deps.now = new Date();
  const games = days[i].games;
  // Matchs pas commencés : pas de requête (la feuille n'existe pas encore).
  const infos = await mapSettled(games, MAX_PARALLEL,
    async (g) => (needsBoxscore(g, deps.now) ? getBoxInfo(deps, g.gameId) : null));
  if (token !== renderToken) return; // un autre jour a été demandé entre-temps
  blockedNote = boxErrorsNote(infos.filter((r) => r.status === 'rejected').map((r) => r.reason));
  showNotes();
  clearTimeout(boxRetryTimer);
  if (blockedNote) boxRetryTimer = setTimeout(() => current === i && showDay(i, { quiet: true }), BLOCKED_RETRY_MS);
  const cards = games.map((g, k) =>
    renderCard(document, buildCard(g, infos[k].status === 'fulfilled' ? infos[k].value : null, minutes.index, timeZone)));
  for (const c of cards) if (openIds.has(c.dataset.gameId)) c.open = true;
  $('list').replaceChildren(...cards);
}

function showNotes() {
  $('notes').replaceChildren();
  if (isDemo) note('Mode démo : données enregistrées (25–28 déc. 2026). Le 2e match simule un match en cours.');
  if (!minutes.ok) note('Pondération indisponible — tous les absents sont affichés.');
  if (blockedNote) note(blockedNote);
}

async function init() {
  clearTimeout(retryTimer);
  $('notes').replaceChildren();
  current = -1;
  updateNav();
  message('Chargement…');
  try {
    deps = isDemo ? await loadDemoDeps() : { area: chrome.storage.local, fetchJson, now: new Date() };
    loadedAt = Date.now();
    [days, minutes] = await Promise.all([getSchedule(deps), getMinutesIndex(deps)]);
  } catch (err) {
    const info = loadErrorInfo(err);
    message(info.text, true);
    retryTimer = setTimeout(init, info.retryMs); // réessai automatique, espacé
    return;
  }
  showNotes();
  ({ start: startIndex, max: maxIndex } = navBounds(days, deps.now));
  if (startIndex === -1) {
    message('Aucun match programmé.');
    return;
  }
  // Ouvert depuis nba.com/games?date=… : le panneau s'aligne sur cette date.
  const tabDate = await activeTabDate();
  await showDay(tabDate ? indexForDate(tabDate) : startIndex);
}

/**
 * Rafraîchissement horaire (et au retour sur le panneau après plus d'une heure) :
 * nouvelle heure de référence, calendrier, minutes et boxscores non terminés rechargés.
 * Un panneau resté sur le jour par défaut passe au nouveau (le matin) ; sinon le jour choisi reste.
 */
async function refresh() {
  if (current < 0 || !deps) return init(); // erreur ou aucun match : on retente tout
  loadedAt = Date.now();
  if (!isDemo) deps.now = new Date();
  const prevDate = days[current].date;
  const followDefault = current === startIndex;
  try {
    [days, minutes] = await Promise.all([getSchedule(deps), getMinutesIndex(deps)]);
  } catch {
    return; // on garde l'affichage actuel, nouvel essai à la prochaine échéance
  }
  showNotes();
  ({ start: startIndex, max: maxIndex } = navBounds(days, deps.now));
  const i = dayAfterRefresh(days, deps.now, prevDate, followDefault);
  if (i === -1) return init();
  await showDay(i, { quiet: days[i].date === prevDate });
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

let syncTimer = null;
function goTo(i) {
  showDay(i, { settle: true });
  // Même attente pour l'onglet nba.com : pas de rechargement de page à chaque clic.
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => syncNbaTab(days[i].date), NAV_SETTLE_MS);
}

$('issues').href = ISSUES_URL;

setInterval(refresh, REFRESH_MS);
if (isDemo) window.rafraichir = refresh; // test manuel : rafraichir() dans la console du panneau
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && Date.now() - loadedAt >= REFRESH_MS) refresh();
});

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
    if (i !== current) showDay(i, { settle: true });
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
