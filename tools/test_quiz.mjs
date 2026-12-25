// Sınav mantığı: node test_quiz.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Quiz, ZORLUK, havuz, konular, secilenOrganlar, shuffle, siklar, soruSec } from '../docs/js/logic/quiz.js';
import { yaziliCevap } from '../docs/js/logic/yazili.js';
import { normalize } from '../docs/js/logic/matcher.js';
const { organlar, sistemler } = JSON.parse(fs.readFileSync(new URL('../docs/data/organs.json', import.meta.url)));
const byId = new Map(organlar.map((o) => [o.id, o]));
const eslesen = (list) => list.length === new Set(list.map((x) => normalize(x.ad))).size;

// Konular ve havuz
const kon = konular(sistemler);
assert.equal(kon.length, 11);
assert.equal(new Set(kon.flatMap((k) => k.organlar)).size, organlar.length, 'her organ bir konuda');
assert.equal(secilenOrganlar([], organlar, sistemler).length, organlar.length);
assert.deepEqual(secilenOrganlar(['organ:kalp'], organlar, sistemler).map((o) => o.id), ['kalp']);
const hepsi = havuz(organlar, 'kolay'), orta = havuz(organlar, 'orta');
assert.ok(eslesen(hepsi) && eslesen(orta), 'aynı ad iki kez sorulmaz');
assert.equal(havuz([byId.get('akciger')], 'orta').length, 8, 'kabuğa dokunulamaz'); assert.equal(havuz([byId.get('akciger')], 'zor').length, 13);

// Soru seçimi: sayı tutar, organlar bloklar hâlinde gelir, açık organla başlar
for (let i = 0; i < 300; i++) for (const n of [1, 5, 10, 20, hepsi.length]) {
  const s = soruSec(hepsi, n, { ilk: 'kalp' });
  assert.equal(s.length, n); assert.ok(eslesen(s)); assert.equal(s[0].organ, 'kalp');
  const gecis = s.filter((x, k) => k && x.organ !== s[k - 1].organ).length + 1;
  assert.equal(gecis, new Set(s.map((x) => x.organ)).size, 'aynı organ iki ayrı blokta gelmez');
  if (n === 10) assert.ok(gecis >= 4 && gecis <= 7);
}
assert.equal(soruSec(havuz([byId.get('dalak')], 'orta'), 10).length, 1);
assert.deepEqual([...shuffle([1, 2, 3, 4])].sort(), [1, 2, 3, 4]);

// Şıklar: her parça ve iki dil için dört farklı ad, biri doğru
for (const x of hepsi) for (const dil of ['tr', 'la']) {
  const s = siklar({ ...x, dil }, byId);
  assert.equal(new Set(s.map(normalize)).size, 4, x.ad); assert.ok(s.includes(dil === 'la' ? x.latince : x.ad));
}

// Cevap ve puan
const sor = (zorluk, dil = 'tr', id = 'kalp') => new Quiz(havuz([byId.get(id)], zorluk), { zorluk, dil, byId });
let q = sor('orta');
const baska = () => q.byId.get(q.soru.organ).parcalar.find((x) => x.key !== q.soru.key && x.latince !== q.soru.latince).key;
assert.equal(q.cevapla('yok'), null);
assert.equal(q.cevapla(q.soru.key).durum, 'dogru'); assert.equal(q.dogrular, 1); assert.equal(q.cevapla(q.soru.key), null, 'iki kez cevaplanmaz');
q.sonraki(); assert.equal(q.cevapla(baska()).durum, 'tekrar');
const r = q.cevapla(q.soru.key); assert.equal(r.durum, 'dogru'); assert.equal(r.ilk, false); assert.equal(q.dogrular, 1);
q.sonraki(); q.cevapla(baska()); assert.equal(q.cevapla(baska()).durum, 'yanlis');
q.sonraki(); q.goster(); q.goster(); assert.equal(q.yanlislar.length, 3);
while (!q.bitti) { q.sonraki(); if (!q.bitti) q.cevapla(q.soru.key); }
assert.equal(q.dogrular + q.yanlislar.length, q.sorular.length); assert.equal(q.soru, null);
q = sor('kolay');
const yanlis = q.soru.siklar.find((x) => x !== q.soru.ad);
assert.equal(q.cevapla(yanlis).durum, 'tekrar'); assert.equal(q.cevapla(yanlis), null, 'elenen şık yeniden seçilmez'); assert.equal(q.cevapla(q.soru.ad).durum, 'dogru');
q = sor('zor'); assert.equal(q.sure, ZORLUK.zor.sure);
assert.equal(q.cevapla(' ').durum, 'bos'); assert.equal(q.cevapla('zürafa').durum, 'yanlis'); assert.ok(q.cevaplandi);
q = sor('kolay', 'karisik', 'kafatasi'); assert.ok(q.sorular.every((s) => ['tr', 'la'].includes(s.dil)));
// Sol ve sağ aynı Latince adı taşıyorsa Latince soruda ikisi de doğru, Türkçede değil
const cift = { id: 'x', parcalar: [{ key: 'a', ad: 'Sol siyatik sinir', latince: 'Nervus ischiadicus' }, { key: 'b', ad: 'Sağ siyatik sinir', latince: 'Nervus ischiadicus' }] };
const c = (dil) => new Quiz([{ organ: 'x', ...cift.parcalar[0] }], { dil, byId: new Map([['x', cift]]) }).cevapla('b').durum;
assert.equal(c('tr'), 'tekrar'); assert.equal(c('la'), 'dogru');

