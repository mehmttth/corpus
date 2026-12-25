// Corpus 2 model üretimi: vücut koordinatlı organlar, iskelet, akış yolları, boyutlar ve sistemler.
// Kullanım: node build_body.mjs <dagno_model_klasörü> <z_anatomy_klasörü> <hra_klasörü>
//   <dagno_model_klasörü>: @dagno/anatomy-model paketindeki model/ klasörü (atlas.json + body-*.bin.gz)
//   <z_anatomy_klasörü>, <hra_klasörü>: ek_kaynak.mjs'in başında anlatılan dosyalar
// Çıktı: ../docs/models/<id>.glb, ../docs/data/organs.json güncellenir.
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO, Document } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { organs, existing, systems, missing } from './spec_body.mjs';
import { organs as eskiOrganlar } from './spec.mjs';
import { tr } from './tr.mjs';
import { la } from './la.mjs';
import { zAnatomy, hizala, hra } from './ek_kaynak.mjs';
import { sade, trEk, laEk, HALK_EK } from './ek_ad.mjs';
import { weld, incelt, alan, enBuyuk, boruY, derle, yumusat, normaller } from './yuzey.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const MODELS = path.join(ROOT, 'models');
const [dagnoDir, zDir, hraDir] = process.argv.slice(2);
if (!hraDir) { console.error('Kullanım: node build_body.mjs <dagno_model_klasörü> <z_anatomy_klasörü> <hra_klasörü>'); process.exit(1); }
await MeshoptSimplifier.ready;

// --- BodyParts3D (dagno paketi) ---
const atlas = JSON.parse(fs.readFileSync(path.join(dagnoDir, 'atlas.json'), 'utf8'));
const chunkCache = new Map();
const chunk = (i) => {
  if (!chunkCache.has(i)) chunkCache.set(i, zlib.gunzipSync(fs.readFileSync(path.join(dagnoDir, atlas.chunks[i].gzip))));
  return chunkCache.get(i);
};
const partsByName = new Map();
for (const p of atlas.parts) { if (!partsByName.has(p.name)) partsByName.set(p.name, []); partsByName.get(p.name).push(p); }
const partById = new Map(atlas.parts.map((p) => [p.id, p]));
const conceptByName = new Map(atlas.concepts.map((c) => [c.name, c]));

// --- Ek kaynaklar: Z-Anatomy (beden koordinatına hizalanır) ve Human Reference Atlas ---
const Z = zAnatomy(zDir), HRA = await hra(hraDir);
{ const h = hizala(Z, atlas.parts); for (const [id, l] of Z.geo) Z.geo.set(id, l.map(h)); }
// z: yapının ya da üst gruplarından birinin kimliğiyle eşleşen düzenli ifade
const zSec = (src) => [...Z.geo.keys()].filter((id) => Z.ata(id).some((a) => src.z.test(a)) && !(src.haric && src.haric.test(id)) && (!src.taraf || Z.taraf(id) === src.taraf));

function dagnoGeom(p) {
  const buf = chunk(p.chunk);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const pos = new Float32Array(ab, p.positions, p.vertexCount * 3);
  const nq = new Int16Array(ab, p.normals, p.vertexCount * 3);
  const nor = new Float32Array(nq.length);
  for (let i = 0; i < nq.length; i++) nor[i] = Math.max(-1, nq[i] / 32767);
  const idx = new Uint32Array(ab, p.indices, p.indexCount);
  return { pos: Float32Array.from(pos), nor, idx: Uint32Array.from(idx), srcs: ['BodyParts3D: ' + p.name] };
}

// Kasları bölgeye ayır: parçanın kutu merkezine göre (metre; +y yukarı, +x vücudun solu)
function alanOf(p) {
  const cx = (p.bounds[0][0] + p.bounds[1][0]) / 2, cy = (p.bounds[0][1] + p.bounds[1][1]) / 2;
  if (cy > 1.47) return 'bas';
  if (Math.abs(cx) > 0.15 && cy > 0.7) return 'kol';
  if (cy < 0.98) return 'bacak';
  return 'govde';
}

