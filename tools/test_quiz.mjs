// Sınav mantığı: node test_quiz.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Quiz, quizItems, shuffle } from '../Corpus.Web/wwwroot/js/logic/quiz.js';
const kat = JSON.parse(fs.readFileSync(new URL('../Corpus.Web/Data/organs.json', import.meta.url)));
const organ = (id) => ({ mode: 'organ', organ: kat.organlar.find((o) => o.id === id) });
const kalp = quizItems(organ('kalp'));
assert.equal(kalp.length, 14);
assert.equal(quizItems(null).length, 0);
assert.equal(quizItems({ mode: 'system', peel: true, organs: [] }).length, 0);
assert.ok(quizItems(organ('akciger')).every((x) => !x.key.endsWith('_z')), 'kabuk sorulmaz');
assert.deepEqual([...shuffle([1, 2, 3, 4])].sort(), [1, 2, 3, 4]);
let q = new Quiz(kalp);
assert.equal(q.sorular.length, 10); assert.equal(new Set(q.sorular).size, 10);
const baska = () => kalp.find((x) => x.key !== q.soru.key).key;
assert.equal(q.cevapla(q.soru.key, 'tr').durum, 'dogru'); assert.equal(q.dogrular, 1);
assert.equal(q.cevapla(q.soru.key, 'tr'), null, 'iki kez cevaplanmaz');
q.sonraki(); assert.equal(q.cevapla(baska(), 'la').durum, 'tekrar');
const r = q.cevapla(q.soru.key, 'la'); assert.equal(r.durum, 'dogru'); assert.equal(r.ilk, false); assert.equal(q.dogrular, 1);
q.sonraki(); q.cevapla(baska(), 'tr'); assert.equal(q.cevapla(baska(), 'tr').durum, 'yanlis');
q.sonraki(); q.goster(); q.goster(); assert.equal(q.yanlislar.length, 3);
while (!q.bitti) { q.sonraki(); if (!q.bitti) q.cevapla(q.soru.key, 'tr'); }
assert.equal(q.dogrular + q.yanlislar.length, 10); assert.equal(q.soru, null);
// Sol ve sağ aynı Latince adı taşıyorsa Latince soruda ikisi de doğru, Türkçede değil
const cift = [{ key: 'a', ad: 'Sol siyatik sinir', latince: 'Nervus ischiadicus' }, { key: 'b', ad: 'Sağ siyatik sinir', latince: 'Nervus ischiadicus' }];
q = new Quiz(cift, { sorular: [cift[0]] }); assert.equal(q.cevapla('b', 'tr').durum, 'tekrar'); assert.equal(q.cevapla('b', 'la').durum, 'dogru');
console.log('sınav testleri geçti');
