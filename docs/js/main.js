// Bağlantı katmanı: eşleştirme (logic), sahne (scene) ve arayüz (ui) burada buluşur.
import * as THREE from 'three';
import { loadCatalog } from './logic/catalog.js';
import { match, matchStructure, matchMissing, suggest } from './logic/matcher.js';
import { Viewer, frameFor } from './scene/viewer.js';
import { UI } from './ui/ui.js';
import { Quiz, ZORLUK, DIL, havuz, konular, secilenOrganlar, soruSec } from './logic/quiz.js';
import { QuizUI } from './ui/quiz-ui.js';
import { SinavKur } from './ui/sinav-kur.js';
import { FilmUI } from './ui/film-ui.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = () => window.matchMedia('(max-width: 760px)').matches;

let catalog = null;
let current = null; // { mode, organ | system, organs }
let busy = false;
let lastRequest = null;

const viewer = new Viewer(document.getElementById('sahne'), {
  // Sınavda ad ipucu olmasın
  onHover: (d, x, y) => ui.tooltip(d && !quiz ? tipText(d) : null, x, y),
  onPick: (d) => {
    if (quiz) { if (d && quiz.zorluk === 'orta') sinavCevap(d.part.key); return; }
    if (!d) { birak(); return; }
    select(current.mode === 'system' ? d.organ.id : d.part.key);
  },
});
viewer.onSectionDrag = (v) => ui.setSectionValue(v);
viewer.onPeel = (v) => ui.setPeelValue(v);
viewer.onLabel = (p) => {
  const r = viewer.canvas.getBoundingClientRect();
  // Etiket yan sütunların üstüne binmesin
  const W = window.innerWidth, y = yanlar();
  const bounds = mobile() ? { left: 12, right: W - 12 } : { left: y.L, right: W - y.R };
  ui.placeLabel(p, { x: r.left + r.width / 2 + viewer.viewOffsetX(), y: r.top + r.height / 2 }, bounds);
};

const ui = new UI({
  onSubmit: (text) => request(text),
  onSuggest: (text) => (catalog && !busy ? suggest(text, catalog.sugIndex) : []),
  onSelect: (key) => (key ? select(key) : birak()),
  onHoverKey: (key) => { viewer.hovered = key; viewer.styleAll(); },
  onExplode: (on) => { film.duraklat(); viewer.setExplode(on); },
  onLive: (on) => viewer.setLive(on),
  onContext: (on) => viewer.setContext(on),
  // Kalpte önden kesit açılınca kapaklar kesilmeden kalır
  onSection: (s) => { const k = anlatim && anlatim.kesit; viewer.setSection({ ...s, haric: k && k.axis === s.axis ? k.haric : [] }); },
  onSectionThrough: (keys) => {
    const axis = ui.axis || 'z';
    const v = viewer.sectionThrough(keys, axis);
    if (v !== null) ui.showSection(axis, v);
  },
  onOpen: (id) => { const o = catalog.byId.get(id); if (o) request(o.ad); },
  onReset: () => {
    const secili = quiz ? [...viewer.selected] : [];
    if (!quiz) film.git(-1);
    viewer.resetView(); ui.showSelection([], null);
    if (secili.length) viewer.select(secili); // sınavda sorulan ya da gösterilen parça kaybolmasın
  },
  onQuiz: () => sinavAc(),
  onPeel: (v, animate) => viewer.setPeel(v, animate ? 0.9 : 0),
});

function tipText(d) {
  return current && current.mode === 'system' ? d.organ.ad : d.part.ad;
}

// Yan sütunların kapladığı yer (style.css'teki --kenar, --sol, --sag ile aynı)
function yanlar() {
  const W = window.innerWidth, kenar = Math.min(48, Math.max(20, W * 0.0334)), dar = W <= 1120;
  return { L: kenar + (dar ? 200 : 240) + 24, R: kenar + (dar ? 250 : 302) + 24 };
}

// Yazı kutusu solda, bilgi sağda, anlatım altta: model aradaki boş alanın ortasına gelsin
function layout(sn = 0) {
  const W = window.innerWidth, H = window.innerHeight, alt = !!(quiz || anlatim || (current && current.peel)), z = quiz && quiz.zorluk;
  if (mobile()) {
    const top = z ? { kolay: 120, orta: 170, zor: 240 }[z] : 150, bottom = z ? { kolay: 330, orta: 215, zor: 170 }[z] : alt ? 225 : 60;
    viewer.setLayout(0, Math.round((bottom - top) / 2), W, H - top - bottom, sn);
  } else {
    const { L, R } = yanlar(), top = 56, bottom = z && z !== 'orta' ? Math.min(290, H * 0.33) : alt ? Math.min(205, H * 0.235) : 40;
    viewer.setLayout(Math.round((R - L) / 2), Math.round((bottom - top) / 2), W - L - R, H - top - bottom, sn);
  }
}
window.addEventListener('resize', () => { if (current) layout(); });

