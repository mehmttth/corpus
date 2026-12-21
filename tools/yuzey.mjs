// Yüzey işleme: köşe birleştirme, düzgün normal, eğriye oturan inceltme ve düzlemle kesme.
// Az üçgenli kaynak parçalar (mesane 224, uyluk 900 üçgen) köşeli görünmesin diye uzun kenarlar bölünür;
// yeni köşe düz kenarın ortasına değil, iki uçtaki normallerin tarif ettiği eğriye konur (PN üçgeni).

export function weld(g, hassas = 1e5) {
  const map = new Map(), remap = new Uint32Array(g.pos.length / 3), pos = [], nor = [];
  for (let i = 0; i < remap.length; i++) {
    const k = `${Math.round(g.pos[i * 3] * hassas)},${Math.round(g.pos[i * 3 + 1] * hassas)},${Math.round(g.pos[i * 3 + 2] * hassas)}`;
    let j = map.get(k);
    if (j === undefined) { j = map.size; map.set(k, j); pos.push(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]); nor.push(g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2]); }
    remap[i] = j;
  }
  const idx = [], etiket = g.etiket && [];
  for (let i = 0; i < g.idx.length; i += 3) {
    const a = remap[g.idx[i]], b = remap[g.idx[i + 1]], c = remap[g.idx[i + 2]];
    if (a === b || b === c || a === c) continue;
    idx.push(a, b, c); if (etiket) etiket.push(g.etiket[i / 3]);
  }
  return { ...g, pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx), ...(etiket ? { etiket } : {}) };
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (p, a, b) => [p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]];
const boy = (v) => Math.hypot(v[0], v[1], v[2]);

export function alan(g) {
  let s = 0;
  for (let i = 0; i < g.idx.length; i += 3) s += boy(cross(sub(g.pos, g.idx[i + 1], g.idx[i]), sub(g.pos, g.idx[i + 2], g.idx[i]))) / 2;
  return s;
}

// Açı ağırlıklı köşe normalleri
export function normaller(pos, idx) {
  const n = new Float64Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const t = [idx[i], idx[i + 1], idx[i + 2]];
    const f = cross(sub(pos, t[1], t[0]), sub(pos, t[2], t[0])); const l = boy(f); if (!l) continue;
    for (let j = 0; j < 3; j++) {
      const u = sub(pos, t[(j + 1) % 3], t[j]), v = sub(pos, t[(j + 2) % 3], t[j]);
      const a = Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (boy(u) * boy(v) || 1))));
      for (let k = 0; k < 3; k++) n[t[j] * 3 + k] += (f[k] / l) * a;
    }
  }
  const out = new Float32Array(pos.length);
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; for (let k = 0; k < 3; k++) out[i + k] = n[i + k] / l; }
  return out;
}

