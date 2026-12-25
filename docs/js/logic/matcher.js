// İstek eşleştirme: yazım hatası, eş anlamlı ve Latince toleranslı.
// Arayüzden bağımsızdır; yalnızca veri alır, sonuç döndürür.

import { latinSozcuk } from './latince.js';

const TR = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };

export function normalize(text) {
  return String(text)
    .toLocaleLowerCase('tr')
    .replace(/[çğıİöşüâîû]/g, (c) => TR[c] || c)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Anlamı değiştirmeyen sözcükler
const STOP = new Set(['bana', 'goster', 'gosterir', 'misin', 'insan', 'bir', 'the', 'of', 'human', 'nedir', 'model', 'modeli',
  '3d', '3b', 'lutfen', 'ac', 've', 'ile', 'show', 'me', 'a', 'an', 'organ', 'organi', 'kemik', 'kemigi', 'bak', 'incele', 'icin', 'su', 'bu']);
// Yön sözcükleri: organı değil parçayı belirler
export const SIDE = new Set(['sag', 'sol', 'right', 'left', 'dexter', 'sinister', 'dextrum', 'sinistrum',
  'dextra', 'sinistra', 'dextri', 'sinistri', 'dextrae', 'sinistrae']);
export const SAG = new Set(['sag', 'right', 'dexter', 'dextrum', 'dextra', 'dextri', 'dextrae']);

// Damerau-Levenshtein (bitişik yer değiştirme dahil)
export function distance(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...new Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[m][n];
}

// İki sözcüğün benzerliği (0-1)
function wordSim(q, p) {
  if (q === p) return 1;
  // Türkçe ekler: "kalbi", "akcigerin" gibi
  if (q.length >= 4 && p.length >= 4 && (q.startsWith(p) || p.startsWith(q))) return 0.92;
  const sim = 1 - distance(q, p) / Math.max(q.length, p.length);
  return q.length <= 3 ? (sim === 1 ? 1 : 0) : sim;
}

const FUZZY_STOP = ['kemigi', 'goster', 'lutfen', 'modeli', 'organi'];
const OK_WORD = 0.74; // bir sözcüğün "tanındı" sayılma eşiği
const OK_MATCH = 0.72; // bir eşleşmenin kabul eşiği

// Bir ifadenin isteğe ne kadar uyduğunu ölç
function scorePhrase(qTokens, phrase) {
  const pTokens = phrase.split(' ').filter((t) => t && !STOP.has(t));
  if (!pTokens.length || !qTokens.length) return { score: 0, best: 0 };
  // ifadenin her sözcüğü için istekteki en iyi karşılık
  let sum = 0;
  for (const p of pTokens) sum += Math.max(...qTokens.map((q) => wordSim(q, p)));
  const phraseScore = sum / pTokens.length;
  // isteğin her (yön dışı) sözcüğü açıklandı mı
  const core = qTokens.filter((q) => !SIDE.has(q));
  const explained = core.filter((q) => pTokens.some((p) => wordSim(q, p) >= OK_WORD)).length;
  const coverage = core.length ? explained / core.length : 0;
  return { score: phraseScore * coverage, best: phraseScore };
}

// Katalogdan aranabilir ifadeler listesi kur
export function buildIndex(organs, systems = []) {
  const entries = [];
  for (const sy of systems) {
    for (const t of [sy.ad, sy.latince, ...(sy.esanlamlilar || [])]) entries.push({ system: sy, organ: null, part: null, phrase: normalize(t) });
  }
  for (const o of organs) {
    for (const s of [o.ad, o.latince, ...(o.esanlamlilar || [])]) entries.push({ organ: o, part: null, phrase: normalize(s) });
    for (const p of o.parcalar) {
      for (const s of [p.ad, p.latince, ...(p.esanlamlilar || [])]) if (s) entries.push({ organ: o, part: p, phrase: normalize(s) });
    }
  }
  return entries;
}

/**
 * İsteği çöz.
 * @returns {{status:'ok', kind:'organ', organ, part, focus, label} | {status:'ok', kind:'sistem', system}
 *          | {status:'empty'} | {status:'unknown', suggestions:Array<{ad}>}}
 */
export function match(text, index, organs, systems = []) {
  // Yazım hatalı dolgu sözcükleri de ("kemgi", "gostr") atılır; katalogda aynen geçen sözcük ("gaster") kalır
  index.sozcukler ??= new Set(index.flatMap((e) => e.phrase.split(' ')));
  const tokens = normalize(text).split(' ').filter((t) => t && !STOP.has(t) && !(t.length >= 5 && !index.sozcukler.has(t) && FUZZY_STOP.some((s) => wordSim(t, s) >= 0.8)));
  if (!tokens.length) return { status: 'empty' };

  let best = null;
  const perOrgan = new Map();
  for (const e of index) {
    const { score, best: closeness } = scorePhrase(tokens, e.phrase);
    // sistem ve organ adı, aynı puandaki parça adından önce gelsin
    const rank = score + (e.part ? 0 : 0.001) + (e.system ? 0.0005 : 0);
    if (!best || rank > best.rank) best = { ...e, score, rank };
    const id = e.system ? 's:' + e.system.id : e.organ.id;
    perOrgan.set(id, Math.max(perOrgan.get(id) || 0, closeness));
  }

  if (best && best.score >= OK_MATCH && best.system) return { status: 'ok', kind: 'sistem', system: best.system, score: best.score };
  // "safra kesesi" gibi hem organın eş anlamlısı hem parça adı olan isteklerde parçaya odaklan
  if (best && best.score >= OK_MATCH && !best.part) {
    for (const e of index) {
      if (e.organ !== best.organ || !e.part || normalize(e.part.ad) === normalize(best.organ.ad)) continue;
      if (scorePhrase(tokens, e.phrase).score >= best.score - 1e-9) { best = { ...e, score: best.score }; break; }
    }
  }
  if (best && best.score >= OK_MATCH) {
    const part = best.part;
    let focus = part ? [part.key] : [];
    let label = part ? part.ad : best.organ.ad;
    // "sağ akciğer" gibi: yön sözcüğü varsa o yandaki tüm parçaları vurgula
    if (!part && tokens.some((t) => SIDE.has(t))) {
      const side = tokens.find((t) => SIDE.has(t));
      const want = SAG.has(side) ? 'sag' : 'sol';
      focus = best.organ.parcalar.filter((p) => normalize(p.ad).startsWith(want)).map((p) => p.key);
      if (focus.length) label = (want === 'sag' ? 'Sağ ' : 'Sol ') + best.organ.ad.toLocaleLowerCase('tr');
    }
    return { status: 'ok', kind: 'organ', organ: best.organ, part, focus, label, score: best.score };
  }

  const pool = [...organs.map((o) => ({ id: o.id, ad: o.ad })), ...systems.map((sy) => ({ id: 's:' + sy.id, ad: sy.ad }))];
  const suggestions = pool.sort((a, b) => (perOrgan.get(b.id) || 0) - (perOrgan.get(a.id) || 0)).slice(0, 3);
  return { status: 'unknown', suggestions };
}

// --- Yapı atlası: veri setindeki her kemik, kas, damar, sinir ---
// Sağ ve sol aynı yapı tek bir grupta toplanır; "femur" ikisini, "sol femur" yalnızca soldakini gösterir.
const isLeft = (en) => /^left |of left /i.test(en);
const isRight = (en) => /^right |of right /i.test(en);

const GENERIC = new Set(['omur', 'omuru', 'kas', 'kasi', 'arter', 'arteri', 'atardamar', 'atardamari', 'ven', 'veni', 'toplardamar', 'toplardamari',
  'damar', 'damari', 'sinir', 'siniri', 'bag', 'bagi', 'kikirdak', 'kikirdagi', 'yapi', 'yapisi']);

export function buildStructIndex(atlas) {
  const groups = new Map();
  for (const y of atlas.yapilar) {
    const key = y.grup + ':' + (y.tabanEn || y.en).toLowerCase();
    if (!groups.has(key)) {
      const ad = y.taban || y.ad;
      const phrases = [ad, y.tabanEn || y.en, ...(y.latince ? [y.latince] : []), ...(y.halk || [])].map((t) => normalize(t).split(' ').filter((w) => w && !STOP.has(w)));
      groups.set(key, { key, ad, en: y.tabanEn || y.en, latince: y.latince || '', grup: y.grup, enTokens: phrases[1], phrases: phrases.filter((p) => p.length), members: [] });
    }
    groups.get(key).members.push(y);
  }
  return [...groups.values()];
}

// İsteğin tüm sözcükleri ifadede karşılık bulmalı; ifadede fazladan sözcük oldukça puan düşer
function scoreStruct(core, pTokens) {
  let sum = 0;
  const used = new Set();
  for (const q of core) {
    let best = 0, at = -1;
    pTokens.forEach((p, i) => {
      // Türkçe ek: "dis" -> "disi", "kemik" -> "kemigi"
      let s = wordSim(q, p);
      if (q.length >= 3 && p.length - q.length <= 2 && p.length > q.length && p.startsWith(q)) s = Math.max(s, 0.9);
      if (s > best) { best = s; at = i; }
    });
    if (best < (q.length <= 4 ? 0.99 : 0.8)) {
      // "atlas omuru", "trapez kası": tür sözcüğü adda yoksa yok say, biraz puan kır
      if (GENERIC.has(q)) { sum += 0.85; continue; }
      return 0;
    }
    sum += best; used.add(at);
  }
  if (!used.size) return 0;
  const precision = used.size / pTokens.length;
  return (sum / core.length) * (0.55 + 0.45 * precision);
}

// Latince istek: her sözcük kendisiyle ya da çevrilmiş hâliyle İngilizce adda aranır.
// "arteria", "musculus" gibi tür sözcükleri grubu belirler; adda geçmezse puan kırmaz.
function latinPlan(core) {
  const plan = core.map((w) => ({ w, ...latinSozcuk(w) }));
  return plan.some((p) => p.karsilik.length) ? { plan, grup: plan.find((p) => p.grup)?.grup || null } : null;
}
function scoreLatin({ plan, grup }, g) {
  if (grup && g.grup !== grup) return 0;
  let sum = 0, n = 0;
  const used = new Set();
  for (const { w, karsilik, grup: tur } of plan) {
    let best = 0, at = -1;
    g.enTokens.forEach((p, i) => {
      if (used.has(i)) return;
      for (const q of [w, ...karsilik]) { const s = q === p ? 1 : q.length >= 5 ? wordSim(q, p) : 0; if (s > best) { best = s; at = i; } }
    });
    if (best < 0.8) { if (tur) continue; return 0; }
    sum += best; n++; used.add(at);
  }
  // yalnızca tür sözcüğü yazıldıysa ("musculus") tek bir yapı istenmemiştir
  if (!plan.some((p) => !p.grup)) return 0;
  return (sum / n) * (0.55 + 0.45 * used.size / g.enTokens.length);
}

/**
 * Yapı ara. @returns {{score, items: yapı[], label, groups}} | null
 * En iyi puana yakın tüm gruplar birlikte döner: "kaburga" bütün kaburgaları, "deltoid" deltoidin üç parçasını gösterir.
 */
export function matchStructure(text, sindex, limit = 48) {
  const tokens = normalize(text).split(' ').filter((t) => t && !STOP.has(t));
  const side = tokens.find((t) => SIDE.has(t));
  const core = tokens.filter((t) => !SIDE.has(t));
  if (!core.length) return null;
  const scored = [];
  const latin = latinPlan(core);
  for (const g of sindex) {
    let s = latin ? scoreLatin(latin, g) : 0;
    for (const p of g.phrases) s = Math.max(s, scoreStruct(core, p));
    if (s > 0) scored.push({ g, s });
  }
  if (!scored.length) return null;
  scored.sort((a, b) => b.s - a.s || a.g.ad.length - b.g.ad.length);
  const top = scored[0].s;
  const groups = scored.filter((x) => x.s >= top - 0.015).map((x) => x.g);
  let items = groups.flatMap((g) => g.members);
  if (side) {
    const want = SAG.has(side) ? isRight : isLeft;
    const sided = items.filter((y) => want(y.en));
    if (sided.length) items = sided;
  }
  items = items.slice(0, limit);
  let label;
  if (groups.length === 1) label = items.length === 1 ? items[0].ad : groups[0].ad;
  else label = text.trim().charAt(0).toLocaleUpperCase('tr') + text.trim().slice(1).toLocaleLowerCase('tr');
  return { score: top, items, label, groups };
}

// Veri setinde olmayan yapılar
export function matchMissing(text, eksikler = []) {
  const tokens = normalize(text).split(' ').filter((t) => t && !STOP.has(t) && !SIDE.has(t));
  if (!tokens.length) return null;
  let best = null;
  for (const e of eksikler) {
    for (const s of [e.ad, ...e.esanlamlilar]) {
      const { score } = scorePhrase(tokens, normalize(s));
      if (!best || score > best.score) best = { eksik: e, score };
    }
  }
  return best;
}

// --- Yazarken öneri ---
// Organ, sistem ve yapı adları tek listede; yazılan sözcüklerin başlangıcına göre sıralanır.
const TUR_AD = { kemik: 'kemik', kas: 'kas', arter: 'atardamar', ven: 'toplardamar', sinir: 'sinir sistemi', kalp: 'kalp', duyu: 'duyu organı', solunum: 'solunum yolu', sindirim: 'sindirim', diger: 'yapı' };

export function buildSuggestIndex(organs, systems, sindex) {
  const out = [];
  const add = (ad, tur, rank, names, grup = null) => {
    const m = new Map();
    for (const n of names) if (n && normalize(n) && !m.has(normalize(n))) m.set(normalize(n), n);
    out.push({ ad, tur, rank, grup, names: [...m.keys()], raw: [...m.values()] });
  };
  for (const sy of systems) add(sy.ad, 'sistem', 0, [sy.ad, ...(sy.esanlamlilar || [])]);
  for (const o of organs) {
    add(o.ad, 'organ', 0, [o.ad, o.latince, ...(o.esanlamlilar || [])]);
    for (const p of o.parcalar) if (normalize(p.ad) !== normalize(o.ad)) add(p.ad, o.ad.toLocaleLowerCase('tr') + ' parçası', 1, [p.ad, p.latince, ...(p.esanlamlilar || [])]);
  }
  for (const g of sindex) add(g.ad, TUR_AD[g.members[0].grup] || 'yapı', 2, [g.ad, g.latince.toLowerCase(), g.en.toLowerCase(), ...(g.members[0].halk || [])], g.grup);
  return out;
}

export function suggest(text, sugIndex, limit = 7) {
  const q = normalize(text);
  if (q.length < 2) return [];
  const qt = q.split(' ');
  const latin = latinPlan(qt.filter((w) => !SIDE.has(w)));
  const scored = [];
  for (const e of sugIndex) {
    let best = 0, via = null;
    for (const [i, n] of e.names.entries()) {
      let s = 0;
      if (n === q) s = 4;
      else if (n.startsWith(q)) s = 3;
      else {
        // her sözcük, addaki bir sözcüğün başı olmalı
        const nt = n.split(' ');
        if (qt.every((w) => nt.some((x) => x.startsWith(w)))) s = 2;
        else if (q.length >= 4 && n.includes(q)) s = 1;
      }
      if (s > best) { best = s; via = i; }
    }
    // Latince yazılıyorsa: son sözcük yarım olabilir ("arteria fem")
    if (!best && latin && e.grup && (!latin.grup || latin.grup === e.grup) && latin.plan.some((p) => !p.grup)) {
      const nt = e.names.flatMap((n) => n.split(' '));
      if (latin.plan.every((p) => p.grup || [p.w, ...p.karsilik].some((w) => nt.some((x) => x.startsWith(w))))) best = 2;
    }
    // Adın kendisi değil de başka bir adı (halk adı, Latince) eşleştiyse onu da göster
    const hint = via > 0 && e.names[via] !== normalize(e.ad) ? e.raw[via] : null;
    if (best) scored.push({ e: { ...e, hint }, s: best * 10 - e.rank * 2 - e.ad.length / 40 });
  }
  scored.sort((a, b) => b.s - a.s);
  const seen = new Set(), res = [];
  for (const { e } of scored) {
    const k = normalize(e.ad);
    if (seen.has(k)) continue;
    seen.add(k); res.push(e);
    if (res.length >= limit) break;
  }
  return res;
}