function infoFor(key) {
  if (!current) return null;
  if (current.mode === 'system') {
    const o = catalog.byId.get(key);
    if (!o) return null;
    return { ad: o.ad, latince: o.latince, aciklama: o.ozet, renk: o.parcalar[0].renk, boyut: o.boyut, ac: o.id, acYazi: `${o.ad} modelini aç` };
  }
  const p = current.organ.parcalar.find((x) => x.key === key);
  if (!p) return null;
  if (p.yapi) {
    const org = p.yapi.organ && catalog.byId.get(p.yapi.organ);
    return { ...p, ac: org ? org.id : null, acYazi: org ? `${org.ad} modelinde aç` : '' };
  }
  const ac = p.ac && catalog.byId.get(p.ac);
  return { ...p, ac: ac ? ac.id : null, acYazi: ac ? `Ayrıntılı aç: ${ac.ad}` : '' };
}

function select(key, keys, label) {
  if (quiz) return; // sınavda seçimi sınav yönetir
  if (film.n >= 0) film.git(-1); // seçim, anlatımın yerine geçer
  const ks = keys || (key ? [key] : []);
  viewer.select(ks);
  const info = key ? infoFor(key) : null;
  ui.showSelection(ks, info, label);
  ui.setLabel(ks.length === 1 && info ? info : null);
  if (key && ks.length === 1) {
    // Kamerayı seçilene biraz yaklaştır
    const c = viewer.centerOf(ks);
    if (c) {
      const home = viewer.homeCamera();
      const dir = viewer.camera.position.clone().sub(viewer.controls.target).normalize();
      const dist = Math.max(home.pos.length() * 0.76, viewer.controls.minDistance + 0.5);
      const target = c.multiplyScalar(0.7);
      viewer.flyTo({ pos: target.clone().add(dir.multiplyScalar(dist)), target }, 1.0);
    }
  }
}

// Sonuç vermeyen aramadan modele dönünce kutuda yine açık olanın adı yazsın
function mesajKapat() {
  if (!ui.msg.childNodes.length) return;
  ui.clearMessage();
  ui.input.value = lastRequest.trim(); ui.yaziBoyu();
}

// Boş yere dokunma ya da Escape: önce seçim kalkar, seçim yoksa anlatım başa döner
function birak() {
  if (quiz || !current) return;
  mesajKapat();
  if (viewer.selected.size) { select(null); return; }
  if (film.n >= 0 && !film.oynuyor) film.git(-1);
}

// --- Çalışma anlatımı ---
let anlatim = null; // açık görünümün anlatımı
const film = new FilmUI({ onAdim: (i) => adimUygula(i) });

function anlatimBul(plan) {
  if (plan.struct || plan.peel) return null;
  if (plan.mode === 'system') return catalog.anlatim.get(plan.system.id) || null;
  // İskelet gibi tek organlı sistemlerde sistemin anlatımı oynar
  const tek = catalog.systems.find((s) => s.organlar.length === 1 && s.organlar[0] === plan.organ.id);
  return catalog.anlatim.get(plan.organ.id) || (tek && catalog.anlatim.get(tek.id)) || null;
}

function filmKur() {
  film.kur(anlatim, (i) => (anlatim.adimlar[i].yollar || [])[0]?.renk || '#fff');
  ui.altAcik(!!anlatim);
}

// Adımın geçtiği parçalar öne çıkar, kamera onlara yaklaşır; çizilmiş yolu varsa yol ilerler
async function adimUygula(i) {
  if (!current || !anlatim) return;
  if (i >= 0) mesajKapat();
  viewer.akisGizli = i >= 0 && anlatim.adimlar.some((s) => s.yollar);
  viewer.yolGoster(i);
  if (i < 0) {
    const vardi = !!viewer.vurgu;
    viewer.setVurgu(null);
    if (vardi) viewer.cercevele([]);
    return;
  }
  if (viewer.selected.size) { viewer.select([]); ui.showSelection([], null); ui.setLabel(null); }
  if (viewer.explodeTarget) { viewer.setExplode(false); ui.araciKapat('dPatlat'); }
  const k = anlatim.kesit;
  if (k && !viewer.section.on) { viewer.kesitAc(k, reduced ? 0 : 1); ui.showSection(k.axis, k.value); }
  if (anlatim.soldurma === false) return;
  const s = anlatim.adimlar[i], a = anlatim;
  if (!viewer.wraps.some((w) => w.userData.organ.id === s.organ && w.userData.kind !== 'near')) {
    const o = catalog.byId.get(s.organ);
    if (o) { try { await viewer.ekle([o], 'konuk'); } catch (err) { console.error(err); } }
    if (a !== anlatim || film.n !== i) return; // bu arada başka adıma geçildi
  }
  const butun = !s.parcalar.length && current.mode === 'organ';
  viewer.setVurgu(butun ? null : [{ organ: s.organ, parcalar: s.parcalar }]);
  viewer.cercevele(butun ? [] : viewer.meshler((m) => m.userData.kind !== 'near' && viewer.vurgulu(m)), reduced ? 0.01 : 1.6);
}