function resolve(src) {
  if (src.z) { const l = zSec(src); if (!l.length) throw new Error('boş kaynak: ' + src.z); return l.flatMap((id) => Z.geo.get(id)); }
  if (src.h) return src.h.flatMap((n) => { if (!HRA.has(n)) throw new Error('HRA parçası yok: ' + n); return HRA.get(n); });
  if (src.sistem) {
    const pool = atlas.parts.filter((p) => p.system === src.sistem && !/papillary/i.test(p.name) && !(src.haric && src.haric.test(p.name)) && (!src.alan || alanOf(p) === src.alan));
    return pool.map(dagnoGeom);
  }
  if (src.d) return src.d.flatMap((n) => { const ps = partsByName.get(n); if (!ps) throw new Error('parça yok: ' + n); return ps.map(dagnoGeom); });
  let pool = src.c ? conceptByName.get(src.c).elements.map((id) => partById.get(id)).filter(Boolean) : atlas.parts;
  if (src.f) pool = pool.filter((p) => p.name.toLowerCase().includes(src.f));
  if (src.rx) pool = pool.filter((p) => src.rx.test(p.name));
  const seen = new Set(); pool = pool.filter((p) => !seen.has(p.id) && seen.add(p.id));
  if (!pool.length) throw new Error('boş kaynak: ' + JSON.stringify(src) + String(src.rx || ''));
  return pool.map(dagnoGeom);
}

function merge(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.pos.length / 3; ni += g.idx.length; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const g of list) { pos.set(g.pos, ov * 3); nor.set(g.nor, ov * 3); for (let i = 0; i < g.idx.length; i++) idx[oi + i] = g.idx[i] + ov; ov += g.pos.length / 3; oi += g.idx.length; }
  return { pos, nor, idx, srcs: [...new Set(list.flatMap((g) => g.srcs))] };
}
const geomOf = (srcs) => merge(srcs.flatMap(resolve));

function bounds(pos) {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i + k]); mx[k] = Math.max(mx[k], pos[i + k]); }
  return { mn, mx, ctr: [0, 1, 2].map((k) => (mn[k] + mx[k]) / 2), ext: [0, 1, 2].map((k) => mx[k] - mn[k]) };
}

// Üçgen sayısını düşür (iskelet gibi büyük parçalar için)
function simplify(g, ratio, err = 0.02) {
  g = weld(g);
  const target = Math.max(120, Math.floor((g.idx.length * ratio) / 3) * 3);
  const out = MeshoptSimplifier.simplify(g.idx, g.pos, 3, target, err, err > 0.02 ? [] : ['LockBorder']);
  const idx = out[0] || out;
  const map = new Map(); const pos = [], nor = [], o = [];
  for (const i of idx) {
    if (!map.has(i)) { map.set(i, map.size); pos.push(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]); nor.push(g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2]); }
    o.push(map.get(i));
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(o), srcs: g.srcs };
}

// Organın üçgen bütçesini kaynak parçalara yüzey alanına göre paylaştır: sık olanı sadeleştir, seyrek olanı incelt.
// Böylece büyük kemikler köşeli kalmaz, küçük kemikler de bütçeyi yemez.
function dengele(listeler, butce, hata, sadelestir) {
  const w = listeler.map((l) => l.map((g) => Math.sqrt(alan(g))));
  const top = w.flat().reduce((a, b) => a + b, 0);
  return listeler.map((l, i) => merge(l.map((g, j) => {
    const t = g.idx.length / 3, n = Math.max(200, Math.min(9000, (butce * w[i][j]) / top));
    if (t > n * 1.15) return sadelestir ? simplify(g, n / t, hata) : g;
    return incelt(g, Math.min(n, t * 8));
  })));
}

// Boru biçimli bir yapının orta çizgisi: uzun eksen boyunca dilimlerin ağırlık merkezleri
function centerline(pos, axis, dir, bins = 22) {
  const k = { x: 0, y: 1, z: 2 }[axis];
  const b = bounds(pos);
  const acc = Array.from({ length: bins }, () => [0, 0, 0, 0]);
  for (let i = 0; i < pos.length; i += 3) {
    const t = Math.min(bins - 1, Math.floor(((pos[i + k] - b.mn[k]) / (b.ext[k] || 1)) * bins));
    acc[t][0] += pos[i]; acc[t][1] += pos[i + 1]; acc[t][2] += pos[i + 2]; acc[t][3]++;
  }
  let pts = acc.filter((a) => a[3] > 0).map((a) => [a[0] / a[3], a[1] / a[3], a[2] / a[3]]);
  if (dir < 0) pts = pts.reverse();
  return pts;
}

