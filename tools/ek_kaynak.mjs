// Ek kaynaklar: BodyParts3D'de bulunmayan yapılar.
//   Z-Anatomy  : @authorod/svitylo-3d-anatomy-data 1.2.0 paketinin releases/1.2.0 klasörü (CC BY-SA 4.0; kulak: OpenEar, CC BY 4.0)
//   HRA        : Human Reference Atlas kadın organ modelleri (CC BY 4.0)
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptDecoder } from 'meshoptimizer';
import { NodeIO } from '@gltf-transform/core';

await MeshoptDecoder.ready;

// Paketteki glb'ler tek ağdır; her köşenin _ID değeri hangi yapıya ait olduğunu söyler
function chunkOku(dosya) {
  const b = fs.readFileSync(dosya), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl);
  const gorunum = j.bufferViews.map((v) => {
    const e = v.extensions?.EXT_meshopt_compression;
    if (!e) return Uint8Array.from(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength));
    const out = new Uint8Array(e.count * e.byteStride);
    MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset || 0, (e.byteOffset || 0) + e.byteLength), e.mode, e.filter);
    return out;
  });
  const T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const oku = (i) => {
    const a = j.accessors[i], n = N[a.type], C = T[a.componentType], v = gorunum[a.bufferView], vb = j.bufferViews[a.bufferView];
    const adim = vb.byteStride || vb.extensions?.EXT_meshopt_compression?.byteStride || n * C.BYTES_PER_ELEMENT;
    const out = new (a.normalized ? Float32Array : C)(a.count * n), dv = new C(v.buffer), k = C.BYTES_PER_ELEMENT;
    const bol = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1;
    for (let q = 0; q < a.count; q++) for (let c = 0; c < n; c++) out[q * n + c] = dv[((a.byteOffset || 0) + q * adim) / k + c] / bol;
    return out;
  };
  const dugum = j.nodes.find((n) => n.mesh != null), p = j.meshes[dugum.mesh].primitives[0], at = p.attributes;
  const pos = Float32Array.from(oku(at.POSITION)), s = dugum.scale || [1, 1, 1], t = dugum.translation || [0, 0, 0];
  if (dugum.rotation || dugum.matrix) throw new Error('beklenmeyen dönüşüm: ' + dosya);
  for (let i = 0; i < pos.length; i++) pos[i] = pos[i] * s[i % 3] + t[i % 3];
  return { pos, nor: Float32Array.from(oku(at.NORMAL)), id: oku(at._ID), idx: Uint32Array.from(oku(p.indices)) };
}

export function zAnatomy(kok) {
  const m = JSON.parse(fs.readFileSync(path.join(kok, 'manifest.json'), 'utf8'));
  const ad = (d) => JSON.parse(fs.readFileSync(path.join(kok, 'names', d + '.json'), 'utf8')).entries;
  const en = ad('en'), la = ad('la');
  const yapi = new Map(m.structures.map((s) => [s.id, s]));
  const agdan = new Map(); for (const s of m.structures) for (const i of s.meshes || []) agdan.set(i, s.id);
  const geo = new Map();
  for (const c of m.chunks) {
    const f = path.join(kok, c.files.standard.path); if (!fs.existsSync(f)) continue;
    const g = chunkOku(f), parca = new Map();
    const enBuyuk = g.id.reduce((a, v, i) => (i % 2 ? a : Math.max(a, v)), 0), taban = enBuyuk >= c.meshCount ? 0 : c.meshStart;
    for (let i = 0; i < g.idx.length; i += 3) { const k = g.id[g.idx[i] * 2] + taban; if (!parca.has(k)) parca.set(k, []); parca.get(k).push(g.idx[i], g.idx[i + 1], g.idx[i + 2]); }
    for (const [k, l] of parca) {
      const id = agdan.get(k); if (!id) throw new Error('bilinmeyen ağ ' + c.id + ' ' + k);
      const map = new Map(), pos = [], nor = [], idx = [];
      for (const v of l) { if (!map.has(v)) { map.set(v, map.size); for (let q = 0; q < 3; q++) { pos.push(g.pos[v * 3 + q]); nor.push(g.nor[v * 3 + q]); } } idx.push(map.get(v)); }
      if (!geo.has(id)) geo.set(id, []);
      geo.get(id).push({ pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx), srcs: [(yapi.get(id).asset === 'openear-ear' ? 'OpenEar: ' : 'Z-Anatomy: ') + id] });
    }
  }
  const tarafli = (id) => yapi.get(id).side?.[0] || (/_([lr])$/.exec(yapi.get(id).parent || '') || [])[1] || ''; // bazı parçaların yönü yalnızca üst grubunda yazılı
  const ata = (id) => { const l = []; for (let s = yapi.get(id); s; s = yapi.get(s.parent)) l.push(s.id); return l; };
  return { geo, yapi, ata, taraf: tarafli, en: (id) => en[id]?.name, la: (id) => la[id]?.name, adlar: { en, la } };
}

