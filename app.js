'use strict';
/* Versa (Sóstenes Rondena): complete song lyrics while the YouTube video plays. */

/* ================= utils ================= */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const decode = s => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const isTouch = matchMedia('(pointer: coarse)').matches;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const thumb = id => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const fmt = t => { const m = Math.floor(t / 60), s = (t - m * 60).toFixed(2).padStart(5, '0'); return `${String(m).padStart(2, '0')}:${s}`; };
const fmtDur = t => t > 0 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '';
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const uid = () => Math.random().toString(36).slice(2, 9);
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2200); }
const icon = (name, cls = '') => `<svg class="${cls}"><use href="#i-${name}"/></svg>`;

/* ================= version ================= */
/* Semantic version MAJOR.MINOR.PATCH. The only place it is written is the ?v= on the <script> and stylesheet tags
   in index.html: bumping it there also makes browsers fetch the new app.js/style.css instead of a cached copy.
   The app compares its own version with the one in the published index.html and offers "Atualizar". */
const APP_VERSION = (() => { try { return new URL(document.currentScript.src).searchParams.get('v') || 'dev'; } catch { return 'dev'; } })();
function cmpVersion(a, b) {
  const p = s => String(s).split('.').map(n => parseInt(n, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}
let latestVersion = null, lastVersionCheck = 0;
async function checkForUpdate(force = false) {
  if (APP_VERSION === 'dev') return null;
  if (!force && Date.now() - lastVersionCheck < 60000) return latestVersion;
  lastVersionCheck = Date.now();
  try {
    const html = await (await fetch('./index.html?nc=' + Date.now(), { cache: 'no-store' })).text();
    const m = html.match(/app\.js\?v=([\w.-]+)/);
    if (m) latestVersion = m[1];
  } catch { return null; }
  const newer = latestVersion && cmpVersion(latestVersion, APP_VERSION) > 0;
  $('#updateTxt').textContent = newer ? `Nova versão ${latestVersion} disponível` : '';
  $('#updateBar').classList.toggle('hidden', !newer);
  return latestVersion;
}
/* a new address makes the browser load index.html again, which then asks for app.js?v=<new> */
function updateApp() { location.replace(location.pathname + '?u=' + Date.now()); }

/* ================= settings & library ================= */
const settings = Object.assign(
  { pace: 'pause', difficulty: 'medio', mode: 'choice', speed: 1, translate: true, lang: 'en', autoReplay: 8, sounds: true, ytKey: '', pipedOk: '', goal: 20, musicOnly: true, karTr: 'side', claudeKey: '', aiModel: 'claude-haiku-5-5', showPrev: true },
  store.get('lg:settings', {})
);
const saveSettings = () => store.set('lg:settings', settings);
// defaults v2: "Pausa em cada frase" + "Múltipla escolha" — applied once to settings saved before the change
if (settings.defaultsV !== 2) { settings.pace = 'pause'; settings.mode = 'choice'; settings.defaultsV = 2; saveSettings(); }

let lib = store.get('lg:lib', null) || (() => {
  const old = store.get('lg:songs', {}), videos = {};
  for (const [id, s] of Object.entries(old)) videos[id] = { id, title: s.title || id, author: '', lrc: s.lrc || null, offset: s.offset || 0, best: s.best || 0, fav: false, updated: s.updated || 0 };
  return { videos, playlists: [], recent: Object.keys(videos) };
})();
lib.phrases = lib.phrases || [];
lib.stats = Object.assign({ songs: 0, lines: 0, words: 0, misses: 0, ms: 0, days: {}, uniq: [] }, lib.stats || {});
// scoring v2: 1 point per correct word, +10 for a completed song. Old records (100s of points) no longer compare.
// example songs, so the app opens with something to play. Added once to "Recentes" (after the user's own songs).
// Each one was played in the embedded player (no error 101/150) and has synced lyrics with the same duration.
// YouTube Music "album audio" uploads are usually blocked outside YouTube, so these are official videos or
// other uploads that allow embedding (checked 28/11/2026).
const SAMPLES = [
  ['GcUHA_JR-5w', "The Killers - All These Things That I've Done", 'The Killers'],
  ['Zz-DJr1Qs54', 'The Cranberries - Ode To My Family', 'The Cranberries'],
  ['vA71aGnWjKM', 'The Killers - Read My Mind', 'The Killers'],
  ['gKM15TaKLUI', 'Coldplay - Ink', 'Coldplay'],
  ['knU9gRUWCno', 'The Strokes - Someday', 'The Strokes'],
  ['HgzGwKwLmgM', "Queen - Don't Stop Me Now", 'Queen'],
  ['tMVgLulcGQA', 'Sia - House On Fire', 'Sia'],
  ['aJOTlE1K90k', 'Maroon 5 - Girls Like You', 'Maroon 5'],
  ['EkGiGf8utCM', 'Aya Nakamura - Copines', 'Aya Nakamura'],
  ['1IUCyniCWzg', 'Billie Eilish - Birds of a Feather', 'Billie Eilish'],
  ['3pkWeWDn25I', 'Maná - Ojalá Pudiera Borrarte', 'Maná'],
  ['mX56vATNgu0', 'Angels & Airwaves - Epic Holiday', 'Angels & Airwaves'],
  ['fk4BbF7B29w', 'Adele - Send My Love (To Your New Lover)', 'Adele'],
  ['DLV8FpyxZPQ', 'Ashe - Stop The Wedding!', 'Ashe'],
  ['dDmi94Gbs3o', 'Ben E. King - Stand By Me', 'Ben E. King'],
  ['W-Khe7DInxo', 'Phoebe Bridgers - Scott Street', 'Phoebe Bridgers']
];
if ((lib.samplesV || 0) < 3) {
  // drop old example songs the user never opened (still flagged "sample"), then add the current set
  const keep = new Set(SAMPLES.map(x => x[0]));
  Object.values(lib.videos).forEach(v => { if (v.sample && !keep.has(v.id)) { delete lib.videos[v.id]; lib.recent = lib.recent.filter(id => id !== v.id); } });
  SAMPLES.forEach(([id, title, author]) => { if (!lib.videos[id]) lib.videos[id] = { id, title, author, lrc: null, offset: 0, best: 0, fav: false, updated: 0, sample: true }; });
  if (!lib.samplesV) lib.recent = [...lib.recent, ...SAMPLES.map(x => x[0]).filter(id => !lib.recent.includes(id))].slice(0, 50);   // first run only
  lib.samplesV = 3; store.set('lg:lib', lib);
}
if (lib.scoreV !== 2) { Object.values(lib.videos).forEach(v => { v.best = 0; }); lib.scoreV = 2; store.set('lg:lib', lib); }

/* ================= progress stats ================= */
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
let statSaveT = null;
function stat(k, n = 1) {
  const st = lib.stats, before = levelOf(xpOf(st)).level, d = st.days[dayKey()] || (st.days[dayKey()] = { songs: 0, lines: 0, words: 0, misses: 0, ms: 0 });
  const goalBefore = d.words >= settings.goal;
  st[k] = (st[k] || 0) + n; d[k] = (d[k] || 0) + n;
  clearTimeout(statSaveT); statSaveT = setTimeout(saveLib, 1500);
  if (k === 'ms') return;
  const after = levelOf(xpOf(st));
  if (after.level > before) toast(`Você chegou ao nível ${after.level} · ${after.name}`);
  else if (k === 'words' && !goalBefore && d.words >= settings.goal) toast('Meta do dia batida');
}
const SONG_BONUS = 10;
const xpOf = st => st.words + st.songs * SONG_BONUS;   // same rule as the in-game points: 1 per word, +10 per finished song
const LEVEL_NAMES = ['Iniciante', 'Ouvinte', 'Curioso', 'Cantor de chuveiro', 'Afinado', 'Dedicado', 'Fluente', 'Virtuoso', 'Mestre', 'Lenda'];
function levelOf(xp) {
  let level = 1; while (xp >= 10 * level * level) level++;       // thresholds: 10, 40, 90, 160…
  const from = 10 * (level - 1) * (level - 1), to = 10 * level * level;
  return { level, name: LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)], xp, from, to, frac: (xp - from) / (to - from) };
}
function dayStreak() {
  const days = lib.stats.days, active = k => days[k] && (days[k].words > 0 || days[k].lines > 0);
  const d = new Date(); if (!active(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0; while (active(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function bestStreak() {
  const keys = Object.keys(lib.stats.days).filter(k => lib.stats.days[k].words > 0 || lib.stats.days[k].lines > 0).sort();
  let best = 0, run = 0, prev = null;
  keys.forEach(k => { const t = new Date(k + 'T12:00'); run = prev && (t - prev) / 864e5 < 1.5 ? run + 1 : 1; best = Math.max(best, run); prev = t; });
  return best;
}
const fmtNum = n => n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace('.', ',') + ' mil' : n.toLocaleString('pt-BR');
function fmtTime(ms) { const m = Math.round(ms / 60000); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0'); }
const todayStats = () => lib.stats.days[dayKey()] || { songs: 0, lines: 0, words: 0, misses: 0, ms: 0 };
const hasProgress = () => lib.stats.lines > 0 || lib.stats.words > 0;

const saveLib = () => store.set('lg:lib', lib);
function vid(id, meta) {
  let v = lib.videos[id];
  if (!v) v = lib.videos[id] = { id, title: '', author: '', lrc: null, offset: 0, best: 0, fav: false, updated: Date.now() };
  if (meta) { if (meta.title) v.title = meta.title; if (meta.author) v.author = meta.author; }
  return v;
}
const trCache = store.get('lg:tr', {});          // automatic translations (MyMemory), per device
lib.trOverride = lib.trOverride || {};            // translations the user picked or wrote; part of the library/backup
/* translation target: per song (S.v.trTo), Portuguese by default. Keys for Portuguese keep the original format. */
const TR_TO = [['pt', '🇧🇷', 'Português', 'pt-BR'], ['en', '🇺🇸', 'Inglês', 'en'], ['es', '🇪🇸', 'Espanhol', 'es'], ['fr', '🇫🇷', 'Francês', 'fr'],
  ['it', '🇮🇹', 'Italiano', 'it'], ['de', '🇩🇪', 'Alemão', 'de'], ['ja', '🇯🇵', 'Japonês', 'ja'], ['ko', '🇰🇷', 'Coreano', 'ko']];
const trTo = () => (S.v && S.v.trTo) || 'pt';
const noTr = () => settings.lang === trTo();   // song already in the translation language
const trKey = (text, lang = settings.lang, to = trTo()) => (to === 'pt' ? lang : lang + '>' + to) + '|' + text;
const trOf = (text, lang) => lib.trOverride[trKey(text, lang)] || trCache[trKey(text, lang)] || null;

const STOP = new Set(('the a an and or but of to in on at for is it its i you me my we he she they them his her our your be am are was were ' +
  'do did does so as if no not oh ooh ah uh yeah hey la na da o e de do um uma que en el los las y se mi tu te le les du un une et je il ' +
  'ich du und die der das ist ein eine zu es il di che non mi ti per ' +
  'の が は を に で と も へ や か ね よ な だ て た し' /* Japanese particles / endings */).split(' '));

/* ================= state ================= */
let player = null, apiReady = false, playerReady = false, pendingId = null, wakeLock = null;
const S = {
  videoId: null, v: null, autoSearched: false, queue: null,
  entries: [], lines: [], pool: [],
  phase: 'idle',        // idle | lyrics | sync | ready | play | karaoke
  cur: -1, hold: null, waiting: false, finished: false, lastActivity: 0,
  score: 0, ok: 0, miss: 0, streak: 0, bestStreak: 0, offset: 0,
  sync: { lines: [], idx: 0, entries: [] }
};
const H = { tab: 'home', libTab: 'fav', plOpen: null, results: null, query: '' };

/* ================= text helpers ================= */
function norm(s) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘`´]/g, "'").replace(/[^\p{L}\p{N}']/gu, '');
}
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
function judge(input, answer) {
  const a = norm(input), b = norm(answer);
  if (!a) return 'empty';
  if (a === b || a.replace(/'/g, '') === b.replace(/'/g, '')) return 'exact';
  if (b.length >= 5 && lev(a, b) <= 1) return 'close';
  return 'wrong';
}
function parseVideoId(u) {
  u = (u || '').trim();
  const m = u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/);
  if (m) return m[1];
  if (/^[\w-]{11}$/.test(u) && /[\d_-]/.test(u)) return u;
  return null;
}
function parseLRC(text) {
  const out = []; let tagged = 0;
  for (const raw of (text || '').split(/\r?\n/)) {
    const tags = [...raw.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
    if (!tags.length) continue;
    tagged++;
    const txt = raw.replace(/\[[^\]]*\]/g, '').replace(/<\d+:\d+(?:\.\d+)?>/g, '').trim();
    for (const t of tags) out.push({ t: +t[1] * 60 + parseFloat(t[2].replace(':', '.')), text: txt });
  }
  if (tagged < 2) return null;
  return out.sort((a, b) => a.t - b.t);
}
const toLRC = entries => entries.map(e => `[${fmt(e.t)}]${e.text}`).join('\n');
const plainLines = text => text.split(/\r?\n/).map(s => s.replace(/\[[^\]]*\]/g, '').trim()).filter(Boolean);

/* ================= sounds ================= */
let actx = null;
function beep(ok) {
  if (!settings.sounds) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = ok ? [660, 880] : [220, 180];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.09;
      o.type = ok ? 'sine' : 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ok ? 0.12 : 0.05, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.18);
    });
  } catch { }
}

/* ================= navigation ================= */
function go(view) {
  document.body.dataset.view = view;
  if (view === 'home') {
    if (playerReady) player.pauseVideo();
    if (inSession()) endPlay();
    S.phase = 'idle';
    renderHome();
  }
  window.scrollTo(0, 0);
}
const inSession = () => S.phase === 'play' || S.phase === 'karaoke';
const panes = ['pLyrics', 'pSync', 'pReady', 'pGame', 'pKaraoke'];
function showPane(id) { panes.forEach(p => $('#' + p).classList.toggle('on', p === id)); }
window.addEventListener('popstate', () => { if (document.body.dataset.view === 'song') go('home'); });

/* ================= home (tabs) ================= */
const hq = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function songMeta(v) {
  const lv = lib.videos[v.id] || {};
  return `${lv.lrc ? '<span class="badge">LETRA OK</span>' : ''}${lv.best ? '★ ' + lv.best + ' · ' : ''}${esc(v.author || '')}${v.dur > 0 ? ' · ' + fmtDur(v.dur) : ''}`;
}
function videoItem(v, { onOpen, trailing } = {}) {
  const lv = lib.videos[v.id];
  const row = el('div', 'item', `<img class="thumb" loading="lazy" src="${thumb(v.id)}" alt="">
    <div class="meta"><b>${esc(v.title || 'Vídeo ' + v.id)}</b><small>${songMeta(v)}</small></div>`);
  const fav = el('button', 'iconbtn sm' + (lv && lv.fav ? ' on' : ''), icon(lv && lv.fav ? 'star-f' : 'star'));
  fav.setAttribute('aria-label', 'Favoritar');
  fav.onclick = e => { e.stopPropagation(); toggleFav(v); renderHome(); };
  row.appendChild(fav);
  if (trailing) row.appendChild(trailing);
  else {
    const add = el('button', 'iconbtn sm', icon('addlist'));
    add.setAttribute('aria-label', 'Adicionar à playlist');
    add.onclick = e => { e.stopPropagation(); sheetAddToPlaylist(v); };
    row.appendChild(add);
  }
  row.onclick = onOpen || (() => openSong(v.id, v));
  return row;
}
function ccard(v) {
  const c = el('button', 'ccard', `<img loading="lazy" src="${thumb(v.id)}" alt=""><b>${esc(v.title || v.id)}</b><small>${v.best ? '★ ' + v.best + ' · ' : ''}${esc(v.author || '')}</small>`);
  c.onclick = () => openSong(v.id, v);
  return c;
}
function section(title, action, actionLabel = 'Ver tudo') {
  const s = el('div', 'section');
  const h = el('div', 'sectionhead', `<h2>${esc(title)}</h2>`);
  if (action) { const b = el('button', '', actionLabel); b.onclick = action; h.appendChild(b); }
  s.appendChild(h);
  return s;
}
function toggleFav(v) {
  const x = vid(v.id, v); x.fav = !x.fav; x.updated = Date.now(); saveLib();
  toast(x.fav ? '★ Adicionada aos favoritos' : 'Removida dos favoritos');
  return x.fav;
}
function emptyMsg(ic, title, text) { return el('div', 'empty', `<div class="big">${icon(ic)}</div><b>${title}</b>${text}`); }
function setTab(t) { H.tab = t; window.scrollTo(0, 0); renderHome(); if (t === 'search' && !H.results) setTimeout(() => $('#q').focus(), 50); }

const TITLES = { home: '', search: 'Buscar', library: 'Biblioteca', phrases: 'Frases' };
function renderHome() {
  $$('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === H.tab));
  $$('.tabpanel').forEach(p => p.classList.toggle('on', p.id === 'tab-' + H.tab));
  $('#homeLogo').classList.toggle('hidden', H.tab !== 'home');
  $('#headTitle').classList.toggle('hidden', H.tab === 'home');
  $('#headTitle').textContent = TITLES[H.tab];
  ({ home: renderHomeTab, search: renderSearchTab, library: renderLibraryTab, phrases: renderPhrasesTab })[H.tab]();
}

function renderHomeTab() {
  const box = $('#tab-home'); box.innerHTML = '';
  const recent = lib.recent.map(id => lib.videos[id]).filter(Boolean);
  if (!recent.length) {
    const hero = el('div', 'hero', `<h2>Aprenda idiomas cantando</h2>
      <p>Escolha uma música, complete a letra enquanto ela toca e veja a tradução de cada verso.</p>`);
    const go = el('button', 'cta', icon('search') + 'Buscar uma música'); go.style.marginTop = '0';
    go.onclick = () => setTab('search');
    hero.appendChild(go);
    hero.appendChild(el('div', 'steps', `
      <div class="step"><span class="n">1</span><div><b>Escolha a música</b><span>Busque pelo nome ou cole um link do YouTube.</span></div></div>
      <div class="step"><span class="n">2</span><div><b>Complete as lacunas</b><span>Toque a palavra certa no ritmo da música.</span></div></div>
      <div class="step"><span class="n">3</span><div><b>Entenda e revise</b><span>Veja a tradução e salve as frases que quiser estudar.</span></div></div>`));
    box.appendChild(hero);
  } else {
    if (hasProgress()) box.appendChild(progressCard());
    const v = recent[0];
    if (!hasProgress() && v.sample) box.appendChild(el('p', 'intro', '<b>Aprenda idiomas cantando.</b> Escolha uma música, complete a letra enquanto ela toca e veja a tradução de cada verso.'));
    const f = el('button', 'feature', `<div class="ov"><span class="eyebrow">${v.sample ? 'Comece por aqui' : 'Continuar'}</span><b>${esc(v.title || v.id)}</b>
      <small>${esc(v.author || '')}${v.best ? ' · recorde ' + v.best : ''}${v.lrc || v.sample ? '' : ' · precisa de letra'}</small></div>
      <span class="fab">${icon('play')}</span>`);
    f.style.backgroundImage = `url(${hq(v.id)})`;
    f.onclick = () => openSong(v.id, v);
    box.appendChild(f);

    if (recent.length > 1) {
      const s = section(recent.slice(1, 15).every(x => x.sample) ? 'Músicas de exemplo' : 'Recentes'); const car = el('div', 'carousel');
      recent.slice(1, 15).forEach(x => car.appendChild(ccard(x))); s.appendChild(car); box.appendChild(s);
    }
    if (!recent.slice(1, 15).every(x => x.sample)) {
      const s2 = section('Para começar'); const car2 = el('div', 'carousel');
      SAMPLES.forEach(([id, title, author]) => car2.appendChild(ccard(lib.videos[id] || { id, title, author })));
      s2.appendChild(car2); box.appendChild(s2);
    }
    const favs = Object.values(lib.videos).filter(x => x.fav).sort((a, b) => b.updated - a.updated);
    if (favs.length) {
      const s = section('Favoritos', () => { H.libTab = 'fav'; setTab('library'); }); const car = el('div', 'carousel');
      favs.slice(0, 15).forEach(x => car.appendChild(ccard(x))); s.appendChild(car); box.appendChild(s);
    }
    if (lib.phrases.length) {
      const s = section('Frases salvas', () => setTab('phrases'));
      const list = el('div', 'card list'); list.style.padding = '4px 14px';
      lib.phrases.slice(0, 3).forEach(p => list.appendChild(phraseRow(p)));
      s.appendChild(list); box.appendChild(s);
    }
  }
  if (isIOS && !isStandalone && !store.get('lg:hintClosed', false)) {
    const c = el('div', 'installcard', `${icon('share')}<span>Para jogar em <b>tela cheia</b>, toque em Compartilhar e depois em <b>Adicionar à Tela de Início</b>.</span>`);
    const x = el('button', 'iconbtn sm', icon('close')); x.onclick = () => { store.set('lg:hintClosed', true); renderHome(); };
    c.appendChild(x); box.appendChild(c);
  }
}

// search suggestions: recent hits by language (each chip runs that search)
const SUGGEST = [
  ['🇺🇸', 'Inglês', ['Billie Eilish Birds of a Feather', 'Sabrina Carpenter Espresso', 'Lady Gaga Bruno Mars Die With A Smile', 'Ed Sheeran Perfect']],
  ['🇪🇸', 'Espanhol', ['Bad Bunny DtMF', 'Shakira Soltera', 'Karol G Si Antes Te Hubiera Conocido', 'Karol G Shakira TQG']],
  ['🇫🇷', 'Francês', ['Aya Nakamura Djadja', 'Stromae Papaoutai', 'ZAZ Je veux', 'Indila Dernière danse']],
  ['🇩🇪', 'Alemão', ['Peter Fox Zukunft Pink', 'Nina Chuba Wildberry Lillet', 'Apache 207 Roller', 'Sido Astronaut']],
  ['🇯🇵', 'Japonês', ['YOASOBI Idol', 'Creepy Nuts Bling-Bang-Bang-Born', 'Fujii Kaze Shinunoga E-Wa', 'Kenshi Yonezu Lemon']],
  ['🇰🇷', 'Coreano', ['NewJeans Ditto', 'aespa Supernova', 'IVE Love Dive', 'BTS Spring Day']],
  ['🇮🇹', 'Italiano', ['Måneskin Zitti e buoni', 'Mahmood Soldi', 'Laura Pausini La soledad']]
];
function renderSearchTab() {
  const box = $('#searchList'); box.innerHTML = '';
  const filt = el('div', 'seg small searchfilt', `<button data-v="1" class="${settings.musicOnly ? 'on' : ''}">${icon('note')}Músicas</button><button data-v="0" class="${settings.musicOnly ? '' : 'on'}">Todos os vídeos</button>`);
  filt.querySelectorAll('button').forEach(b => b.onclick = () => {
    const v = b.dataset.v === '1'; if (v === settings.musicOnly) return;
    settings.musicOnly = v; saveSettings();
    if (H.query && H.results) doSearch(H.query); else renderSearchTab();
  });
  box.appendChild(filt);
  if (!H.results) {
    const s = el('div', ''); s.appendChild(el('div', 'sectionhead', '<h2 style="font-size:17px">Sucessos para praticar</h2>'));
    SUGGEST.forEach(([flag, name, songs]) => {
      s.appendChild(el('div', 'suggesthead', `<span class="flag">${flag}</span>${esc(name)}`));
      const wrap = el('div', 'suggest');
      songs.forEach(q => { const b = el('button', '', esc(q)); b.onclick = () => { $('#q').value = q; doSearch(q); }; wrap.appendChild(b); });
      s.appendChild(wrap);
    });
    s.appendChild(el('p', 'caption', 'Dica: você também pode colar o link de um vídeo do YouTube na busca.'));
    box.appendChild(s);
    return;
  }
  if (H.results === 'loading') { box.appendChild(el('div', 'empty', '<b>Buscando…</b>')); return; }
  if (H.results.error) { box.appendChild(emptyMsg('search', 'Busca indisponível', H.results.error)); return; }
  if (!H.results.length) { box.appendChild(emptyMsg('search', 'Nada encontrado', settings.musicOnly ? 'Nenhuma música com esse nome. Tente “Todos os vídeos” ou cole o link.' : 'Tente outro nome ou cole o link do vídeo.')); return; }
  // videos with no lyrics at all are useless for the game: they are hidden as soon as the check says so
  const shown = H.results.filter(v => lyricCheck.get(v.id) !== 'none');
  if (!shown.length) { box.appendChild(noLyricsMsg()); return; }
  const list = el('div', 'list');
  shown.forEach(v => {
    const row = videoItem(v);
    row.dataset.vid = v.id;
    const lv = lib.videos[v.id];
    if (!(lv && lv.lrc)) { const b = el('span', 'lb'); b.dataset.id = v.id; row.querySelector('small').prepend(b); paintLyricBadge(b, lyricCheck.get(v.id)); }
    list.appendChild(row);
  });
  box.appendChild(list);
  checkLyricsFor(H.results);
}
const noLyricsMsg = () => emptyMsg('search', 'Nenhum vídeo com letra', 'Os vídeos encontrados não têm letra disponível. Tente o nome da música com o artista, ou cole o link de outro vídeo.');
function hideNoLyrics(id) {
  const box = $('#searchList'); if (!box) return;
  box.querySelectorAll(`[data-vid="${id}"]`).forEach(r => r.remove());
  const list = box.querySelector('.list');
  if (list && !list.children.length) { box.innerHTML = ''; box.appendChild(noLyricsMsg()); }
}

/* Lyrics availability for search results: ask LRCLIB once per video so the user sees which ones are playable. */
const lyricCheck = new Map();   // videoId -> 'synced' | 'plain' | 'none' | 'loading'
function paintLyricBadge(b, st) {
  b.className = 'lb';
  b.innerHTML = st === 'synced' ? '<span class="badge">COM LETRA</span>' : st === 'plain' ? '<span class="badge warn">LETRA SIMPLES</span>'
    : st === 'none' ? '<span class="badge muted">SEM LETRA</span>' : '';
}
let lyricCheckPausedUntil = 0;
async function checkLyricsFor(items) {
  // LRCLIB rate-limits bursts (HTTP 429): one request per result, two at a time, and back off on 429
  // so the lyrics lookup that runs when a song is opened is never starved.
  const todo = items.filter(v => !lyricCheck.has(v.id) && !(lib.videos[v.id] && lib.videos[v.id].lrc));
  todo.forEach(v => lyricCheck.set(v.id, 'loading'));
  const worker = async () => {
    for (let v; (v = todo.shift());) {
      if (document.body.dataset.view !== 'home') { lyricCheck.delete(v.id); continue; }
      // rate-limited: wait for the pause to end instead of dropping the rest of the list
      if (Date.now() < lyricCheckPausedUntil) await wait(lyricCheckPausedUntil - Date.now());
      let st;
      try {
        const { track, artist } = guessTrack(v.title, v.author);
        const r = await fetchT('https://lrclib.net/api/search?' + new URLSearchParams({ q: `${track} ${artist}`.trim() }), 8000);
        if (r.status === 429) { lyricCheckPausedUntil = Date.now() + 10000; if ((v.lrcTries = (v.lrcTries || 0) + 1) < 4) todo.push(v); else lyricCheck.delete(v.id); continue; }
        const res = await r.json();
        st = res.some(x => x.syncedLyrics) ? 'synced' : res.some(x => x.plainLyrics) ? 'plain' : 'none';
      } catch { lyricCheck.delete(v.id); continue; }
      lyricCheck.set(v.id, st);
      if (st === 'none') hideNoLyrics(v.id);
      else $$(`#searchList .lb[data-id="${v.id}"]`).forEach(b => paintLyricBadge(b, st));
      await wait(150);
    }
  };
  await Promise.all([worker(), worker()]);
}

function renderLibraryTab() {
  $$('#libSeg button').forEach(b => b.classList.toggle('on', b.dataset.lib === H.libTab));
  const box = $('#libList'); box.innerHTML = '';
  if (H.libTab === 'fav') {
    const list = Object.values(lib.videos).filter(v => v.fav).sort((a, b) => b.updated - a.updated);
    if (!list.length) box.appendChild(emptyMsg('star', 'Nenhum favorito', 'Toque na estrela de uma música para guardá-la aqui.'));
    list.forEach(v => box.appendChild(videoItem(v)));
  } else if (H.libTab === 'ready') {
    const list = Object.values(lib.videos).filter(v => v.lrc).sort((a, b) => b.updated - a.updated);
    if (!list.length) box.appendChild(emptyMsg('note', 'Nenhuma música pronta', 'Músicas com letra sincronizada aparecem aqui, prontas para jogar.'));
    list.forEach(v => box.appendChild(videoItem(v)));
  } else if (H.plOpen) {
    const pl = lib.playlists.find(p => p.id === H.plOpen);
    if (!pl) { H.plOpen = null; return renderLibraryTab(); }
    const head = el('div', 'listhead', `<button class="iconbtn sm" data-a="back">${icon('back')}</button><h3>${esc(pl.name)}</h3>
      <button class="iconbtn sm" data-a="more">${icon('more')}</button>`);
    head.querySelector('[data-a=back]').onclick = () => { H.plOpen = null; renderLibraryTab(); };
    head.querySelector('[data-a=more]').onclick = () => sheetPlaylistMenu(pl);
    box.appendChild(head);
    if (pl.items.length) {
      const play = el('button', 'cta', icon('play') + 'Tocar playlist'); play.style.margin = '4px 0 10px';
      play.onclick = () => openSong(pl.items[0], lib.videos[pl.items[0]], { plId: pl.id, ids: pl.items.slice(), idx: 0, name: pl.name });
      box.appendChild(play);
    } else box.appendChild(emptyMsg('addlist', 'Playlist vazia', 'Use o botão ＋ ao lado das músicas para adicionar.'));
    pl.items.forEach((id, i) => {
      const v = lib.videos[id] || { id };
      const rm = el('button', 'iconbtn sm', icon('trash'));
      rm.onclick = e => { e.stopPropagation(); pl.items.splice(i, 1); saveLib(); renderLibraryTab(); };
      box.appendChild(videoItem(v, { trailing: rm, onOpen: () => openSong(id, v, { plId: pl.id, ids: pl.items.slice(), idx: i, name: pl.name }) }));
    });
  } else {
    const nw = el('div', 'item', `<div class="thumb sq">＋</div><div class="meta"><b>Nova playlist</b><small>Agrupe músicas para jogar em sequência</small></div>`);
    nw.onclick = () => sheetNewPlaylist();
    box.appendChild(nw);
    lib.playlists.forEach(pl => {
      const row = el('div', 'item', (pl.items[0] ? `<img class="thumb sq" src="${thumb(pl.items[0])}" alt="">` : `<div class="thumb sq">♪</div>`) +
        `<div class="meta"><b>${esc(pl.name)}</b><small>${pl.items.length} música${pl.items.length === 1 ? '' : 's'}</small></div>${icon('chev')}`);
      row.querySelector('svg:last-child').style.color = 'var(--muted)';
      row.onclick = () => { H.plOpen = pl.id; renderLibraryTab(); };
      box.appendChild(row);
    });
  }
}

/* ================= progress UI ================= */
/* activity heatmap: one square per day, sequential single hue (more correct words = brighter) */
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function heatLevel(day) {
  if (!day || (!day.words && !day.lines)) return 0;
  const f = day.words / settings.goal;
  return f >= 1 ? 4 : f >= 0.5 ? 3 : f >= 0.2 ? 2 : 1;   // listened but few words still counts as level 1
}
function heatmap(weeks) {
  const cell = 13, gap = 3, step = cell + gap, left = 22, topPad = 14;
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const start = new Date(today); start.setDate(start.getDate() - start.getDay() - (weeks - 1) * 7);
  const W = left + weeks * step, H = topPad + 7 * step;
  let g = '', lastMonth = -1;
  ['', 'seg', '', 'qua', '', 'sex', ''].forEach((l, i) => { if (l) g += `<text x="0" y="${topPad + i * step + cell - 3}" class="hlbl">${l}</text>`; });
  const d = new Date(start);
  for (let w = 0; w < weeks; w++) {
    if (d.getMonth() !== lastMonth && d.getDate() <= 7) { g += `<text x="${left + w * step}" y="10" class="hlbl">${MONTHS[d.getMonth()]}</text>`; lastMonth = d.getMonth(); }
    for (let wd = 0; wd < 7; wd++) {
      if (d <= today) {
        const k = dayKey(d), day = lib.stats.days[k], lvl = heatLevel(day);
        const tip = `${d.getDate()} ${MONTHS[d.getMonth()]}: ${day ? `${day.words || 0} palavra${day.words === 1 ? '' : 's'} certa${day.words === 1 ? '' : 's'}, ${day.lines || 0} versos` : 'sem atividade'}`;
        g += `<rect x="${left + w * step}" y="${topPad + wd * step}" width="${cell}" height="${cell}" rx="3" class="h${lvl}${k === dayKey() ? ' htoday' : ''}" data-tip="${tip}"><title>${tip}</title></rect>`;
      }
      d.setDate(d.getDate() + 1);
    }
  }
  return `<svg class="heatmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="Atividade diária nas últimas ${weeks} semanas">${g}</svg>`;
}
const heatLegend = () => `<div class="heatlegend"><span>menos</span>${[0, 1, 2, 3, 4].map(i => `<i class="h${i}"></i>`).join('')}<span>mais</span></div>`;


function ringSVG(frac) {
  const r = 26, c = +(2 * Math.PI * r).toFixed(1);
  return `<svg class="goalring" viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" class="track"/><circle cx="32" cy="32" r="${r}" class="fill" stroke-dasharray="${c}" stroke-dashoffset="${(c * (1 - Math.min(1, frac))).toFixed(1)}"/></svg>`;
}
function progressCard() {
  const st = lib.stats, t = todayStats(), lv = levelOf(xpOf(st)), streak = dayStreak(), done = t.words >= settings.goal;
  const c = el('button', 'progress card', `
    <div class="prog-top">
      <div class="ringwrap">${ringSVG(t.words / settings.goal)}<span><b>${t.words}</b><small>/${settings.goal}</small></span></div>
      <div class="prog-info">
        <b>${done ? 'Meta de hoje batida' : 'Meta de hoje'}</b>
        <small>${done ? `${t.words} palavras certas hoje` : `Faltam ${settings.goal - t.words} palavras certas`}</small>
        <div class="prog-chips"><span class="pchip">${icon('flame', 'ii')} ${streak} dia${streak === 1 ? '' : 's'}</span><span class="pchip lvl">Nível ${lv.level}</span></div>
      </div>
      ${icon('chev')}
    </div>
    <div class="prog-stats">
      <div><b>${fmtNum(st.songs)}</b><span>músicas</span></div>
      <div><b>${fmtNum(st.lines)}</b><span>versos</span></div>
      <div><b>${fmtNum(st.words)}</b><span>palavras</span></div>
    </div>
    <div class="heatwrap">${heatmap(20)}${heatLegend()}</div>`);
  c.onclick = sheetProgress;
  return c;
}
/* last 7 days, correct words per day — single series: one hue, today emphasised, goal as a dashed reference line */
function weekChart() {
  const names = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], days = [], d = new Date();
  d.setDate(d.getDate() - 6);
  for (let i = 0; i < 7; i++) { const k = dayKey(d); days.push({ label: names[d.getDay()], v: (lib.stats.days[k] || {}).words || 0, today: i === 6 }); d.setDate(d.getDate() + 1); }
  const W = 320, H = 150, base = 124, top = 18, max = Math.max(settings.goal, ...days.map(x => x.v)), bw = 22, slot = W / 7;
  const y = v => base - (v / max) * (base - top);
  const gy = y(settings.goal).toFixed(1);
  let g = `<line x1="0" x2="${W}" y1="${base}" y2="${base}" class="axis"/>
    <line x1="0" x2="${W}" y1="${gy}" y2="${gy}" class="goal"/><text x="${W}" y="${gy - 4}" text-anchor="end" class="goaltxt">meta ${settings.goal}</text>`;
  days.forEach((x, i) => {
    const cx = slot * i + slot / 2, x0 = cx - bw / 2, h = base - y(x.v), r = Math.min(4, h);
    const bar = h > 0 ? `<path class="b${x.today ? ' today' : ''}" d="M${x0},${base} V${base - h + r} Q${x0},${base - h} ${x0 + r},${base - h} H${x0 + bw - r} Q${x0 + bw},${base - h} ${x0 + bw},${base - h + r} V${base} Z"/>` : '';
    g += `<g class="col"><title>${x.label}: ${x.v} palavra${x.v === 1 ? '' : 's'} certa${x.v === 1 ? '' : 's'}</title>
      <rect x="${slot * i}" y="0" width="${slot}" height="${H}" fill="transparent"/>${bar}
      ${x.today && x.v ? `<text x="${cx}" y="${base - h - 6}" text-anchor="middle" class="val">${x.v}</text>` : ''}
      <text x="${cx}" y="${H - 6}" text-anchor="middle" class="lbl${x.today ? ' on' : ''}">${x.today ? 'hoje' : x.label}</text></g>`;
  });
  return `<svg class="weekchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Palavras certas por dia nos últimos 7 dias">${g}</svg>`;
}
/* Personal ranking: songs by best score, each with its best clef; total clefs collected. */
function sheetRanking(by = 'score') {
  const list = Object.values(lib.videos).filter(v => v.best > 0 || bestClef(v) > 0);
  list.sort(by === 'clefs' ? (a, b) => medalScore(b) - medalScore(a) || wonCount(b) - wonCount(a) || bestClef(b) - bestClef(a) || (b.best || 0) - (a.best || 0)
    : (a, b) => (b.best || 0) - (a.best || 0) || bestClef(b) - bestClef(a));
  const pts = list.reduce((n, v) => n + (v.best || 0), 0), won = clefsWon(), gold = goldWon();
  openSheet(`<h3>Ranking</h3>
    <div class="rankhead">${icon('clef', 'rk')}<div><b>${won} clave${won === 1 ? '' : 's'}</b><small>${gold ? `${gold} de ouro · ` : ''}coletadas em ${list.length} música${list.length === 1 ? '' : 's'}</small></div><div class="rp"><b>${pts}</b><small>pontos</small></div></div>
    <div class="seg small" style="margin:10px 0"><button data-a="byScore" class="${by === 'score' ? 'on' : ''}">Pontos</button><button data-a="byClefs" class="${by === 'clefs' ? 'on' : ''}">Claves</button></div>
    ${list.length ? `<div class="list">${list.slice(0, 50).map((v, i) => `<div class="item rankrow" data-a="open" data-id="${v.id}"><b class="pos${i < 3 ? ' top' : ''}">${i + 1}</b><img class="thumb" loading="lazy" src="${thumb(v.id)}" alt="">
      <div class="meta"><b>${esc(v.title || v.id)}</b><small>${[v.author, Object.keys(v.clefWon || {}).filter(k => v.clefWon[k]).map(k => `${LEVELS[k]} (${TIERS[clefTier(v.clefWon[k])]})`).join(', ')].filter(Boolean).map(esc).join(' · ')}</small></div>
      ${clefSVG(bestClef(v), rowTier(v), 'row')}<span class="rs">${v.best || 0}</span></div>`).join('')}</div>`
      : '<p class="muted" style="text-align:center">Jogue uma música até o fim para entrar no ranking.</p>'}
    <button class="btn wide" data-a="ok">Fechar</button>`, {
    byScore: () => sheetRanking('score'), byClefs: () => sheetRanking('clefs'),
    open: (e, el) => { closeSheet(); const v = lib.videos[el.dataset.id]; openSong(v.id, v); },
    ok: closeSheet
  });
}
function sheetProgress() {
  const st = lib.stats, lv = levelOf(xpOf(st)), acc = st.words + st.misses ? Math.round(st.words / (st.words + st.misses) * 100) + '%' : '—';
  const tiles = [
    [fmtNum(st.songs), 'músicas ouvidas'], [fmtNum(st.uniq.length), 'músicas diferentes'], [fmtNum(st.lines), 'versos tocados'],
    [fmtNum(st.words), 'palavras certas'], [acc, 'precisão'], [fmtTime(st.ms), 'tempo de jogo'],
    [dayStreak(), 'dias seguidos'], [bestStreak(), 'recorde de dias'], [lib.phrases.length, 'frases salvas']
  ];
  openSheet(`<h3>Seu progresso</h3>
    <button class="rankbtn" data-a="rank">${icon('clef', 'rk')}<span><b>Ranking</b><small>${clefsWon()} claves coletadas · suas melhores pontuações</small></span>${icon('chev')}</button>
    <div class="lvlcard"><div class="lvlbadge">${lv.level}</div><div class="lvlinfo"><b>${lv.name}</b>
      <small>${fmtNum(lv.xp)} XP · faltam ${fmtNum(lv.to - lv.xp)} para o nível ${lv.level + 1}</small>
      <div class="bar"><div style="width:${Math.round(lv.frac * 100)}%"></div></div></div></div>
    <div class="grouplabel">Atividade · últimos 6 meses</div>
    <div class="chartcard heatcard">${heatmap(26)}<div class="heatfoot"><span class="heatcap" id="heatCap">Toque em um dia para ver os detalhes</span>${heatLegend()}</div></div>
    <div class="grouplabel">Últimos 7 dias · palavras certas</div>
    <div class="chartcard">${weekChart()}</div>
    <div class="grouplabel">Desde o começo</div>
    <div class="statgrid">${tiles.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    <div class="grouplabel">Meta diária de palavras certas</div>
    ${seg('goal', [[10, '10'], [20, '20'], [30, '30'], [50, '50'], [100, '100']], settings.goal)}
    <p class="caption">XP: 1 por palavra certa e ${SONG_BONUS} por música completa (jogada até o fim). Jogue um pouco todo dia para manter a sequência.</p>
    <button class="btn primary wide" data-a="ok">Fechar</button>`, { ok: closeSheet });
  $('#sheetContent .heatcard').addEventListener('click', e => {
    const r = e.target.closest('[data-tip]'); if (!r) return;
    $('#heatCap').textContent = r.dataset.tip;
    $$('#sheetContent .hsel').forEach(x => x.classList.remove('hsel')); r.classList.add('hsel');
  });
  $$('#sheetContent [data-seg=goal] button').forEach(b => b.onclick = () => {
    settings.goal = +b.dataset.v; saveSettings(); sheetProgress(); if (document.body.dataset.view === 'home') renderHome();
  });
}

function phraseRow(p) {
  const row = el('div', 'item phrase', `<div class="meta"><b>${esc(p.text)}</b>${p.tr ? `<div class="tr">${esc(p.tr)}</div>` : ''}
    <small>${esc(p.title || '')} · ${fmtDur(p.start) || '0:00'}</small></div><span class="iconbtn sm">${icon('play')}</span>`);
  row.onclick = () => sheetClip(p);
  return row;
}
function renderPhrasesTab() {
  const box = $('#phraseList'); box.innerHTML = '';
  if (!lib.phrases.length) { box.appendChild(emptyMsg('bm', 'Nenhuma frase salva', 'Durante o jogo, toque no marcador ao lado de uma frase para guardar o texto, a tradução e o trecho da música.')); return; }
  lib.phrases.forEach(p => box.appendChild(phraseRow(p)));
}

/* ================= YouTube search ================= */
const PIPED = ['https://api.piped.private.coffee', 'https://pipedapi.kavin.rocks', 'https://pipedapi.adminforge.de', 'https://pipedapi.r4fo.com',
  'https://pipedapi.leptons.xyz', 'https://piped-api.lunar.icu', 'https://pipedapi.darkness.services', 'https://pipedapi.drgns.space'];
async function fetchT(url, ms = 7000) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { signal: c.signal }); } finally { clearTimeout(t); }
}
/* Order merged results by how well title + artist match what the user typed.
   The "songs" and "music videos" lists are ranked separately by YouTube; simply concatenating them
   can bury the original (e.g. "Aya Nakamura Copines": the original is only in the videos list). */
