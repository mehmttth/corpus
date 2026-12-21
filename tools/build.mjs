// Kullanım: node build.mjs <dagno_model_klasörü> <oa3d_glb> <çıktı_klasörü>
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import { organs } from './spec.mjs';

const [dagnoDir, oaPath, outDir] = process.argv.slice(2);
fs.mkdirSync(path.join(outDir, 'models'), { recursive: true });
fs.mkdirSync(path.join(outDir, 'data'), { recursive: true });

// --- BodyParts3D (dagno paketi) ---
const atlas = JSON.parse(fs.readFileSync(path.join(dagnoDir, 'atlas.json'), 'utf8'));
const chunkCache = new Map();
const chunk = (i) => {
  if (!chunkCache.has(i)) chunkCache.set(i, zlib.gunzipSync(fs.readFileSync(path.join(dagnoDir, atlas.chunks[i].gzip))));
  return chunkCache.get(i);
};
const partsByName = new Map();
for (const p of atlas.parts) { if (!partsByName.has(p.name)) partsByName.set(p.name, []); partsByName.get(p.name).push(p); }
const partById = new Map(atlas.parts.map(p => [p.id, p]));
const conceptByName = new Map(atlas.concepts.map(c => [c.name, c]));
function dagnoGeom(p) {
  const buf = chunk(p.chunk);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const pos = new Float32Array(ab, p.positions, p.vertexCount * 3);
  const nq = new Int16Array(ab, p.normals, p.vertexCount * 3);
  const nor = new Float32Array(nq.length);
  for (let i = 0; i < nq.length; i++) nor[i] = Math.max(-1, nq[i] / 32767);
  const idx = new Uint32Array(ab, p.indices, p.indexCount);
  return { pos: Float32Array.from(pos), nor, idx: Uint32Array.from(idx), src: 'BodyParts3D: ' + p.name };
}

// --- open-anatomy-3d ---
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const oaDoc = await io.read(oaPath);
await oaDoc.transform(dequantize());
const oaNodes = new Map(oaDoc.getRoot().listNodes().map(n => [n.getName(), n]));
function oaGeom(name) {
  const n = oaNodes.get(name); if (!n) throw new Error('oa3d düğümü yok: ' + name);
  const m = n.getWorldMatrix();
  const out = [];
  for (const prim of n.getMesh().listPrimitives()) {
    const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), I = prim.getIndices();
    const cnt = P.getCount(); const pos = new Float32Array(cnt * 3), nor = new Float32Array(cnt * 3);
    const v = [0, 0, 0], w = [0, 0, 0];
    for (let i = 0; i < cnt; i++) {
      P.getElement(i, v);
      pos[i*3]   = m[0]*v[0] + m[4]*v[1] + m[8]*v[2] + m[12];
      pos[i*3+1] = m[1]*v[0] + m[5]*v[1] + m[9]*v[2] + m[13];
      pos[i*3+2] = m[2]*v[0] + m[6]*v[1] + m[10]*v[2] + m[14];
      if (N) { N.getElement(i, w);
        let x = m[0]*w[0] + m[4]*w[1] + m[8]*w[2], y = m[1]*w[0] + m[5]*w[1] + m[9]*w[2], z = m[2]*w[0] + m[6]*w[1] + m[10]*w[2];
        const l = Math.hypot(x, y, z) || 1; nor[i*3] = x/l; nor[i*3+1] = y/l; nor[i*3+2] = z/l; }
    }
    const idx = I ? Uint32Array.from(I.getArray()) : Uint32Array.from({ length: cnt }, (_, i) => i);
    out.push({ pos, nor, idx, src: 'open-anatomy-3d: ' + name });
  }
  return out;
}

const glbCache = new Map();
async function loadGlb(file) {
  if (!glbCache.has(file)) { const d = await io.read(file); await d.transform(dequantize()); glbCache.set(file, new Map(d.getRoot().listNodes().map(n => [n.getName(), n]))); }
  return glbCache.get(file);
}
const somaDir = process.argv[5];
async function somaGeom(file, name) {
  const nodes = await loadGlb(path.join(somaDir, file));
  const saved = new Map(oaNodes); oaNodes.clear(); for (const [k, v] of nodes) oaNodes.set(k, v);
  const g = oaGeom(name).map(x => ({ ...x, src: 'BodyParts3D (Somakine paketi): ' + name.split(':').pop() }));
  oaNodes.clear(); for (const [k, v] of saved) oaNodes.set(k, v);
  return g;
}

