// Yapı araması denemesi: node test_struct.mjs
import fs from 'node:fs';
import { match, buildIndex, buildStructIndex, matchStructure, matchMissing } from '../Corpus.Web/wwwroot/js/logic/matcher.js';
const kat = JSON.parse(fs.readFileSync('../Corpus.Web/Data/organs.json', 'utf8'));
const atlas = JSON.parse(fs.readFileSync('../Corpus.Web/Data/yapilar.json', 'utf8'));
const idx = buildIndex(kat.organlar, kat.sistemler), sidx = buildStructIndex(atlas);
for (const q of process.argv.slice(2)) {
  const r = match(q, idx, kat.organlar, kat.sistemler);
  const m = matchMissing(q, kat.eksikler);
  const s = matchStructure(q, sidx);
  console.log(q.padEnd(22), '| organ:', r.status === 'ok' ? (r.kind === 'sistem' ? 'S ' + r.system.id : r.organ.id + (r.part ? '/' + r.part.key : '')) + ' ' + r.score.toFixed(2) : r.status,
    '| eksik:', m ? m.eksik.ad + ' ' + m.score.toFixed(2) : '-', '| yapı:', s ? `${s.label} (${s.items.length}) ${s.score.toFixed(2)}` : '-');
}