const VARIANT = /\b(slowed|sped ?up|speed ?up|reverb|8d|nightcore|remix|mashup|cover|karaok[eê]|instrumental|bass ?boosted|tiktok|lofi|lo-fi|choreograph\w*|tutorial|piano version|guitar lesson)\b/i;
const qTokens = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^\p{L}\p{N}']+/u).filter(t => t.length >= 2);
function rankByQuery(items, q) {
  const qt = [...new Set(qTokens(q))];
  if (!qt.length) return items;
  const wantsVariant = VARIANT.test(q);
  const scored = items.map(x => {
    const tt = new Set(qTokens(x.title || '')), at = new Set(qTokens(x.author || ''));
    const hits = qt.filter(t => tt.has(t) || at.has(t)).length;
    let score = (hits / qt.length) * 10;
    if (qt.some(t => at.has(t))) score += 2;                       // artist named in the query
    if (!wantsVariant && VARIANT.test(x.title || '')) score -= 6;  // remixes, slowed, 8D… go down
    if (x.src === 'song') score -= 1.5;                            // album audio ("art tracks") is usually blocked outside YouTube (error 150)
    if (x.views > 0) score += Math.log10(x.views) * 0.4;           // popular version wins ties (10k → 1.6, 100M → 3.2)
    score -= x.rank * 0.05;                                        // keep YouTube's own order as tie-break
    return { x, score };
  });
  return scored.sort((a, b) => b.score - a.score).map(s => { const { src, rank, ...rest } = s.x; return rest; });
}
async function ytSearch(q, { videosOnly = false } = {}) {
  const music = settings.musicOnly && !videosOnly;
  if (settings.ytKey) {
    const p = { part: 'snippet', type: 'video', maxResults: '20', videoEmbeddable: 'true', q, key: settings.ytKey };
    if (music) p.videoCategoryId = '10';   // YouTube category "Music"
    const r = await fetchT('https://www.googleapis.com/youtube/v3/search?' + new URLSearchParams(p));
    const j = await r.json();
    if (j.error) throw new Error('Não foi possível buscar agora. Tente de novo em instantes.');
    return j.items.map(it => ({ id: it.id.videoId, title: decode(it.snippet.title), author: decode(it.snippet.channelTitle) }));
  }
  const order = [settings.pipedOk, ...PIPED.filter(x => x !== settings.pipedOk)].filter(Boolean);
  const pipedQuery = async (base, filter) => {
    const r = await fetchT(`${base}/search?${new URLSearchParams({ q, filter })}`);
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    return (j.items || []).filter(x => x.type === 'stream' && x.url && !x.isShort)
      .map(x => ({ id: (x.url.match(/v=([\w-]{11})/) || [])[1], title: x.title, author: x.uploaderName, dur: x.duration, views: x.views }))
      .filter(x => x.id);
  };
  for (const base of order) {
    try {
      let items;
      if (music) {
        // YouTube Music: "songs" are the album audio (no clip intro, same timing as the lyrics), then official music videos
        const [songs, vids] = await Promise.all([pipedQuery(base, 'music_songs').catch(() => null), pipedQuery(base, 'music_videos').catch(() => null)]);
        if (!songs && !vids) continue;   // instance down
        const seen = new Set();
        const merged = [...(songs || []).map((x, i) => ({ ...x, src: 'song', rank: i })), ...(vids || []).map((x, i) => ({ ...x, src: 'video', rank: i }))]
          .filter(x => !seen.has(x.id) && seen.add(x.id));
        items = rankByQuery(merged, q);
      } else items = await pipedQuery(base, 'videos');
      if (items.length || music) { if (settings.pipedOk !== base) { settings.pipedOk = base; saveSettings(); } return items; }
    } catch { }
  }
  throw new Error('offline');
}
async function doSearch(q) {
  q = q.trim(); if (!q) return;
  const id = parseVideoId(q);
  if (id) { $('#q').value = ''; $('#q').blur(); openSong(id, null); return; }
  $('#q').blur();
  H.tab = 'search'; H.results = 'loading'; H.query = q; renderHome();
  try { H.results = await ytSearch(q); }
  catch (e) {
    H.results = { error: e.message === 'offline'
      ? 'A busca não está respondendo agora. Tente de novo em instantes ou cole o link do vídeo na busca.'
      : esc(e.message) };
  }
  if (H.query === q) renderHome();
}