// Atlastaki yapılardan sahnede bir "organ" gibi davranan nesne kur (model vücut koordinatında, ortalanmamış)
function atlasOrgan(id, ad, items, grup, extra = {}) {
  const g = catalog.groupById.get(grup);
  return {
    id, ad, atlas: true, latince: '', ozet: '', model: g.model, dosya: g.dosya, kaynaklar: ['BodyParts3D'],
    yer: { merkez: [0, 0, 0], olcek: 1 }, komsular: [],
    parcalar: items.map((y) => ({ key: y.id, ad: y.ad, latince: y.latince || '', renk: g.renk, tur: g.tur, boyut: y.boyut, aciklama: '', yapi: y })),
    ...extra,
  };
}

// Yapıların vücuttaki kutusu (metre)
function boxOf(items) {
  const b = new THREE.Box3();
  for (const y of items) {
    const c = new THREE.Vector3().fromArray(y.merkez), h = new THREE.Vector3().fromArray(y.boyut).multiplyScalar(0.005);
    b.union(new THREE.Box3(c.clone().sub(h), c.clone().add(h)));
  }
  return b;
}

const GRUP_AD = { kemik: 'kemik', kas: 'kas', arter: 'atardamar', ven: 'toplardamar', sinir: 'sinir sistemi yapısı', kalp: 'kalp yapısı', duyu: 'duyu organı yapısı', solunum: 'solunum yolu yapısı', sindirim: 'sindirim organı yapısı', diger: 'yapı' };

function describe(y) {
  const org = y.organ && catalog.byId.get(y.organ);
  const tur = GRUP_AD[y.grup] || 'yapı';
  const halk = y.halk && !y.ad.toLocaleLowerCase('tr').includes(y.halk[0].slice(0, -1)) ? ` Halk arasında: ${y.halk[0]}.` : '';
  return `Bir ${tur}.${halk} Kaynaktaki ${y.kaynak ? 'İngilizce' : '(FMA)'} adı: ${y.en}.` + (org ? ` ${org.ad} modelinin içinde de yer alır.` : '');
}

// Yapı görünümü: seçilen yapılar parlak, aynı gruptan yakındakiler soluk
function structPlan(res) {
  const items = res.items;
  const byGroup = new Map();
  for (const y of items) { if (!byGroup.has(y.grup)) byGroup.set(y.grup, []); byGroup.get(y.grup).push(y); }
  const ids = new Set(items.map((y) => y.id));
  const mains = [...byGroup].map(([grup, ys]) => {
    const o = atlasOrgan('yapi:' + grup, res.label, ys, grup);
    for (const p of o.parcalar) p.aciklama = describe(p.yapi);
    return o;
  });
  const box = boxOf(items);
  const size = box.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.y, size.z);
  const view = Math.max(span * 1.15, 0.16); // küçük yapılarda da çevresi görünsün
  const center = box.getCenter(new THREE.Vector3());
  // Yakındaki komşular: aynı gruptan, kutunun biraz dışına kadar (en çok 40)
  const reach = view * 0.6 + 0.02;
  const nearItems = catalog.atlas.yapilar
    .filter((y) => !ids.has(y.id) && byGroup.has(y.grup) && center.distanceTo(new THREE.Vector3().fromArray(y.merkez)) < reach)
    .sort((a, b) => center.distanceTo(new THREE.Vector3().fromArray(a.merkez)) - center.distanceTo(new THREE.Vector3().fromArray(b.merkez)))
    .slice(0, 40);
  const nearBy = new Map();
  for (const y of nearItems) { if (!nearBy.has(y.grup)) nearBy.set(y.grup, []); nearBy.get(y.grup).push(y); }
  const near = [...nearBy].map(([grup, ys]) => atlasOrgan('yapi:' + grup, 'Yakındakiler', ys, grup));

  const first = items[0];
  const owners = [...new Set(items.map((y) => y.organ).filter(Boolean))];
  const head = {
    id: 'yapi:' + items.map((y) => y.id).join(','),
    ad: res.label,
    latince: res.groups.length === 1 ? res.groups[0].latince : '',
    ozet: items.length === 1 ? describe(first) : `${items.length} yapı bulundu. Listeden birine dokunarak ayrıntısını gör.`,
    boyut: items.length === 1 ? first.boyut : null,
    parcalar: mains.flatMap((o) => o.parcalar),
    komsular: owners,
    kaynaklar: [...new Set(items.map((y) => y.kaynak || 'BodyParts3D'))],
  };
  const olcek = 2.2 / view;
  const target = { c: center, s: olcek, b: size.multiplyScalar(olcek).max(new THREE.Vector3(1.2, 1.2, 0.4)) };
  return {
    mode: 'organ', organ: head, focus: [], part: null, label: res.label, struct: true,
    scene: { mode: 'organ', main: mains, near, target },
  };
}

