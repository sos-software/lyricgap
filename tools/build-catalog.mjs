#!/usr/bin/env node
/* Versa · builds the song catalog from the Spotify export (CSV), once, on the developer's machine.

   For each song:
     1. lyrics  · LRCLIB, same title/artist/duration (same duration = same recording, so the timing already fits)
     2. video   · YouTube search (yt-dlp), a video with the same duration that plays outside YouTube (embeddable)
     3. AI      · Claude: Portuguese translation of every verse with the slang/idioms explained, plus the
                  "Entender a música" explanation. Prompts in tools/prompts.mjs.

   Output (read by the app):
     catalog/index.json         list of ready songs (home and search)
     catalog/songs/<id>.json    translations + notes + explanation of one song, by verse number. No lyrics:
                                only the LRCLIB id; the app fetches the text from LRCLIB when the song opens
                                and checks it against the verse count and hash (h) before using the translations.
     catalog/pendentes.csv      songs left out and why
   Working copy, with the lyrics (git-ignored, never published): tools/cache/songs/<id>.json

   The script resumes: steps already done are kept. Run it again to continue or to retry pending songs.

   Usage (from the project folder):
     node tools/build-catalog.mjs --limit 20            lyrics + video for the first 20 songs of the CSV
     node tools/build-catalog.mjs --limit 20 --ai       ... and the AI step (needs credentials, see below)
     node tools/build-catalog.mjs --ai --model claude-opus-5-5       (default: claude-sonnet-5-5)
     node tools/build-catalog.mjs --ai --batch                        AI through the batch API: half the price, one round
                                                                     per step (explanation, then each chunk of verses)
     node tools/build-catalog.mjs --polish --batch --effort low       editing pass over the explanations already made
                                                                     (third person, no talk about the writer itself)
   Options: --csv <file> · --limit N · --ai · --polish · --batch · --model <id> · --effort low|medium|high · --retry (retry pending songs)

   AI credentials: ANTHROPIC_API_KEY in a .env file at the project root (ANTHROPIC_API_KEY=sk-ant-...), the
   ANTHROPIC_API_KEY environment variable, or `ant auth login` (Claude Console account).
   The SDK is installed on first use of --ai: run `npm install` inside tools/ once. */
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'catalog'), PUB = path.join(OUT, 'songs'), SONGS = path.join(ROOT, 'tools', 'cache', 'songs');
// ANTHROPIC_API_KEY may live in a .env file at the project root (ignored by git, never served)
if (fs.existsSync(path.join(ROOT, '.env'))) process.loadEnvFile(path.join(ROOT, '.env'));
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i < 0 ? def : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const CSV = path.resolve(ROOT, arg('csv', 'musicas_ingles_ampliada.csv'));
const LIMIT = +arg('limit', 0) || Infinity, DO_AI = !!arg('ai', false), POLISH = !!arg('polish', false), RETRY = !!arg('retry', false), BATCH = !!arg('batch', false);
const MODEL = arg('model', 'claude-sonnet-5-5'), EFFORT = arg('effort', 'medium');
const UA = { 'User-Agent': 'Versa catalog builder (https://github.com/sos-software/lyricgap)' };
const wait = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(SONGS, { recursive: true }); fs.mkdirSync(PUB, { recursive: true });

/* ---------- CSV (Spotify playlist export) ---------- */
function parseCSV(s) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const [, ...rows] = parseCSV(fs.readFileSync(CSV, 'utf8').replace(/^﻿/, '')).filter(r => r.length > 15);
/* rows added by hand have only title and artist: their id is a hash of both (stable across runs) */
const songOf = r => ({
  id: r[0].split(':').pop() || 'x' + createHash('sha1').update(`${r[3]}|${r[1]}`.toLowerCase()).digest('hex').slice(0, 21),
  title: r[1], artist: r[3].split(',')[0].trim(), artists: r[3], album: r[5],
  year: (r[8] || '').slice(0, 4), cover: r[9], dur: Math.round(+r[12] / 1000) || 0, explicit: r[14] === 'True', pop: +r[15] || 0
});
const list = rows.filter(r => r[1] && r[3]).map(songOf).slice(0, LIMIT);