const r4 = (v) => Math.round(v * 1e4) / 1e4;
const cm = (ext) => ext.map((v) => Math.round(v * 1000) / 10); // metre -> cm, 1 ondalık

async function writeGlb(id, parts) {
  const doc = new Document(); const buf = doc.createBuffer(); const scene = doc.createScene(id + '_sahne');
  const root = doc.createNode(id + '_kok'); scene.addChild(root); // kök adı parça adıyla çakışmasın
  for (const { key, pos, nor, idx } of parts) {
    const nv = pos.length / 3;
    const prim = doc.createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(nor).setBuffer(buf))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(nv < 65535 ? Uint16Array.from(idx) : idx).setBuffer(buf));
    root.addChild(doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(prim)));
  }
  const bin = await new NodeIO().writeBinary(doc);
  fs.writeFileSync(path.join(MODELS, id + '.glb'), bin);
  return bin.length;
}

const orgPath = path.join(ROOT, 'data', 'organs.json');
const data = JSON.parse(fs.readFileSync(orgPath, 'utf8'));
// Tanımı kalkan organlar katalogdan ve model klasöründen de silinir
data.organlar = data.organlar.filter((o) => existing[o.id] || organs.some((x) => x.id === o.id));
for (const f of fs.readdirSync(MODELS)) if (f.endsWith('.glb') && !data.organlar.some((o) => o.id + '.glb' === f)) fs.unlinkSync(path.join(MODELS, f));
const byId = new Map(data.organlar.map((o) => [o.id, o]));