// İstekten görünüm planı: organ ya da sistem
function planFor(res) {
  if (res.kind === 'yapi') return structPlan(res);
  if (res.kind === 'sistem') {
    const organs = res.system.organlar.map((id) => catalog.byId.get(id));
    if (organs.length === 1) return planFor({ kind: 'organ', organ: organs[0], focus: [], part: null });
    const peel = !!res.system.katman; // katman soyma: iskelet de ana katmanlardan biri
    return {
      mode: 'system', system: res.system, organs, peel,
      scene: {
        mode: 'system', main: organs, near: [], target: frameFor(organs), peel,
        peelFrames: peel ? { full: frameFor(organs), organs: frameFor(organs.filter((o) => !['kaslar', 'iskelet', 'beyin'].includes(o.id))) } : null,
      },
    };
  }
  const o = res.organ;
  const near = o.iskelet ? [] : (o.komsular || []).map((id) => catalog.byId.get(id)).filter(Boolean);
  return {
    mode: 'organ', organ: o, focus: res.focus || [], part: res.part, label: res.label,
    scene: { mode: 'organ', main: [o], near, target: frameFor([o]), kadraj: catalog.anlatim.get(o.id)?.kadraj },
  };
}

// Önce organ ve sistemler, sonra veri setinde olmayanlar, sonra tek tek yapılar (kemik, kas, damar...)
function resolve(text) {
  const res = match(text, catalog.index, catalog.organs, catalog.systems);
  if (res.status === 'empty') return res;
  const organScore = res.status === 'ok' ? res.score : 0;
  if (res.status === 'ok' && organScore >= 0.95) return res;
  const miss = matchMissing(text, catalog.missing);
  if (miss && miss.score >= 0.9) return { status: 'missing', eksik: miss.eksik };
  const st = matchStructure(text, catalog.sindex);
  if (st && st.score >= 0.9) return { status: 'ok', kind: 'yapi', ...st };
  if (res.status === 'ok') return res;
  if (miss && miss.score >= 0.72) return { status: 'missing', eksik: miss.eksik };
  if (st && st.score >= 0.6) return { status: 'ok', kind: 'yapi', ...st };
  return res;
}

// --- Sınav: kurulumda seçilen konudan sorular; organlar sırayla gelir ---
let quiz = null;
const AYAR = { konu: [], adet: 10, dil: 'tr', zorluk: 'orta' };
function ayarOku() {
  let a = {};
  try { a = JSON.parse(localStorage.getItem('sinav-ayar')) || {}; } catch { /* gizli sekme ya da bozuk kayıt */ }
  return {
    konu: Array.isArray(a.konu) ? a.konu : AYAR.konu, adet: a.adet > 0 ? Math.floor(a.adet) : AYAR.adet,
    dil: DIL[a.dil] ? a.dil : AYAR.dil, zorluk: ZORLUK[a.zorluk] ? a.zorluk : AYAR.zorluk,
  };
}
let ayar = null; // sürmekte olan sınavın ayarı

const sinavOrganlari = (konu) => secilenOrganlar(konu, catalog.organs, catalog.systems);
const kur = new SinavKur({
  zorluklar: ZORLUK, diller: DIL,
  sayi: (konu, zorluk) => havuz(sinavOrganlari(konu), zorluk).length,
  onBasla: (a) => {
    // Açık organ yalnız bu sınavın konusudur, sonraki kuruluma taşınmaz
    try { localStorage.setItem('sinav-ayar', JSON.stringify({ ...a, konu: a.konu.filter((x) => !x.startsWith('organ:')) })); } catch { /* gizli sekme */ }
    ayar = a;
    sinavBasla();
  },
});