function merge(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.pos.length / 3; ni += g.idx.length; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const g of list) { pos.set(g.pos, ov * 3); nor.set(g.nor, ov * 3); for (let i = 0; i < g.idx.length; i++) idx[oi + i] = g.idx[i] + ov; ov += g.pos.length / 3; oi += g.idx.length; }
  return { pos, nor, idx, srcs: [...new Set(list.flatMap(g => g.srcs || [g.src]))] };
}
function bounds(g) {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < g.pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], g.pos[i+k]); mx[k] = Math.max(mx[k], g.pos[i+k]); }
  return { mn, mx };
}
// Üçgenleri ağırlık merkezine göre süz; kullanılmayan köşeleri at.
function filterTris(g, keep) {
  const idx = [];
  for (let t = 0; t < g.idx.length; t += 3) {
    const a = g.idx[t], b = g.idx[t+1], c = g.idx[t+2];
    const cx = (g.pos[a*3] + g.pos[b*3] + g.pos[c*3]) / 3, cy = (g.pos[a*3+1] + g.pos[b*3+1] + g.pos[c*3+1]) / 3, cz = (g.pos[a*3+2] + g.pos[b*3+2] + g.pos[c*3+2]) / 3;
    if (keep(cx, cy, cz)) idx.push(a, b, c);
  }
  const map = new Map(); const pos = [], nor = [], out = [];
  for (const i of idx) { if (!map.has(i)) { map.set(i, map.size); pos.push(g.pos[i*3], g.pos[i*3+1], g.pos[i*3+2]); nor.push(g.nor[i*3], g.nor[i*3+1], g.nor[i*3+2]); } out.push(map.get(i)); }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(out), srcs: g.srcs };
}

const zBase = process.argv[6];
const zMan = zBase ? JSON.parse(fs.readFileSync(path.join(zBase, 'manifest.json'))) : null;
async function zGeom(rel, id, off) {
  const key = 'z:' + rel;
  if (!glbCache.has(key)) { const d = await io.read(path.join(zBase, rel)); await d.transform(dequantize()); glbCache.set(key, d.getRoot().listNodes()[0]); }
  const node = glbCache.get(key); const m = node.getWorldMatrix(); const prim = node.getMesh().listPrimitives()[0];
  const ID = prim.getAttribute('_ID'), P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), I = prim.getIndices().getArray();
  const map = new Map(), pos = [], nor = [], idx = []; const v = [0,0,0], w = [0,0,0], e = [0];
  const take = (i) => { ID.getElement(i, e); return e[0] === id; };
  for (let t = 0; t < I.length; t += 3) {
    if (!take(I[t]) || !take(I[t+1]) || !take(I[t+2])) continue;
    for (let k = 0; k < 3; k++) { const i = I[t+k];
      if (!map.has(i)) { map.set(i, map.size); P.getElement(i, v); N.getElement(i, w);
        pos.push(m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12]+off[0], m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13]+off[1], m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]+off[2]);
        const l = Math.hypot(w[0], w[1], w[2]) || 1; nor.push(w[0]/l, w[1]/l, w[2]/l); }
      idx.push(map.get(i)); }
  }
  const s = zMan.structures.find(x => x.meshes && x.meshes.includes(id));
  return [{ pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx), src: 'Z-Anatomy: ' + (s ? s.source.object : id) }];
}

async function resolve(src) {
  if (src.z) return zGeom(src.z[0], src.z[1], src.z[2] || [0, 0, 0]);
  if (src.s) return somaGeom(src.s[0], src.s[1]);
  if (src.o) return oaGeom(src.o);
  if (src.d) return src.d.flatMap(n => { const ps = partsByName.get(n); if (!ps) throw new Error('parça yok: ' + n); return ps.map(dagnoGeom); });
  let pool = src.c ? conceptByName.get(src.c).elements.map(id => partById.get(id)) : atlas.parts;
  if (src.f) pool = pool.filter(p => p.name.toLowerCase().includes(src.f));
  if (src.rx) pool = pool.filter(p => src.rx.test(p.name));
  const seen = new Set(); pool = pool.filter(p => !seen.has(p.id) && seen.add(p.id));
  if (!pool.length) throw new Error('boş kaynak: ' + JSON.stringify(src) + String(src.rx||''));
  return pool.map(dagnoGeom);
}