// --- 1) Var olan organların vücuttaki yeri ---
const io = new NodeIO();
const KALP_KESIM = 1.205; // metre: kalbin hemen altı
// Alt ana toplardamarın iki parçası tek, kesintisiz bir boru olur
function borula(l) {
  const v = l.filter((g) => g.srcs[0].endsWith(': Inferior vena cava')); if (!v.length) return l;
  const b = v.map((g) => bounds(g.pos));
  return [boruY(v, Math.min(...b.map((x) => x.mn[1])), Math.max(...b.map((x) => x.mx[1])), 90), ...l.filter((g) => !v.includes(g))];
}
const duzle = (g, hedef, tur) => { g = incelt(g, hedef); g = yumusat(g, tur); return { ...g, nor: normaller(g.pos, g.idx) }; };
const oku = (n) => { const p = n.getMesh().listPrimitives()[0]; return { pos: Float32Array.from(p.getAttribute('POSITION').getArray()), nor: Float32Array.from(p.getAttribute('NORMAL').getArray()), idx: Uint32Array.from(p.getIndices().getArray()) }; };
function yaz(doc, n, g) {
  const p = n.getMesh().listPrimitives()[0], buf = doc.getRoot().listBuffers()[0];
  for (const ad of p.listSemantics()) p.getAttribute(ad).dispose(); p.getIndices().dispose();
  p.setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(g.pos).setBuffer(buf))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(g.nor).setBuffer(buf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(g.pos.length / 3 < 65535 ? Uint16Array.from(g.idx) : g.idx).setBuffer(buf));
}
// Uyluk bölgeleri birbirine açık kenarla değer: birlikte inceltilip geri ayrılır, aralarında çizgi kalmaz
function uyluguIncelt(doc, nodes) {
  const gl = nodes.map(oku); if (gl.reduce((n, g) => n + g.idx.length / 3, 0) > 12000) return;
  const m = merge(gl.map((g) => ({ ...g, srcs: [] }))); m.etiket = gl.flatMap((g, i) => Array(g.idx.length / 3).fill(i));
  const y = incelt(m, 20000);
  nodes.forEach((n, i) => { const idx = []; y.etiket.forEach((e, t) => { if (e === i) idx.push(y.idx[t * 3], y.idx[t * 3 + 1], y.idx[t * 3 + 2]); }); yaz(doc, n, derle({ pos: y.pos, nor: y.nor, idx: new Uint32Array(idx) })); });
}
for (const [id, spec] of Object.entries(existing)) {
  const o = byId.get(id); if (!o) throw new Error('organ yok: ' + id);
  const doc = await io.read(path.join(MODELS, o.id + '.glb'));
  const nodes = doc.getRoot().listNodes().filter((n) => n.getMesh());
  const posOf = (n) => n.getMesh().listPrimitives()[0].getAttribute('POSITION').getArray();
  const refNodes = spec.ref === '*' ? nodes : nodes.filter((n) => n.getName() === spec.ref);
  if (!refNodes.length) throw new Error('referans parça yok: ' + id + '/' + spec.ref);
  const gb = bounds(merge(refNodes.map((n) => ({ pos: posOf(n), nor: new Float32Array(posOf(n).length), idx: new Uint32Array(0), srcs: [] }))).pos);
  const bb = bounds(geomOf(spec.src).pos);
  // glb = (beden - merkez) * ölçek
  const s = (gb.ext[0] / bb.ext[0] + gb.ext[1] / bb.ext[1] + gb.ext[2] / bb.ext[2]) / 3;
  const merkez = [0, 1, 2].map((k) => bb.ctr[k] - gb.ctr[k] / s);
  o.yer = { merkez: merkez.map(r4), olcek: r4(s) };
  o.komsular = spec.komsular;
  // Kalp: ana toplardamarlar eskiden üçgen üçgen atılarak kısaltılmıştı, ucu püsküllüydü; kesitlerinden yeniden örülür
  if (id === 'kalp') {
    const n = nodes.find((x) => x.getName() === 'alt_ana_toplardamar');
    const parca = resolve({ d: ['Inferior vena cava'] }), ust = Math.max(...parca.map((g) => bounds(g.pos).mx[1]));
    const g = boruY(parca, KALP_KESIM, ust);
    const pos = new Float32Array(g.pos.length);
    for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) pos[i + k] = (g.pos[i + k] - merkez[k]) * s;
    yaz(doc, n, { ...g, pos });
  }
  // Az üçgenli parçaları incelt (yeniden çalıştırınca bir şey değişmez)
  if (id === 'uyluk') uyluguIncelt(doc, nodes);
  else {
    const gl = nodes.map(oku), w = gl.map((g) => Math.sqrt(alan(g))), top = w.reduce((a, c) => a + c, 0);
    nodes.forEach((n, i) => { const t = gl[i].idx.length / 3, h = Math.min(8000, t * 6, (90000 * w[i]) / top); if (n.getName() !== 'alt_ana_toplardamar' && t < h * 0.8) yaz(doc, n, incelt(gl[i], h)); });
  }
  fs.writeFileSync(path.join(MODELS, o.id + '.glb'), await io.writeBinary(doc));
  // Parça boyutları (cm)
  const all = [];
  for (const n of nodes) {
    const b = bounds(posOf(n)); all.push(posOf(n));
    const p = o.parcalar.find((x) => x.key === n.getName());
    if (p) p.boyut = cm(b.ext.map((v) => v / s));
  }
  o.boyut = cm(bounds(merge(all.map((pos) => ({ pos, nor: new Float32Array(pos.length), idx: new Uint32Array(0), srcs: [] }))).pos).ext.map((v) => v / s));
  console.log('yer', id, o.yer, 'boyut', o.boyut);
}
// Akciğer: "solunum" ve "nefes" artık solunum sistemini açar
{
  const a = byId.get('akciger');
  a.esanlamlilar = a.esanlamlilar.filter((s) => !['solunum', 'nefes'].includes(s));
  // Akciğerde hava akışı: soluk borusundan aşağı
}

