// Índice de blocos (chunks) entre músicas: catalog/chunks.json
// Junta os termos de todas as músicas com IA pela forma base (expr),
// para reaproveitar construções e ligar versos de músicas diferentes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CAT = path.join(ROOT, 'catalog');
const index = JSON.parse(fs.readFileSync(path.join(CAT, 'index.json'), 'utf8'));

const keyOf = e => e.toLowerCase()
  .replace(/[’‘]/g, "'")
  .replace(/\s+/g, ' ')
  .replace(/^[\s"'“”.,!?;:]+|[\s"'“”.,!?;:]+$/g, '')
  .replace(/\b(someone|somebody|sb)\b/g, 'someone')
  .replace(/\b(something|sth)\b/g, 'something')
  .replace(/\bone's\b|\b(his|her|your|my|their)\b(?= own\b)/g, "one's");

const map = new Map();
let songs = 0;
for (const c of index.songs) {
  if (!c.ai) continue;
  const f = path.join(ROOT, 'tools', 'cache', 'songs', c.id + '.json');
  if (!fs.existsSync(f)) continue;
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  songs++;
  (d.verses || []).forEach((v, i) => (v.terms || []).forEach(t => {
    if (!t.expr) return;
    const k = keyOf(t.expr);
    if (!k) return;
    let e = map.get(k);
    if (!e) map.set(k, e = { expr: t.expr, kinds: {}, meaning: t.meaning, uses: [] });
    e.kinds[t.kind] = (e.kinds[t.kind] || 0) + 1;
    if (!e.uses.some(u => u.id === c.id && u.n === i + 1)) e.uses.push({ id: c.id, n: i + 1 });
  }));
}

const chunks = [...map.values()].map(e => ({
  expr: e.expr,
  kind: Object.entries(e.kinds).sort((a, b) => b[1] - a[1])[0][0],
  meaning: e.meaning,
  songs: new Set(e.uses.map(u => u.id)).size,
  uses: e.uses,
})).sort((a, b) => b.songs - a.songs || b.uses.length - a.uses.length || a.expr.localeCompare(b.expr));

fs.writeFileSync(path.join(CAT, 'chunks.json'), JSON.stringify({ v: 1, songs, chunks }));
const multi = chunks.filter(c => c.songs > 1);
console.log(`${songs} músicas · ${chunks.length} blocos · ${multi.length} aparecem em 2+ músicas`);
for (const c of multi.slice(0, 15)) console.log(`  ${c.songs}× [${c.kind}] ${c.expr}`);