// Yazılan cevap: her parçanın kendi adı doğru, aynı organdaki başka parçanın adı asla doğru değil
const yaz = (metin, id, ad, dil = 'tr') => { const o = byId.get(id), p = o.parcalar.find((x) => x.ad === ad); assert.ok(p, ad); return yaziliCevap(metin, { key: p.key, dil }, o, byId); };
const kotu = [];
for (const o of organlar) for (const p of o.parcalar) for (const b of o.parcalar) for (const dil of ['tr', 'la']) {
  const ad = dil === 'la' ? b.latince : b.ad, ayni = ad === (dil === 'la' ? p.latince : p.ad), s = yaziliCevap(ad, { key: p.key, dil }, o, byId);
  if (ayni ? s !== 'dogru' : s === 'dogru') kotu.push(`${o.id}: soru ${p.ad} (${dil}), yazılan ${ad} -> ${s}`);
}
assert.deepEqual(kotu, []);
for (const [metin, id, ad, beklenen, dil] of [
  ['mesane', 'mesane', 'İdrar kesesi', 'dogru'], ['idrar kesesı', 'mesane', 'İdrar kesesi', 'dogru'], ['mitral', 'kalp', 'Mitral kapak', 'dogru'], ['mitral kapağı', 'kalp', 'Mitral kapak', 'dogru'], ['mtiral kapak', 'kalp', 'Mitral kapak', 'dogru'],
  ['kapak', 'kalp', 'Mitral kapak', 'yanlis'], ['aort', 'kalp', 'Aort kapağı', 'yanlis'], ['aort', 'kalp', 'Aort', 'dogru'], ['kalp', 'kalp', 'Kalp toplardamarları', 'yanlis'], ['koroner atar damarlar', 'kalp', 'Koroner atardamarlar', 'dogru'],
  ['böbrek', 'bobrek', 'Sol böbrek', 'yon'], ['sağ böbrek', 'bobrek', 'Sol böbrek', 'yanlis'], ['sol bobrek', 'bobrek', 'Sol böbrek', 'dogru'], ['ren sinister', 'bobrek', 'Sol böbrek', 'dil'], ['ren sinister', 'bobrek', 'Sol böbrek', 'dogru', 'la'], ['sol böbrek', 'bobrek', 'Sol böbrek', 'dil', 'la'], ['ren', 'bobrek', 'Sol böbrek', 'yon', 'la'],
  ['üzengi', 'ickulak', 'Üzengi kemiği', 'dogru'], ['tiroid', 'tiroid', 'Tiroid bezi', 'dogru'], ['tiroid', 'tiroid', 'Tiroid kıkırdağı', 'yanlis'], ['inen aort', 'damarlar', 'Çıkan aort ve aort yayı', 'yanlis'], ['aort yayı', 'damarlar', 'Çıkan aort ve aort yayı', 'dogru'],
  ['göz akı', 'goz', 'Sklera (göz akı)', 'dogru'], ['sklera', 'goz', 'Sklera (göz akı)', 'dogru'], ['iris', 'goz', 'İris ve silier cisim', 'dogru'], ['patella', 'uyluk', 'Diz kapağı', 'dogru'], ['femur', 'uyluk', 'Femur başı', 'yanlis'], ['femur baş', 'uyluk', 'Femur başı', 'dogru'],
  ['lenf düğümleri', 'lenfdugum', 'Göğüs lenf düğümleri', 'yanlis'], ['koltuk altı lenf düğümü', 'lenfdugum', 'Koltuk altı ve kol lenf düğümleri', 'dogru'], ['valva mitralis', 'kalp', 'Mitral kapak', 'dogru', 'la'], ['valva mitrales', 'kalp', 'Mitral kapak', 'dogru', 'la'], ['valva', 'kalp', 'Mitral kapak', 'yanlis', 'la'],
]) assert.equal(yaz(metin, id, ad, dil), beklenen, `${metin} / ${ad}`);
console.log(`sınav testleri geçti: ${hepsi.length} parça, modelde bulmada ${orta.length}`);