/* ================= song / player ================= */
window.onYouTubeIframeAPIReady = () => { apiReady = true; if (pendingId) { createPlayer(pendingId); pendingId = null; } };
(function loadApi() { const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s); })();

function createPlayer(id) {
  player = new YT.Player('player', {
    videoId: id,
    playerVars: { playsinline: 1, rel: 0, modestbranding: 1, origin: location.origin, iv_load_policy: 3, fs: 0 },
    events: {
      onReady: () => { playerReady = true; updateMeta(); },
      onStateChange: e => {
        updateMeta();
        if (e.data === YT.PlayerState.ENDED && S.phase === 'play' && !S.finished) finish();
        if (e.data === YT.PlayerState.ENDED && S.phase === 'karaoke' && !S.finished) karaokeEnd();
        const playing = e.data === YT.PlayerState.PLAYING;
        $('#gPause').innerHTML = icon(playing ? 'pause' : 'play') + `<span>${playing ? 'Pausa' : 'Tocar'}</span>`;
        $('#kPause').innerHTML = icon(playing ? 'pause' : 'play') + `<span>${playing ? 'Pausa' : 'Tocar'}</span>`;
        $('#sPlay').innerHTML = icon(playing ? 'pause' : 'play') + `<span>${playing ? 'Pausa' : 'Play'}</span>`;
      },
      onError: e => {
        // 100 = removed/private, 101/150 = the owner doesn't allow playback outside YouTube: offer other versions
        if ([100, 101, 150].includes(e.data)) offerOtherVersions();
        else toast('Não foi possível reproduzir este vídeo agora.');
      }
    }
  });
}
/* When a video can't play here, list other uploads of the same song (plain video search, which favours
   official videos and lyric uploads). Picking one moves the lyrics over and suggests the quick sync. */
async function offerOtherVersions() {
  const v = S.v; if (!v) return;
  const box = $('#altBox'); box.classList.remove('hidden');
  box.innerHTML = `<div class="altcard"><b>Este vídeo não pode tocar no app</b><span>O dono só permite assistir no YouTube. Escolha outra versão da mesma música:</span><div class="list" id="altList"><p class="muted">Procurando versões…</p></div></div>`;
  const { track, artist } = guessTrack(v.title, v.author);
  let items = [];
  try { items = (await ytSearch(`${artist} ${track}`.trim() || v.title, { videosOnly: true })).filter(x => x.id !== v.id).slice(0, 6); } catch { }
  const list = $('#altList'); if (!list || S.v !== v) return;
  if (!items.length) { list.innerHTML = '<p class="muted">Nenhuma outra versão encontrada agora. Tente buscar pelo nome da música.</p>'; return; }
  list.innerHTML = '';
  items.forEach(it => list.appendChild(videoItem(it, { onOpen: () => {
    const nv = vid(it.id, it);
    if (v.lrc && !nv.lrc) { nv.lrc = v.lrc; nv.offset = 0; nv.lang = v.lang; nv.syncHint = 1; saveLib(); }   // same lyrics, maybe a different intro
    openSong(it.id, it, S.queue);
  } })));
}
function openSong(id, meta, queue = null) {
  $('#altBox').classList.add('hidden');
  S.queue = queue;
  const v = vid(id, meta);
  delete v.sample;   // an example song becomes a regular recent once opened
  lib.recent =[id, ...lib.recent.filter(x => x !== id)].slice(0, 50);
  saveLib();
  Object.assign(S, { videoId: id, v, offset: v.offset || 0, autoSearched: false, entries: [] });
  if (document.body.dataset.view !== 'song') history.pushState({ song: id }, '');
  document.body.dataset.view = 'song';
  window.scrollTo(0, 0);
  updateSongBar();
  if (player && playerReady) player.cueVideoById(id);
  else if (apiReady && !player) createPlayer(id);
  else pendingId = id;
  $('#lrcResults').innerHTML = '';
  if (v.lrc && parseLRC(v.lrc)) setEntries(parseLRC(v.lrc), false);
  else {
    S.phase = 'lyrics'; showPane('pLyrics'); prefillLyrics();
    if (v.title) { S.autoSearched = true; searchLyrics(); }
  }
}
function updateSongBar() {
  const v = S.v; if (!v) return;
  $('#songTitle').textContent = v.title || 'Carregando…';
  $('#songSub').textContent = S.queue ? `${S.queue.name} · ${S.queue.idx + 1}/${S.queue.ids.length}` : (v.author || '');
  $('#btnFav').classList.toggle('on', !!v.fav);
  $('#btnFav').innerHTML = icon(v.fav ? 'star-f' : 'star');
}
function updateMeta() {
  if (!playerReady || !S.v) return;
  const d = player.getVideoData && player.getVideoData();
  if (!d || !d.title || d.video_id !== S.videoId) return;
  const v = S.v;
  if (!v.title || !v.author) {
    v.title = v.title || d.title;
    v.author = v.author || (d.author || '').replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim();
    saveLib(); updateSongBar();
    if (S.phase === 'lyrics') prefillLyrics();
  }
  if (S.phase === 'lyrics' && !S.autoSearched) { S.autoSearched = true; searchLyrics(); }
}
function guessTrack(title, author) {
  let track = title || '', artist = (author || '').replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim();
  const m = track.match(/^(.+?)\s+[-–]\s+(.+)$/);
  if (m) { artist = m[1]; track = m[2]; }
  // drop "(Official Video)", "(Clip officiel)", "[Paroles]", "(Video oficial)", "(Testo)", "(Offizielles Musikvideo)"…
  const tag = /[([][^)\]]*\b(official|officiel|officielle|oficial|ufficiale|offiziell\w*|lyrics?|paroles|letra|testo|songtext|audio|video|v[ií]deo|vid[ée]o|videoclip|clip|clipe|musikvideo|mv|m\/v|hd|4k|visuali[sz]er|live|ao vivo|en vivo|legendado|subtitulado|tradu\w*|ft\.?|feat\.?|prod\.?)\b[^)\]]*[)\]]/gi;
  track = track.replace(tag, '').replace(/\s+(ft\.?|feat\.?)\s.*$/i, '').replace(/\s+/g, ' ').trim();
  return { track, artist };
}
function prefillLyrics() {
  const { track, artist } = guessTrack(S.v.title, S.v.author);
  $('#qTrack').value = track; $('#qArtist').value = artist;
}

/* ================= lyrics (LRCLIB) ================= */
async function searchLyrics() {
  const track = $('#qTrack').value.trim(), artist = $('#qArtist').value.trim();
  const box = $('#lrcResults'); box.innerHTML = '<p class="muted" style="text-align:center">Buscando letra…</p>';
  // LRCLIB answers 429 when it gets too many requests (e.g. right after the search badges); wait and retry instead of giving up
  const lrclib = async params => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const r = await fetchT('https://lrclib.net/api/search?' + new URLSearchParams(params), 10000);
      if (r.status === 429) { box.innerHTML = '<p class="muted" style="text-align:center">Buscando letra…</p>'; await wait(2000 * (attempt + 1)); continue; }
      const j = await r.json();
      return Array.isArray(j) ? j : [];
    }
    throw new Error('busy');
  };
  try {
    let res = [];
    if (track) res = await lrclib(artist ? { track_name: track, artist_name: artist } : { track_name: track });
    if (!res.length) res = await lrclib({ q: `${track} ${artist}`.trim() });
    if (!res.length && track) res = await lrclib({ q: track });
    // synced first, then the version whose duration is closest to the video (same recording → same timing)
    const vdur = playerReady ? player.getDuration() : 0;
    const gap = r => vdur && r.duration ? Math.abs(vdur - r.duration) : 999;
    res = res.filter(r => r.syncedLyrics || r.plainLyrics)
      .sort((a, b) => ((!!b.syncedLyrics) - (!!a.syncedLyrics)) || (gap(a) - gap(b))).slice(0, 8);
    if (!res.length) {
      box.innerHTML = '<div class="notfound"><b>Letra não encontrada</b><span>Ainda não temos a letra desta música. Cole a letra e marque o ritmo uma única vez: ela fica salva para as próximas vezes.</span><button class="btn primary wide" id="goPaste">Colar letra</button></div>';
      $('#goPaste').onclick = () => $('#lyrTabs [data-tab=paste]').click();
      return;
    }
    const vd = playerReady ? player.getDuration() : 0;
    box.innerHTML = '';
    res.forEach(r => {
      const b = document.createElement('div'); b.className = 'item';
      const diff = vd && r.duration ? Math.abs(vd - r.duration) : 0;
      b.innerHTML = `<div class="meta"><b>${esc(r.trackName)} · ${esc(r.artistName)}</b><small>${r.syncedLyrics && vd && r.duration && diff <= 2 ? '<span class="badge">RECOMENDADA</span>' : r.syncedLyrics ? '<span class="badge">PRONTA</span>' : 'sem os tempos · você marca o ritmo'}${r.duration ? ' · ' + fmtDur(r.duration) : ''}${diff > 4 ? ' · versão diferente do vídeo' : ''}</small></div>`;
      b.onclick = () => {
        if (!r.syncedLyrics) return startSync(plainLines(r.plainLyrics));
        // a different duration usually means a clip intro / live / edited version: suggest the quick sync
        if (diff > 4) S.v.syncHint = Math.round(diff); else delete S.v.syncHint;
        setEntries(parseLRC(r.syncedLyrics), true);
      };
      box.appendChild(b);
    });
  } catch (e) {
    box.innerHTML = `<div class="notfound"><b>Não foi possível buscar a letra agora</b><span>${e.message === 'busy' ? 'Muitas buscas seguidas. Espere alguns segundos e tente de novo.' : 'Verifique a internet e tente de novo, ou cole a letra.'}</span><button class="btn primary wide" id="retryLrc">Tentar de novo</button></div>`;
    $('#retryLrc').onclick = searchLyrics;
  }
}
function setEntries(entries, save) {
  if (!entries || !entries.length) return;
  S.entries = entries;
  if (save) saveSong();
  applySongLang();
  S.phase = 'ready'; showPane('pReady'); renderReady();
}