// --- 2) Yeni organlar ---
for (const spec of organs) {
  const kaynak = spec.parcalar.map((p) => borula(p.src.flatMap(resolve)).map((g) => (p.tekParca ? enBuyuk(g) : g)));
  const dengeli = dengele(kaynak, spec.ucgen || 60000, spec.hata || 0.02, !!spec.ucgen);
  const parts = spec.parcalar.map((p, i) => ({ spec: p, g: p.yumusat ? duzle(dengeli[i], 0, p.yumusat) : dengeli[i] }));
  const all = merge(parts.map((x) => x.g));
  const b = bounds(all.pos);
  const s = 2.2 / Math.max(...b.ext);
  const norm = (pos) => { const out = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) out[i + k] = (pos[i + k] - b.ctr[k]) * s; return out; };
  const size = await writeGlb(spec.id, parts.map(({ spec: p, g }) => ({ key: p.key, pos: norm(g.pos), nor: g.nor, idx: g.idx })));
  const tris = parts.reduce((n, x) => n + x.g.idx.length / 3, 0);
  console.log(spec.id, 'üçgen', tris, (size / 1024).toFixed(0), 'KB');

  const akislar = (spec.akislar || []).map((a) => {
    const g = geomOf(a.src);
    const yol = centerline(norm(g.pos), a.eksen, a.yon).map((p) => p.map(r4));
    return { renk: a.renk, yol };
  });

  // Gizli parça varsa kadraj yalnızca görünenlere göre kurulur
  const acik = parts.filter((x) => !x.spec.gizli), g = acik.length < parts.length && bounds(merge(acik.map((x) => x.g)).pos);

  const entry = {
    id: spec.id, ad: spec.ad, latince: spec.latince, esanlamlilar: spec.esanlamlilar, canli: spec.canli,
    ozet: spec.ozet, model: 'models/' + spec.id + '.glb', yerTutucu: false,
    kaynaklar: [...new Set(parts.flatMap((x) => x.g.srcs).map((s) => s.split(':')[0]))],
    kaynakParcalar: new Set(parts.flatMap((x) => x.g.srcs)).size,
    yer: { merkez: b.ctr.map(r4), olcek: r4(s) },
    boyut: cm(b.ext),
    ...(g ? { gorunen: { kay: g.ctr.map((v, k) => r4(v - b.ctr[k])), boyut: cm(g.ext) } } : {}),
    komsular: spec.komsular || [],
    ...(spec.iskelet ? { iskelet: true } : {}),
    ...(akislar.length ? { akislar } : {}),
    ...(spec.arka ? { arka: spec.arka } : {}),
    parcalar: parts.map(({ spec: p, g }) => ({
      key: p.key, ad: p.ad, latince: p.latince, ...(p.esanlamlilar && { esanlamlilar: p.esanlamlilar }), aciklama: p.aciklama, renk: p.renk, tur: p.tur, kabuk: false, yaklasik: false,
      ...(p.siluet ? { siluet: true } : {}), ...(p.gizli ? { gizli: true } : {}),
      boyut: cm(bounds(g.pos).ext), ...(p.ac ? { ac: p.ac } : {}),
    })),
  };
  if (byId.has(spec.id)) data.organlar[data.organlar.indexOf(byId.get(spec.id))] = entry;
  else data.organlar.push(entry);
  byId.set(spec.id, entry);
}

// Akciğer ve kalp için de akış yolu (hava ve kan)
{
  const a = byId.get('akciger');
  const toGlb = (o, pos) => { const out = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) out[i + k] = (pos[i + k] - o.yer.merkez[k]) * o.yer.olcek; return out; };
  a.akislar = [
    { renk: '#bfe9ff', yol: centerline(toGlb(a, geomOf([{ d: ['Trachea'] }]).pos), 'y', -1).map((p) => p.map(r4)) },
    { renk: '#bfe9ff', yol: centerline(toGlb(a, geomOf([{ d: ['Right main bronchus proper'] }]).pos), 'y', -1, 10).map((p) => p.map(r4)) },
    { renk: '#bfe9ff', yol: centerline(toGlb(a, geomOf([{ d: ['Left main bronchus'] }]).pos), 'x', 1, 10).map((p) => p.map(r4)) },
  ];
}

// --- 3) Sistemler ---
data.sistemler = systems.map((s) => {
  for (const id of s.organlar) if (!byId.has(id)) throw new Error('sistemde bilinmeyen organ: ' + id);
  return s;
});
// Modeller doğrudan .glb olarak sunulur; dosya boyutu ilerleme çubuğu ve önbellek sürümü için
for (const o of data.organlar) {
  o.model = 'models/' + o.id + '.glb';
  o.dosya = fs.statSync(path.join(MODELS, o.id + '.glb')).size;
}