/* ---------- state ---------- */
const songFile = id => path.join(SONGS, id + '.json');
const load = id => { try { return JSON.parse(fs.readFileSync(songFile(id), 'utf8')); } catch { return null; } };
const save = (id, d) => fs.writeFileSync(songFile(id), JSON.stringify(d, null, 1));
const pendFile = path.join(OUT, 'pendentes.csv');
const pending = new Map();
try { fs.readFileSync(pendFile, 'utf8').split('\n').slice(1).filter(Boolean).forEach(l => { const [id, ...rest] = l.split(';'); pending.set(id, rest.join(';')); }); } catch { }

/* ---------- 1. lyrics (LRCLIB) ---------- */
const cleanTitle = t => t.replace(/\s+-\s+(.*(remaster|version|mix|edit|live|mono|stereo|from).*)$/i, '').replace(/\s*\((feat|with)[^)]*\)/i, '').trim();
async function lrclib(params, ep = 'get') {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`https://lrclib.net/api/${ep}?` + new URLSearchParams(params), { headers: UA });
    if (r.status === 429) { await wait(5000 * (i + 1)); continue; }
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('LRCLIB ' + r.status);
    return r.json();
  }
  throw new Error('LRCLIB 429');
}
async function findLyrics(s) {
  if (s.album && s.dur) {
    const exact = await lrclib({ track_name: s.title, artist_name: s.artist, album_name: s.album, duration: s.dur }).catch(() => null);
    if (exact && exact.syncedLyrics) return exact;
  }
  const found = (await lrclib({ track_name: cleanTitle(s.title), artist_name: s.artist }, 'search')) || [];
  const synced = found.filter(x => x.syncedLyrics && !x.instrumental);
  if (s.dur) return synced.sort((a, b) => Math.abs(a.duration - s.dur) - Math.abs(b.duration - s.dur))[0] || null;
  /* no Spotify duration: skip live/remix/acoustic albums and take the most common duration (the studio version) */
  const ok = synced.filter(x => norm(x.trackName || '').includes(norm(cleanTitle(s.title))) && !BAD.test(`${x.albumName} ${x.trackName}`));
  const pool = ok.length ? ok : synced, n = x => pool.filter(y => Math.abs(y.duration - x.duration) <= 2).length;
  return pool.sort((a, b) => n(b) - n(a))[0] || null;
}