/* ---------- song language: detected from the lyrics, saved per song, editable in Settings ---------- */
const LANG_WORDS = {
  en: "the you and i to my me it is in that your on be love all do we so don't i'm what like",
  es: 'el la que de y en no me tu te lo mi es por un una con para yo amor como pero',
  fr: "je tu le la les de et que pas un une est mon ma moi des il elle on c'est j'ai mais",
  it: 'il la che di e non mi ti un una per sono io amore come ma con questo',
  de: 'ich du und die der das nicht ist mich mir ein eine zu wir es dich auf mit',
  pt: 'eu você que não de e o a do da meu minha com pra tu um uma é mas'
};
const LANG_SETS = Object.fromEntries(Object.entries(LANG_WORDS).map(([k, v]) => [k, new Set(v.split(' '))]));
function detectLang(lines) {
  const txt = lines.join('\n');
  if (/[぀-ヿ]/.test(txt)) return 'ja';       // hiragana / katakana
  if (/[가-힯]/.test(txt)) return 'ko';       // hangul
  const words = txt.toLowerCase().replace(/[’‘]/g, "'").split(/[^\p{L}']+/u).filter(Boolean);
  const score = Object.fromEntries(Object.keys(LANG_SETS).map(k => [k, 0]));
  words.forEach(w => { for (const k in LANG_SETS) if (LANG_SETS[k].has(w)) score[k]++; });
  const [best, second] = Object.entries(score).sort((a, b) => b[1] - a[1]);
  return best[1] >= 5 && best[1] >= second[1] * 1.3 ? best[0] : null;   // not sure → keep the current setting
}
function applySongLang() {
  if (!S.v || !S.entries.length) return;
  if (!S.v.lang) {
    const d = detectLang(S.entries.filter(e => e.text).map(e => e.text));
    if (!d) return;
    S.v.lang = d; saveLib();
  }
  if (settings.lang !== S.v.lang) {
    settings.lang = S.v.lang; saveSettings();
    toast(`Idioma da música: ${LANG_NAME[S.v.lang] || S.v.lang}`);
  }
}
function saveSong() {
  const v = S.v; v.lrc = toLRC(S.entries); v.offset = S.offset; v.updated = Date.now(); saveLib();
}
const DIFF_LABEL = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil' };
function renderReady() {
  const n = S.entries.filter(e => e.text).length;
  $('#rLines').textContent = n;
  $('#rBest').textContent = (S.v && S.v.best) || '—';
  $('#rLevel').textContent = DIFF_LABEL[settings.difficulty];
  const mark = (id, val) => $$(id + ' button').forEach(b => b.classList.toggle('on', b.dataset.v === String(val)));
  mark('#rdPace', settings.pace); mark('#rdMode', settings.mode); mark('#rdDiff', settings.difficulty);
  const hint = $('#syncHint');
  if (S.v && S.v.syncHint) {
    hint.innerHTML = `<div class="synchint"><b>A letra pode estar fora do ritmo</b><span>Ela é de uma versão um pouco diferente deste vídeo. Se o texto aparecer adiantado ou atrasado, acerte tocando no início de alguns versos.</span>
      <div class="sheetbtns"><button class="btn primary" id="qsGo">Sincronia rápida</button><button class="btn" id="qsDismiss">Está certa</button></div></div>`;
    $('#qsGo').onclick = sheetQuickSync;
    $('#qsDismiss').onclick = () => { delete S.v.syncHint; saveLib(); renderReady(); };
  } else hint.innerHTML = '';
  $('#songTrBtn').innerHTML = icon('spark', 'spk') + (S.v && S.v.aiSong ? 'Ver a tradução' : 'Traduzir a música');
  $('#songTrBtn').classList.toggle('hidden', noTr());
  // "Traduzir para": every language except the song's own
  $('#rdTrTo').innerHTML = TR_TO.filter(x => x[0] !== settings.lang).map(([c, f, n]) => `<button class="chip${c === trTo() ? ' on' : ''}" data-to="${c}" title="${n}">${f} ${c.toUpperCase()}</button>`).join('');
  $('#readyInfo').textContent = (settings.pace === 'flow'
    ? 'A música não para: responda enquanto o verso toca. Erros só aparecem no final.'
    : 'O vídeo pausa no fim de cada frase. Acertou, continua. Errou, a frase toca de novo.')
    + ` Cada palavra certa vale 1 ponto e terminar a música vale +${SONG_BONUS}.`;
}
/* ================= quick sync (up to 4 taps) ================= */
/* The app can't hear the YouTube audio (cross-origin player) and video captions aren't reachable from the browser,
   so fully automatic alignment isn't possible. Instead the user taps when the voice starts up to 4 verses spread over
   the song (start, 1/3, 2/3, near the end). 1 tap shifts the whole lyric; more taps map it piece by piece, which also
   fixes speed (slowed/sped/live versions) and pauses in the middle of a music video. */
const fmtT = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function sheetQuickSync() {
  if (!S.entries.length || !playerReady) return;
  if (inSession()) quitGame();
  const lines = S.entries.filter(e => e.text);
  if (lines.length < 2) return;
  // up to 4 distinct verses: start, 1/3, 2/3 and ~90%
  const marks = [...new Set([0, 1 / 3, 2 / 3, 0.9].map(f => Math.round(f * (lines.length - 1))))].map(i => lines[i]);
  const N = marks.length, taps = [];
  let step = 0, busy = false, clock = null;
  const cue = t => { player.seekTo(Math.max(0, t), true); player.playVideo(); };
  const stop = () => { clearInterval(clock); if (playerReady) player.pauseVideo(); };
  // where verse i is expected to be in the video, given the taps so far
  const predict = i => {
    if (!taps.length) return marks[i].t;
    const j = taps.length - 1, k = j ? (taps[j] - taps[0]) / (marks[j].t - marks[0].t) : 1;
    return taps[j] + k * (marks[i].t - marks[j].t);
  };
  const apply = () => {
    // keep only taps that move forward at a believable pace (0.5x–2x between neighbours)
    const pts = [];
    taps.forEach((t, i) => {
      const p = pts[pts.length - 1];
      if (!p) { pts.push([marks[i].t, t]); return; }
      const k = (t - p[1]) / (marks[i].t - p[0]);
      if (k > 0.5 && k < 2) pts.push([marks[i].t, t]);
    });
    if (pts.length < taps.length) toast('Um dos toques ficou fora do esperado e não foi usado');
    const slope = pts.length > 1 ? (pts[pts.length - 1][1] - pts[0][1]) / (pts[pts.length - 1][0] - pts[0][0]) : 1;
    const map = x => {
      if (pts.length === 1 || x <= pts[0][0]) return pts[0][1] + slope * (x - pts[0][0]);
      for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
      }
      const [xl, yl] = pts[pts.length - 1];
      return yl + slope * (x - xl);
    };
    S.entries = S.entries.map(e => ({ ...e, t: Math.max(0, +map(e.t).toFixed(2)) }));
    S.offset = 0; delete S.v.syncHint;
    saveSong(); closeSheet(); stop(); renderReady();
    toast(Math.abs(slope - 1) > 0.02 ? 'Letra sincronizada e velocidade ajustada' : 'Letra sincronizada');
  };
  const goTo = n => {
    step = n; render();
    const at = predict(step) - 5, now = player.getCurrentTime();
    if (step === 0 || at > now + 8 || at < now - 2) cue(at);   // close enough: just keep playing
  };
  const render = () => {
    const ln = marks[step], prev = lines[lines.indexOf(ln) - 1];
    openSheet(`<h3>Sincronia rápida</h3>
      <div class="qsdots">${marks.map((_, i) => `<i class="${i < step ? 'ok' : i === step ? 'on' : ''}"></i>`).join('')}</div>
      <div class="qsstep">Verso ${step + 1} de ${N}${step ? ' · opcional' : ''}</div>
      <p class="caption center-text" style="margin-top:4px">Toque em <b>AGORA</b> no instante em que a voz começar o verso:</p>
      ${prev ? `<div class="qsprev">${esc(prev.text)}</div>` : ''}
      <div class="adjline qsline">${esc(ln.text)}</div>
      <div class="qsbox"><button class="markbtn" id="qsNow" data-a="now"><span>AGORA</span></button></div>
      <div class="qsclock" id="qsClock"></div>
      <div class="chips center-row">${step === 0 ? '<button class="chip" data-a="zero">Início</button>' : ''}<button class="chip" data-a="back">−5s</button><button class="chip" data-a="pp">Play/Pausa</button><button class="chip" data-a="fwd">+5s</button></div>
      <div class="sheetbtns">${step ? '<button class="btn" data-a="save">Salvar assim</button>' : ''}<button class="btn" data-a="cancel">Cancelar</button></div>
      <p class="caption center-text">Perdeu o momento? Volte 5s e toque de novo.${step ? ' Mais versos marcados, mais precisa fica a letra.' : ''}</p>`, {
      now: () => {
        if (busy) return;
        busy = true;
        const t = player.getCurrentTime() - 0.2;   // average reaction time
        taps[step] = t; taps.length = step + 1;
        const btn = $('#qsNow');
        btn.classList.add('done'); btn.innerHTML = `<span>✓ ${fmtT(Math.max(0, t))}</span>`;
        setTimeout(() => { busy = false; step + 1 < N ? goTo(step + 1) : apply(); }, 900);
      },
      zero: () => cue(0),
      back: () => cue(player.getCurrentTime() - 5),
      fwd: () => cue(player.getCurrentTime() + 5),
      pp: () => player.getPlayerState() === YT.PlayerState.PLAYING ? player.pauseVideo() : player.playVideo(),
      save: () => apply(),
      cancel: () => { closeSheet(); stop(); }
    }, stop);
    clearInterval(clock);
    const tickClock = () => { const el = $('#qsClock'); if (!el) return clearInterval(clock); el.textContent = 'vídeo em ' + fmtT(player.getCurrentTime() || 0); };
    tickClock(); clock = setInterval(tickClock, 500);
  };
  goTo(0);
}

/* ================= sync mode ================= */
function startSync(lines) {
  if (!lines.length) { toast('Nenhuma linha de letra encontrada.'); return; }
  S.sync = { lines, idx: 0, entries: [] };
  S.phase = 'sync'; showPane('pSync'); renderSync();
  if (playerReady) { player.pauseVideo(); player.seekTo(0, true); }
}
function renderSync() {
  const { lines, idx } = S.sync;
  $('#syncProg').textContent = `${Math.min(idx, lines.length)} / ${lines.length}`;
  $('#sPrev').textContent = lines[idx - 1] || '';
  if (idx < lines.length) {
    $('#sCur').textContent = lines[idx];
    $('#sNext').textContent = lines[idx + 1] || '(última frase)';
    $('#sMark').innerHTML = '<span>MARCAR</span>';
  } else {
    $('#sCur').textContent = 'Toque quando a última frase terminar';
    $('#sNext').textContent = '';
    $('#sMark').innerHTML = '<span>FIM ✓</span>';
  }
}
function syncMark() {
  if (!playerReady) return;
  if (player.getPlayerState() !== YT.PlayerState.PLAYING && !S.sync.entries.length) { player.playVideo(); return; }
  const { lines, entries } = S.sync;
  const t = Math.max(0, player.getCurrentTime() - 0.15);
  if (S.sync.idx < lines.length) { entries.push({ t, text: lines[S.sync.idx] }); S.sync.idx++; renderSync(); }
  else {
    entries.push({ t: t + 0.15, text: '' });
    player.pauseVideo();
    S.offset = 0;
    S.entries = entries.slice().sort((a, b) => a.t - b.t);
    saveSong(); toast('Letra sincronizada e salva ✓');
    S.phase = 'ready'; showPane('pReady'); renderReady();
  }
}
function syncGap() {
  if (!playerReady || !S.sync.entries.length) return;
  const last = S.sync.entries[S.sync.entries.length - 1];
  if (!last.text) return;
  S.sync.entries.push({ t: player.getCurrentTime(), text: '' }); toast('Fim de frase marcado');
}
function syncUndo() {
  const e = S.sync.entries.pop(); if (!e) return;
  if (e.text) S.sync.idx--;
  renderSync();
  if (playerReady) player.seekTo(Math.max(0, e.t - 3), true);
}

/* ================= game ================= */
/* Japanese / Chinese have no spaces between words: split with the browser's word segmenter (Intl.Segmenter).
   Korean uses spaces, so it goes through the normal path. */
const NO_SPACE_SCRIPT = /[぀-ヿ㐀-鿿]/;
const segmenters = {};
function tokenize(text) {
  if (NO_SPACE_SCRIPT.test(text) && typeof Intl !== 'undefined' && Intl.Segmenter) {
    const loc = settings.lang === 'zh' ? 'zh' : 'ja';
    const seg = segmenters[loc] || (segmenters[loc] = new Intl.Segmenter(loc, { granularity: 'word' }));
    return [...seg.segment(text)].map(s => s.isWordLike
      ? { raw: s.segment, pre: '', core: s.segment, post: '', word: /\p{L}/u.test(s.segment), cjk: NO_SPACE_SCRIPT.test(s.segment) }
      : { raw: s.segment, ws: true });
  }
  return text.split(/(\s+)/).filter(s => s !== '').map(raw => {
    if (/^\s+$/.test(raw)) return { raw, ws: true };
    const m = raw.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
    return { raw, pre: m[1], core: m[2], post: m[3], word: /\p{L}/u.test(m[2]) };
  });
}
function buildLines() {
  const E = S.entries, lines = [], seen = new Map();
  const dur = playerReady ? player.getDuration() : 0;
  for (let i = 0; i < E.length; i++) {
    if (!E[i].text) continue;
    const tokens = tokenize(E[i].text);
    tokens.forEach(tk => { if (tk.word && tk.core.length >= (tk.cjk ? 1 : 2)) { const k = norm(tk.core); if (k && !seen.has(k)) seen.set(k, tk.core); } });
    // entry: the LRC entry this verse comes from, so its timing can be edited and saved later
    lines.push({ entry: E[i], t: E[i].t, end: lineEnd(E, i, dur), text: E[i].text, tokens, blanks: [], blankMap: {}, tr: trOf(E[i].text) });
  }
  S.lines = lines; S.pool = [...seen.values()];
  return lines;
}
/* A verse ends where the next LRC entry starts. An empty entry is an explicit "verse ends here" marker
   (from sync or from the verse timing editor) and is respected as is; otherwise the verse lasts at most 10s. */
function lineEnd(E, i, dur) {
  const t = E[i].t, next = E[i + 1];
  let end = next ? next.t : (dur || t + 6);
  if (!next || next.text) end = Math.min(end, t + 10);
  return Math.max(end, t + 0.6);
}
function retimeLines() {
  const E = S.entries, dur = playerReady ? player.getDuration() : 0;
  S.lines.forEach(l => { const i = E.indexOf(l.entry); if (i >= 0) { l.t = E[i].t; l.end = lineEnd(E, i, dur); } });
}

/* ================= verse timing editor ================= */
/* When the lyric is a bit off (the quiz stops before the verse is fully sung), the player fixes that verse:
   listen, nudge or tap-mark the start/end, save. The fix is written into the song's LRC. */
function verseBounds(line) {
  const E = S.entries, i = E.indexOf(line.entry), dur = playerReady ? player.getDuration() : 0;
  let p = i - 1; while (p >= 0 && !E[p].text) p--;
  let j = i + 1; while (E[j] && !E[j].text) j++;
  const after = E[j] && E[j + 1];                       // whatever follows the next verse
  return {
    minStart: p >= 0 ? E[p].t + 0.5 : 0,
    // the end may push the next verse later, but never past what comes after it
    maxEnd: after ? after.t - 0.5 : E[j] ? (dur || E[j].t + 30) - 0.3 : (dur || line.t + 30)
  };
}
function sheetAdjustVerse(idx) {
  const line = S.lines[idx]; if (!line || !line.entry) return;
  const wasWaiting = S.waiting;
  if (playerReady) player.pauseVideo();
  S.waiting = false; setRing(0);
  const b = verseBounds(line);
  const A = S.adjust = { idx, line, start: line.t, end: line.end, mode: null, b, wasWaiting };
  const clamp = () => {
    A.start = Math.max(b.minStart, Math.min(A.start, A.end - 0.5));
    A.end = Math.max(A.start + 0.5, Math.min(A.end, b.maxEnd));
  };
  const paint = () => {
    $('#adjStart').textContent = fmt(Math.max(0, A.start));
    $('#adjEnd').textContent = fmt(Math.max(0, A.end));
    $('#adjDur').textContent = (A.end - A.start).toFixed(1) + 's';
    const changed = Math.abs(A.start - line.t) > 0.01 || Math.abs(A.end - line.end) > 0.01;
    $('#sheetContent [data-a=save]').disabled = !changed;
    const lab = { preview: ['■ Parar', 'Marcar início', 'Marcar fim'], markStart: ['▶ Ouvir o verso', '● Começou agora!', 'Marcar fim'], markEnd: ['▶ Ouvir o verso', 'Marcar início', '● Terminou agora!'] }[A.mode] || ['▶ Ouvir o verso', 'Marcar início', 'Marcar fim'];
    ['play', 'mstart', 'mend'].forEach((k, n) => { const el = $(`#sheetContent [data-a=${k}]`); el.textContent = lab[n]; el.classList.toggle('live', lab[n].startsWith('●')); });
  };
  A.paint = paint;
  const step = (k, d) => () => { A.mode = null; player.pauseVideo(); A[k] += d; clamp(); paint(); };
  const play = (from, mode) => { A.mode = mode; seekLyric(from); player.playVideo(); paint(); };
  const close = save => {
    if (save) applyVerseTiming(line, A.start, A.end);
    S.adjust = null; closeSheet();
    const l = S.lines[idx];
    if (S.phase === 'karaoke') { markKarCur(); seekLyric(l.t - 0.8); player.playVideo(); return; }
    // replay the verse with its (new) timing: in Pause mode it stops again at the end, now in the right place
    S.hold = idx; S.cur = idx; seekLyric(l.t - 0.8); player.playVideo(); renderGame();
    if (save) setStatus('Tempo do verso salvo', 'info');
  };
  openSheet(`<h3>Ajustar tempo do verso</h3>
    <div class="adjline">${S.phase === 'play' ? lineHTML(line, false, false) : esc(line.text)}</div>
    <p class="caption center-text" style="margin-top:4px">Verso ${idx + 1} de ${S.lines.length}. Deixe o verso tocar inteiro e terminar logo depois da última palavra.</p>
    <div class="adjgrid">
      <span>Começa</span><div class="stepper"><button data-a="s1">−</button><b id="adjStart"></b><button data-a="s2">+</button></div>
      <span>Termina</span><div class="stepper"><button data-a="e1">−</button><b id="adjEnd"></b><button data-a="e2">+</button></div>
    </div>
    <p class="caption center-text" style="margin-top:2px">Cada toque em − / + move 0,25s · duração <b id="adjDur"></b></p>
    <button class="btn tonal wide" data-a="play"></button>
    <div class="sheetbtns" style="margin-top:8px"><button class="btn" data-a="mstart"></button><button class="btn" data-a="mend"></button></div>
    <p class="caption" style="margin-top:8px"><b>Marcar:</b> toque e o trecho começa a tocar. Toque de novo no instante em que a voz começa (ou termina).</p>
    <div class="sheetbtns"><button class="btn" data-a="cancel">Cancelar</button><button class="btn primary" data-a="save">Salvar este verso</button></div>
    <div class="grouplabel">A música toda está fora?</div>
    <div class="group"><div class="grow"><span>Sincronia geral<small>Use − se toda a letra aparece antes da voz</small></span><div class="stepper"><button data-a="offm">−</button><span id="offVal">${(S.offset >= 0 ? '+' : '') + S.offset.toFixed(1)}s</span><button data-a="offp">+</button></div></div></div>`, {
    s1: step('start', -0.25), s2: step('start', 0.25), e1: step('end', -0.25), e2: step('end', 0.25),
    play: () => { if (A.mode === 'preview') { A.mode = null; player.pauseVideo(); paint(); } else play(A.start - 0.4, 'preview'); },
    mstart: () => {
      if (A.mode === 'markStart') { A.start = lyricTime() - 0.15; A.mode = null; player.pauseVideo(); clamp(); paint(); }
      else play(Math.max(b.minStart - 0.5, A.start - 3), 'markStart');
    },
    mend: () => {
      if (A.mode === 'markEnd') { A.end = lyricTime(); A.mode = null; player.pauseVideo(); clamp(); paint(); }
      else play(A.start - 0.4, 'markEnd');
    },
    offm: () => nudge(-0.2), offp: () => nudge(0.2),
    cancel: () => close(false), save: () => close(true)
  }, () => close(false));
  paint();
}
/* runs instead of the game tick while the editor is open: stop the preview at the verse end */
function adjustTick(L) {
  const A = S.adjust;
  if (A.mode === 'preview' && L >= A.end) { A.mode = null; player.pauseVideo(); A.paint(); }
  if (A.mode === 'markEnd' && L > A.b.maxEnd) { A.mode = null; player.pauseVideo(); A.paint(); }
}
function applyVerseTiming(line, start, end) {
  const E = S.entries, e = line.entry;
  e.t = start;
  for (let k = E.indexOf(e) - 1; k >= 0 && !E[k].text; k--) if (E[k].t > start) E[k].t = start;   // earlier end marker can't pass the new start
  const i = E.indexOf(e);
  let j = i + 1; while (E[j] && !E[j].text) E.splice(j, 1);      // old end markers of this verse
  const nt = E[j];
  if (nt && end >= nt.t - 0.05) nt.t = end;                       // the verse runs into the next one: the next one starts later
  else E.splice(j, 0, { t: end, text: '' });                      // a pause before the next verse: mark where this one ends
  E.sort((a, b) => a.t - b.t);
  saveSong(); retimeLines();
  toast('Tempo do verso salvo');
}
function buildGame() {
  const lines = buildLines();
  const diff = settings.difficulty;
  lines.forEach(line => {
    if (diff === 'facil' && Math.random() > 0.6) return;
    const words = line.tokens.map((tk, i) => ({ tk, i })).filter(x => x.tk.word);
    // Japanese words are short (1–3 characters, e.g. 君 / 声 / 聞こえる); particles (は / が / を…) are in STOP
    let cand = words.filter(x => x.tk.core.length >= (x.tk.cjk ? 1 : 3) && !STOP.has(norm(x.tk.core)));
    if (!cand.length) cand = words.filter(x => x.tk.core.length >= (x.tk.cjk ? 1 : 2));
    if (!cand.length) return;
    const long = x => x.tk.core.length >= (x.tk.cjk ? 2 : 4);   // prefer meatier words
    cand = shuffle(cand).sort((a, b) => long(b) - long(a));
    const count = diff === 'dificil' && words.length >= 5 ? 2 : 1;
    const pick = [];
    for (const c of cand) { if (pick.length >= count) break; if (!pick.some(p => Math.abs(p.i - c.i) < 3)) pick.push(c); }
    pick.sort((a, b) => a.i - b.i).forEach(p => {
      const b = { ti: p.i, answer: p.tk.core, solved: false, missed: false, attempts: 0, hint: 0, options: null, removed: new Set() };
      line.blanks.push(b); line.blankMap[p.i] = b;
    });
  });
}
const activeBlank = line => line && line.blanks.find(b => !b.solved);
const hasUnsolved = line => !!activeBlank(line);

function applyMode() {
  $('#pad').classList.toggle('hidden', settings.mode !== 'choice');
  $('#answerForm').classList.toggle('hidden', settings.mode !== 'type');
}
async function startGame() {
  if (!playerReady) { toast('O vídeo ainda está carregando…'); return; }
  buildGame();
  Object.assign(S, { phase: 'play', cur: -1, maxCur: -1, backAt: 0, backTarget: null, hold: null, waiting: false, finished: false, score: 0, ok: 0, miss: 0, streak: 0, bestStreak: 0 });
  S.total = S.lines.reduce((n, l) => n + l.blanks.length, 0);   // gaps in this game: the clef is full only if all are right
  S.shownTier = null;                                               // the clef colour starts gold again
  $('#clefTag').className = 'cleftag';
  showPane('pGame'); document.body.classList.add('playing'); closeSheet();
  applyMode();
  $('#gSpeed').innerHTML = `<b>${settings.speed}x</b><span>Velocidade</span>`;
  if (settings.translate) prefetchSongTranslations().then(() => { if (S.lines[0] && !S.lines[0].tr) translateLine(S.lines[0]); });
  setStatus('Ouça e complete', 'info');
  player.seekTo(0, true); S.seekGuard = Date.now() + 4000;   // until the player is really back at 0:00, its clock still shows the old spot
  player.setPlaybackRate(settings.speed); player.playVideo();
  renderGame();
  window.scrollTo(0, 0);
  if (settings.mode === 'type' && !isTouch) $('#answer').focus();
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { }
}
function endPlay() {
  document.body.classList.remove('playing');
  S.adjust = null;
  $('#skipIntro').classList.add('hidden');
  try { wakeLock && wakeLock.release(); } catch { } wakeLock = null;
}
function quitGame() {
  if (playerReady) player.pauseVideo();
  endPlay();
  S.phase = 'ready'; showPane('pReady'); renderReady();
}
/* Pause menu (Sair, in the bottom controls): continue, restart, settings, or end and see the partial result (no song bonus).
   It also opens by itself when the player leaves the app in the middle of a song. */
function pauseMenu() {
  if (!inSession() || !$('#sheet').classList.contains('hidden')) return;
  const wasPlaying = playerReady && player.getPlayerState() === YT.PlayerState.PLAYING;
  if (playerReady) player.pauseVideo();
  const kar = S.phase === 'karaoke';
  const resume = () => { if (wasPlaying && !S.waiting && inSession()) player.playVideo(); };
  openSheet(`<h3>Pausado</h3>
    <p class="muted" style="text-align:center;margin:-6px 0 12px">${[S.v.title, kar ? '' : `${S.ok} de ${S.total || 0} palavras`].filter(Boolean).map(esc).join(' · ')}</p>
    <div class="group">
      <button class="grow pcont" data-a="cont">${icon('play')}<span>Continuar</span></button>
      <button class="grow" data-a="again">${icon('replay')}<span>Recomeçar ${kar ? 'o karaokê' : 'a música'}</span></button>
      <button class="grow" data-a="set">${icon('gear')}<span>Configurações</span></button>
      <button class="grow danger" data-a="end">${icon('close')}<span>${kar ? 'Encerrar o karaokê' : 'Encerrar e ver resultado'}${kar ? '' : `<small>As palavras certas já contam. O bônus de +${SONG_BONUS} é só para quem termina a música.</small>`}</span></button>
    </div>`, {
    cont: () => { closeSheet(); resume(); },
    again: () => { closeSheet(); if (kar) startKaraoke(); else startGame(); },
    set: () => { closeSheet(); sheetSettings(); },
    end: () => { closeSheet(); if (kar) quitGame(); else showResults(false); }
  }, resume);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && inSession()) pauseMenu(); });
/* Skip the clip intro / long instrumental: jump to just before the next sung line. */
function nextLineGap(L) {
  const next = S.lines[S.cur + 1], cur = S.lines[S.cur];
  if (!next || S.waiting || (cur && L < cur.end)) return null;   // never cut a verse that is still being sung
  const gap = next.t - L;
  return gap > 5 ? { next, gap } : null;
}
function updateSkipIntro(L) {
  const g = nextLineGap(L), b = $('#skipIntro');
  b.classList.toggle('hidden', !g);
  if (g) {
    const txt = `${S.cur < 0 ? 'Pular para a letra' : 'Pular instrumental'} · ${Math.ceil(g.gap)}s`;
    if (b.dataset.txt !== txt) { b.dataset.txt = txt; b.innerHTML = icon('skip') + `<span>${txt}</span>`; }
  }
}
function skipToLyrics() {
  if (!playerReady || !inSession()) return;
  const g = nextLineGap(lyricTime()); if (!g) return;
  seekLyric(g.next.t - 1.5); player.playVideo();
  $('#skipIntro').classList.add('hidden');
}
const lyricTime = () => player.getCurrentTime() + S.offset;
const seekLyric = t => player.seekTo(Math.max(0, t - S.offset), true);
// feedback text goes to a screen-reader-only live region; on screen, colours, shakes and the ring already show it
function setStatus(msg) { $('#status').textContent = msg; }
function flash(cls) { const el = $('#lCur'); el.classList.remove('flash-ok', 'flash-bad'); void el.offsetWidth; el.classList.add(cls); }
function setRing(frac) { $$('.replayBtn .ring circle').forEach(c => c.style.strokeDashoffset = 226 * (1 - Math.max(0, Math.min(1, frac)))); }

function currentIdx(L) {
  let idx = -1;
  for (let i = 0; i < S.lines.length; i++) { if (S.lines[i].t <= L) idx = i; else break; }
  if (S.hold != null) {          // pre-roll before a replayed line: keep showing it
    const h = S.lines[S.hold];
    if (L < h.t - 2 || L > h.end) S.hold = null; else if (L < h.t) idx = S.hold; else S.hold = null;
  }
  return idx;
}
function enterLine(idx) {
  if (S.backTarget != null && idx >= S.maxCur && Date.now() - S.backAt > 300) { S.backTarget = null; setStatus('', ''); } // caught up again
  S.cur = idx;
  if (idx > S.maxCur && idx >= 0) stat('lines');
  S.maxCur = Math.max(S.maxCur, idx);
  // the translation is shown under the verse being sung, so fetch this one and prefetch the next
  if (S.lines[idx]) translateLine(S.lines[idx]);
  if (S.lines[idx + 1]) translateLine(S.lines[idx + 1]);
  renderGame();
}
/* individual counters: 1 point per correct word, nothing else */
function hitBlank(b) {
  b.solved = true; S.ok++; S.score++; S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak); stat('words');
  const hc = $('#hudClef'); if (hc) { hc.classList.remove('pop'); void hc.offsetWidth; hc.classList.add('pop'); }
}
function missBlank(b, soft = false) {
  if (b.solved) return;
  b.solved = b.missed = true; if (soft) b.soft = true;
  S.miss++; S.streak = 0; stat('misses');
}
function checkFinish(idx, L) {
  const last = S.lines[S.lines.length - 1];
  if (!S.finished && last && idx === S.lines.length - 1 && !hasUnsolved(last) && L > last.end + 3) finish();
}
/* Flow mode: the music never stops. Unanswered gaps are revealed quietly when the line ends. */
function tickFlow(L) {
  const idx = currentIdx(L);
  if (idx > S.cur) {
    for (let i = Math.max(0, S.cur); i < idx; i++) {
      S.lines[i].blanks.forEach(b => missBlank(b, true));
    }
  }
  if (idx !== S.cur) enterLine(idx);
  const line = S.lines[S.cur];
  setRing(line && hasUnsolved(line) ? 1 - (L - line.t) / Math.max(0.5, line.end - line.t) : 0);
  const last = S.lines[S.lines.length - 1];
  if (last && S.cur === S.lines.length - 1 && L > last.end && hasUnsolved(last)) { last.blanks.forEach(b => missBlank(b, true)); renderGame(); }
  checkFinish(idx, L);
}
let lastTick = Date.now();
function tick() {
  const now = Date.now(), dt = now - lastTick; lastTick = now;
  if (!inSession() || !playerReady) return;
  if (S.seekGuard) {   // just (re)started: wait for the jump back to 0:00, or the old position would skip the first verses
    if (player.getCurrentTime() < 3 || now > S.seekGuard) S.seekGuard = 0; else return;
  }
  if (S.adjust) return adjustTick(lyricTime());
  if (dt < 1000 && player.getPlayerState() === YT.PlayerState.PLAYING) { S.msAcc = (S.msAcc || 0) + dt; if (S.msAcc > 10000) { stat('ms', S.msAcc); S.msAcc = 0; } }
  const st = player.getPlayerState();
  const L = lyricTime();
  updateSkipIntro(L);
  if (S.phase === 'karaoke') return tickKaraoke(L);
  const adjBtn = $('#lCur .tradj'); if (adjBtn) adjBtn.classList.toggle('hot', !!S.waiting);   // paused for an answer: when a cut verse gets noticed
  if (settings.pace === 'flow') return tickFlow(L);
  const cur = S.lines[S.cur];
  if (cur && hasUnsolved(cur) && st === YT.PlayerState.PLAYING && L >= cur.end - 0.15 && L < cur.end + 1.5) { pauseForAnswer(); return; }
  if (S.waiting) {
    if (st === YT.PlayerState.PLAYING && cur && L < cur.end - 0.4) { S.waiting = false; setRing(0); }
    else {
      const w = settings.autoReplay * 1000;
      if (w && cur) {
        const el = Date.now() - S.lastActivity;
        setRing(el / w);
        if (el >= w) { setStatus('Ouvindo de novo…', 'info'); replayLine(); }
      }
      return;
    }
  }
  const idx = currentIdx(L);
  if (idx !== S.cur) enterLine(idx);
  checkFinish(idx, L);
}
setInterval(tick, 50);