// --- 4) Yapı atlası: veri setindeki her yapı ayrı aranabilir ve gösterilebilir ---
// Yapılar gruplara (kemik, kas, atardamar...) ayrılır; her grup tek bir GLB'dir, sayfa yalnızca gerekeni yükler.
// Koordinatlar vücut koordinatıdır (metre), ortalanmaz.
const GRUPLAR = [
  { id: 'kemik', ad: 'Kemikler', sistemler: ['skeletal'], oran: 0.3, tur: 'kemik', renk: '#efe4cc' },
  { id: 'kas', ad: 'Kaslar', sistemler: ['muscular'], oran: 0.25, hata: 0.06, tur: 'kas', renk: '#c45b5b' },
  { id: 'arter', ad: 'Atardamarlar', sistemler: ['arterial'], oran: 0.35, tur: 'arter', renk: '#d7353d' },
  { id: 'ven', ad: 'Toplardamarlar', sistemler: ['venous'], oran: 0.35, tur: 'ven', renk: '#3d58c2' },
  { id: 'sinir', ad: 'Sinir sistemi', sistemler: ['nervous'], oran: 0.3, tur: 'beyin', renk: '#e8c58f' },
  { id: 'kalp', ad: 'Kalp ve kalp kapakları', sistemler: ['cardiac'], oran: 0.5, tur: 'kas', renk: '#b8474a' },
  { id: 'duyu', ad: 'Duyu organları', sistemler: ['sensory'], oran: 0.5, tur: 'organ', renk: '#d9a07a' },
  { id: 'solunum', ad: 'Solunum yolları', sistemler: ['respiratory'], oran: 0.5, tur: 'kikirdak', renk: '#7fd1c7' },
  { id: 'sindirim', ad: 'Sindirim organları', sistemler: ['digestive'], oran: 0.5, tur: 'organ', renk: '#d88c84' },
  { id: 'diger', ad: 'Diğer organlar ve bağlar', sistemler: ['urinary', 'reproductive', 'endocrine', 'lymphatic', 'connective'], oran: 0.5, tur: 'organ', renk: '#d9a07a' },
];

// Hangi yapı hangi hazır organın içinde: geniş organlar (iskelet, kaslar) en sona
const organOf = new Map();
const kaydet = (id, srcs) => { for (const src of srcs) { if (src.s || src.o || src.h || (src.z && !(src.z instanceof RegExp))) continue; for (const g of resolve(src)) for (const n of g.srcs) { const name = n.replace(/^[^:]+: /, ''); if (!organOf.has(name)) organOf.set(name, id); } } };
for (const o of eskiOrganlar) for (const p of o.parcalar) if (p.src) kaydet(o.id, p.src);
organOf.set('Right femur', 'uyluk'); organOf.set('Right patella', 'uyluk');
const genis = ['iskelet', 'kaslar'];
for (const o of [...organs.filter((x) => !genis.includes(x.id)), ...organs.filter((x) => genis.includes(x.id))]) for (const p of o.parcalar) kaydet(o.id, p.src);

