// Katalog tutarlı mı: her modelin dosyası var mı, komşu, sistem, grup ve sayfadaki sayılar tutuyor mu
import fs from 'node:fs';
const D = new URL('../docs/', import.meta.url), oku = (f) => fs.readFileSync(new URL(f, D), 'utf8');
const { organlar, sistemler } = JSON.parse(oku('data/organs.json'));
const { gruplar, yapilar } = JSON.parse(oku('data/yapilar.json'));
JSON.parse(oku('data/kaynaklar.json'));
const org = new Set(organlar.map((o) => o.id)), grup = new Set(gruplar.map((g) => g.id)), hata = [];
for (const m of [...organlar, ...gruplar]) {
  const u = new URL(m.model, D);
  if (!fs.existsSync(u)) hata.push(`${m.id}: model yok (${m.model})`);
  else if (fs.statSync(u).size !== m.dosya) hata.push(`${m.id}: dosya boyutu katalogla aynı değil`);
}
for (const o of organlar) {
  if (!o.parcalar.length) hata.push(`${o.id}: parçası yok`);
  for (const k of o.komsular) if (!org.has(k)) hata.push(`${o.id}: bilinmeyen komşu ${k}`);
}
for (const s of sistemler) for (const id of s.organlar) if (!org.has(id)) hata.push(`${s.id}: bilinmeyen organ ${id}`);
for (const y of yapilar) {
  if (!grup.has(y.grup)) hata.push(`${y.id}: bilinmeyen grup ${y.grup}`);
  if (y.organ && !org.has(y.organ)) hata.push(`${y.id}: bilinmeyen organ ${y.organ}`);
}
const sayilar = `${organlar.length} organ, ${sistemler.length} sistem ve ${yapilar.length.toLocaleString('tr-TR')} yapı`;
if (!oku('index.html').includes(sayilar)) hata.push(`index.html'deki sayılar eski, doğrusu: ${sayilar}`);
console.log(hata.length ? hata.join('\n') : `Katalog tamam: ${sayilar}`);
process.exit(hata.length ? 1 : 0);