function pauseForAnswer() {
  player.pauseVideo();
  S.waiting = true; S.lastActivity = Date.now();
  const b = activeBlank(S.lines[S.cur]);
  setStatus(b && b.attempts ? `Tente de novo · ${b.attempts}/3` : 'Qual é a palavra?', 'info');
  if (settings.mode === 'type') $('#answer').focus();
}
function replayLine() {
  setRing(0);
  const line = S.lines[S.cur]; if (!line) { seekLyric(0); player.playVideo(); return; }
  S.waiting = false; S.hold = S.cur;
  seekLyric(line.t - 0.8); player.playVideo();
}
/* Back button: jump to the previous verse; quick repeated taps keep going back. The music continues from there. */
function goBackVerse() {
  if (!playerReady || S.phase !== 'play' || !S.lines.length) return;
  const now = Date.now();
  const from = (now - S.backAt < 2500 && S.backTarget != null) ? S.backTarget : Math.max(0, S.cur);
  const target = Math.max(0, from - 1);
  S.backAt = now; S.backTarget = target;
  S.waiting = false; setRing(0);
  S.hold = target;
  seekLyric(S.lines[target].t - 0.3);
  player.playVideo();
  enterLine(target);
  setStatus(`Verso ${target + 1} de ${S.lines.length}`, 'info');
}
function resume() { S.waiting = false; setRing(0); player.playVideo(); }

/* Answer feedback: the tapped option turns green or shakes red (and the right one lights up when revealed),
   the verse shakes, the typing box shakes, the phone vibrates. The pad is held still for a moment so the
   player can see it before the next options appear. */