const quizUI = new QuizUI({
  onCevap: (g) => sinavCevap(g),
  onSure: () => { if (quiz && !quiz.cevaplandi) { quiz.goster(); sinavSonucu({ durum: 'sure' }); } },
  onBilmem: () => { if (quiz && !quiz.cevaplandi) { quiz.goster(); sinavSonucu({ durum: 'goster' }); } },
  onSonraki: () => { if (quiz && !busy) { quiz.sonraki(); sinavSoru(); } },
  onYeniden: (yanlislar) => sinavBasla(yanlislar && quiz ? quiz.yanlislar : null),
  onAyar: () => sinavKur(ayar),
  onBitir: () => sinavBitir(),
});

// Açık organ ya da sistem konu olarak seçili gelir; açılışta son seçilenler
function sinavKur(a) {
  if (!catalog) return;
  const list = konular(catalog.systems);
  let secili = null;
  if (current && !current.struct && !current.peel) {
    if (current.mode === 'system') secili = current.system.id;
    else {
      const tek = catalog.systems.find((s) => s.organlar.length === 1 && s.organlar[0] === current.organ.id);
      secili = tek ? tek.id : 'organ:' + current.organ.id;
      if (!tek) list.unshift({ id: secili, ad: current.organ.ad, organ: true });
    }
  }
  a = a ? { ...a } : { ...ayarOku(), ...(secili ? { konu: [secili] } : {}) };
  kur.ac(list, a);
}

function sinavAc() { if (!busy && !quiz) sinavKur(); }

function sinavBasla(sorular = null) {
  if (busy) return;
  if (current && !quiz) {
    select(null);
    film.kapat(); viewer.yolGoster(-1); viewer.setVurgu(null); viewer.akisGizli = false;
    ui.resetTools(); viewer.setExplode(false); viewer.setSection({ on: false });
  }
  const acik = current && current.mode === 'organ' && !current.struct ? current.organ.id : null;
  const list = sorular || havuz(sinavOrganlari(ayar.konu), ayar.zorluk);
  quiz = new Quiz(soruSec(list, sorular ? list.length : ayar.adet, { ilk: acik }), { zorluk: ayar.zorluk, dil: ayar.dil, byId: catalog.byId });
  ui.tooltip(null); ui.clearMessage(); ui.showSuggestions([]); ui.dock(); ui.altAcik(true);
  quizUI.ac(quiz);
  sinavSoru();
}

async function sinavSoru() {
  const q = quiz;
  viewer.select([]); ui.setLabel(null);
  if (q.bitti) { quizUI.sonuc(q); viewer.flyTo(viewer.homeCamera(), 0.9); return; }
  const s = q.soru, o = catalog.byId.get(s.organ);
  quizUI.bekle(q);
  if (!(await sinavOrgan(o)) || quiz !== q || q.soru !== s) return;
  if (q.zorluk === 'orta') { if (q.i === 0) viewer.flyTo(viewer.homeCamera(), 0.9); }
  else {
    // Sorulan parça parlar, kamera ona yaklaşır
    viewer.select([s.key]);
    viewer.cercevele(viewer.meshler((m) => m.userData.kind === 'main' && m.userData.part.key === s.key), reduced ? 0.01 : 0.9);
  }
  quizUI.soru(q);
  // Sıradaki organ arkada yüklensin
  const sonra = q.sorular.slice(q.i + 1).find((x) => x.organ !== s.organ);
  if (sonra) viewer.loadModel(catalog.byId.get(sonra.organ)).catch(() => {});
}

// Sorunun organını sahneye getir. false: sınav bu arada bitti, yeni bir şey arandı ya da model yüklenemedi
async function sinavOrgan(o) {
  if (current && current.mode === 'organ' && !current.struct && current.organ.id === o.id) { layout(0.8); return true; }
  busy = true;
  anlatim = null;
  ui.resetTools();
  const plan = { ...planFor({ kind: 'organ', organ: o }), sinavdan: true };
  try {
    await viewer.show(plan.scene, null, reduced ? null : viewer.fadeOut(0.3));
  } catch (err) {
    console.error(err);
    current = null;
    if (!bosaldi() && quiz) quizUI.hata(() => sinavSoru());
    return false;
  }
  current = plan;
  layout();
  ui.setToolState({ live: viewer.live, liveAvailable: viewer.hasLive(), context: false, contextAvailable: plan.scene.near.length > 0 });
  ui.showView(plan, catalog);
  ui.showSelection([], null);
  ui.altAcik(true);
  await viewer.gel(reduced);
  if (bosaldi()) return false;
  if (!quiz) { gorunumeDon(); return false; }
  return true;
}