/* ---------- 2. video (YouTube via yt-dlp) ---------- */
const BAD = /\b(live|ao vivo|cover|karaoke|instrumental|remix|slowed|sped ?up|8d|nightcore|reverb|lyrics? ?video ?\(?fan|tutorial|reaction|piano version|acoustic)\b/i;
const SUBS = /tradu[cç][aã]o|legendad|traducid|subtitulad|sub espa|letra en espa|vietsub|terjemahan/i;
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
async function ytdlp(argv) { const { stdout } = await run('yt-dlp', argv, { maxBuffer: 32 << 20, timeout: 90000 }); return stdout; }
async function findVideo(s, lrcDur) {
  const want = lrcDur || s.dur;
  const out = await ytdlp(['--flat-playlist', '-J', '--no-warnings', `ytsearch10:${s.artist} ${cleanTitle(s.title)}`]);
  const t = norm(cleanTitle(s.title)), a = norm(s.artist);
  const cands = (JSON.parse(out).entries || []).filter(e => e && e.id && e.duration).map(e => {
    const title = norm(e.title || ''), ch = e.channel || e.uploader || '';
    let score = 0;
    const diff = Math.abs(e.duration - want);
    score += diff <= 1 ? 40 : diff <= 3 ? 25 : diff <= 6 ? 5 : -100;      // same recording or nothing
    if (title.includes(t)) score += 20;
    if (title.includes(a) || norm(ch).includes(a)) score += 15;
    if (/official/i.test(e.title || '')) score += 8;
    if (/vevo$/i.test(ch) || norm(ch).replace(/ /g, '') === a.replace(/ /g, '')) score += 8;
    if (/ - topic$/i.test(ch)) score -= 30;                               // album-audio uploads rarely play in embeds
    if (BAD.test(e.title || '') && !BAD.test(s.title)) score -= 60;
    if (SUBS.test(e.title || '')) score -= 60;                              // burned-in subtitles give the answers away
    return { id: e.id, title: e.title, channel: ch, dur: e.duration, diff, score };
  }).filter(c => c.score > 0).sort((x, y) => y.score - x.score);
  for (const c of cands.slice(0, 5)) if (await playsEmbedded(c.id)) return c;   // first one that plays in the app
  return null;
}
/* Asks the embed page the same way the app's player does (with the site as origin). yt-dlp's full extraction
   would need a signed-in YouTube session, the embed page doesn't. */
const SITE = 'https://sos-software.github.io';
async function playsEmbedded(id) {
  try {
    const r = await fetch(`https://www.youtube.com/embed/${id}?enablejsapi=1&origin=${encodeURIComponent(SITE)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36', 'Accept-Language': 'en', Referer: SITE + '/' }
    });
    const h = await r.text(), i = h.indexOf('previewPlayabilityStatus');
    if (i < 0) return false;
    const st = h.slice(i, i + 200).replace(/\\"/g, '"');
    return /"status":"OK"/.test(st) && !/"playableInEmbed":false/.test(st);
  } catch { return false; }
}

/* ---------- 3. AI (Claude) · prompts in tools/prompts.mjs ---------- */
// prices per million tokens (input, output), for the cost estimate printed at the end (the batch API is half)
const PRICE = { 'claude-opus-5-5': [4, 20], 'claude-sonnet-5-5': [2, 10], 'claude-haiku-5-5': [0.1, 0.5] };
// bump when the prompts change: songs made with an older version get their AI part redone
const AI_V = 3;
const usage = { in: 0, out: 0 };
let client = null, Anthropic = null, P = null;
async function ai() {
  if (client) return client;
  try { ({ default: Anthropic } = await import('@anthropic-ai/sdk')); }
  catch { console.error('\nInstale o SDK uma vez:  cd tools && npm install\n'); process.exit(1); }
  client = new Anthropic();   // ANTHROPIC_API_KEY (.env or environment) or the `ant auth login` profile
  P = await import('./prompts.mjs');
  return client;
}
const paramsOf = ({ system, content, schema, maxTokens }) => ({
  model: MODEL, max_tokens: maxTokens, system,
  output_config: { effort: EFFORT, ...(schema ? { format: { type: 'json_schema', schema } } : {}) },
  messages: [{ role: 'user', content }]
});
const textOf = msg => {
  usage.in += msg.usage.input_tokens || 0; usage.out += msg.usage.output_tokens || 0;
  if (msg.stop_reason === 'refusal') throw new Error('recusado pela IA');
  if (msg.stop_reason === 'max_tokens') throw new Error('resposta cortada (max_tokens)');
  return msg.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
};
async function ask(req) {
  const c = await ai(), params = paramsOf(req);
  // Opus/Sonnet 5.5: on a policy decline the API retries on a fallback model in the same call (not available in batches)
  const fb = /opus-5-5|sonnet-5-5/.test(MODEL);
  const stream = fb ? c.beta.messages.stream({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }) : c.messages.stream(params);
  return textOf(await stream.finalMessage());
}

/* The AI part of a song, in steps that both modes share:
   1. the explanation, first: it starts from what the model knows about the song and then feeds the translation;
   2. the translation, CHUNK verses per request (in one request for a whole song the model tends to stop after ~20
      verses), but always with the whole song as context: title/artist/album/year, the explanation, the full numbered
      lyric and the verses already translated, so choices stay the same throughout. */
const versesOf = lrc => [...new Set(lrc.split('\n').map(l => l.replace(/\[[^\]]*\]/g, '').trim()).filter(Boolean))];
const headOf = s => `Música: "${s.title}" — ${s.artists || s.artist}${s.album ? ` · álbum ${s.album}` : ''}${s.year ? ` (${s.year})` : ''}`;
const CHUNK = 24;
const needsAI = d => d.aiV !== AI_V || !d.explain || !d.verses || d.verses.some(v => !v.tr);
function resetAI(d) { if (d.aiV !== AI_V) { delete d.explain; delete d.verses; } }
const explainReq = (s, d) => ({ system: P.AI_EXPLAIN_SYSTEM, maxTokens: 6000,
  content: `${headOf(s)}\nLetra completa (para contexto):\n${versesOf(d.lrc).join('\n')}\n\nExplique esta música.` });
function applyExplain(d, txt) {
  d.explain = txt; d.aiV = AI_V; d.aiModel = MODEL; d.explainEd = EXPLAIN_ED;
  d.verses = versesOf(d.lrc).map(o => ({ o, tr: '', terms: [] }));   // a translation made without this explanation is redone
}
const nextPart = d => { const todo = d.verses.map((v, i) => v.tr ? 0 : i + 1).filter(Boolean); return todo.length ? todo.slice(0, CHUNK) : null; };
function chunkReq(s, d, part) {
  const numbered = d.verses.map((v, i) => `${i + 1}. ${v.o}`).join('\n');
  const prev = d.verses.map((v, i) => v.tr ? `${i + 1}. ${v.tr}` : '').filter(Boolean).join('\n');
  return { system: P.AI_SONG_SYSTEM, schema: P.AI_SONG_SCHEMA, maxTokens: 16000,
    content: `${headOf(s)}\n\nExplicação da música (contexto):\n${d.explain}\n\nLetra completa, com os versos numerados:\n${numbered}\n\n`
      + (prev ? `Versos já traduzidos (mantenha as mesmas escolhas):\n${prev}\n\n` : '')
      + `Traduza agora somente estes versos (${part.length}), um item para cada número: ${part.join(', ')}.` };
}
function applyChunk(d, part, txt) {   // returns how many verses it filled
  let got = 0;
  (JSON.parse(txt).lines || []).forEach(x => {
    if (!part.includes(x.n) || !x.tr || !x.tr.trim() || !d.verses[x.n - 1]) return;
    d.verses[x.n - 1] = { o: d.verses[x.n - 1].o, tr: x.tr.trim(), terms: (x.terms || []).filter(t => t && t.expr && t.meaning) };
    got++;
  });
  return got;
}
/* direct mode: one song at a time (streaming, with refusal fallback) */
async function aiSong(s, d) {
  await ai();
  resetAI(d);
  if (!d.explain) applyExplain(d, await ask(explainReq(s, d)));
  for (let tries = 0, part; (part = nextPart(d));) {
    if (!applyChunk(d, part, await ask(chunkReq(s, d, part))) && ++tries >= 3) throw new Error('tradução incompleta');
  }
}
/* batch mode: every song moves one step per round (explanation, then each chunk), each round is one batch */
async function aiBatch(songs) {
  const c = await ai();
  const fails = new Map();
  for (let round = 1; round <= 12; round++) {
    const reqs = [], meta = new Map();
    for (const { s, d } of songs) {
      if ((fails.get(s.id) || 0) >= 3 || !needsAI(d)) continue;
      resetAI(d);
      if (!d.explain) { reqs.push({ custom_id: s.id + '__x', params: paramsOf(explainReq(s, d)) }); meta.set(s.id + '__x', { s, d }); continue; }
      const part = nextPart(d); if (!part) continue;
      reqs.push({ custom_id: s.id + '__t', params: paramsOf(chunkReq(s, d, part)) }); meta.set(s.id + '__t', { s, d, part });
    }
    if (!reqs.length) break;
    const b = await c.messages.batches.create({ requests: reqs });
    console.log(`rodada ${round}: lote ${b.id} com ${reqs.length} pedidos`);
    let st;
    do { await wait(30000); st = await c.messages.batches.retrieve(b.id); process.stdout.write(`  processando ${st.request_counts.processing}, prontos ${st.request_counts.succeeded}, erros ${st.request_counts.errored}\r`); }
    while (st.processing_status !== 'ended');
    console.log('');
    for await (const r of await c.messages.batches.results(b.id)) {
      const m = meta.get(r.custom_id); if (!m) continue;
      const bad = () => fails.set(m.s.id, (fails.get(m.s.id) || 0) + 1);
      if (r.result.type !== 'succeeded') { bad(); continue; }
      try {
        const txt = textOf(r.result.message);
        if (m.part) { if (!applyChunk(m.d, m.part, txt)) bad(); } else applyExplain(m.d, txt);
        save(m.s.id, m.d);
      } catch { bad(); }
    }
    const left = songs.filter(x => needsAI(x.d)).length;
    console.log(`  faltam ${left} músicas · até agora ≈ US$ ${cost().toFixed(2)}`);
  }
  songs.filter(x => needsAI(x.d)).forEach(({ s }) => pending.set(s.id, `${s.artist} - ${s.title};IA incompleta (rode de novo)`));
}
/* editing pass (--polish): rewrites only the explanation, the translation stays. Bump EXPLAIN_ED to run it again. */
const EXPLAIN_ED = 1;
const needsPolish = d => !!d.explain && d.explainEd !== EXPLAIN_ED;
const polishReq = d => ({ system: P.AI_EXPLAIN_POLISH_SYSTEM, maxTokens: 6000, content: d.explain });
const shape = t => [(t.match(/^## /gm) || []).length, (t.match(/^- /gm) || []).length].join('/');
function applyPolish(d, txt) {   // keeps the old text when the edit lost a section or a list item
  txt = txt.replace(/^```(markdown)?\n|\n```$/g, '').trim();
  if (!txt || shape(txt) !== shape(d.explain)) throw new Error('revisão mudou a estrutura');
  d.explain = txt; d.explainEd = EXPLAIN_ED;
}
async function polishBatch(songs) {
  const c = await ai();
  const reqs = songs.map(({ s, d }) => ({ custom_id: s.id, params: paramsOf(polishReq(d)) }));
  if (!reqs.length) return;
  const b = await c.messages.batches.create({ requests: reqs });
  console.log(`revisão: lote ${b.id} com ${reqs.length} explicações`);
  let st;
  do { await wait(30000); st = await c.messages.batches.retrieve(b.id); process.stdout.write(`  processando ${st.request_counts.processing}, prontos ${st.request_counts.succeeded}, erros ${st.request_counts.errored}\r`); }
  while (st.processing_status !== 'ended');
  console.log('');
  const byId = new Map(songs.map(x => [x.s.id, x]));
  let good = 0; const bad = [];
  for await (const r of await c.messages.batches.results(b.id)) {
    const m = byId.get(r.custom_id); if (!m) continue;
    try {
      if (r.result.type !== 'succeeded') throw new Error(r.result.type);
      applyPolish(m.d, textOf(r.result.message)); save(m.s.id, m.d); good++;
    } catch (e) { bad.push(`${m.s.artist} - ${m.s.title}: ${e.message}`); }
  }
  console.log(`  revisadas ${good}, sem mudança por erro ${bad.length}${bad.length ? '\n  ' + bad.join('\n  ') : ''}`);
}
const cost = () => { const [pi, po] = PRICE[MODEL] || [0, 0]; return (usage.in * pi + usage.out * po) / 1e6 * (BATCH ? 0.5 : 1); };

/* ---------- main ---------- */
const fmt = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
let ok = 0, n = 0;
for (const s of list) {
  n++;
  const tag = `[${n}/${list.length}] ${s.artist} - ${s.title}`;
  if (pending.has(s.id) && !RETRY) { console.log(`${tag}  · pendente (${pending.get(s.id)}), use --retry`); continue; }
  const d = load(s.id) || { id: s.id };
  try {
    if (!d.lrc) {
      const L = await findLyrics(s);
      if (!L) throw new Error('sem letra sincronizada no LRCLIB');
      Object.assign(d, { lrc: L.syncedLyrics, lrclib: L.id, lrcDur: Math.round(L.duration), lrcAlbum: L.albumName || '' });
      await wait(300);
    }
    if (!d.yt) {
      const v = await findVideo(s, d.lrcDur);
      if (!v) throw new Error(`nenhum vídeo com ${fmt(d.lrcDur || s.dur)} que toque fora do YouTube`);
      Object.assign(d, { yt: v.id, ytTitle: v.title, ytChannel: v.channel, ytDur: v.dur });
    }
    save(s.id, d);
    if (DO_AI && !BATCH && needsAI(d)) { await aiSong(s, d); save(s.id, d); }
    if (POLISH && !BATCH && needsPolish(d)) {   // a failed edit keeps the old text and does not make the song pending
      try { await ai(); applyPolish(d, await ask(polishReq(d))); save(s.id, d); } catch (e) { console.log(`${tag}  revisão: ${e.message}`); }
    }
    pending.delete(s.id); ok++;
    console.log(`${tag}  ✓ ${d.yt} (${d.ytChannel}, ${fmt(d.ytDur)})${d.verses ? ' · IA ✓' : ''}`);
  } catch (e) {
    save(s.id, d);
    pending.set(s.id, `${s.artist} - ${s.title};${e.message}`);
    console.log(`${tag}  ✗ ${e.message}`);
  }
}

if (DO_AI && BATCH) await aiBatch(list.filter(s => !pending.has(s.id)).map(s => ({ s, d: load(s.id) })).filter(x => x.d && x.d.lrc && x.d.yt && needsAI(x.d)));

if (POLISH && BATCH) await polishBatch(list.filter(s => !pending.has(s.id)).map(s => ({ s, d: load(s.id) })).filter(x => x.d && needsPolish(x.d)));

/* index of every ready song in the CSV order (not just this run) */
const all = rows.filter(r => r[1] && r[3]).map(songOf);
const index = all.map(s => ({ s, d: load(s.id) })).filter(x => x.d && x.d.lrc && x.d.yt && !pending.has(x.s.id)).map(({ s, d }) => ({
  id: s.id, title: s.title, artist: s.artist, artists: s.artists, album: s.album || d.lrcAlbum || '', year: s.year, cover: s.cover,
  explicit: s.explicit, pop: s.pop, yt: d.yt, dur: d.ytDur, ai: !needsAI(d)
}));
/* public song files: no lyric text, only what the app adds on top of the LRCLIB lyric, by verse number */
const hashOf = vs => { let h = 5381; for (const ch of vs.join('\n')) h = (h * 33 + ch.codePointAt(0)) >>> 0; return h.toString(36); };
const keep = new Set(index.map(x => x.id + '.json'));
for (const f of fs.readdirSync(PUB)) if (!keep.has(f)) fs.unlinkSync(path.join(PUB, f));
for (const x of index) {
  const d = load(x.id), vs = versesOf(d.lrc);
  const pub = { id: x.id, lrclib: d.lrclib, n: vs.length, h: hashOf(vs) };
  if (!needsAI(d)) Object.assign(pub, { explain: d.explain, verses: d.verses.map(v => ({ tr: v.tr, terms: v.terms })) });
  const json = JSON.stringify(pub);
  fs.writeFileSync(path.join(PUB, x.id + '.json'), json);
  x.v = createHash('sha1').update(json).digest('base64url').slice(0, 8);   // content stamp: the app reloads the song when it changes
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ v: 1, built: new Date().toISOString(), songs: index }));
fs.writeFileSync(pendFile, 'id;música;motivo\n' + [...pending].map(([id, r]) => `${id};${r}`).join('\n') + '\n');
console.log(`\n${ok} prontas nesta rodada · ${index.length} no catálogo (${index.filter(x => x.ai).length} com IA) · ${pending.size} pendentes`);
if (usage.in || usage.out) console.log(`IA (${MODEL}${BATCH ? ', lote' : ''}): ${usage.in} tokens de entrada, ${usage.out} de saída ≈ US$ ${cost().toFixed(2)}`);