let padFreezeUntil = 0, padFreezeT = null;
function answerFeedback(value, ok, reveal = null) {
  if (ok) { flash('flash-ok'); beep(true); }
  else {
    flash('flash-bad'); beep(false);
    try { navigator.vibrate && navigator.vibrate(70); } catch { }
    const a = $('#answer'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake');
  }
  if (settings.mode !== 'choice') return;
  const ms = ok ? 450 : 950;
  padFreezeUntil = Date.now() + ms;
  $$('#pad .opt').forEach(btn => {
    btn.classList.remove('pick-ok', 'pick-bad', 'pick-right'); void btn.offsetWidth;
    const t = norm(btn.textContent);
    if (t === norm(value)) btn.classList.add(ok ? 'pick-ok' : 'pick-bad');
    else if (reveal && t === norm(reveal)) btn.classList.add('pick-right');
  });
  clearTimeout(padFreezeT); padFreezeT = setTimeout(renderGame, ms + 20);
}
function submitAnswer(value) {
  const line = S.lines[S.cur]; const b = activeBlank(line);
  if (!b) return;
  const v = judge(value, b.answer);
  if (v === 'empty') return;
  if (settings.pace === 'flow') return submitFlow(line, b, v, value);
  if (v === 'exact' || v === 'close') {
    hitBlank(b);
    setStatus(v === 'close' ? `Quase! Era “${b.answer}” · +1` : `Isso! +1`, 'good');
    answerFeedback(value, true);
    $('#answer').value = '';
    if (!hasUnsolved(line)) { translateLine(line); if (S.waiting) resume(); }
  } else {
    b.attempts++; S.streak = 0;
    answerFeedback(value, false, b.attempts >= 3 ? b.answer : null);
    if (settings.mode === 'choice') b.removed.add(norm(value));
    if (b.attempts >= 3) {
      missBlank(b);
      setStatus(`A palavra era “${b.answer}”. Ouça de novo`, 'bad');
      $('#answer').value = '';
      if (!hasUnsolved(line)) translateLine(line);
      replayLine();
    } else if (S.waiting) {
      setStatus(`Não é “${value}” · voltando… ${b.attempts}/3`, 'bad');
      $('#answer').select();
      setTimeout(() => { if (S.phase === 'play') replayLine(); }, 650);
    } else {
      setStatus(`Não é “${value}” · ${b.attempts}/3`, 'bad');
      $('#answer').select();
    }
  }
  renderGame();
}
/* Flow: no rewinds. Right = +1. Wrong = a quick red shake, then the word is revealed and the music goes on. */
function submitFlow(line, b, v, value) {
  if (v === 'exact' || v === 'close') {
    hitBlank(b);
    setStatus(S.streak >= 3 ? `+1 · ${S.streak} seguidas` : '+1', 'good');
    answerFeedback(value, true);
    $('#answer').value = '';
  } else if (settings.mode === 'choice') {
    missBlank(b, true);
    setStatus(`✗ Era “${b.answer}”`, 'bad');
    answerFeedback(value, false, b.answer);
  } else {
    b.attempts++;            // typing: let the player try again until the line ends
    setStatus(`✗ Não é “${value}”`, 'bad');
    answerFeedback(value, false);
    $('#answer').value = '';
  }
  renderGame();
}
function giveHint() {
  const b = activeBlank(S.lines[S.cur]); if (!b) return;
  if (settings.mode === 'choice') {
    const wrong = (b.options || []).filter(o => norm(o) !== norm(b.answer) && !b.removed.has(norm(o)));
    if (wrong.length > 1) { b.removed.add(norm(wrong[0])); b.hint++; }
  } else if (b.hint < b.answer.length - 1) b.hint++;
  renderGame();
}
function skipBlank() {
  const line = S.lines[S.cur]; if (!line) return;
  line.blanks.forEach(b => missBlank(b));
  setStatus('Pulado', '');
  translateLine(line); renderGame();
  if (S.waiting) resume();
}
function makeOptions(b, line) {
  const ans = norm(b.answer);
  const inLine = new Set(line ? line.tokens.filter(t => t.word).map(t => norm(t.core)) : []);
  let others = S.pool.filter(w => norm(w) !== ans && !inLine.has(norm(w)));
  if (others.length < 3) others = S.pool.filter(w => norm(w) !== ans);
  const close = shuffle(others.slice()).sort((x, y) => Math.abs(x.length - b.answer.length) - Math.abs(y.length - b.answer.length)).slice(0, 10);
  const opts = shuffle(close).slice(0, 3); opts.push(b.answer);
  return shuffle(opts);
}
function lineHTML(line, isCur, withTr) {
  if (!line) return '';
  const act = isCur ? activeBlank(line) : null;
  let h = line.tokens.map((tk, i) => {
    const b = line.blankMap[i];
    if (!b) return esc(tk.raw);
    let inner;
    if (b.solved) inner = `<span class="${b.soft ? 'reveal' : b.missed ? 'miss' : 'ok'}">${esc(b.answer)}</span>`;
    else { const shown = b.answer.slice(0, b.hint); inner = `<span class="gap${b === act ? ' active' : ''}">${esc(shown)}${'_'.repeat(b.answer.length - shown.length)}</span>`; }
    return esc(tk.pre) + inner + esc(tk.post);
  }).join('');
  const idx = S.lines.indexOf(line);
  // current verse: a clock icon next to ✎ / ✨ adjusts this verse's timing (cut-off verses)
  const adj = isCur && S.phase === 'play' ? `<button class="tradj${S.waiting ? ' hot' : ''}" data-adj="${idx}" title="Ajustar o tempo deste verso" aria-label="Ajustar o tempo deste verso">${icon('sync')}</button>` : '';
  const btns = inner => inner ? `<span class="trbtns">${inner}</span>` : '';
  if (withTr && settings.translate && !noTr()) {
    h += `<div class="tr${isCur ? ' trcur' : ''}">${line.tr
      ? esc(line.tr) + btns(trFixBtn(`data-trfix="${idx}"`) + trAiBtn(`data-trai="${idx}"`) + adj)
      : (isCur && !line.trFail ? '<span class="trwait">traduzindo…</span>' : '') + btns(adj)}</div>`;
  } else if (adj) h += `<div class="tr trcur">${btns(adj)}</div>`;
  return h;
}
const DIRS = ['up', 'left', 'right', 'down'];
function renderGame() {
  if (S.phase !== 'play') return;
  const i = S.cur, L = S.lines;
  const prev = L[i - 1];
  // previous-verse card: the player can fold it into a small pill (choice remembered, no Settings needed)
  const showPrev = settings.showPrev !== false;
  $('#lPrev').innerHTML = !prev ? '' : showPrev
    ? `<button class="prevfold" data-prevtog title="Esconder verso anterior" aria-label="Esconder verso anterior">${icon('chev')}</button>`
      + lineHTML(prev, false, true) + bmBtn(!!findPhrase(S.videoId, prev.text), `data-bm="${i - 1}"`)
    : `<button class="prevpill" data-prevtog aria-label="Mostrar verso anterior">${icon('chev')}<span>Verso anterior</span></button>`;
  $('#lPrev').classList.toggle('empty', !prev);
  $('#lPrev').classList.toggle('folded', !!prev && !showPrev);
  // a verse revisited with the back button shows its answers + translation (nothing left to answer)
  const revisit = i >= 0 && i < S.maxCur && !hasUnsolved(L[i]);
  $('#lCur').innerHTML = i < 0 ? '<span class="muted">Prepare-se…</span>'
    : lineHTML(L[i], true, true) + (revisit ? ' ' + bmBtn(!!findPhrase(S.videoId, L[i].text), `data-bm="${i}" style="position:static;transform:none;display:inline-grid;vertical-align:middle"`) : '');
  $('#gBack').disabled = S.cur <= 0 && S.backTarget == null;
  $('#gSkip').classList.toggle('hidden', settings.pace === 'flow');
  $('#hudOk').textContent = S.ok; $('#hudTotal').textContent = S.total || 0; $('#hudStreak').textContent = S.streak;
  { const c = clefCounts(), fill = $('#clefFill');
    fill.style.transform = `translateY(${clefY(c.t ? c.f / c.t : 0)}px)`;
    fill.setAttribute('class', 'cf t-' + c.tier);
    if (S.shownTier && S.shownTier !== c.tier) {   // the medal dropped: a short shake and a word about it
      const hc = $('#hudClef'); hc.classList.remove('drop'); void hc.offsetWidth; hc.classList.add('drop');
      const tag = $('#clefTag');   // a small word beside the clef, not a pop-up
      tag.className = 'cleftag show t-' + c.tier;
      tag.textContent = c.tier === 'silver' ? 'prata · 1º erro' : `bronze · ${BRONZE_AT} erros`;
      clearTimeout(S.tagTimer); S.tagTimer = setTimeout(() => tag.classList.remove('show'), 3200);
    }
    S.shownTier = c.tier; }
  $('#progress').style.width = (L.length ? Math.max(0, (i + 1) / L.length * 100) : 0) + '%';
  const b = activeBlank(L[i]);
  $('#gHint').disabled = $('#gSkip').disabled = !b;
  if (settings.mode === 'choice' && Date.now() >= padFreezeUntil) {   // while frozen, keep showing the answer feedback
    if (b && !b.options) b.options = makeOptions(b, L[i]);
    $$('#pad .opt').forEach((btn, k) => {
      const o = b && b.options[k];
      const gone = o && b.removed.has(norm(o));
      btn.textContent = o || '';
      btn.className = `opt ${DIRS[k]}${o && o.length > 9 ? ' long' : ''}${gone ? ' wrong' : ''}`;
      btn.disabled = !o || gone;
    });
  }
}
/* Automatic translation: MyMemory first; when it fails or its free daily quota runs out (HTTP 429 /
   "MYMEMORY WARNING"), fall back to the alternative translator so no verse is left blank.
   The quota state is remembered for a few hours so we don't hit the exhausted service for every verse. */
let mmOffUntil = store.get('lg:mmOff', 0);
async function fetchTr(text) {
  if (noTr()) return null;
  const key = trKey(text);
  if (lib.trOverride[key]) return lib.trOverride[key];
  if (trCache[key]) return trCache[key];
  const keep = tx => { trCache[key] = tx; store.set('lg:tr', trCache); return tx; };
  if (Date.now() > mmOffUntil) {
    try {
      const r = await fetchT('https://api.mymemory.translated.net/get?' + new URLSearchParams({ q: text, langpair: settings.lang + '|' + TR_TO.find(x => x[0] === trTo())[3] }));
      const j = await r.json();
      const tx = j && j.responseData && j.responseData.translatedText;
      if (r.status === 429 || /MYMEMORY WARNING/i.test(tx || '')) { mmOffUntil = Date.now() + 6 * 3600e3; store.set('lg:mmOff', mmOffUntil); }
      else if (tx && !/INVALID/i.test(tx)) return keep(decode(tx));
    } catch { }
  }
  if (Date.now() > gOffUntil) {
    try { const g = await fetchGoogle(text, settings.lang); if (g) return keep(g); }
    catch { gOffUntil = Date.now() + 2 * 60e3; }   // blocked (too many requests): give it a break
  }
  return null;
}
/* Free translators block bursts of requests. Instead of one request per verse, translate the whole song
   in one or two requests (verses joined by line breaks, ~1500 characters each) and keep the result in the cache. */
let gOffUntil = 0;
async function fetchGoogleBatch(texts, lang) {
  const r = await fetchT('https://translate.googleapis.com/translate_a/single?' + new URLSearchParams({ client: 'gtx', sl: lang, tl: trTo(), dt: 't', q: texts.join('\n') }), 10000);
  if (!r.ok) throw new Error('http ' + r.status);
  const j = await r.json();
  const out = ((j && j[0]) || []).map(x => x[0]).join('').split('\n').map(s => s.trim());
  return out.length === texts.length ? out : null;   // lines didn't line up: leave them to the per-verse path
}
async function prefetchSongTranslations() {
  if (noTr() || !S.entries.length || Date.now() < gOffUntil) return;
  const lang = settings.lang;
  const todo = [...new Set(S.entries.filter(e => e.text).map(e => e.text))].filter(t => !trOf(t, lang));
  const chunks = []; let cur = [], len = 0;
  for (const t of todo) { if (cur.length && len + t.length > 1500) { chunks.push(cur); cur = []; len = 0; } cur.push(t); len += t.length + 1; }
  if (cur.length) chunks.push(cur);
  for (const c of chunks) {
    try {
      const out = await fetchGoogleBatch(c, lang);
      if (out) { c.forEach((t, i) => { if (out[i]) trCache[trKey(t, lang)] = out[i]; }); store.set('lg:tr', trCache); }
    } catch { gOffUntil = Date.now() + 2 * 60e3; break; }
    await wait(400);
  }
  // hand the cached translations to the verses on screen
  S.lines.forEach((l, i) => {
    if (l.tr) return;
    const t = trOf(l.text, lang); if (!t) return;
    l.tr = t; l.trFail = 0;
    if (S.phase === 'karaoke') paintKarLine(i);
  });
  if (S.phase === 'play') renderGame();
}
async function translateLine(line, force = false) {
  if ((!settings.translate && !force) || line.tr || line.trBusy) return;
  if (line.trFail && Date.now() - line.trFail < 45e3) return;   // failed recently: try again later, not never
  line.trBusy = true;
  const tr = await fetchTr(line.text);
  line.trBusy = false;
  if (tr) { line.tr = tr; line.trFail = 0; } else line.trFail = Date.now();
  if (S.phase === 'karaoke') paintKarLine(S.lines.indexOf(line)); else renderGame();
}

/* ================= better translation ================= */
/* The automatic translation (MyMemory) is often literal. Next to every translation a ✎ button opens a panel to
   compare it with Google Translate or write your own; the choice is saved for that verse (and every repeat of it). */
const trFixBtn = attrs => `<button class="trfix" ${attrs} title="Melhorar tradução" aria-label="Melhorar tradução">${icon('edit')}</button>`;
const gCache = new Map();
async function fetchGoogle(text, lang) {
  const k = lang + '|' + text;
  if (gCache.has(k)) return gCache.get(k);
  // the public endpoint of Google Translate's web widget: no key, answers browser requests (unofficial, may change)
  const r = await fetchT('https://translate.googleapis.com/translate_a/single?' + new URLSearchParams({ client: 'gtx', sl: lang, tl: trTo(), dt: 't', q: text }), 8000);
  const j = await r.json();
  const tx = ((j && j[0]) || []).map(x => x[0]).join('').trim() || null;
  if (tx) gCache.set(k, tx);
  return tx;
}
function setTranslation(text, lang, tr, mine) {
  const key = trKey(text, lang);
  if (mine) lib.trOverride[key] = tr; else delete lib.trOverride[key];
  delete lib.aiNotes[key];   // a new choice replaces any AI translation/note (the AI flow sets its note right after)
  if (lang === settings.lang) S.lines.forEach(l => { if (l.text === text) { l.tr = tr; l.trFail = false; } });
  lib.phrases.forEach(p => { if (p.text === text && (p.lang || 'en') === lang) p.tr = tr; });
  saveLib();
}
/* ================= AI (Claude) ================= */
/* Optional. The user pastes their own Anthropic API key in Settings; it stays in this device's localStorage
   (never in the code, the repo or the library backup) and requests go straight from the browser to Anthropic.
   Official TypeScript SDK, loaded from the CDN on first use (pinned version). */
const SDK_URL = 'https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.8.0/+esm';
const AI_MODELS = [['claude-haiku-5-5', 'Rápido'], ['claude-sonnet-5-5', 'Detalhado']];
let AnthropicSDK = null, aiClient = null, aiClientKey = '';
lib.aiNotes = lib.aiNotes || {};   // verse key -> short note about slang/idioms from the AI translation
async function getAI() {
  if (!settings.claudeKey) { const e = new Error('Sem chave'); e.code = 'nokey'; throw e; }
  if (!AnthropicSDK) { const mod = await import(SDK_URL); AnthropicSDK = mod.default || mod.Anthropic; }
  if (!aiClient || aiClientKey !== settings.claudeKey) {
    aiClient = new AnthropicSDK({ apiKey: settings.claudeKey, dangerouslyAllowBrowser: true });
    aiClientKey = settings.claudeKey;
  }
  return aiClient;
}
function aiErrorText(e) {
  const A = AnthropicSDK;
  if (e && e.code === 'nokey') return 'Ative a tradução inteligente em Configurações.';
  if (e && e.code === 'refusal') return 'Não foi possível gerar uma resposta para este trecho.';
  if (A) {   // most specific first; APIConnectionError is a subclass of APIError in the TS SDK
    if (e instanceof A.AuthenticationError) return 'Chave de acesso inválida. Confira em Configurações.';
    if (e instanceof A.PermissionDeniedError) return 'Esta chave não tem acesso a este recurso.';
    if (e instanceof A.NotFoundError) return 'Modo indisponível para esta chave. Troque o modo em Configurações.';
    if (e instanceof A.RateLimitError) return 'Limite de uso atingido. Tente de novo daqui a pouco.';
    if (e instanceof A.APIConnectionError) return 'Sem conexão. Verifique a internet.';
    if (e instanceof A.APIError) return 'Não foi possível concluir agora. Tente de novo em instantes.';
  }
  return 'Não foi possível concluir agora. Tente de novo em instantes.';
}
const LANG_NAME = { en: 'inglês', es: 'espanhol', fr: 'francês', it: 'italiano', de: 'alemão', pt: 'português', ja: 'japonês', ko: 'coreano' };
const songContext = () => {
  const lines = S.entries.filter(e => e.text).map(e => e.text);
  return `Música: "${(S.v && S.v.title) || ''}"${S.v && S.v.author ? ' — ' + S.v.author : ''}\nLetra completa (para contexto):\n${lines.join('\n')}`;
};
const textOf = msg => msg.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();

/* The note teaches the language, it doesn't justify the translation. It used to be optional ("only if there is
   something to explain"), so when the translation already sounded natural ("não me coloque de lado") the model left
   out the idiom behind it ("put on the back burner"). Now every non-literal expression is listed as a term, even when
   the translation is good, and the terms come back as a list so the model checks each verse. */
const AI_TERMS_RULES = `A explicação serve para ENSINAR o idioma, não para justificar a tradução. Em "terms", liste cada trecho do verso que um brasileiro de nível intermediário não entenderia traduzindo palavra por palavra:
- expressões idiomáticas e metáforas fixas (ex.: put something on the back burner, break the ice, a piece of cake);
- phrasal verbs com sentido próprio (ex.: bring yourself down, give up, let someone down, figure out);
- gírias, contrações e formas da fala (ex.: gonna, wanna, ain't, y'all);
- referências culturais, nomes, lugares, trocadilhos e duplo sentido.
Liste o termo MESMO QUANDO a tradução já estiver natural e correta: é exatamente nesse caso que o aluno não percebe que havia uma expressão ali. Um verso pode ter vários termos.
Não liste palavras comuns de sentido literal (love, night, heart, run) nem tempos verbais simples.
Para cada termo: "expr" é o trecho como aparece no verso, na forma base quando ajudar (ex.: put (someone) on the back burner); "meaning" explica em poucas palavras o sentido em português e, quando a imagem literal ajudar a memorizar, acrescenta "(literalmente: ...)".
Se o verso não tiver nada assim, devolva "terms" vazio.

Exemplos (versos inventados):
Verso: Don't leave my heart on the back burner
tr: Não deixe meu coração em segundo plano
terms: [{"expr": "leave/put (something) on the back burner", "meaning": "deixar em segundo plano, adiar (literalmente: na boca de trás do fogão, onde fica a panela que pode esperar)"}]

Verso: You're gonna let yourself down again
tr: Você vai se decepcionar de novo
terms: [{"expr": "gonna", "meaning": "forma falada de going to (vai)"}, {"expr": "let (someone) down", "meaning": "decepcionar alguém; com yourself, decepcionar a si mesmo"}]

Verso: The night is cold and I am alone
tr: A noite está fria e eu estou sozinho
terms: []`;
const AI_TERMS_SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    properties: { expr: { type: 'string' }, meaning: { type: 'string' } },
    required: ['expr', 'meaning'],
    additionalProperties: false
  }
};
/* note -> "Entenda:" block; one expression per line (older notes are a single sentence and stay inline) */
const noteHTML = note => {
  const items = String(note || '').split('\n').map(x => x.trim()).filter(Boolean);
  if (!items.length) return '';
  return items.length === 1 ? `<b>Entenda:</b> ${esc(items[0])}` : `<b>Entenda:</b><ul class="terms">${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
};
/* terms -> the note string saved per verse (one expression per line) */
const termsNote = terms => (terms || []).filter(t => t && t.expr && t.meaning)
  .map(t => `“${t.expr.trim().replace(/^["“]|["”]$/g, '')}” = ${t.meaning.trim()}`).join('\n');

const AI_TR_SYSTEM = `Você ajuda brasileiros a aprender idiomas com músicas. Traduza para o português do Brasil o verso pedido, de forma natural e fiel ao sentido na música (não palavra por palavra): gírias, expressões idiomáticas, duplo sentido e referências culturais devem virar o equivalente que um brasileiro entenderia. Devolva a tradução do verso em uma linha (tr) e os termos (terms).

${AI_TERMS_RULES}`;
const AI_TR_SCHEMA = {
  type: 'object',
  properties: { tr: { type: 'string' }, terms: AI_TERMS_SCHEMA },
  required: ['tr', 'terms'],
  additionalProperties: false
};
async function aiTranslateVerse(text) {
  const ai = await getAI();
  const msg = await ai.messages.create({
    model: settings.aiModel,
    max_tokens: 2048,
    // medium: spotting idioms that a natural translation hides needs a moment of judgment
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: AI_TR_SCHEMA } },
    system: forTarget(AI_TR_SYSTEM),
    messages: [{ role: 'user', content: `${S.entries.length ? songContext() + '\n\n' : ''}Verso para traduzir:\n${text}` }]
  });
  if (msg.stop_reason === 'refusal') { const e = new Error('refusal'); e.code = 'refusal'; throw e; }
  const data = JSON.parse(textOf(msg));
  return { tr: String(data.tr || '').trim().replace(/^["“]|["”]$/g, ''), note: termsNote(data.terms) };
}

/* ✨ button next to every translation: translate this verse with Claude, save it, show the note */
const trAiBtn = attrs => `<button class="trai" ${attrs} title="Tradução inteligente" aria-label="Tradução inteligente">${icon('spark')}</button>`;
function sheetNoKey(after) {
  openSheet(`<h3>${icon('spark', 'h3i')}Tradução inteligente</h3>
    <p class="caption center-text" style="margin-top:0">A tradução inteligente usa a Claude. Cole sua chave de acesso para ativar; ela fica guardada só neste aparelho.</p>
    <input id="aiKeyQuick" type="password" placeholder="sk-ant-…" autocapitalize="off" autocorrect="off" spellcheck="false">
    <button class="btn primary wide" data-a="save">Salvar e continuar</button>
    <button class="btn wide" data-a="cancel">Agora não</button>`, {
    save: () => { const k = $('#aiKeyQuick').value.trim(); if (!k) { $('#aiKeyQuick').focus(); return; } settings.claudeKey = k; saveSettings(); closeSheet(); if (after) after(); },
    cancel: closeSheet
  });
  setTimeout(() => $('#aiKeyQuick') && $('#aiKeyQuick').focus(), 100);
}
/* lib.aiNotes[key] exists (possibly '') when the verse's current translation came from the AI */
const hasAiTr = (text, lang) => { const k = trKey(text, lang); return (k in lib.aiNotes) && !!lib.trOverride[k]; };
function sheetAiTr(text, lang, after) {
  const key = trKey(text, lang);
  const cached = hasAiTr(text, lang);
  if (!cached && !settings.claudeKey) return sheetNoKey(() => sheetAiTr(text, lang, after));
  let before = null;
  const wasPlaying = inSession() && playerReady && player.getPlayerState() === YT.PlayerState.PLAYING;
  if (wasPlaying) player.pauseVideo();
  const finish = () => { closeSheet(); if (wasPlaying) player.playVideo(); if (after) after(); };
  openSheet(`<h3>${icon('spark', 'h3i')}Tradução inteligente</h3>
    <div class="adjline">${esc(text)}</div>
    <div id="aiTrBox" class="aibox"></div>
    <div class="sheetbtns"><button class="btn" data-a="again" id="aiAgain">Traduzir de novo</button><button class="btn hidden" data-a="undo" id="aiUndo">Desfazer</button><button class="btn primary" data-a="ok">OK</button></div>`, {
    ok: finish,
    again: () => run(),
    undo: () => {
      if (before) setTranslation(text, lang, before, true); else setTranslation(text, lang, trCache[key] || null, false);
      saveLib(); toast('Tradução anterior de volta'); finish();
    }
  }, () => { if (wasPlaying) player.playVideo(); if (after) after(); });
  const show = (tr, note, label) => {
    const box = $('#aiTrBox'); if (!box) return;
    box.innerHTML = `<div class="aitr">${esc(tr)}</div>${note ? `<div class="ainote">${noteHTML(note)}</div>` : ''}<small class="aisaved">${label}</small>`;
  };
  const run = () => {
    const box = $('#aiTrBox'); if (!box) return;
    if (!settings.claudeKey) { box.innerHTML = `<div class="ainote err">${esc(aiErrorText({ code: 'nokey' }))}</div>`; return; }
    before = lib.trOverride[key] || null;
    box.innerHTML = '<span class="trwait">Traduzindo o verso…</span>';
    $('#aiAgain').disabled = true; $('#aiUndo').classList.add('hidden');
    aiTranslateVerse(text).then(({ tr, note }) => {
      setTranslation(text, lang, tr, true);
      lib.aiNotes[key] = note || '';
      saveLib();
      show(tr, note, 'Salva para este verso');
      $('#aiUndo').classList.remove('hidden');
      $('#aiAgain').disabled = false;
    }).catch(e => {
      const b = $('#aiTrBox'); if (b) b.innerHTML = `<div class="ainote err">${esc(aiErrorText(e))}</div>`;
      const a = $('#aiAgain'); if (a) a.disabled = false;
    });
  };
  if (cached) show(lib.trOverride[key], lib.aiNotes[key], 'Tradução inteligente salva para este verso'); else run();
}

/* "✨ Traduzir a música toda": one request translates every distinct verse (with notes) and applies it to all lines */
// translations go to the song's target language; the explanations (notes) stay in Brazilian Portuguese
const forTarget = sys => {
  const to = TR_TO.find(x => x[0] === trTo());
  if (to[0] === 'pt') return sys;
  const name = { en: 'inglês', es: 'espanhol', fr: 'francês', it: 'italiano', de: 'alemão', ja: 'japonês', ko: 'coreano' }[to[0]];
  return sys.replace(/Traduza para o português do Brasil/g, 'Traduza para o ' + name) +
    `\n\nIMPORTANTE: o campo tr (tradução) deve estar em ${name}. As explicações dos termos continuam em português do Brasil.`;
};
const AI_SONG_SYSTEM = `Você ajuda brasileiros a aprender idiomas com músicas. Traduza para o português do Brasil cada verso numerado da letra, de forma natural e fiel ao sentido na música (não palavra por palavra): gírias, expressões idiomáticas, duplo sentido e referências culturais devem virar o equivalente que um brasileiro entenderia. Mantenha coerência entre os versos, já que você vê a música inteira.
Para cada verso, devolva o número (n), a tradução (tr) e os termos (terms). Traduza todos os versos, na ordem, e procure os termos em cada um deles: não economize nos versos do meio nem do fim.

${AI_TERMS_RULES}`;
const AI_SONG_SCHEMA = {
  type: 'object',
  properties: {
    lines: {
      type: 'array',
      items: {
        type: 'object',
        properties: { n: { type: 'integer' }, tr: { type: 'string' }, terms: AI_TERMS_SCHEMA },
        required: ['n', 'tr', 'terms'],
        additionalProperties: false
      }
    }
  },
  required: ['lines'],
  additionalProperties: false
};
const songVerses = () => [...new Set(S.entries.filter(e => e.text).map(e => e.text))];
async function aiTranslateSong() {
  const ai = await getAI();
  const verses = songVerses();
  const msg = await ai.messages.create({
    model: settings.aiModel,
    max_tokens: 16000,
    system: forTarget(AI_SONG_SYSTEM),
    output_config: { format: { type: 'json_schema', schema: AI_SONG_SCHEMA } },
    messages: [{ role: 'user', content: `Música: "${(S.v && S.v.title) || ''}"${S.v && S.v.author ? ' · ' + S.v.author : ''}\n\nVersos:\n${verses.map((v, i) => `${i + 1}. ${v}`).join('\n')}` }]
  });
  if (msg.stop_reason === 'refusal') { const e = new Error('refusal'); e.code = 'refusal'; throw e; }
  if (msg.stop_reason === 'max_tokens') { const e = new Error('Letra longa demais para traduzir de uma vez'); e.code = 'toolong'; throw e; }
  const data = JSON.parse(textOf(msg));
  let done = 0;
  (data.lines || []).forEach(({ n, tr, terms }) => {
    const text = verses[n - 1];
    if (!text || !tr || !tr.trim()) return;
    setTranslation(text, settings.lang, tr.trim(), true);
    lib.aiNotes[trKey(text, settings.lang)] = termsNote(terms);
    done++;
  });
  S.v.aiSong = done >= verses.length * 0.8;   // nearly all verses covered
  saveLib();
  return { done, total: verses.length };
}
function songTrListHTML() {
  return songVerses().map(text => {
    const k = trKey(text, settings.lang), tr = lib.trOverride[k] || trCache[k] || '', note = lib.aiNotes[k];
    return `<li><span class="so">${esc(text)}</span>${tr ? `<span class="st">${esc(tr)}</span>` : ''}${note ? `<span class="sn">${noteHTML(note)}</span>` : ''}</li>`;
  }).join('');
}
function sheetTranslateSong(force = false) {
  const v = S.v; if (!v) return;
  if (!S.entries.length) { toast('Carregue a letra da música primeiro'); return; }
  if (noTr()) { toast('A música já está no idioma da tradução'); return; }
  const ready = !force && v.aiSong;
  if (!ready && !settings.claudeKey) return sheetNoKey(() => sheetTranslateSong(force));
  const wasPlaying = inSession() && playerReady && player.getPlayerState() === YT.PlayerState.PLAYING;
  if (wasPlaying) player.pauseVideo();
  const close = () => { closeSheet(); if (wasPlaying) player.playVideo(); if (S.phase === 'play') renderGame(); if (S.phase === 'karaoke') S.lines.forEach((_, i) => paintKarLine(i)); if (S.phase === 'ready') renderReady(); };
  const n = songVerses().length;
  openSheet(`<h3>${icon('spark', 'h3i')}Tradução da música</h3>
    <p class="caption center-text" style="margin-top:0">${esc(v.title || '')}${v.author ? ' · ' + esc(v.author) : ''}</p>
    <div id="songTrBox">${ready ? `<ul class="songtr">${songTrListHTML()}</ul>` : `<div class="aibox"><span class="trwait">Traduzindo ${n} versos com o contexto da música toda…</span></div>`}</div>
    <div class="sheetbtns"><button class="btn" data-a="again" id="stAgain" ${ready ? '' : 'disabled'}>Traduzir de novo</button><button class="btn primary" data-a="ok">Fechar</button></div>
    <p class="caption center-text">As traduções ficam salvas e aparecem durante o jogo e no karaokê.</p>`, {
    ok: close,
    again: () => { closeSheet(); sheetTranslateSong(true); }
  }, close);
  if (ready) return;
  aiTranslateSong().then(({ done, total }) => {
    const box = $('#songTrBox'); if (!box) return;
    box.innerHTML = `<div class="aisaved" style="margin:0 0 10px;text-align:center">${done} de ${total} versos traduzidos</div><ul class="songtr">${songTrListHTML()}</ul>`;
    const a = $('#stAgain'); if (a) a.disabled = false;
    if (S.phase === 'ready') renderReady();
  }).catch(e => {
    const box = $('#songTrBox'); if (!box) return;
    box.innerHTML = `<div class="aibox"><div class="ainote err">${esc(e && e.code === 'toolong' ? 'A letra é longa demais para traduzir de uma vez. Use o ✨ em cada verso.' : aiErrorText(e))}</div></div>`;
    const a = $('#stAgain'); if (a) a.disabled = false;
  });
}

/* "✨ Entender a música": a full explanation in Portuguese, streamed as it is written and kept with the song */
const AI_EXPLAIN_SYSTEM = `Você explica músicas para brasileiros que estão aprendendo o idioma da letra. Escreva em português do Brasil, em tom amigável, para quem quer entender a música de verdade. Use exatamente estas seções, com títulos começando por "## ":
## Resumo
(2 a 3 frases: do que a música fala)
## A história e o sentido
(o que acontece ou o que o eu lírico sente, parte por parte)
## Expressões e gírias
(lista com "- " : cada item com a expressão original curta em **negrito**, o significado e como diríamos em português)
## Contexto
(sobre o artista, a época, o estilo ou referências culturais que ajudam a entender; diga só o que tiver segurança)
## Para praticar
(3 palavras ou expressões úteis da música para guardar, com exemplo de uso)
Cite só trechos curtos da letra, nunca a letra inteira. Seja direto: no máximo umas 450 palavras.`;
function mdLite(src) {
  const out = []; let inList = false;
  esc(src).split('\n').forEach(raw => {
    const l = raw.trim();
    const inline = s => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<i>$2</i>');
    if (/^[-•]\s+/.test(l)) { if (!inList) { out.push('<ul>'); inList = true; } out.push('<li>' + inline(l.replace(/^[-•]\s+/, '')) + '</li>'); return; }
    if (inList) { out.push('</ul>'); inList = false; }
    if (/^#{1,4}\s+/.test(l)) out.push('<h4>' + inline(l.replace(/^#+\s+/, '')) + '</h4>');
    else if (l) out.push('<p>' + inline(l) + '</p>');
  });
  if (inList) out.push('</ul>');
  return out.join('');
}
let explainRun = 0;
function sheetExplain(force = false) {
  const v = S.v; if (!v) return;
  if (!S.entries.length) { toast('Carregue a letra da música primeiro'); return; }
  if (!settings.claudeKey) return sheetNoKey(() => sheetExplain(force));
  const wasPlaying = inSession() && playerReady && player.getPlayerState() === YT.PlayerState.PLAYING;
  if (wasPlaying) player.pauseVideo();
  const cached = !force && v.explain;
  openSheet(`<h3>${icon('spark', 'h3i')}Entender a música</h3>
    <p class="caption center-text" style="margin-top:0">${esc(v.title || '')}${v.author ? ' · ' + esc(v.author) : ''}</p>
    <div id="explainBox" class="explain">${cached ? mdLite(v.explain) : '<span class="trwait">Lendo a letra…</span>'}</div>
    <div class="sheetbtns"><button class="btn" data-a="again" id="exAgain" ${cached ? '' : 'disabled'}>Gerar de novo</button><button class="btn primary" data-a="ok">Fechar</button></div>
    <p class="caption center-text">Explicação gerada automaticamente. Pode conter imprecisões.</p>`, {
    ok: () => { explainRun++; closeSheet(); if (wasPlaying) player.playVideo(); },
    again: () => { explainRun++; sheetExplain(true); }
  }, () => { explainRun++; if (wasPlaying) player.playVideo(); });
  if (cached) return;
  const run = ++explainRun;
  (async () => {
    const ai = await getAI();
    const stream = ai.messages.stream({
      model: settings.aiModel,
      max_tokens: 8000,
      system: AI_EXPLAIN_SYSTEM,
      messages: [{ role: 'user', content: songContext() + '\n\nExplique esta música.' }]
    });
    let acc = '';
    for await (const ev of stream) {
      if (run !== explainRun) { stream.abort(); return; }   // sheet closed or regenerated
      if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') {
        acc += ev.delta.text;
        const box = $('#explainBox'); if (box) box.innerHTML = mdLite(acc);
      }
    }
    const final = await stream.finalMessage();
    if (final.stop_reason === 'refusal') { const e = new Error('refusal'); e.code = 'refusal'; throw e; }
    if (run !== explainRun) return;
    v.explain = acc.trim(); saveLib();
    const again = $('#exAgain'); if (again) again.disabled = false;
  })().catch(e => {
    if (run !== explainRun || (e && e.name === 'AbortError')) return;
    const box = $('#explainBox'); if (box) box.innerHTML = `<div class="ainote err">${esc(aiErrorText(e))}</div>`;
    const again = $('#exAgain'); if (again) again.disabled = false;
  });
}

function sheetFixTr(text, lang, after) {
  const key = trKey(text, lang), auto = trCache[key] || null, mine = lib.trOverride[key] || '';
  const wasPlaying = inSession() && playerReady && player.getPlayerState() === YT.PlayerState.PLAYING;
  if (wasPlaying) player.pauseVideo();
  const cur = mine || auto;
  let google = null;
  const done = msg => { closeSheet(); if (msg) toast(msg); if (wasPlaying) player.playVideo(); if (after) after(); };
  const choice = (k, label, tx, placeholder) => `<button class="tropt${tx && tx === cur ? ' on' : ''}" data-a="pick" data-k="${k}" ${tx ? '' : 'disabled'}>
      <small>${label}${tx && tx === cur ? ' · em uso' : ''}</small><span id="tro-${k}">${tx ? esc(tx) : placeholder}</span></button>`;
  openSheet(`<h3>Tradução do verso</h3>
    <div class="adjline">${S.phase === 'play' && S.lines.some(l => l.text === text && hasUnsolved(l)) ? lineHTML(S.lines.find(l => l.text === text), false, false) : esc(text)}</div>
    <p class="caption center-text" style="margin-top:4px">Toque na tradução que faz mais sentido. Ela fica salva para este verso.</p>
    ${choice('auto', 'Tradução automática', auto, 'sem tradução')}
    ${choice('google', 'Tradução alternativa', null, '<span class="trwait">buscando…</span>')}
    <button class="tropt aiopt" data-a="ai"><small>${icon('spark', 'ii')} Tradução inteligente</small><span>Considera a música inteira e explica gírias e expressões</span></button>
    <div class="tropt mine${mine && mine === cur ? ' on' : ''}"><small>Minha tradução${mine ? ' · em uso' : ''}</small>
      <textarea id="trMine" rows="2" placeholder="Escreva com suas palavras…">${esc(mine)}</textarea>
      <button class="btn primary wide" data-a="mine" style="margin-top:8px">Usar a minha</button></div>
    <button class="btn wide" data-a="cancel">Cancelar</button>`, {
    pick: (e, el) => {
      const k = el.dataset.k, tx = k === 'auto' ? auto : google;
      if (!tx) return;
      if (tx === cur && !(k === 'auto' && mine)) return done();
      setTranslation(text, lang, tx, k !== 'auto');
      done(k === 'auto' ? 'Voltou para a tradução automática' : 'Tradução salva');
    },
    mine: () => {
      const tx = $('#trMine').value.trim().replace(/\s+/g, ' ');
      if (!tx) { $('#trMine').focus(); return; }
      setTranslation(text, lang, tx, true);
      done('✎ Sua tradução foi salva');
    },
    cancel: () => done(),
    ai: () => { closeSheet(); sheetAiTr(text, lang, () => { if (wasPlaying) player.playVideo(); if (after) after(); }); }
  }, () => { if (wasPlaying) player.playVideo(); if (after) after(); });
  fetchGoogle(text, lang).then(tx => {
    google = tx;
    const el = $('#tro-google'); if (!el) return;
    const btn = el.closest('.tropt');
    if (!tx) { el.textContent = 'indisponível no momento'; return; }
    el.textContent = tx; btn.disabled = false;
    if (tx === cur) { btn.classList.add('on'); btn.querySelector('small').textContent = 'Tradução alternativa · em uso'; }
  }).catch(() => { const el = $('#tro-google'); if (el) el.textContent = 'indisponível no momento'; });
}

/* ================= saved phrases ================= */
const findPhrase = (videoId, text) => lib.phrases.find(p => p.videoId === videoId && p.text === text);
async function toggleSavePhrase(line) {
  if (!line) return false;
  const ex = findPhrase(S.videoId, line.text);
  if (ex) { lib.phrases = lib.phrases.filter(p => p !== ex); saveLib(); toast('Frase removida'); renderGame(); return false; }
  const p = {
    id: uid(), videoId: S.videoId, title: S.v.title, author: S.v.author, text: line.text, tr: line.tr || null, lang: settings.lang,
    start: Math.max(0, line.t - S.offset - 0.4), end: line.end - S.offset + 0.4, savedAt: Date.now()
  };
  lib.phrases.unshift(p); saveLib(); toast('Frase salva');
  renderGame();
  if (!p.tr) { const tr = await fetchTr(p.text); if (tr) { p.tr = tr; line.tr = line.tr || tr; saveLib(); } }
  return true;
}
const bmBtn = (saved, attrs) => `<button class="iconbtn sm bm ${saved ? 'on' : ''}" ${attrs} title="Salvar frase">${icon(saved ? 'bm-f' : 'bm')}</button>`;

let clipPlayer = null;
function sheetClip(p) {
  if (playerReady) player.pauseVideo();
  const link = `https://youtu.be/${p.videoId}?t=${Math.floor(p.start)}`;
  openSheet(`<div class="cliptext">${esc(p.text)}</div><div class="tr">${p.tr ? esc(p.tr) : ''}<span class="trbtns">${trFixBtn('data-a="trfix"')}${trAiBtn('data-a="trai"')}</span></div>
    <div class="clipwrap"><div id="clipPlayer"></div></div>
    <p class="muted" style="text-align:center;margin:0 0 6px">${esc(p.title || '')} · ${fmtDur(p.start) || '0:00'}</p>
    <div class="actions" style="margin-top:6px">
      <button class="ctrl" data-a="again">${icon('replay')}<span>Ouvir de novo</span></button>
      <button class="ctrl" data-a="song">${icon('play')}<span>Jogar música</span></button>
      <a class="ctrl" href="${link}" target="_blank" rel="noopener" style="text-decoration:none">${icon('ext')}<span>YouTube</span></a>
      <button class="ctrl" data-a="del">${icon('trash')}<span>Remover</span></button>
    </div>`, {
    again: () => clipPlayer && clipPlayer.loadVideoById({ videoId: p.videoId, startSeconds: p.start, endSeconds: p.end }),
    trfix: () => { closeSheet(); sheetFixTr(p.text, p.lang || 'en', () => { sheetClip(p); if (document.body.dataset.view === 'home') renderHome(); }); },
    trai: () => { closeSheet(); sheetAiTr(p.text, p.lang || 'en', () => { sheetClip(p); if (document.body.dataset.view === 'home') renderHome(); }); },
    song: () => { closeSheet(); openSong(p.videoId, { title: p.title, author: p.author }); },
    del: () => { lib.phrases = lib.phrases.filter(x => x !== p); saveLib(); closeSheet(); renderHome(); toast('Frase removida'); }
  });
  if (!apiReady) { toast('Player ainda carregando…'); return; }
  clipPlayer = new YT.Player('clipPlayer', {
    videoId: p.videoId,
    playerVars: { start: Math.floor(p.start), end: Math.ceil(p.end), playsinline: 1, rel: 0, autoplay: 1, modestbranding: 1, origin: location.origin },
    events: { onReady: e => e.target.playVideo() }
  });
}
function finish() { showResults(true); }
/* ---------- treble clef (fills with each correct word) ---------- */
const clefY = frac => (23 - Math.max(0, Math.min(1, frac)) * 22.5).toFixed(2);   // clef spans y 1..23 in its 24-unit box
/* The clef is a medal that can only drop: it starts gold, turns silver at the first error and bronze at the 10th.
   The fill is the progress: every word right fills a piece; a missed word leaves it empty (the review round doesn't change it).
   Errors = wrong answers + missed words + hints used. */