// Halk arasındaki adlar: "pazı", "kürek kemiği" gibi aramalar da bulsun (yön sözcüğü olmadan, küçük harf)
const HALK = {
  'biceps brachii': ['pazı kası', 'pazı', 'biseps'], 'triceps brachii': ['triseps', 'arka kol kası'],
  deltoid: ['omuz kası'], gastrocnemius: ['baldır kası', 'baldır'], soleus: ['baldır kası'],
  'gluteus maximus': ['büyük kalça kası', 'kalça kası', 'popo kası'], 'pectoralis major': ['büyük göğüs kası', 'göğüs kası'],
  'rectus abdominis': ['karın kası', 'düz karın kası', 'six pack'], 'latissimus dorsi': ['geniş sırt kası', 'sırt kası', 'kanat kası'],
  trapezius: ['trapez kası', 'trapez'], sternocleidomastoid: ['boyun kası', 'göğüs köprücük kası'], masseter: ['çiğneme kası'],
  'rectus femoris': ['ön uyluk kası', 'quadriceps'], sartorius: ['terzi kası'], 'tibialis anterior': ['ön kaval kası'],
  femur: ['uyluk kemiği'], humerus: ['pazı kemiği', 'kol kemiği'], tibia: ['kaval kemiği'], fibula: ['kamış kemiği'],
  radius: ['döner kemik', 'önkol kemiği'], ulna: ['dirsek kemiği'], scapula: ['kürek kemiği'], clavicle: ['köprücük kemiği'],
  patella: ['diz kapağı', 'diz kapağı kemiği'], sternum: ['göğüs kemiği', 'iman tahtası'], mandible: ['alt çene', 'çene kemiği'],
  'hyoid bone': ['dil kemiği'], sacrum: ['sağrı kemiği'], coccyx: ['kuyruk sokumu', 'kuyruk sokumu kemiği'],
  calcaneus: ['topuk kemiği'], talus: ['aşık kemiği'], 'hip bone': ['kalça kemiği', 'leğen kemiği'], maxilla: ['üst çene', 'üst çene kemiği'],
  'frontal bone': ['alın kemiği'], 'occipital bone': ['art kafa kemiği'], 'parietal bone': ['yan kafa kemiği'], 'temporal bone': ['şakak kemiği'],
  'zygomatic bone': ['elmacık kemiği'], 'nasal bone': ['burun kemiği'], atlas: ['birinci boyun omuru'], axis: ['ikinci boyun omuru'],
  'common carotid artery': ['şah damarı', 'karotis'], 'internal jugular vein': ['boyun toplardamarı'],
  'great saphenous vein': ['büyük safen ven', 'bacak toplardamarı'], 'femoral artery': ['uyluk atardamarı'],
  'subclavian artery': ['köprücük altı atardamarı'], 'radial artery': ['nabız atardamarı', 'bilek atardamarı'],
  'optic nerve': ['görme siniri'], hippocampus: ['hipokampus'], amygdala: ['amigdala'], thalamus: ['talamus'], hypothalamus: ['hipotalamus'],
  cerebellum: ['beyincik'], pons: ['köprü'], 'medulla oblongata': ['omurilik soğanı'], 'corpus callosum': ['nasırsı cisim'],
  insula: ['insula'], 'caudate nucleus': ['kuyruklu çekirdek'], lens: ['göz merceği'], iris: ['iris'], cornea: ['kornea'],
  'lacrimal gland': ['gözyaşı bezi'], tongue: ['dil'], 'external ear': ['kulak kepçesi'], 'adrenal gland': ['böbreküstü bezi', 'adrenal'],
  diaphragm: ['diyafram'], 'thoracic aorta': ['göğüs aortu'], 'abdominal aorta': ['karın aortu'],
};
const sideless = (n) => n.replace(/^(left|right) /i, '').replace(/ of (left|right) /i, ' of ');

// Karaciğer segmentleri veri setinde 'venous' diye etiketli ama karaciğer dokusunun kendisi
const grupSistemi = (p) => (/^Hepatovenous segment/.test(p.name) ? 'digestive' : p.system);