function sinavCevap(girdi) {
  if (!quiz || busy) return;
  const r = quiz.cevapla(girdi);
  if (r) sinavSonucu(r, quiz.zorluk === 'orta' && r.durum === 'dogru' ? girdi : undefined);
}

// Cevaplandıysa doğru parça parlar, adı etikette yazar
function sinavSonucu(r, key = quiz.soru.key) {
  if (quiz.cevaplandi) { viewer.select([key]); ui.setLabel(infoFor(key)); }
  quizUI.sonucGeri(quiz, r);
}

function sinavBitir(yeniden = true) {
  if (!quiz) return;
  quiz = null;
  viewer.select([]); ui.setLabel(null);
  quizUI.kapat();
  if (yeniden && !busy) gorunumeDon(); // model gelirken bitirildiyse gelince döner
}

// Sınavdan sonra ekrandaki organın olağan görünümü
function gorunumeDon() {
  if (!current) { ui.altAcik(false); return; }
  if (current.sinavdan) {
    current.sinavdan = false;
    lastRequest = current.organ.ad.toLocaleLowerCase('tr');
    try { history.replaceState(null, '', '#' + encodeURIComponent(lastRequest)); } catch { /* yerel dosyada olmayabilir */ }
    ui.input.value = lastRequest; ui.yaziBoyu();
    anlatim = anlatimBul(current);
    if (anlatim) viewer.yolKur(yollariBul(anlatim));
  }
  filmKur();
  layout(0.8); viewer.flyTo(viewer.homeCamera(), 0.9);
}

let sirada = null; // model ya da katalog gelirken yazılan arama

// Yükleme ve geliş bitti; bu arada yeni bir şey arandıysa onu aç
function bosaldi() {
  busy = false;
  if (sirada === null) return false;
  const t = sirada; sirada = null;
  request(t);
  return true;
}

async function request(text) {
  if (busy || !catalog) { sirada = text; return; }
  const res = resolve(text);
  if (res.status === 'empty') { ui.showEmpty(); return; }
  if (res.status === 'missing') { ui.showMissing(res.eksik, res.eksik.oneriler.map((id) => catalog.byId.get(id)).filter(Boolean)); return; }
  if (res.status === 'unknown') {
    ui.showUnknown(text.trim(), res.suggestions);
    document.body.classList.remove('titre'); void document.body.offsetWidth; document.body.classList.add('titre');
    return;
  }
  ui.clearMessage();
  sinavBitir(false);
  lastRequest = text;
  const plan = planFor(res);
  try { history.replaceState(null, '', '#' + encodeURIComponent(text.trim())); } catch { /* yerel dosyada olmayabilir */ }

  // Aynı organ zaten açıksa yalnızca parçaya odaklan
  const sameId = (p) => (p.mode === 'system' ? 's:' + p.system.id : p.organ.id);
  if (current && sameId(current) === sameId(plan)) {
    ui.input.value = text.trim(); ui.yaziBoyu(); ui.input.blur();
    if (!film.a && anlatim) filmKur();
    if (plan.mode === 'organ' && plan.focus.length) select(plan.focus.length === 1 ? plan.focus[0] : null, plan.focus, plan.label);
    else { select(null); viewer.flyTo(viewer.homeCamera(), 1.0); }
    return;
  }

  busy = true;
  ui.setBusy(true);
  ui.tooltip(null);
  film.kapat();
  anlatim = null;
  viewer.akisGizli = false;
  ui.hideView();
  ui.showPeel(false);
  ui.resetTools();
  ui.input.value = text.trim();
  ui.dock();
  viewer.select([]);

  // Eski görünüm kararırken yenisi yüklenir
  const out = reduced ? null : viewer.fadeOut(0.5);
  try {
    await viewer.show(plan.scene, (k) => ui.progress(k), out);
  } catch (err) {
    console.error(err);
    ui.setBusy(false);
    current = null;
    if (bosaldi()) return;
    ui.showError(() => { ui.clearMessage(); request(lastRequest); });
    return;
  }
  current = plan;
  anlatim = anlatimBul(plan);
  layout();
  if (anlatim) viewer.yolKur(yollariBul(anlatim));
  ui.setToolState({ live: viewer.live, liveAvailable: viewer.hasLive(), context: false, contextAvailable: plan.scene.near.length > 0 });
  const gelis = viewer.intro(reduced);
  ui.clearMessage();
  ui.setBusy(false);
  ui.input.blur();
  ui.showView(plan, catalog);
  filmKur();
  if (plan.peel) ui.showPeel(true);
  await gelis;
  if (bosaldi()) return;
  if (plan.struct && plan.organ.parcalar.length === 1) select(plan.organ.parcalar[0].key);
  if (plan.mode === 'organ' && plan.focus.length) { select(plan.focus.length === 1 ? plan.focus[0] : null, plan.focus, plan.label); return; }
  if (anlatim && anlatim.kesit) { viewer.kesitAc(anlatim.kesit, reduced ? 0 : 1.5); ui.showSection(anlatim.kesit.axis, anlatim.kesit.value); }
}