// Z-Anatomy bedeni de BodyParts3D'den türetilmiş; duruşu yükseklikle değişen birkaç santim kayık.
// İki sette de bulunan yapıların merkez farkları yakınlığa göre ortalanır, her nokta o kadar kaydırılır (ölçek değişmez).
export function hizala(z, dagnoParcalari) {
  const kutu = (l) => { const a = [9, 9, 9], b = [-9, -9, -9]; for (const g of l) for (let i = 0; i < g.pos.length; i++) { const k = i % 3; a[k] = Math.min(a[k], g.pos[i]); b[k] = Math.max(b[k], g.pos[i]); } return [a, b]; };
  const adla = new Map(dagnoParcalari.map((p) => [p.name.toLowerCase(), p.bounds]));
  const ref = [];
  for (const [id, l] of z.geo) {
    const s = z.yapi.get(id), ad = ((s.side ? s.side + ' ' : '') + z.en(id)).toLowerCase().replace(/ muscle$/, ''), e = adla.get(ad) || adla.get(ad + ' muscle');
    if (!e || /thymus|bronchus/.test(ad)) continue;
    const b = kutu(l), oran = [0, 1, 2].map((k) => (e[1][k] - e[0][k]) / (b[1][k] - b[0][k]));
    if (oran.some((o) => o < 0.8 || o > 1.25)) continue; // aynı adla farklı kapsam
    ref.push({ c: [0, 1, 2].map((k) => (b[0][k] + b[1][k]) / 2), f: [0, 1, 2].map((k) => (e[0][k] + e[1][k] - b[0][k] - b[1][k]) / 2) });
  }
  if (ref.length < 40) throw new Error('hizalama için ortak yapı az: ' + ref.length);
  const kay = (x, y, zz) => { let w = 0; const t = [0, 0, 0]; for (const r of ref) { const d = (x - r.c[0]) ** 2 + (y - r.c[1]) ** 2 + (zz - r.c[2]) ** 2 + 0.0016, q = 1 / (d * d); w += q; for (let k = 0; k < 3; k++) t[k] += q * r.f[k]; } return t.map((v) => v / w); };
  return (g) => { const pos = new Float32Array(g.pos.length); for (let i = 0; i < pos.length; i += 3) { const f = kay(g.pos[i], g.pos[i + 1], g.pos[i + 2]); for (let k = 0; k < 3; k++) pos[i + k] = g.pos[i + k] + f[k]; } return { ...g, pos }; };
}

export async function hra(kok) {
  const geo = new Map(), io = new NodeIO();
  for (const f of fs.readdirSync(kok)) for (const n of (await io.read(path.join(kok, f))).getRoot().listNodes()) {
    if (!n.getMesh()) continue;
    const w = n.getWorldMatrix(); if (w.some((v, i) => Math.abs(v - (i % 5 ? 0 : 1)) > 1e-6)) throw new Error('beklenmeyen dönüşüm: ' + n.getName());
    geo.set(n.getName(), n.getMesh().listPrimitives().map((p) => ({ pos: Float32Array.from(p.getAttribute('POSITION').getArray()), nor: Float32Array.from(p.getAttribute('NORMAL').getArray()), idx: Uint32Array.from(p.getIndices().getArray()), srcs: ['Human Reference Atlas: ' + n.getName()] })));
  }
  return geo;
}
