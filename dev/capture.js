// Spike jetable : vérifie que les sources NBA répondent depuis l'extension
// et produit les fixtures de test. Conservé dans dev/ (exclu du paquet publié).

const SCHEDULE_URL = 'https://cdn.nba.com/static/json/staticData/scheduleLeagueV2.json';
const boxscoreUrl = (id) => `https://cdn.nba.com/static/json/liveData/boxscore/boxscore_${id}.json`;

function minutesUrl(season) {
  const p = new URLSearchParams({
    LeagueID: '00', Season: season, SeasonType: 'Regular Season', PerMode: 'Totals',
    MeasureType: 'Base', PaceAdjust: 'N', PlusMinus: 'N', Rank: 'N', LastNGames: '0',
    Month: '0', OpponentTeamID: '0', Period: '0', PORound: '0', TeamID: '0', TwoWay: '0',
    DateFrom: '', DateTo: '', GameScope: '', PlayerExperience: '', PlayerPosition: '',
    StarterBench: '', Conference: '', Division: '', Location: '', Outcome: '',
    SeasonSegment: '', VsConference: '', VsDivision: '', GameSegment: '', ShotClockRange: '',
    Height: '', Weight: '', College: '', Country: '', DraftYear: '', DraftPick: '',
  });
  return `https://stats.nba.com/stats/leaguedashplayerstats?${p}`;
}

function seasonFor(now) {
  const y = now.getFullYear();
  const start = now.getMonth() >= 9 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

const rows = document.getElementById('rows');

function addRow(file, url) {
  const tr = document.createElement('tr');
  for (const text of [file, url.length > 70 ? url.slice(0, 70) + '…' : url, '…', '', '']) {
    const td = document.createElement('td');
    td.textContent = text;
    tr.append(td);
  }
  rows.append(tr);
  return tr;
}

async function fetchRow(file, url, timeoutMs = 20000) {
  const tr = addRow(file, url);
  const [, , status, time, action] = tr.children;
  const t0 = performance.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    status.textContent = res.status;
    status.className = res.ok ? 'ok' : 'ko';
    time.textContent = `${Math.round(performance.now() - t0)} ms`;
    if (!res.ok) return null;
    return { json: await res.json(), action };
  } catch (e) {
    status.textContent = e.name === 'AbortError' ? 'timeout' : e.message;
    status.className = 'ko';
    time.textContent = `${Math.round(performance.now() - t0)} ms`;
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function offerDownload(action, file, json) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' }));
  a.download = file;
  a.textContent = 'Télécharger';
  action.append(a);
}

function trimSchedule(json, now) {
  const dates = json.leagueSchedule.gameDates;
  const toTime = (d) => new Date(d.gameDate.slice(0, 10)).getTime(); // "MM/DD/YYYY"
  const sorted = [...dates].sort((a, b) => toTime(a) - toTime(b));
  let i = sorted.findIndex((d) => toTime(d) > now.getTime());
  if (i === -1) i = sorted.length;
  const kept = sorted.slice(Math.max(0, i - 3), i + 1);
  return { ...json, leagueSchedule: { ...json.leagueSchedule, gameDates: kept } };
}

document.getElementById('go').addEventListener('click', async () => {
  rows.textContent = '';
  const now = new Date();

  const sched = await fetchRow('schedule.json', SCHEDULE_URL);
  if (sched) {
    const trimmed = trimSchedule(sched.json, now);
    offerDownload(sched.action, 'schedule.json', trimmed);

    const games = trimmed.leagueSchedule.gameDates.flatMap((d) => d.games);
    const final = games.find((g) => g.gameStatus === 3);
    const other = games.find((g) => g.gameStatus !== 3);
    if (final) {
      const box = await fetchRow('boxscore_final.json', boxscoreUrl(final.gameId));
      if (box) offerDownload(box.action, 'boxscore_final.json', box.json);
    }
    if (other) {
      // Information seulement : un match à venir doit répondre 403/404.
      const box = await fetchRow('boxscore_other.json (info)', boxscoreUrl(other.gameId));
      if (box) offerDownload(box.action, 'boxscore_other.json', box.json);
    }
  }

  const season = seasonFor(now);
  const prevStart = Number(season.slice(0, 4)) - 1;
  const prev = `${prevStart}-${String((prevStart + 1) % 100).padStart(2, '0')}`;
  for (const [file, s] of [['minutes_current.json', season], ['minutes_previous.json', prev]]) {
    const m = await fetchRow(file, minutesUrl(s));
    if (m) offerDownload(m.action, file, m.json);
  }
});