const credits = new Set();
const organsJson = [];
for (const organ of organs) {
  let parts = [];
  if (organ.femur) {
    const fem = merge(await somaGeom('hip-pelvis.glb', 'hip-pelvis:femur:isa:FJ3365'));
    const { mn, mx } = bounds(fem); const L = mx[1] - mn[1];
    const prox = mx[1] - 0.15 * L, dist = mn[1] + 0.11 * L;
    // Üst uçta iç (medial = +x) ile dış yan arasını yüzdeye göre böl
    const pb = bounds(filterTris(fem, (x, y) => y > prox));
    const tx = (x) => (x - pb.mn[0]) / (pb.mx[0] - pb.mn[0]);
    const db = bounds(filterTris(fem, (x, y) => y < dist));
    const midD = (db.mn[0] + db.mx[0]) / 2;
    const region = {
      bas: (x, y) => y > prox && tx(x) > 0.66,
      boyun: (x, y) => y > prox && tx(x) > 0.38 && tx(x) <= 0.66,
      trokanter: (x, y) => y > prox && tx(x) <= 0.38,
      cisim: (x, y) => y <= prox && y >= dist,
      ickondil: (x, y) => y < dist && x >= midD,
      diskondil: (x, y) => y < dist && x < midD,
    };
    for (const p of organ.parcalar) {
      const g = p.bolge ? filterTris({ ...fem }, region[p.bolge]) : merge((await Promise.all(p.src.map(resolve))).flat());
      parts.push({ spec: p, g });
    }
  } else {
    for (const p of organ.parcalar) parts.push({ spec: p, g: merge((await Promise.all(p.src.map(resolve))).flat()) });
  }
  // Kırpma kutusu: kalp için büyük damarları kalbin çevresinde kes
  if (organ.clip) {
    const core = merge(parts.filter(x => !x.spec.clip).map(x => x.g));
    const { mn, mx } = bounds(core); const m = organ.clip;
    for (const x of parts) if (x.spec.clip) x.g = filterTris(x.g, (a, b, c) => a > mn[0]-m && a < mx[0]+m && b > mn[1]-m && b < mx[1]+m && c > mn[2]-m && c < mx[2]+m);
  }
  const all = merge(parts.map(x => x.g));
  const { mn, mx } = bounds(all);
  const ctr = [0, 1, 2].map(k => (mn[k] + mx[k]) / 2);
  const ext = Math.max(mx[0]-mn[0], mx[1]-mn[1], mx[2]-mn[2]);
  const s = 2.2 / ext; // tüm organlar ekranda benzer boyda

  const doc = new Document(); const buf = doc.createBuffer(); const scene = doc.createScene(organ.id);
  const root = doc.createNode(organ.id); scene.addChild(root);
  for (const { spec, g } of parts) {
    const pos = new Float32Array(g.pos.length);
    for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) pos[i+k] = (g.pos[i+k] - ctr[k]) * s;
    const nv = pos.length / 3;
    const idx = nv < 65535 ? Uint16Array.from(g.idx) : g.idx;
    const prim = doc.createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(g.nor).setBuffer(buf))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(idx).setBuffer(buf));
    root.addChild(doc.createNode(spec.key).setMesh(doc.createMesh(spec.key).addPrimitive(prim)));
    console.log(organ.id, spec.key, 'üçgen', g.idx.length / 3);
    g.srcs.forEach(x => credits.add(x.split(':')[0]));
    spec._srcs = g.srcs;
  }
  const bin = await new NodeIO().writeBinary(doc);
  fs.writeFileSync(path.join(outDir, 'models', organ.id + '.glb'), bin);
  console.log(organ.id, (bin.length / 1024).toFixed(0), 'KB');
  organsJson.push({
    id: organ.id, ad: organ.ad, latince: organ.latince, esanlamlilar: organ.esanlamlilar, canli: organ.canli,
    ozet: organ.ozet, model: 'models/' + organ.id + '.glb', yerTutucu: false,
    kaynaklar: [...new Set(parts.flatMap(x => x.g.srcs.map(s => s.split(':')[0])))],
    kaynakParcalar: [...new Set(parts.flatMap(x => x.g.srcs.map(s => s.split(': ')[1])))].length,
    parcalar: parts.map(({ spec }) => ({ key: spec.key, ad: spec.ad, latince: spec.latince, aciklama: spec.aciklama, renk: spec.renk, tur: spec.tur, kabuk: !!spec.kabuk, yaklasik: !!spec.bolge })),
  });
}
fs.writeFileSync(path.join(outDir, 'data', 'organs.json'), JSON.stringify({ surum: 1, organlar: organsJson }, null, 1));
console.log('kaynaklar', [...credits]);
