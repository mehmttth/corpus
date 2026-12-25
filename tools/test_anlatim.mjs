// Çalışma anlatımlarının denetimi: node test_anlatim.mjs
// Her adımın organı, parçası ve akış yolu katalogda var mı; her anlatımın kaynağı var mı?
import fs from 'node:fs';
const oku = (ad) => JSON.parse(fs.readFileSync(new URL(`../docs/data/${ad}`, import.meta.url), 'utf8'));
const { organlar, sistemler } = oku('organs.json'), { anlatimlar } = oku('anlatimlar.json');
const organ = new Map(organlar.map((o) => [o.id, o])), hatalar = [];
let adim = 0;
for (const a of anlatimlar) {
  const h = (m) => hatalar.push(`${a.id}: ${m}`);
  if (!organ.has(a.id) && !sistemler.some((s) => s.id === a.id)) h('organ ya da sistem yok');
  if (!a.baslik || !a.ozet) h('başlık ya da özet eksik');
  if (!a.kaynaklar.length || a.kaynaklar.some((k) => !k.ad || !/^https:\/\//.test(k.url))) h('kaynak eksik');
  const parca = (id, p) => organ.get(id)?.parcalar.some((x) => x.key === p);
  for (const p of a.kesit?.haric || []) if (!parca(a.id, p)) h(`kesitte ${p} yok`);
  a.adimlar.forEach((s, i) => {
    adim++;
    const n = `adım ${i + 1}`;
    if (!s.baslik || !s.metin) h(`${n}: metin eksik`);
    if (s.metin.length > 170) h(`${n}: altyazıya sığmaz (${s.metin.length} harf)`);
    if (!organ.has(s.organ)) return h(`${n}: ${s.organ} organı yok`);
    for (const p of s.parcalar) if (!parca(s.organ, p)) h(`${n}: ${s.organ}/${p} parçası yok`);
    for (const y of s.yollar || []) {
      if (y.noktalar ? y.noktalar.length < 2 || y.noktalar.flat().some((v) => !Number.isFinite(v)) : !organ.get(y.organ)?.akislar?.[y.akis]) h(`${n}: yol bozuk`);
    }
  });
}
if (hatalar.length) { console.error(hatalar.join('\n')); process.exit(1); }
console.log(`Anlatımlar tamam: ${anlatimlar.length} anlatım, ${adim} adım`);