const EXACT = new Set(atlas.parts.map((p) => sideless(p.name).toLowerCase()));
const atlasDir = path.join(MODELS, 'atlas');
fs.mkdirSync(atlasDir, { recursive: true });
const yapilar = [];
let ekSay = 0;
const ATLAS_EK = {
  kemik: [{ z: /^skeletal\.auditory_ossicles$/ }],
  kas: [{ z: /^muscular\.(masticatory_muscles|epicranius_muscle|facial_muscles)$/ }],
  sinir: [{ z: /^nervous\.(spinal_cord|autonomic_division_of_peripheral_nervous_system|peripheral_nervous_system)$/, haric: /central_canal|\.(optic|ophthalmic|trochlear)_nerve/ }],
  duyu: [{ z: /^nervous\.ear$/ }],
  solunum: [{ z: /^visceral\.(mucosa_of_nasal_cavity|pharynx)$/ }],
  sindirim: [{ z: /^visceral\.(major_salivary_glands|gingiva|soft_palate|uvula_of_palate)$/, haric: /\.(submandibular|sublingual)_gland/ }],
  diger: [{ z: /^(visceral\.(thyroid_gland|parathyroid_glands)|lymphoid\.(lymph_nodes|pharyngeal_lymphoid_ring))$/ }],
};
const gruplar = [];
for (const gr of GRUPLAR) {
  const byName = new Map();
  for (const p of atlas.parts) if (gr.sistemler.includes(grupSistemi(p))) { if (!byName.has(p.name)) byName.set(p.name, []); byName.get(p.name).push(p); }
  const nodes = [];
  for (const [name, ps] of byName) {
    let g = merge(ps.map(dagnoGeom));
    const t = g.idx.length / 3, hedef = Math.max(t * gr.oran, Math.min(t, 700));
    if (t > hedef) g = simplify(g, hedef / t, gr.hata || 0.02);
    if (!['kas', 'arter', 'ven', 'sinir', 'duyu'].includes(gr.id)) g = incelt(g, Math.min(1500, (g.idx.length / 3) * 4));
    const id = 'y' + (yapilar.length + 1);
    const b = bounds(g.pos);
    nodes.push({ key: id, pos: g.pos, nor: g.nor, idx: g.idx });
    const base = sideless(name);
    // Tam karşılığı yoksa (biceps brachii yalnızca başları hâlinde var) adı içeren yapılara da ver
    const bl = base.toLowerCase();
    const halk = HALK[bl] || (() => { const k = Object.keys(HALK).find((h) => !EXACT.has(h) && new RegExp(`\\b${h}$`).test(bl)); return k && HALK[k]; })();
    // Çevirisi olmayan ad ("scapula") yerine bilinen Türkçe adı ("kürek kemiği") yazılır; Latincesi ayrıca gösterilir
    const turkce = HALK[bl] && tr(base).toLowerCase() === bl ? HALK[bl][0] : null;
    const yon = /^left /i.test(name) ? 'Sol ' : /^right /i.test(name) ? 'Sağ ' : '';
    const buyuk = (t) => t.charAt(0).toLocaleUpperCase('tr') + t.slice(1);
    const latince = la(base);
    yapilar.push({
      id, ad: turkce ? (yon ? yon + turkce : buyuk(turkce)) : tr(name), en: name, grup: gr.id, merkez: b.ctr.map(r4), boyut: cm(b.ext),
      ...(base !== name ? { taban: turkce ? buyuk(turkce) : tr(base), tabanEn: base } : {}),
      ...(latince ? { latince } : {}),
      ...(halk ? { halk } : {}),
      ...(organOf.has(name) ? { organ: organOf.get(name) } : {}),
    });
  }
  // Bu gruba ek kaynaktan gelen yapılar (kimlikler BodyParts3D yapılarından sonra gelsin diye 'e' ile numaralanır)
  for (const src of ATLAS_EK[gr.id] || []) for (const zid of zSec(src)) {
    let g = merge(Z.geo.get(zid)); const t = g.idx.length / 3;
    if (t < 300) g = incelt(g, t * 3);
    const id = 'e' + (++ekSay), b = bounds(g.pos), en = sade(Z.en(zid)), y = Z.taraf(zid), ad = trEk(Z.en(zid)), latince = laEk(Z.en(zid), Z.la(zid));
    nodes.push({ key: id, pos: g.pos, nor: g.nor, idx: g.idx });
    const kucuk = ad.charAt(0).toLocaleLowerCase('tr') + ad.slice(1), halk = HALK_EK[en.toLowerCase()] || (/düğümleri$/.test(ad) ? [ad.toLocaleLowerCase('tr').replace(/leri$/, 'ü')] : null), org = organOf.get(zid);
    yapilar.push({
      id, ad: y ? (y === 'l' ? 'Sol ' : 'Sağ ') + kucuk : ad, en: y ? (y === 'l' ? 'Left ' : 'Right ') + en.charAt(0).toLowerCase() + en.slice(1) : en, grup: gr.id, merkez: b.ctr.map(r4), boyut: cm(b.ext),
      ...(y ? { taban: ad, tabanEn: en } : {}), ...(latince ? { latince } : {}), ...(halk ? { halk } : {}), ...(org ? { organ: org } : {}),
      kaynak: Z.geo.get(zid)[0].srcs[0].split(':')[0],
    });
  }
  const size = await writeGlb('atlas/' + gr.id, nodes);
  gruplar.push({ id: gr.id, ad: gr.ad, tur: gr.tur, renk: gr.renk, model: 'models/atlas/' + gr.id + '.glb', dosya: size });
  console.log('atlas', gr.id, 'yapı', nodes.length, 'üçgen', nodes.reduce((n, x) => n + x.idx.length / 3, 0), (size / 1024 / 1024).toFixed(1), 'MB');
}
fs.writeFileSync(path.join(ROOT, 'data', 'yapilar.json'), JSON.stringify({ gruplar, yapilar }));
console.log('yapı', yapilar.length, 'hazır organa bağlı', yapilar.filter((y) => y.organ).length);

data.eksikler = missing;
data.surum = 3;
fs.writeFileSync(orgPath, JSON.stringify(data, null, 1));
console.log('organ', data.organlar.length, 'sistem', data.sistemler.length);
