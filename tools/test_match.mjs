import fs from 'node:fs';
const { match, buildIndex } = await import(new URL('../Corpus.Web/wwwroot/js/logic/matcher.js', import.meta.url));
const { organlar, sistemler } = JSON.parse(fs.readFileSync(new URL('../Corpus.Web/Data/organs.json', import.meta.url)));
const idx = buildIndex(organlar, sistemler);
const qs = ['akciğer','akcigr','lung','sağ akciğer','kalp','yürek','ejderha kalbi','uyluk kemiği','femur','kafatası','beyin','mitral kapak','böbrek','bobrek','sağ böbrek','pankreas','pankreaz','dalak','mide','yemek borusu','safra kesesi','karaciğer','bağırsak','kalın bağırsak','apendiks','mesane','idrar kesesi','aort','diyafram','gırtlak','ses telleri','iskelet','omurga','kaburga',
  'solunum','solunum sistemi','akciğer sistemi','dolaşım','dolaşım sistemi','damar sistemi','sindirim sistemi','boşaltım','boşaltım sistemi','iskelet sistemi','sinir sistemi','dragon','asdf'];
for (const q of qs) { const r = match(q, idx, organlar, sistemler); console.log(q.padEnd(20), r.status, r.kind||'', r.organ?.id||r.system?.id||'', r.part?.key||'', (r.focus||[]).join('+'), r.suggestions? r.suggestions.map(o=>o.ad).join(', '):''); }