// Adımların yolları: noktalar ya anlatımda yazılıdır ya da organın kataloğundaki akış yoludur
function yollariBul(a) {
  return a.adimlar.flatMap((s, adim) => (s.yollar || []).map((y) => ({
    adim, organ: y.organ, renk: y.renk, gecici: y.gecici, kalin: a.kadraj ? 1 / a.kadraj.tasma : 1,
    noktalar: y.noktalar || yumusat(catalog.byId.get(y.organ).akislar[y.akis].yol),
  })));
}

// Katalogdaki akış noktaları damar yüzeyinden ölçülmüştür, hafif titrek; çizgi pürüzsüz görünsün diye ortalanır
function yumusat(yol, tur = 5) {
  let n = yol;
  while (tur--) n = n.map((p, i) => (i === 0 || i === n.length - 1 ? p : p.map((v, k) => (n[i - 1][k] + 2 * v + n[i + 1][k]) / 4)));
  return n;
}

// Bozuk yüzde kodlu bir adres (#%E0) sayfayı çökertmesin
function adresSorgusu() { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } }

// --- Açılış: imleç yanıp söner, "Corpus" yazılır, yazı sol üste gider, imleç yazı kutusunda kalır ---
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Anlar milisaniye: her harfin yazıldığı an (gittikçe hızlanır), yazının yola çıktığı ve vardığı an
const ACILIS = { harf: [620, 860, 1080, 1270, 1440, 1590], kay: 110, yola: 2050, arayuz: 2450, son: 2950 };
let introDone = false;
const introKes = new AbortController();

function acilisBitir() {
  const el = document.getElementById('acilis');
  el.classList.remove('oynat'); el.classList.add('bitti');
  document.body.classList.remove('marka-yolda');
}

function showUI({ yumusak = false, odak = true } = {}) {
  if (introDone) return;
  introDone = true;
  introKes.abort();
  if (yumusak) {
    document.body.classList.add('is-soft');
    // Sonradan yerleşim değişince (ör. pencere 760 px eşiğini geçince) giriş animasyonu yeniden oynamasın
    setTimeout(() => document.body.classList.remove('is-soft'), 1600);
  } else acilisBitir();
  document.body.classList.add('is-ready');
  if (odak && !busy && !current && window.matchMedia('(pointer: fine)').matches) ui.input.focus({ preventScroll: true });
}

// Yazı, yazı kutusunun yerinde ve boyunda yazılır; ortalı bir kutuda olduğu gibi her harfte iki yana büyür
function acilisKur() {
  const satir = document.getElementById('acSatir'), imlec = document.getElementById('acImlec'), marka = document.querySelector('.marka');
  const kutu = ui.input.getBoundingClientRect(), m = marka.getBoundingClientRect(), { harf, kay, yola, son } = ACILIS;
  const boy = parseFloat(getComputedStyle(ui.input).fontSize), oran = parseFloat(getComputedStyle(marka).fontSize) / boy;
  satir.style.fontSize = boy + 'px';
  const varis = ui.imlecKoy(); // yazı kutusunun kendi imleci
  imlec.style.height = varis.h + 'px';
  const orta = kutu.left + kutu.width / 2, y = kutu.top + (kutu.height - boy) / 2;
  const sol = satir.getBoundingClientRect().left, harfler = [...satir.children], en = harfler.map((h) => h.getBoundingClientRect().right - sol);
  const yer = (x, yy, s = 1) => `translate(${x.toFixed(2)}px, ${yy.toFixed(2)}px) scale(${s})`;
  const S = (e) => yer(orta - e / 2, y), I = (e) => yer(orta + (e ? e / 2 + boy * 0.03 : 0), varis.y);
  const an = (t) => t / son, yumusak = 'cubic-bezier(.16, 1, .3, 1)', gec = 'cubic-bezier(.7, 0, .12, 1)', sonEn = en[en.length - 1];
  const adimlar = (f) => harf.flatMap((t, i) => [
    { offset: an(t), transform: f(i ? en[i - 1] : 0), easing: yumusak }, { offset: an(t + kay), transform: f(en[i]) },
  ]);
  const ayar = { duration: son, fill: 'both' };
  harfler.forEach((h, i) => h.animate([{ opacity: 0 }, { opacity: 0, offset: an(harf[i]) }, { opacity: 1, offset: an(harf[i] + 70) }, { opacity: 1 }], ayar));
  imlec.animate([
    { offset: 0, transform: I(0) }, ...adimlar(I),
    { offset: an(yola), transform: I(sonEn), easing: gec }, { offset: 1, transform: yer(varis.x, varis.y) },
  ], ayar);
  imlec.animate([
    { offset: 0, opacity: 1, easing: 'steps(1, end)' }, { offset: an(300), opacity: 0, easing: 'steps(1, end)' }, { offset: an(480), opacity: 1 },
    { offset: 1, opacity: 1 },
  ], ayar);
  return satir.animate([
    { offset: 0, transform: S(0) }, ...adimlar(S),
    { offset: an(yola), transform: S(sonEn), easing: gec }, { offset: 1, transform: yer(m.left, m.top + (m.height - boy * oran) / 2, oran) },
  ], ayar);
}