const BRONZE_AT = 10;
const TIERS = { gold: 'ouro', silver: 'prata', bronze: 'bronze' }, TIER_RANK = { gold: 3, silver: 2, bronze: 1 };
const tierOf = errs => errs === 0 ? 'gold' : errs < BRONZE_AT ? 'silver' : 'bronze';
const clefSVG = (frac, tier = 'gold', cls = '') => `<svg class="clefsvg ${cls}" viewBox="0 0 24 24"><use href="#clefPath" class="ce"/><g clip-path="url(#clefClip)"><rect class="cf t-${tier}" x="0" y="0" width="24" height="24" style="transform:translateY(${clefY(frac)}px)"/></g></svg>`;
function clefCounts() {
  let f = 0, e = 0;
  S.lines.forEach(l => l.blanks.forEach(b => {
    if (b.solved && !b.missed) f++;
    e += (b.attempts || 0) + (b.missed && !b.attempts ? 1 : 0) + (b.hint || 0);
  }));
  return { f, e, t: S.total || 0, tier: tierOf(e) };
}
const clefTier = x => TIER_RANK[x] ? x : x ? 'silver' : null;   // older saves stored true (= complete)
const PLURAL = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/* saves the best fill per level and the best clef won (gold > silver > bronze); returns what this run reached */
function recordClef(completed) {
  const { f, e, t, tier: color } = clefCounts(), lvl = settings.difficulty, v = S.v;
  const tier = completed && t > 0 && f === t ? color : null;
  v.clefs = v.clefs || {};
  if (t && f / t >= (v.clefs[lvl] || 0)) { v.clefs[lvl] = f / t; v.clefT = v.clefT || {}; v.clefT[lvl] = color; }
  const prev = clefTier(v.clefWon && v.clefWon[lvl]);
  const isNew = !!tier && (!prev || TIER_RANK[tier] > TIER_RANK[prev]);
  if (isNew) { v.clefWon = v.clefWon || {}; v.clefWon[lvl] = tier; }
  saveLib();
  return { f, e, t, color, tier, isNew, lvl };
}
const tierText = (r, completed) => r.tier ? `Clave de ${TIERS[r.tier]}${r.isNew ? '! Entrou na sua coleção' : ''}` + (r.tier !== 'gold' ? '<em>Ouro: nenhum erro, sem dica</em>' : '')
  : completed ? `Faltaram ${PLURAL(r.t - r.f, 'palavra')} para completar a clave` : 'Música encerrada antes do fim';
const tierMeter = r => `<div class="tiermeter"><span class="${r.color === 'gold' ? 'on' : ''}"><i class="t-gold"></i>Ouro 0</span><span class="${r.color === 'silver' ? 'on' : ''}"><i class="t-silver"></i>Prata 1–${BRONZE_AT - 1}</span><span class="${r.color === 'bronze' ? 'on' : ''}"><i class="t-bronze"></i>Bronze ${BRONZE_AT}+</span></div>
  <p class="muted tiernote">${r.e ? `${PLURAL(r.e, 'erro')} nesta música · conta resposta errada, palavra perdida e dica` : 'Nenhum erro nesta música'}</p>`;
const collectedLine = lvl => { const n = clefsWon(), o = goldWon(); return `${icon('clef', 'ii')} ${PLURAL(n, 'clave')} coletada${n === 1 ? '' : 's'}${o ? ` · ${o} de ouro` : ''} · nível ${LEVELS[lvl]}`; };
const LEVELS = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil' };
const clefsWon = () => Object.values(lib.videos).reduce((n, v) => n + Object.values(v.clefWon || {}).filter(Boolean).length, 0);
const bestClef = v => Math.max(0, ...Object.values(v.clefs || {}));
const bestTier = v => Object.values(v.clefWon || {}).map(clefTier).filter(Boolean).sort((a, b) => TIER_RANK[b] - TIER_RANK[a])[0] || null;
const rowTier = v => bestTier(v) || (() => { const lv = Object.keys(v.clefs || {}).sort((a, b) => v.clefs[b] - v.clefs[a])[0]; return (v.clefT && v.clefT[lv]) || 'silver'; })();
const goldWon = () => Object.values(lib.videos).reduce((n, v) => n + Object.values(v.clefWon || {}).filter(x => x === 'gold').length, 0);
const wonCount = v => Object.values(v.clefWon || {}).filter(Boolean).length;
const medalScore = v => Object.values(v.clefWon || {}).reduce((n, x) => n + (TIER_RANK[clefTier(x)] || 0), 0);
/* completed = song reached its end (+10 bonus); otherwise the player ended early with "Encerrar" */
function showResults(completed) {
  S.finished = true;
  if (playerReady) player.pauseVideo();
  if (completed) {
    S.score += SONG_BONUS;
    stat('songs');
    if (!lib.stats.uniq.includes(S.videoId)) lib.stats.uniq.push(S.videoId);
  }
  const all = S.lines.flatMap(l => l.blanks.map(b => ({ b, l })));
  const played = all.filter(x => x.b.solved);
  const firstTry = played.filter(x => !x.b.missed && !x.b.attempts && !x.b.hint).length;
  const acc = played.length ? Math.round(firstTry / played.length * 100) + '%' : '—';
  const newBest = completed && S.score > (S.v.best || 0);
  if (completed) S.v.best = Math.max(S.v.best || 0, S.score);
  saveLib();
  const missed = all.filter(x => x.b.missed || x.b.attempts > 0);
  const hasNext = S.queue && S.queue.idx + 1 < S.queue.ids.length;
  // the clef: best fill per level; a full clef (every gap right, song finished) joins the collection
  // the clef: its colour is the medal (gold / silver / bronze by errors); a full clef joins the collection
  S.lastCompleted = completed;
  const r = recordClef(completed);
  animClef(r.t ? r.f / r.t : 0);
  openSheet(`<h3>${completed ? 'Fim da música' : 'Música encerrada'}</h3>
    ${resClefHTML(r, completed)}
    ${missed.length ? `<button class="btn primary wide revbtn" data-a="review"><span>${icon('replay')} Rodada de revisão · ${PLURAL(missed.length, 'palavra')}</span><small>Treine as que você errou · não muda a clave</small></button>` : ''}
    <div class="stats four">
      <div><b>${S.score}</b><span>pontos</span></div>
      <div><b class="okc">${S.ok}</b><span>certas</span></div>
      <div><b class="badc">${r.e}</b><span>erros</span></div>
      <div><b>${acc}</b><span>de primeira</span></div>
    </div>
    <div class="scoreline">
      <span>${S.ok} palavra${S.ok === 1 ? '' : 's'} × 1</span>
      <span>${completed ? `música completa <b>+${SONG_BONUS}</b>` : `sem bônus (encerrada ${S.lines.length ? Math.round((S.cur + 1) / S.lines.length * 100) : 0}%)`}</span>
      <span>${icon('flame', 'ii')} melhor sequência <b>${S.bestStreak}</b></span>
      <span>${newBest ? '<b>Novo recorde</b>' : `recorde <b>${S.v.best || '—'}</b>`}</span>
    </div>
    ${(() => { const t = todayStats(), lv = levelOf(xpOf(lib.stats)), sk = dayStreak(); return `<div class="todayline"><span>Hoje <b>${t.words}/${settings.goal}</b> palavras</span><span>🔥 <b>${sk}</b> dia${sk === 1 ? "" : "s"}</span><span>Nível <b>${lv.level}</b></span></div>`; })()}
    ${missed.length ? `<p class="muted">Palavras para revisar · toque em ${icon('bm', 'ii')} para salvar a frase</p><ul class="missed">${missed.map(x => `<li><div><b>${esc(x.b.answer)}</b> · ${esc(x.l.text)}${x.l.tr ? `<div class="tr">${esc(x.l.tr)}</div>` : ''}</div>${bmBtn(!!findPhrase(S.videoId, x.l.text), `data-a="bm" data-i="${S.lines.indexOf(x.l)}" style="position:static;transform:none"`)}</li>`).join('')}</ul>` : played.length ? '<p class="muted" style="text-align:center">Nenhum erro! 🏆</p>' : ''}
    <div class="sheetbtns" style="flex-direction:column">
      ${hasNext ? `<button class="btn ${missed.length ? '' : 'primary'}" data-a="next">Próxima música</button>` : ''}
      <button class="btn ${hasNext || missed.length ? '' : 'primary'}" data-a="again">Jogar de novo</button>
      <button class="btn" data-a="rank">Ver ranking</button>
      <button class="btn" data-a="close">Fechar</button>
    </div>`, {
    next: () => { const q = { ...S.queue, idx: S.queue.idx + 1 }; closeSheet(); endPlay(); openSong(q.ids[q.idx], lib.videos[q.ids[q.idx]], q); },
    again: () => { closeSheet(); startGame(); },
    review: () => reviewRound(missed),
    rank: () => { closeSheet(); quitGame(); sheetRanking(); },
    close: () => { closeSheet(); quitGame(); },
    bm: async (e, el) => { e.stopPropagation(); const on = await toggleSavePhrase(S.lines[+el.dataset.i]); el.classList.toggle('on', on); el.innerHTML = icon(on ? 'bm-f' : 'bm'); }
  }, quitGame);
}

function resClefHTML(r, completed) {
  return `<div class="resclef ${r.color}${r.tier ? ' won' : ''}">${clefSVG(0, r.color, 'big')}<div><b>${r.f} de ${r.t}</b>
      <span>${tierText(r, completed)}</span>
      <small>${collectedLine(r.lvl)}</small></div></div>${r.t ? tierMeter(r) : ''}`;
}
function animClef(f, from = 0) {
  setTimeout(() => {   // start from 'from' (the review starts from the previous fill), then rise
    const o = $('#sheetContent .clefsvg.big .cf'); if (!o) return;
    o.style.transition = 'none'; o.style.transform = `translateY(${clefY(from)}px)`;
    void o.getBoundingClientRect(); o.style.transition = '';
    setTimeout(() => { o.style.transform = `translateY(${clefY(f)}px)`; }, 60);
  }, 60);
}
/* Review round: optional practice of every word the player got wrong, each in its verse with the song clip.
   It's practice only: the clef, medals, points and stats stay what the song earned. */
function reviewRound(items) {
  S.phase = 'review';                      // the game loop and the pause menu leave the player alone
  let i = 0, fixed = 0, stopAt = 0;
  const stopClip = () => { clearTimeout(stopAt); if (playerReady) player.pauseVideo(); };
  const listen = l => {
    if (!playerReady) return;
    stopClip(); seekLyric(l.t - 0.4); player.playVideo();
    stopAt = setTimeout(() => player.pauseVideo(), (Math.max(1.5, l.end - l.t) + 0.9) / (settings.speed || 1) * 1000);
  };
  const gapLine = (l, target) => l.tokens.map((tk, k) => {
    const b = l.blankMap[k]; if (!b) return esc(tk.raw);
    return esc(tk.pre) + (b === target ? `<span class="gap active">${'_'.repeat(Math.max(3, b.answer.length))}</span>` : `<span class="ok">${esc(b.answer)}</span>`) + esc(tk.post);
  }).join('');
  const done = () => {
    stopClip();
    openSheet(`<h3>Revisão concluída</h3>
      <div class="stats"><div><b class="okc">${fixed}</b><span>certas</span></div><div><b class="badc">${items.length - fixed}</b><span>para treinar mais</span></div></div>
      <p class="muted" style="text-align:center">${fixed === items.length ? 'Você acertou todas!' : 'Jogue de novo para tentar uma clave melhor.'} A revisão é só treino: a clave continua a da música.</p>
      <div class="sheetbtns" style="flex-direction:column">
        <button class="btn primary" data-a="again">Jogar de novo</button>
        <button class="btn" data-a="rank">Ver ranking</button>
        <button class="btn" data-a="close">Fechar</button>
      </div>`, {
      again: () => { closeSheet(); startGame(); },
      rank: () => { closeSheet(); quitGame(); sheetRanking(); },
      close: () => { closeSheet(); quitGame(); }
    }, quitGame);
  };
  const show = () => {
    if (i >= items.length) return done();
    const { b, l } = items[i], choice = settings.mode === 'choice';
    let answered = false;
    const opts = choice ? makeOptions(b, l) : [];
    // same answer pad / type bar as the game, so the review looks like the game
    const replay = cls => `<button type="button" class="replayBtn ${cls}" data-a="listen" aria-label="Ouvir o trecho"><svg class="ic"><use href="#i-replay"/></svg></button>`;
    const optBtn = k => { const o = opts[k]; return o ? `<button class="opt ${DIRS[k]}${o.length > 9 ? ' long' : ''}" data-a="pick" data-w="${esc(o)}">${esc(o)}</button>` : `<button class="opt ${DIRS[k]}" disabled></button>`; };
    openSheet(`<h3>Rodada de revisão</h3>
      <p class="muted" style="text-align:center;margin:-6px 0 10px">Palavra ${i + 1} de ${items.length} · só treino, não muda a clave</p>
      <div class="revcard"><div class="revline">${gapLine(l, b)}</div>${l.tr && settings.translate && !noTr() ? `<div class="tr">${esc(l.tr)}</div>` : ''}</div>
      ${choice ? `<div class="pad revpad">${optBtn(0)}${optBtn(1)}${replay('padcenter')}${optBtn(2)}${optBtn(3)}</div>`
        : `<form class="typebar revform" autocomplete="off">${replay('mini')}<input id="revIn" placeholder="palavra que falta" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><button class="send" type="submit" aria-label="Enviar"><svg><use href="#i-send"/></svg></button></form>`}
      <div class="revfb" aria-live="polite"></div>
      <div class="sheetbtns"><button class="btn" data-a="skip">${i + 1 < items.length ? 'Pular' : 'Terminar'}</button></div>`, {
      listen: () => listen(l),
      pick: (e, el) => answer(el.dataset.w, el),
      skip: () => { if (answered) return; i++; show(); }
    }, done);
    const form = $('#sheetContent .revform');
    if (form) { form.onsubmit = e => { e.preventDefault(); answer($('#revIn').value); }; setTimeout(() => { const x = $('#revIn'); if (x) x.focus(); }, 80); }
    listen(l);
    function answer(value, el) {
      if (answered) return;
      const v = judge(value, b.answer); if (v === 'empty') return;
      answered = true;
      const ok = v === 'exact' || v === 'close';
      if (ok) fixed++;
      $$('#sheetContent .revpad .opt').forEach(x => {   // same feedback colours as the game pad
        if (x === el) x.classList.add(ok ? 'pick-ok' : 'pick-bad');
        else if (x.dataset.w && norm(x.dataset.w) === norm(b.answer)) x.classList.add('pick-right');
      });
      beep(ok);
      const gap = $('#sheetContent .revline .gap'); if (gap) { gap.className = ok ? 'ok' : 'miss'; gap.textContent = b.answer; }
      $('#sheetContent .revfb').innerHTML = ok ? `<b class="okc">${v === 'close' ? `Quase! Era “${esc(b.answer)}”` : 'Isso!'}</b>`
        : `<b class="badc">Era “${esc(b.answer)}”</b>`;
      const old = $('#sheetContent [data-a="skip"]'), sk = old.cloneNode(false);   // drop the "skip" listener
      sk.textContent = i + 1 < items.length ? 'Próxima' : 'Terminar';
      sk.classList.add('primary'); old.replaceWith(sk);
      const next = () => { if (sk.isConnected) { sk.remove(); i++; show(); } };
      sk.onclick = next;
      if (ok) setTimeout(next, 1100);
    }
  };
  show();
}

/* ================= karaoke ================= */
/* The song plays with the whole lyric on screen; the sung verse is highlighted and the translation can sit beside or below it. */
const KAR_TR = { side: 'Tradução ao lado', below: 'Tradução abaixo', off: 'Sem tradução' };
let karUserScroll = 0;
async function startKaraoke() {
  if (!playerReady) { toast('O vídeo ainda está carregando…'); return; }
  buildLines();
  Object.assign(S, { phase: 'karaoke', cur: -1, maxCur: -1, hold: null, waiting: false, finished: false });
  showPane('pKaraoke'); document.body.classList.add('playing'); closeSheet();
  renderKaraoke();
  $('#kSpeed').innerHTML = `<b>${settings.speed}x</b><span>Velocidade</span>`;
  player.seekTo(0, true); S.seekGuard = Date.now() + 4000; player.setPlaybackRate(settings.speed); player.playVideo();
  window.scrollTo(0, 0);
  translateAllKaraoke();
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { }
}
function renderKaraoke() {
  const box = $('#kList'), mode = noTr() ? 'off' : settings.karTr;
  box.className = 'klist ' + mode;
  $('#kTr').textContent = KAR_TR[mode];
  $('#kTr').disabled = noTr();
  box.innerHTML = '<div class="kpad"></div>' + S.lines.map((l, i) => `<div class="kline" data-i="${i}">
      <div class="ko">${esc(l.text)}</div><div class="kt"></div><button class="iconbtn sm kadj" data-kadj="${i}" title="Ajustar tempo do verso">${icon('sync')}</button>${bmBtn(!!findPhrase(S.videoId, l.text), `data-kbm="${i}"`)}</div>`).join('') + '<div class="kpad"></div>';
  S.lines.forEach((_, i) => paintKarLine(i));
  markKarCur(true);
}
function paintKarLine(i) {
  const l = S.lines[i], row = $(`#kList .kline[data-i="${i}"]`); if (!l || !row) return;
  row.querySelector('.kt').innerHTML = l.tr ? esc(l.tr) + `<span class="trbtns">${trFixBtn(`data-ktr="${i}"`)}${trAiBtn(`data-kai="${i}"`)}</span>` : (l.trFail ? '' : '<span class="trwait">…</span>');
}
async function translateAllKaraoke() {
  if (noTr() || settings.karTr === 'off') return;
  await prefetchSongTranslations();   // whole song in one or two requests
  if (S.phase !== 'karaoke') return;
  // whatever is still missing, verse by verse, nearest first (paced, so the free services don't block us)
  const start = Math.max(0, S.cur), order = S.lines.map((l, i) => i).sort((a, b) => (a < start) - (b < start) || Math.abs(a - start) - Math.abs(b - start));
  for (const i of order) {
    if (S.phase !== 'karaoke') return;
    if (S.lines[i].tr) continue;
    await translateLine(S.lines[i], true);
    await wait(250);
  }
  // some verses failed (service busy): one more pass in a minute
  if (S.lines.some(l => !l.tr)) setTimeout(() => { if (S.phase === 'karaoke') translateAllKaraoke(); }, 60e3);
}
function markKarCur(instant = false) {
  $$('#kList .kline').forEach(r => { const i = +r.dataset.i; r.classList.toggle('on', i === S.cur); r.classList.toggle('past', i < S.cur); });
  $('#kProgress').style.width = (S.lines.length ? Math.max(0, (S.cur + 1) / S.lines.length * 100) : 0) + '%';
  $('#kBack').disabled = S.cur <= 0;
  if (Date.now() - karUserScroll < 4000) return;   // the user is reading elsewhere; don't yank the list
  const box = $('#kList'), row = $(`#kList .kline[data-i="${Math.max(0, S.cur)}"]`); if (!row) return;
  box.scrollTo({ top: row.offsetTop - box.clientHeight / 2 + row.offsetHeight / 2, behavior: instant ? 'auto' : 'smooth' });
}
function tickKaraoke(L) {
  const idx = currentIdx(L);
  if (idx !== S.cur) {
    S.cur = idx;
    if (idx > S.maxCur && idx >= 0) stat('lines');
    S.maxCur = Math.max(S.maxCur, idx);
    markKarCur();
  }
}
function karaokeSeek(i) {
  const l = S.lines[Math.max(0, Math.min(S.lines.length - 1, i))]; if (!l) return;
  karUserScroll = 0;
  S.hold = S.lines.indexOf(l);
  seekLyric(l.t - 0.3); player.playVideo();
}
function karaokeBack() {
  const l = S.lines[S.cur];
  // early in a verse → previous verse; later → restart this one
  karaokeSeek(l && lyricTime() - l.t > 2.5 ? S.cur : S.cur - 1);
}
function karaokeEnd() {
  S.finished = true;
  openSheet(`<h3>Fim do karaokê</h3>
    <p class="muted" style="text-align:center;margin:0 0 6px">Agora que você conhece a letra, que tal completar as lacunas?</p>
    <div class="sheetbtns" style="flex-direction:column">
      <button class="btn primary" data-a="game">Jogar com lacunas</button>
      <button class="btn" data-a="again">Cantar de novo</button>
      <button class="btn" data-a="close">Fechar</button>
    </div>`, {
    game: () => { closeSheet(); endPlay(); startGame(); },
    again: () => { closeSheet(); startKaraoke(); },
    close: () => { closeSheet(); quitGame(); }
  }, quitGame);
}

/* ================= sheets ================= */
let sheetOnDismiss = null;   // run when the sheet is dismissed by tapping outside / Esc
function openSheet(html, actions = {}, onDismiss = null) {
  sheetOnDismiss = onDismiss;
  $('#sheetContent').innerHTML = html;
  $$('#sheetContent [data-a]').forEach(el => { const f = actions[el.dataset.a]; if (f) el.addEventListener('click', e => f(e, el)); });
  $('#sheet').classList.remove('hidden');
}
function closeSheet() {
  sheetOnDismiss = null;
  $('#sheet').classList.add('hidden');
  if (clipPlayer) { try { clipPlayer.destroy(); } catch { } clipPlayer = null; }
}
function dismissSheet() { const f = sheetOnDismiss; closeSheet(); if (f) f(); }
$('#sheetBg').onclick = dismissSheet;