// L'den uzun kenarları böl. Karar kenara ait olduğu için komşu üçgenler arasında delik açılmaz.
function bolum(g, L) {
  const pos = Array.from(g.pos), nor = normaller(g.pos, g.idx), orta = new Map(), nv = g.pos.length / 3;
  const m = (a, b) => {
    const [x, y] = a < b ? [a, b] : [b, a], k = x * nv + y;
    if (orta.has(k)) return orta.get(k);
    const e = sub(g.pos, y, x), l = boy(e); let r = -1;
    if (l > L) {
      const nx = [nor[x * 3], nor[x * 3 + 1], nor[x * 3 + 2]], ny = [nor[y * 3], nor[y * 3 + 1], nor[y * 3 + 2]];
      const wx = e[0] * nx[0] + e[1] * nx[1] + e[2] * nx[2], wy = -(e[0] * ny[0] + e[1] * ny[1] + e[2] * ny[2]);
      // Keskin kenarlarda (normaller çok ayrı) şişirme
      const c = nx[0] * ny[0] + nx[1] * ny[1] + nx[2] * ny[2], guc = Math.max(0, Math.min(1, (c + 0.1) / 0.6));
      const d = [0, 1, 2].map((i) => -(wx * nx[i] + wy * ny[i]) / 8 * guc), dl = boy(d), s = dl > l * 0.14 ? (l * 0.14) / dl : 1;
      r = pos.length / 3; for (let i = 0; i < 3; i++) pos.push(g.pos[x * 3 + i] + e[i] / 2 + d[i] * s);
    }
    orta.set(k, r); return r;
  };
  const idx = [], et = g.etiket && []; let n = 0;
  const uz = (a, b) => (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2;
  for (let i = 0; i < g.idx.length; i += 3) {
    let [a, b, c] = [g.idx[i], g.idx[i + 1], g.idx[i + 2]], x = m(a, b), y = m(b, c), z = m(c, a);
    const say = (x >= 0) + (y >= 0) + (z >= 0), once = idx.length;
    if (!say) idx.push(a, b, c);
    else if (say === 3) idx.push(a, x, z, x, b, y, z, y, c, x, y, z);
    else {
      n++;
      if (say === 1) { while (x < 0) [a, b, c, x, y, z] = [b, c, a, y, z, x]; idx.push(a, x, c, x, b, c); }
      else { while (z >= 0) [a, b, c, x, y, z] = [b, c, a, y, z, x]; idx.push(x, b, y); if (uz(a, y) < uz(x, c)) idx.push(a, x, y, a, y, c); else idx.push(a, x, c, x, y, c); }
    }
    if (et) for (let j = once; j < idx.length; j += 3) et.push(g.etiket[i / 3]);
  }
  return { ...g, pos: new Float32Array(pos), idx: new Uint32Array(idx), ...(et ? { etiket: et } : {}) };
}

// Hacmi koruyan yumuşatma (Taubin). Açık sınırlar yerinde kalır.
export function yumusat(g, tur) {
  const nv = g.pos.length / 3, kom = Array.from({ length: nv }, () => new Set()), say = new Map();
  for (let i = 0; i < g.idx.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = g.idx[i + j], b = g.idx[i + (j + 1) % 3]; kom[a].add(b); kom[b].add(a);
    const k = Math.min(a, b) * nv + Math.max(a, b); say.set(k, (say.get(k) || 0) + 1);
  }
  const sabit = new Uint8Array(nv); for (const [k, s] of say) if (s === 1) { sabit[k % nv] = 1; sabit[Math.floor(k / nv)] = 1; }
  let p = Float64Array.from(g.pos);
  for (let t = 0; t < tur * 2; t++) {
    const f = t % 2 ? -0.53 : 0.5, q = p.slice();
    for (let i = 0; i < nv; i++) { if (sabit[i] || !kom[i].size) continue; for (let k = 0; k < 3; k++) { let s = 0; for (const j of kom[i]) s += p[j * 3 + k]; q[i * 3 + k] += f * (s / kom[i].size - p[i * 3 + k]); } }
    p = q;
  }
  return { ...g, pos: Float32Array.from(p) };
}

// Yüzeyi yaklaşık `hedef` üçgene kadar incelt
export function incelt(g, hedef, tur = 2) {
  g = weld(g);
  const t0 = g.idx.length / 3; if (t0 >= hedef * 0.8) return g;
  const L = Math.sqrt(alan(g) / (0.433 * hedef)) * 1.75;
  for (let i = 0; i < 5; i++) { const y = bolum(g, L); if (y.idx.length === g.idx.length) break; g = y; if (g.idx.length / 3 > hedef * 1.3) break; }
  g = yumusat(g, tur);
  return { ...g, nor: normaller(g.pos, g.idx) };
}

// En büyük bağlı parça dışındaki kırıntıları at
export function enBuyuk(g) {
  g = weld(g); const u = Uint32Array.from({ length: g.pos.length / 3 }, (_, i) => i);
  const f = (x) => { while (u[x] !== x) x = u[x] = u[u[x]]; return x; };
  for (let i = 0; i < g.idx.length; i += 3) { u[f(g.idx[i])] = f(g.idx[i + 1]); u[f(g.idx[i + 1])] = f(g.idx[i + 2]); }
  const s = new Map(); for (let i = 0; i < g.idx.length; i += 3) { const k = f(g.idx[i]); s.set(k, (s.get(k) || 0) + 1); }
  const en = [...s].sort((a, b) => b[1] - a[1])[0][0], idx = [];
  for (let i = 0; i < g.idx.length; i += 3) if (f(g.idx[i]) === en) idx.push(g.idx[i], g.idx[i + 1], g.idx[i + 2]);
  return derle({ ...g, idx: new Uint32Array(idx) });
}

// Kullanılmayan köşeleri at
export function derle(g) {
  const map = new Map(), pos = [], nor = [];
  const idx = g.idx.map((i) => { if (!map.has(i)) { map.set(i, map.size); for (let k = 0; k < 3; k++) { pos.push(g.pos[i * 3 + k]); nor.push(g.nor[i * 3 + k]); } } return map.get(i); });
  return { ...g, pos: new Float32Array(pos), nor: new Float32Array(nor), idx };
}

// Dikeye yakın bir damarı kesitlerinden yeniden ör: her yükseklikte kesitin merkezi ve elips yarıçapları ölçülür,
// boy boyunca yumuşatılır. Kaynaktaki uzun ince üçgenlerin yaptığı dikey çizgiler böylece kalmaz.
export function boruY(listeler, y0, y1, kat = 48, kenar = 40) {
  const kesit = [];
  for (let r = 0; r <= kat; r++) {
    const h = y0 + ((y1 - y0) * r) / kat, ps = [];
    for (const g of listeler) for (let i = 0; i < g.idx.length; i += 3) {
      const c = []; for (let j = 0; j < 3; j++) { const a = g.idx[i + j] * 3, b = g.idx[i + (j + 1) % 3] * 3, ya = g.pos[a + 1], yb = g.pos[b + 1]; if ((ya < h) !== (yb < h)) { const t = (h - ya) / (yb - ya); c.push([g.pos[a] + t * (g.pos[b] - g.pos[a]), g.pos[a + 2] + t * (g.pos[b + 2] - g.pos[a + 2])]); } }
      if (c.length === 2) ps.push([(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2, Math.hypot(c[0][0] - c[1][0], c[0][1] - c[1][1])]);
    }
    const w = ps.reduce((s, p) => s + p[2], 0); if (!w) { kesit.push(null); continue; }
    const x = ps.reduce((s, p) => s + p[0] * p[2], 0) / w, z = ps.reduce((s, p) => s + p[1] * p[2], 0) / w;
    kesit.push([x, z, Math.sqrt(2 * ps.reduce((s, p) => s + (p[0] - x) ** 2 * p[2], 0) / w), Math.sqrt(2 * ps.reduce((s, p) => s + (p[1] - z) ** 2 * p[2], 0) / w)]);
  }
  // Boş ve uçta büzülen kesitler komşusunu alır
  const orta = kesit.filter(Boolean).map((k) => k[2]).sort((a, b) => a - b)[Math.floor(kesit.filter(Boolean).length / 2)];
  const iyi = (k) => k && k[2] > orta * 0.7; const n = kesit.length;
  let k = kesit.map((c, i) => { if (iyi(c)) return c; for (let d = 1; d < n; d++) { if (iyi(kesit[i - d])) return kesit[i - d]; if (iyi(kesit[i + d])) return kesit[i + d]; } return c; });
  for (let t = 0; t < 12; t++) k = k.map((c, i) => c.map((v, j) => (k[Math.max(0, i - 1)][j] + 2 * v + k[Math.min(n - 1, i + 1)][j]) / 4));
  const pos = [], idx = [];
  k.forEach((c, r) => { for (let s = 0; s < kenar; s++) { const a = (2 * Math.PI * s) / kenar; pos.push(c[0] + Math.cos(a) * c[2], y0 + ((y1 - y0) * r) / kat, c[1] + Math.sin(a) * c[3]); } });
  for (let r = 0; r < kat; r++) for (let s = 0; s < kenar; s++) { const a = r * kenar + s, b = r * kenar + (s + 1) % kenar; idx.push(a, a + kenar, b, b, a + kenar, b + kenar); }
  const nor = Array.from(normaller(new Float32Array(pos), idx));
  for (const [r, y] of [[0, -1], [kat, 1]]) { const m = pos.length / 3; pos.push(k[r][0], y > 0 ? y1 : y0, k[r][1]); nor.push(0, y, 0);
    for (let s = 0; s < kenar; s++) { const v = (r * kenar + s) * 3; pos.push(pos[v], pos[v + 1], pos[v + 2]); nor.push(0, y, 0); }
    for (let s = 0; s < kenar; s++) { const a = m + 1 + s, b = m + 1 + (s + 1) % kenar; idx.push(...(y > 0 ? [m, b, a] : [m, a, b])); } }
  return { ...listeler[0], pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
}