// Oturumda bir kez oynar; tıklama, tuş ya da sekmeden çıkma atlatır. Katalog arka planda yüklenir
async function acilis() {
  let ilk = true;
  try { ilk = sessionStorage.getItem('corpus-acilis') !== '1'; sessionStorage.setItem('corpus-acilis', '1'); } catch { /* gizli sekme: yine oynasın */ }
  if (reduced || !ilk || document.hidden) { showUI(); return; }
  const atla = (e) => {
    if (introDone) return;
    if (e.type === 'keydown') {
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
      if (e.key === ' ' || e.key === 'Escape') e.preventDefault(); // atlayan tuş yazı kutusuna yazılmasın
    }
    if (e.type === 'pointerdown') {
      // Atlatan dokunuş, parmak kalkınca altındaki düğmeye tıklamış sayılmasın (iptal olursa da kilit kalmasın)
      document.body.classList.add('tik-bekle');
      const temizle = () => setTimeout(() => document.body.classList.remove('tik-bekle'), 60);
      window.addEventListener('pointerup', temizle, { once: true });
      window.addEventListener('pointercancel', temizle, { once: true });
      setTimeout(temizle, 450);
    }
    showUI();
  };
  const { signal } = introKes;
  window.addEventListener('pointerdown', atla, { signal });
  window.addEventListener('keydown', atla, { signal });
  document.addEventListener('visibilitychange', (e) => { if (document.hidden) atla(e); }, { signal });
  const fontlar = document.fonts ? Promise.all([500, 300].map((k) => document.fonts.load(`${k} 100px 'Host Grotesk'`, 'Corpus'))) : Promise.resolve();
  try { await Promise.race([fontlar, sleep(1800)]); } catch { /* yedek fontla devam */ }
  if (introDone) return;
  document.body.classList.add('marka-yolda');
  document.getElementById('acilis').classList.add('oynat');
  const anim = acilisKur();
  try { await anim.ready; } catch { /* iptal */ }
  const basla = performance.now() - Number(anim.currentTime || 0);
  const bekle = (t) => sleep(Math.max(0, basla + t - performance.now()));
  await bekle(ACILIS.arayuz);
  if (introDone) return;
  showUI({ yumusak: true });
  await Promise.race([anim.finished.catch(() => {}), bekle(ACILIS.son + 400)]);
  acilisBitir();
}

(async () => {
  // #kalp gibi bir adresle doğrudan açılabilir; o zaman açılış oynamaz
  const q = adresSorgusu();
  if (q) { showUI({ odak: false }); ui.input.value = q; } else acilis();
  try {
    catalog = await loadCatalog();
    ui.renderCredits(catalog.credits, catalog.organs);
    if (sirada !== null) bosaldi(); else if (q) request(q);
    // Paylaşılan bir bağlantı açık sayfada değişirse onu da aç
    window.addEventListener('hashchange', () => {
      const h = adresSorgusu();
      if (h) { showUI({ odak: false }); request(h); }
    });
  } catch (err) {
    console.error(err);
    showUI();
    ui.showError(() => location.reload());
  }
})();

// Hata ayıklama için
window.corpus = { viewer, THREE, get current() { return current; } };