function seg(name, opts, value) {
  return `<div class="seg small" data-seg="${name}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(v) === String(value) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
}
const swRow = (label, key, sub = '') => `<div class="grow"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><button class="switch ${settings[key] ? 'on' : ''}" data-t="${key}" aria-label="${label}"></button></div>`;
function sheetSettings() {
  const inSong = document.body.dataset.view === 'song' && S.entries.length;
  openSheet(`<h3>Configurações</h3>
    <div class="grouplabel">Jogo</div>
    <div class="field"><label>Ritmo</label>${seg('pace', [['flow', 'Fluxo'], ['pause', 'Pausa em cada frase']], settings.pace)}</div>
    <div class="field"><label>Nível</label>${seg('difficulty', [['facil', 'Fácil'], ['medio', 'Médio'], ['dificil', 'Difícil']], settings.difficulty)}</div>
    <div class="field"><label>Responder</label>${seg('mode', [['choice', 'Múltipla escolha'], ['type', 'Digitando']], settings.mode)}</div>
    <div class="field"><label>Velocidade</label>${seg('speed', [[0.5, '0.5x'], [0.75, '0.75x'], [1, '1x']], settings.speed)}</div>
    <div class="field"><label>No modo Pausa, repetir o trecho se eu demorar</label>${seg('autoReplay', [[0, 'Nunca'], [5, '5s'], [8, '8s'], [12, '12s'], [20, '20s']], settings.autoReplay)}</div>
    ${inSong ? `<div class="group"><div class="grow"><span>Sincronia desta música<small>Use − se a letra aparece antes da voz</small></span><div class="stepper"><button data-a="offm">−</button><span id="offVal">${(S.offset >= 0 ? '+' : '') + S.offset.toFixed(1)}s</span><button data-a="offp">+</button></div></div></div>` : ''}

    <div class="grouplabel">Idioma</div>
    <div class="field"><label>${inSong ? 'Idioma desta música' : 'Idioma das músicas'}</label>${seg('lang', [['en', 'EN'], ['es', 'ES'], ['fr', 'FR'], ['it', 'IT'], ['de', 'DE'], ['ja', 'JA'], ['ko', 'KO'], ['pt', 'PT']], settings.lang)}
      <p class="caption" style="margin-top:6px">${inSong ? 'Detectado automaticamente pela letra. Corrija aqui se estiver errado.' : 'Cada música tem o idioma detectado automaticamente pela letra.'}</p></div>
    <div class="group">
      ${swRow('Tradução para português', 'translate', 'Mostrada embaixo do verso que está tocando')}
      ${swRow('Sons de acerto', 'sounds')}
    </div>

    <div class="grouplabel">Tradução inteligente</div>
    <input id="claudeKey" type="password" placeholder="Chave de acesso da Claude" value="${esc(settings.claudeKey)}" autocapitalize="off" autocorrect="off" spellcheck="false">
    <div class="field"><label>Modo</label>${seg('aiModel', AI_MODELS, settings.aiModel)}</div>
    <p class="caption" style="margin-top:6px">Ativa o ${icon('spark', 'ii')} ao lado das traduções e o <b>Entender a música</b>. A chave fica guardada só neste aparelho e não entra no backup. Recomendamos definir um limite de gastos para ela.</p>

    <div class="grouplabel">Avançado</div>
    <input id="ytKey" placeholder="Chave do YouTube (opcional)" value="${esc(settings.ytKey)}" autocapitalize="off" autocorrect="off" spellcheck="false">
    <p class="caption" style="margin-top:6px">Opcional. Com uma chave própria do YouTube, a busca de vídeos fica mais estável.</p>

    <div class="grouplabel">Biblioteca</div>
    <div class="group">
      <button class="grow" data-a="export">${icon('share')}<span>Copiar backup<small>Músicas, letras, traduções, playlists e frases</small></span></button>
      <button class="grow" data-a="import">${icon('text')}<span>Restaurar backup<small>Mescla com o que já existe</small></span></button>
    </div>
    <textarea id="ioBox" rows="4" class="hidden" placeholder="Cole aqui o backup e toque em Restaurar backup"></textarea>

    <button class="btn primary wide" data-a="done">Concluído</button>
    <div class="grouplabel">Sobre</div>
    <div class="group"><button class="grow" data-a="ver">${icon('sync')}<span>Versão ${esc(APP_VERSION)}<small id="verStatus">Procurando atualização…</small></span></button></div>
    <p class="caption center-text">Versa · por Sóstenes Rondena</p>`, {
    ver: () => { if (latestVersion && cmpVersion(latestVersion, APP_VERSION) > 0) updateApp(); else paintVerStatus(true); },
    offm: () => nudge(-0.2), offp: () => nudge(0.2),
    export: async () => {
      const txt = JSON.stringify({ ...lib, trCache }); const box = $('#ioBox');   // translations travel with the backup too
      box.classList.remove('hidden'); box.value = txt; box.select();
      try { await navigator.clipboard.writeText(txt); toast('Backup copiado ✓'); } catch { toast('Selecione e copie o texto'); }
    },
    import: () => {
      const box = $('#ioBox');
      if (box.classList.contains('hidden') || !box.value.trim().startsWith('{')) { box.classList.remove('hidden'); box.value = ''; box.focus(); toast('Cole o backup e toque em Restaurar de novo'); return; }
      try { importLib(JSON.parse(box.value)); toast('Biblioteca restaurada ✓'); closeSheet(); renderHome(); } catch { toast('Backup inválido'); }
    },
    done: () => { settings.ytKey = ($('#ytKey').value || '').trim(); settings.claudeKey = ($('#claudeKey').value || '').trim(); saveSettings(); closeSheet(); if (S.phase === 'ready') renderReady(); }
  });
  $$('#sheetContent [data-seg]').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => applySetting(g.dataset.seg, b.dataset.v, g)));
  $$('#sheetContent [data-t]').forEach(b => b.onclick = () => { const k = b.dataset.t; settings[k] = !settings[k]; saveSettings(); b.classList.toggle('on', settings[k]); if (S.phase === 'play') renderGame(); });
  paintVerStatus(true);
  $('#ytKey').addEventListener('change', e => { settings.ytKey = e.target.value.trim(); saveSettings(); });
  $('#claudeKey').addEventListener('change', e => { settings.claudeKey = e.target.value.trim(); saveSettings(); });
}
async function paintVerStatus(force) {
  const el = () => $('#verStatus');
  if (!el()) return;
  if (APP_VERSION === 'dev') { el().textContent = 'Versão de desenvolvimento'; return; }
  el().textContent = 'Procurando atualização…';
  const latest = await checkForUpdate(force);
  if (!el()) return;
  el().textContent = !latest ? 'Sem conexão para conferir agora. Toque para tentar de novo.'
    : cmpVersion(latest, APP_VERSION) > 0 ? `Nova versão ${latest} disponível. Toque para atualizar.`
    : 'Você está na versão mais recente.';
}
function applySetting(k, v, group) {
  if (['autoReplay', 'speed'].includes(k)) v = +v;
  settings[k] = v; saveSettings();
  if (group) group.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === String(v)));
  if (k === 'mode' && S.phase === 'play') { applyMode(); renderGame(); }
  if (k === 'pace' && S.phase === 'play') { S.waiting = false; setRing(0); player.playVideo(); renderGame(); }
  if (k === 'speed' && playerReady) { player.setPlaybackRate(v); setSpeedLabels(); }
  if (k === 'lang' && document.body.dataset.view === 'song' && S.v) { S.v.lang = v; saveLib(); }   // manual correction sticks to this song
  if (k === 'lang' && S.phase === 'play') { S.lines.forEach(l => { l.tr = null; l.trFail = false; translateLine(l); }); renderGame(); }
  if (k === 'lang' && S.phase === 'karaoke') { S.lines.forEach(l => { l.tr = null; l.trFail = false; }); renderKaraoke(); translateAllKaraoke(); }
  if (S.phase === 'ready') renderReady();
}
function sheetSongMore() {
  const v = S.v; if (!v) return;
  const has = S.entries.length > 0;
  openSheet(`<h3>${esc(v.title || 'Música')}</h3>
    <div class="group">
      <button class="grow" data-a="pl">${icon('addlist')}<span>Adicionar à playlist</span></button>
      <button class="grow" data-a="yt">${icon('ext')}<span>Abrir no YouTube</span></button>
      ${has ? `<button class="grow" data-a="songtr">${icon('spark', 'aiico')}<span>${v.aiSong ? 'Ver a tradução da música' : 'Traduzir a música toda'}<small>Todos os versos, com as gírias explicadas</small></span></button>
      <button class="grow" data-a="explain">${icon('spark', 'aiico')}<span>Entender a música<small>Resumo, sentido e expressões da letra</small></span></button>` : ''}
    </div>
    <div class="grouplabel">Letra</div>
    <div class="group">
      ${has ? `<button class="grow" data-a="kar">${icon('note')}<span>Modo karaokê<small>A letra rola junto com a música, com tradução</small></span></button>
      <button class="grow" data-a="quick">${icon('sync')}<span>Sincronia rápida<small>Letra fora de tempo? Toque no início de até 4 versos</small></span></button>
      <button class="grow" data-a="resync">${icon('sync')}<span>Sincronizar de novo<small>Marcar o tempo de cada frase outra vez</small></span></button>
      <button class="grow" data-a="edit">${icon('edit')}<span>Editar letra<small>Corrigir o texto ou os tempos</small></span></button>` : ''}
      <button class="grow" data-a="change">${icon('text')}<span>${has ? 'Trocar letra' : 'Buscar ou colar letra'}</span></button>
    </div>`, {
    pl: () => sheetAddToPlaylist(v),
    yt: () => { closeSheet(); window.open('https://www.youtube.com/watch?v=' + v.id, '_blank', 'noopener'); },
    kar: () => { closeSheet(); startKaraoke(); },
    quick: () => { closeSheet(); sheetQuickSync(); },
    explain: () => sheetExplain(),
    songtr: () => sheetTranslateSong(),
    resync: () => { closeSheet(); if (inSession()) quitGame(); startSync(S.entries.filter(e => e.text).map(e => e.text)); },
    edit: () => sheetEditLRC(),
    change: () => { closeSheet(); if (inSession()) quitGame(); S.phase = 'lyrics'; showPane('pLyrics'); prefillLyrics(); }
  });
}
function sheetEditLRC() {
  openSheet(`<h3>Editar letra</h3><p class="caption" style="margin-top:0">Cada linha começa com o tempo do verso, por exemplo <code>[01:23.45]</code>.</p>
    <textarea id="lrcBox" rows="12">${esc(toLRC(S.entries))}</textarea>
    <div class="sheetbtns"><button class="btn" data-a="copy">Copiar</button><button class="btn primary" data-a="save">Salvar</button></div>`, {
    copy: async () => { try { await navigator.clipboard.writeText($('#lrcBox').value); toast('Copiado ✓'); } catch { } },
    save: () => { const e = parseLRC($('#lrcBox').value); if (!e) { toast('Formato inválido. Cada linha deve começar com o tempo, como [01:23.45]'); return; } S.entries = e; saveSong(); closeSheet(); if (S.phase === 'ready') renderReady(); toast('Salvo ✓'); }
  });
}
function nudge(d) {
  S.offset = Math.round((S.offset + d) * 10) / 10;
  if (S.v) { S.v.offset = S.offset; saveLib(); }
  const el = $('#offVal'); if (el) el.textContent = (S.offset >= 0 ? '+' : '') + S.offset.toFixed(1) + 's';
}
function importLib(data) {
  if (!data || !data.videos) throw new Error('bad');
  if (data.trCache) { for (const [k, v] of Object.entries(data.trCache)) if (!trCache[k]) trCache[k] = v; store.set('lg:tr', trCache); }
  for (const [id, v] of Object.entries(data.videos)) {
    const cur = lib.videos[id];
    if (!cur) lib.videos[id] = v;
    else { if (!cur.lrc && v.lrc) { cur.lrc = v.lrc; cur.offset = v.offset; } cur.fav = cur.fav || v.fav; cur.best = Math.max(cur.best || 0, v.best || 0); cur.title = cur.title || v.title; cur.author = cur.author || v.author; }
  }
  (data.playlists || []).forEach(p => {
    const cur = lib.playlists.find(x => x.id === p.id);
    if (!cur) lib.playlists.push(p); else p.items.forEach(i => { if (!cur.items.includes(i)) cur.items.push(i); });
  });
  lib.recent = [...new Set([...lib.recent, ...(data.recent || [])])].slice(0, 50);
  Object.entries(data.trOverride || {}).forEach(([k, v]) => { if (!lib.trOverride[k]) lib.trOverride[k] = v; });
  (data.phrases || []).forEach(p => { if (!lib.phrases.some(x => x.id === p.id || (x.videoId === p.videoId && x.text === p.text))) lib.phrases.push(p); });
  saveLib();
}
function sheetAddToPlaylist(v) {
  vid(v.id, v);
  const render = () => {
    openSheet(`<h3>Adicionar à playlist</h3>
      <div class="list">${lib.playlists.map(p => `<div class="item" data-a="tog" data-id="${p.id}"><div class="meta"><b>${esc(p.name)}</b><small>${p.items.length} músicas</small></div><span class="check ${p.items.includes(v.id) ? 'on' : ''}">${p.items.includes(v.id) ? icon('check') : ''}</span></div>`).join('') || '<p class="muted" style="text-align:center">Nenhuma playlist ainda.</p>'}</div>
      <div class="row2" style="margin-top:12px"><input id="newPl" placeholder="Nova playlist…"><button class="btn primary" data-a="new">Criar</button></div>
      <button class="btn wide" data-a="done">Pronto</button>`, {
      tog: (e, el) => { const p = lib.playlists.find(x => x.id === el.dataset.id); const i = p.items.indexOf(v.id); i >= 0 ? p.items.splice(i, 1) : p.items.push(v.id); saveLib(); render(); },
      new: () => { const n = $('#newPl').value.trim(); if (!n) return; lib.playlists.push({ id: uid(), name: n, items: [v.id] }); saveLib(); toast('Adicionada em “' + n + '”'); render(); },
      done: () => { closeSheet(); renderHome(); }
    });
  };
  render();
}
function sheetNewPlaylist() {
  openSheet(`<h3>Nova playlist</h3><input id="newPl" placeholder="Nome da playlist"><button class="btn primary wide" data-a="ok">Criar</button>`, {
    ok: () => { const n = $('#newPl').value.trim(); if (!n) return; const p = { id: uid(), name: n, items: [] }; lib.playlists.push(p); saveLib(); closeSheet(); H.plOpen = p.id; renderHome(); }
  });
  setTimeout(() => $('#newPl').focus(), 100);
}
function sheetPlaylistMenu(pl) {
  openSheet(`<h3>${esc(pl.name)}</h3><input id="plName" value="${esc(pl.name)}">
    <button class="btn primary wide" data-a="ren">Renomear</button><button class="btn wide" data-a="del" style="color:var(--bad)">Excluir playlist</button>`, {
    ren: () => { const n = $('#plName').value.trim(); if (n) { pl.name = n; saveLib(); } closeSheet(); renderHome(); },
    del: () => { if (confirm('Excluir a playlist “' + pl.name + '”? As músicas continuam salvas.')) { lib.playlists = lib.playlists.filter(p => p !== pl); H.plOpen = null; saveLib(); closeSheet(); renderHome(); } }
  });
}

/* ================= wiring ================= */
$('#searchForm').onsubmit = e => { e.preventDefault(); doSearch($('#q').value); };
$('#q').addEventListener('search', () => { if (!$('#q').value && H.results) { H.results = null; renderHome(); } });
$$('#tabbar button').forEach(b => b.onclick = () => { if (H.tab === b.dataset.tab && b.dataset.tab === 'library') H.plOpen = null; setTab(b.dataset.tab); });
$$('#libSeg button').forEach(b => b.onclick = () => { H.libTab = b.dataset.lib; H.plOpen = null; renderLibraryTab(); });
$('#btnSettings').onclick = sheetSettings;

$('#btnBack').onclick = () => { if (history.state && history.state.song) history.back(); else go('home'); };
$('#btnFav').onclick = () => { toggleFav(S.v); updateSongBar(); };
$('#btnMore').onclick = sheetSongMore;

$$('#lyrTabs button').forEach(b => b.onclick = () => {
  $$('#lyrTabs button').forEach(x => x.classList.toggle('on', x === b));
  $('#lyrSearch').classList.toggle('hidden', b.dataset.tab !== 'search');
  $('#lyrPaste').classList.toggle('hidden', b.dataset.tab !== 'paste');
});
$('#lrcSearchBtn').onclick = searchLyrics;
$('#pasteBtn').onclick = () => { const txt = $('#pasteBox').value; const lrc = parseLRC(txt); if (lrc) setEntries(lrc, true); else startSync(plainLines(txt)); };

$('#sMark').onclick = syncMark;
$('#sUndo').onclick = syncUndo;
$('#sGap').onclick = syncGap;
$('#sPlay').onclick = () => { if (!playerReady) return; player.getPlayerState() === YT.PlayerState.PLAYING ? player.pauseVideo() : player.playVideo(); };
$('#sSpeed').onclick = e => { const r = { 1: 0.75, 0.75: 0.5, 0.5: 1 }[e.target.dataset.r || 1]; e.target.dataset.r = r; e.target.textContent = r + 'x'; playerReady && player.setPlaybackRate(r); };
$('#sCancel').onclick = () => { if (playerReady) player.pauseVideo(); if (S.entries.length) { S.phase = 'ready'; showPane('pReady'); renderReady(); } else { S.phase = 'lyrics'; showPane('pLyrics'); } };

$('#playBtn').onclick = startGame;
[['#rdPace', 'pace'], ['#rdMode', 'mode'], ['#rdDiff', 'difficulty']].forEach(([sel, key]) =>
  $$(sel + ' button').forEach(b => b.onclick = () => applySetting(key, b.dataset.v)));

['#lPrev', '#lCur'].forEach(sel => $(sel).addEventListener('click', e => {
  if (e.target.closest('[data-prevtog]')) { settings.showPrev = settings.showPrev === false; saveSettings(); renderGame(); return; }
  const adj = e.target.closest('[data-adj]');
  if (adj) { sheetAdjustVerse(+adj.dataset.adj); return; }
  const ai = e.target.closest('[data-trai]');
  if (ai) { const l = S.lines[+ai.dataset.trai]; if (l) sheetAiTr(l.text, settings.lang, renderGame); return; }
  const t = e.target.closest('[data-trfix]');
  if (t) { const l = S.lines[+t.dataset.trfix]; if (l) sheetFixTr(l.text, settings.lang, renderGame); return; }
  const b = e.target.closest('[data-bm]'); if (b) toggleSavePhrase(S.lines[+b.dataset.bm]);
}));
$('#gBack').onclick = goBackVerse;
$('#answerForm').onsubmit = e => { e.preventDefault(); submitAnswer($('#answer').value); };
$$('#pad .opt').forEach(btn => btn.onclick = () => { if (btn.textContent && Date.now() >= padFreezeUntil) submitAnswer(btn.textContent); });
$$('.replayBtn').forEach(b => b.onclick = () => { setStatus('Ouvindo de novo…', 'info'); replayLine(); });
$('#gHint').onclick = giveHint;
$('#gSkip').onclick = skipBlank;
$('#gPause').onclick = () => { if (S.waiting) return replayLine(); player.getPlayerState() === YT.PlayerState.PLAYING ? player.pauseVideo() : player.playVideo(); };
function setSpeedLabels() { ['#gSpeed', '#kSpeed'].forEach(s => $(s).innerHTML = `<b>${settings.speed}x</b><span>Velocidade</span>`); }
const cycleSpeed = () => { settings.speed = { 1: 0.75, 0.75: 0.5, 0.5: 1 }[settings.speed] || 1; saveSettings(); player.setPlaybackRate(settings.speed); setSpeedLabels(); };
$('#gSpeed').onclick = cycleSpeed;
$('#gQuit').onclick = pauseMenu;
$('#gSet').onclick = sheetSettings;
$('#skipIntro').onclick = skipToLyrics;

$('#karBtn').onclick = startKaraoke;
$('#explainBtn').onclick = () => sheetExplain();
$('#songTrBtn').onclick = () => sheetTranslateSong();
$('#kAiSong').onclick = () => sheetTranslateSong();
$('#kQuit').onclick = pauseMenu;
$('#rdTrTo').addEventListener('click', e => {
  const b = e.target.closest('[data-to]'); if (!b || !S.v) return;
  if (b.dataset.to === 'pt') delete S.v.trTo; else S.v.trTo = b.dataset.to;
  saveLib(); renderReady();
  toast('Tradução desta música: ' + TR_TO.find(x => x[0] === trTo())[2]);
});
$('#kSet').onclick = sheetSettings;
$('#kSpeed').onclick = cycleSpeed;
$('#kPause').onclick = () => player.getPlayerState() === YT.PlayerState.PLAYING ? player.pauseVideo() : player.playVideo();
$('#kBack').onclick = karaokeBack;
$('#kNext').onclick = () => karaokeSeek(S.cur + 1);
$('#kTr').onclick = () => {
  settings.karTr = { side: 'below', below: 'off', off: 'side' }[settings.karTr] || 'side'; saveSettings();
  renderKaraoke(); translateAllKaraoke();
};
$('#kList').addEventListener('click', async e => {
  const kai = e.target.closest('[data-kai]');
  if (kai) { sheetAiTr(S.lines[+kai.dataset.kai].text, settings.lang, () => S.lines.forEach((_, i) => paintKarLine(i))); return; }
  const ktr = e.target.closest('[data-ktr]');
  if (ktr) { sheetFixTr(S.lines[+ktr.dataset.ktr].text, settings.lang, () => S.lines.forEach((_, i) => paintKarLine(i))); return; }
  const adj = e.target.closest('[data-kadj]');
  if (adj) { sheetAdjustVerse(+adj.dataset.kadj); return; }
  const bm = e.target.closest('[data-kbm]');
  if (bm) { const on = await toggleSavePhrase(S.lines[+bm.dataset.kbm]); bm.classList.toggle('on', on); bm.innerHTML = icon(on ? 'bm-f' : 'bm'); return; }
  const row = e.target.closest('.kline'); if (row) karaokeSeek(+row.dataset.i);
});
['wheel', 'touchmove'].forEach(ev => $('#kList').addEventListener(ev, () => { karUserScroll = Date.now(); }, { passive: true }));

['input', 'pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { S.lastActivity = Date.now(); if (S.waiting) setRing(0); }, true));
document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && S.phase === 'play' && !wakeLock) { try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { } } });

document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (e.key === 'Escape' && !$('#sheet').classList.contains('hidden')) { dismissSheet(); return; }
  if (!$('#sheet').classList.contains('hidden')) return;
  if (S.phase === 'karaoke' && !typing) {
    if (e.code === 'Space') { e.preventDefault(); $('#kPause').click(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); karaokeBack(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); karaokeSeek(S.cur + 1); }
    else if (e.key === 'Escape') pauseMenu();
  }
  if (S.phase === 'sync' && !typing) {
    if (e.code === 'Space') { e.preventDefault(); syncMark(); }
    else if (e.key === 'Backspace') { e.preventDefault(); syncUndo(); }
  }
  if (S.phase === 'play') {
    if (settings.mode === 'choice' && !typing) {
      const k = { ArrowUp: 0, ArrowLeft: 1, ArrowRight: 2, ArrowDown: 3, 1: 0, 2: 1, 3: 2, 4: 3 }[e.key];
      if (k != null) { e.preventDefault(); const btn = $$('#pad .opt')[k]; if (btn && !btn.disabled) btn.click(); }
      if (e.code === 'Space') { e.preventDefault(); replayLine(); }
    }
    if (e.key === 'Escape') { e.preventDefault(); replayLine(); }
    if (e.key === 'Backspace' && !typing) { e.preventDefault(); goBackVerse(); }
  }
});

/* ================= init ================= */
$('#updateBtn').onclick = updateApp;
// iOS keeps a home-screen app suspended and resumes it instead of reloading: check again when it comes back
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(); });

(function init() {
  const params = new URLSearchParams(location.search);
  if (params.has('u')) history.replaceState(null, '', location.pathname);   // left by updateApp()
  const seen = store.get('lg:version', null);
  if (seen && seen !== APP_VERSION && APP_VERSION !== 'dev') setTimeout(() => toast(`Versa atualizado para a versão ${APP_VERSION}`), 800);
  if (APP_VERSION !== 'dev') store.set('lg:version', APP_VERSION);
  setTimeout(() => checkForUpdate(true), 3000);
  const q = params.get('v');
  renderHome();
  const id = parseVideoId(q || '');
  if (id) openSong(id, null);
})();
