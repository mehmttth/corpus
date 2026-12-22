// Bağlantı katmanı: eşleştirme (logic), sahne (scene) ve arayüz (ui) burada buluşur.
import * as THREE from 'three';
import { loadCatalog } from './logic/catalog.js';
import { match, matchStructure, matchMissing, suggest } from './logic/matcher.js';
import { Viewer, frameFor } from './scene/viewer.js';
import { UI } from './ui/ui.js';
import { Quiz, quizItems, MIN_SORU } from './logic/quiz.js';
import { QuizUI } from './ui/quiz-ui.js';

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
    if (quiz) { if (d) sinavCevap(current.mode === 'system' ? d.organ.id : d.part.key); return; }
    if (!d) return select(null);
    select(current.mode === 'system' ? d.organ.id : d.part.key);
  },
});
viewer.onSectionDrag = (v) => ui.setSectionValue(v);
viewer.onPeel = (v) => ui.setPeelValue(v);
viewer.onLabel = (p) => {
  const r = viewer.canvas.getBoundingClientRect();
  // Etiket yazı kutusunun ve panelin üstüne binmesin
  const W = window.innerWidth;
  const bounds = mobile() ? { left: 12, right: W - 12 } : { left: Math.min(340, W * 0.26) + 52, right: W - Math.min(380, W * 0.3) - 36 };
  ui.placeLabel(p, { x: r.left + r.width / 2 + viewer.viewOffsetX(), y: r.top + r.height / 2 }, bounds);
};

const ui = new UI({
  onSubmit: (text) => request(text),
  onSuggest: (text) => (catalog && !busy ? suggest(text, catalog.sugIndex) : []),
  onSelect: (key) => select(key),
  onHoverKey: (key) => { viewer.hovered = key; viewer.styleAll(); },
  onExplode: (on) => viewer.setExplode(on),
  onLive: (on) => viewer.setLive(on),
  onContext: (on) => viewer.setContext(on),
  onSection: (s) => viewer.setSection(s),
  onSectionThrough: (keys) => {
    const axis = ui.axis || 'z';
    const v = viewer.sectionThrough(keys, axis);
    if (v !== null) ui.showSection(axis, v);
  },
  onOpen: (id) => { const o = catalog.byId.get(id); if (o) request(o.ad); },
  onReset: () => {
    const secili = quiz ? [...viewer.selected] : [];
    viewer.resetView(); ui.showSelection([], null);
    if (secili.length) viewer.select(secili); // sınavda gösterilen cevap kaybolmasın
  },
  onQuiz: () => sinavAc(),
  onPeel: (v, animate) => viewer.setPeel(v, animate ? 0.9 : 0),
});

function tipText(d) {
  return current && current.mode === 'system' ? d.organ.ad : d.part.ad;
}

// Yazı kutusu solda, panel sağda: model aradaki boş alanın ortasına gelsin
function layout() {
  const W = window.innerWidth, H = window.innerHeight;
  if (mobile()) {
    const top = 120, bottom = quiz ? 350 : 215; // sınav kartı alt paneli kaplar
    viewer.setLayout(0, Math.round((bottom - top) / 2), W, H - top - bottom);
  } else {
    const L = Math.min(340, W * 0.26) + 40;
    const R = Math.min(380, W * 0.3) + 24;
    viewer.setLayout(Math.round((R - L) / 2), 0, W - L - R, H - 120);
  }
}
window.addEventListener('resize', () => {
  if (current) layout();
  else {
    // Açılış ekranı tam ekran; iskelet yeni en-boy oranına göre yeniden kadrajlanır
    viewer.setLayout(0, 0, window.innerWidth, window.innerHeight);
    if (viewer.view && viewer.view.ghost && !viewer.camAnim) { const h = viewer.homeCamera(); viewer.camera.position.copy(h.pos); viewer.controls.target.copy(h.target); viewer.controls.update(); }
  }
});

function infoFor(key) {
  if (!current) return null;
  if (current.mode === 'system') {
    const o = catalog.byId.get(key);
    if (!o) return null;
    return { ad: o.ad, latince: o.latince, aciklama: o.ozet, renk: o.parcalar[0].renk, boyut: o.boyut, ac: o.id, acYazi: `${o.ad} organını aç` };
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
      const dist = Math.max(home.pos.length() * 0.78, viewer.controls.minDistance + 0.5);
      const target = c.multiplyScalar(0.7);
      viewer.flyTo({ pos: target.clone().add(dir.multiplyScalar(dist)), target }, 1.0);
    }
  }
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
    scene: { mode: 'organ', main: mains, near, ghost: null, target },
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
        mode: 'system', main: organs, near: [], ghost: null, target: frameFor(organs), peel,
        peelFrames: peel ? { full: frameFor(organs), organs: frameFor(organs.filter((o) => !['kaslar', 'iskelet', 'beyin'].includes(o.id))) } : null,
      },
    };
  }
  const o = res.organ;
  const near = o.iskelet ? [] : (o.komsular || []).map((id) => catalog.byId.get(id)).filter(Boolean);
  return {
    mode: 'organ', organ: o, focus: res.focus || [], part: res.part, label: res.label,
    scene: { mode: 'organ', main: [o], near, ghost: null, target: frameFor([o]) },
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

// --- Sınav: açık organın ya da sistemin parçalarını adından bulma (Türkçe ya da Latince) ---
let quiz = null;
let sinavBekliyor = false; // seçilen konu yüklenince sınav başlasın
let dil = 'tr';
try { if (localStorage.getItem('sinav-dil') === 'la') dil = 'la'; } catch { /* gizli sekme */ }
const KONULAR = ['kalp', 'beyin', 'kafatasi', 'iskelet', 'bobrek'];

const quizUI = new QuizUI({
  onDil: (d) => {
    dil = d;
    try { localStorage.setItem('sinav-dil', d); } catch { /* gizli sekme */ }
    quizUI.dil(d);
    if (quiz && !quiz.bitti && !quiz.cevaplandi) quizUI.soru(quiz, dil);
  },
  onBitir: () => sinavBitir(),
  onBilmem: () => { if (!quiz) return; quiz.goster(); sinavGoster(); quizUI.sonucGeri(quiz, { durum: 'goster' }, dil); },
  onSonraki: () => {
    if (!quiz) return;
    quiz.sonraki();
    viewer.select([]); ui.setLabel(null);
    if (quiz.bitti) quizUI.sonuc(quiz); else quizUI.soru(quiz, dil);
  },
  onYeniden: (yanlislar) => sinavBasla(yanlislar && quiz ? quiz.yanlislar : undefined),
});

function sinavAc() {
  if (busy || !catalog || quiz) return;
  if (quizItems(current).length >= MIN_SORU) { sinavBasla(); return; }
  ui.showQuizTopics(KONULAR.map((id) => catalog.byId.get(id)).filter(Boolean), !!current, (o) => { sinavBekliyor = true; request(o.ad); });
}

function sinavBasla(sorular) {
  const items = quizItems(current);
  if (items.length < MIN_SORU) return;
  if (!quiz) select(null);
  quiz = new Quiz(items, { sorular });
  viewer.select([]); ui.setLabel(null); ui.tooltip(null); ui.clearMessage();
  quizUI.ac(); quizUI.dil(dil); quizUI.soru(quiz, dil);
  if (mobile()) { layout(); viewer.flyTo(viewer.homeCamera(), 0.8); }
}

// Doğru parçayı parlat ve adını etikette göster
function sinavGoster(key = quiz.soru.key) {
  viewer.select([key]);
  ui.setLabel(infoFor(key));
}

function sinavCevap(key) {
  const r = quiz.cevapla(key, dil);
  if (!r) return;
  if (quiz.cevaplandi) sinavGoster(r.durum === 'dogru' ? key : undefined);
  quizUI.sonucGeri(quiz, r, dil);
}

function sinavBitir() {
  if (!quiz) return;
  quiz = null;
  viewer.select([]); ui.setLabel(null);
  quizUI.kapat();
  if (mobile()) { layout(); viewer.flyTo(viewer.homeCamera(), 0.8); }
}

async function request(text) {
  if (busy || !catalog) return;
  const sinavla = sinavBekliyor;
  sinavBekliyor = false;
  const res = resolve(text);
  if (res.status === 'empty') { ui.showEmpty(); return; }
  if (res.status === 'missing') { ui.showMissing(res.eksik, res.eksik.oneriler.map((id) => catalog.byId.get(id)).filter(Boolean)); return; }
  if (res.status === 'unknown') {
    ui.showUnknown(text.trim(), res.suggestions);
    document.body.classList.remove('titre'); void document.body.offsetWidth; document.body.classList.add('titre');
    return;
  }
  ui.clearMessage();
  sinavBitir();
  lastRequest = text;
  const plan = planFor(res);
  try { history.replaceState(null, '', '#' + encodeURIComponent(text.trim())); } catch { /* yerel dosyada olmayabilir */ }

  // Aynı organ zaten açıksa yalnızca parçaya odaklan
  const sameId = (p) => (p.mode === 'system' ? 's:' + p.system.id : p.organ.id);
  if (current && sameId(current) === sameId(plan)) {
    ui.input.value = ''; ui.input.blur();
    if (plan.mode === 'organ' && plan.focus.length) select(plan.focus.length === 1 ? plan.focus[0] : null, plan.focus, plan.label);
    else { select(null); viewer.flyTo(viewer.homeCamera(), 1.0); }
    return;
  }

  busy = true;
  ui.setBusy(true);
  ui.tooltip(null);
  ui.hideView();
  ui.showPeel(false);
  ui.resetTools();
  ui.dock();
  viewer.select([]);
  viewer.setExplode(false);
  viewer.setSection({ on: false });
  layout();

  // Ekranda bir model varsa önce o çekilir; yeni model aynı anda yüklenir
  const out = reduced ? null : viewer.fadeOut(current ? 0.5 : 0.45);
  try {
    await viewer.show(plan.scene, (k) => ui.progress(k), out);
  } catch (err) {
    console.error(err);
    busy = false;
    ui.setBusy(false);
    current = null;
    viewer.controls.enabled = true;
    ui.showError(() => { ui.clearMessage(); request(lastRequest); });
    return;
  }
  current = plan;
  ui.input.value = '';
  ui.forming(plan.mode === 'system' ? `${plan.system.ad} kuruluyor` : `${plan.organ.ad} oluşuyor`);
  ui.setToolState({
    live: viewer.live, liveAvailable: viewer.hasLive(),
    context: viewer.context, contextAvailable: plan.scene.near.length > 0,
  });
  ui.showPeel(!!plan.peel);
  await viewer.intro(reduced);

  ui.clearMessage();
  ui.setBusy(false);
  ui.input.blur();
  ui.showView({ ...plan, sinav: quizItems(plan).length >= MIN_SORU }, catalog.byId);
  busy = false;
  if (sinavla) { sinavBasla(); return; }
  if (plan.struct && plan.organ.parcalar.length === 1) setTimeout(() => select(plan.organ.parcalar[0].key), reduced ? 0 : 400);
  if (plan.mode === 'organ' && plan.focus.length) {
    setTimeout(() => select(plan.focus.length === 1 ? plan.focus[0] : null, plan.focus, plan.label), reduced ? 0 : 500);
  }
}

// Bozuk yüzde kodlu bir adres (#%E0) sayfayı çökertmesin
function adresSorgusu() { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } }

// --- Açılış: harf penceresi, "o"nun içine dalış, iskelet dalışın içinden öne gelir ---
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let introDone = false;
const introKes = new AbortController();
// Açılış atlanırsa (tıklama, tuş, sekmeden çıkma) iskelet yerleşince soluk gelsin; intro() bunu doldurur
let introAtlandi = () => {};

function showUI(yumusak = false, { odak = true } = {}) {
  if (introDone) return;
  introDone = true;
  introKes.abort();
  const el = document.getElementById('acilis');
  const bitir = () => { el.classList.remove('oynat'); el.classList.add('bitti'); };
  if (yumusak) {
    // Dalışın son ışığı sönene kadar açılış katmanı kalsın; giriş animasyonları yalnız bu yolda oynar
    document.body.classList.add('is-soft');
    let oldu = false;
    const son = () => { if (!oldu) { oldu = true; bitir(); } };
    const gecis = el.querySelector('.ac-gecis');
    if (gecis) gecis.addEventListener('animationend', son, { once: true });
    setTimeout(son, 500);
    // Sonradan yerleşim değişince (ör. pencere 760 px eşiğini geçince) giriş animasyonları yeniden oynamasın
    setTimeout(() => document.body.classList.remove('is-soft'), 1600);
  } else bitir();
  document.body.classList.add('is-ready');
  if (odak && !busy && !current && window.matchMedia('(pointer: fine)').matches) ui.input.focus({ preventScroll: true });
}

// Açılış katalog beklenmeden başlar (#adresle girilmediyse, oturumda ilk kezse, sekme görünürse):
// fontlar gelince "o" harfinin iç boşluğu ölçülür ve harf penceresi oynamaya başlar
function introBekle(ms) { return new Promise((r) => setTimeout(r, ms)); }
const introBasla = (async () => {
  let ilk = true;
  try { ilk = sessionStorage.getItem('corpus-acilis') !== '1'; } catch { /* gizli sekme: yine oynasın */ }
  if (adresSorgusu() || reduced || !ilk || document.hidden) return null;
  // Atlama, katalog ve font beklenirken de çalışsın
  const atla = (e) => {
    if (introDone) return;
    if (e && e.type === 'keydown') {
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
      if (e.key === ' ' || e.key === 'Escape') e.preventDefault(); // atlayan tuş yazı kutusuna yazılmasın
    }
    if (e && e.type === 'pointerdown') {
      // Atlatan dokunuş, parmak kalkınca altındaki düğmeye tıklamış sayılmasın (iptal olursa da kilit kalmasın)
      document.body.classList.add('tik-bekle');
      const temizle = () => setTimeout(() => document.body.classList.remove('tik-bekle'), 60);
      window.addEventListener('pointerup', temizle, { once: true });
      window.addEventListener('pointercancel', temizle, { once: true });
      setTimeout(temizle, 450);
    }
    showUI();
    introAtlandi();
  };
  const { signal } = introKes;
  window.addEventListener('pointerdown', atla, { signal });
  window.addEventListener('keydown', atla, { signal });
  // Sekmeden çıkılırsa (rAF durur) açılış yarıda kalmasın: doğrudan son ekrana geç
  document.addEventListener('visibilitychange', () => { if (document.hidden) atla(); }, { signal });
  const fontlar = document.fonts ? Promise.all([document.fonts.load('italic 500 124px Newsreader'), document.fonts.load('italic 300 64px Newsreader')]) : Promise.resolve();
  try { await Promise.race([fontlar, introBekle(900)]); } catch { /* yedek fontla devam */ }
  if (document.hidden || introDone) return null;
  const el = document.getElementById('acilis');
  const svg = document.getElementById('acPencere');
  const kenar = document.getElementById('acKenar');
  try {
    // "o"nun iç boşluğu, pencereye göre yüzde: ekran boyutu değişse de dalış onu ortalar
    const o = kenar.getExtentOfChar(1);
    const ox = o.x + o.width / 2, oy = 328 - 124 * 0.23;
    svg.style.setProperty('--ox', (ox / 960 * 100).toFixed(2) + '%');
    svg.style.setProperty('--oy', (oy / 600 * 100).toFixed(2) + '%');
    svg.style.setProperty('--dx', ((480 - ox) / 960 * 100).toFixed(2) + '%');
    svg.style.setProperty('--dy', ((300 - oy) / 600 * 100).toFixed(2) + '%');
  } catch { /* ölçülemezse varsayılan merkez */ }
  el.classList.add('oynat');
  // Saat, animasyonun gerçekten başladığı andan sayılır (sayfa o sırada meşgulse kayma olmasın)
  const anim = svg.getAnimations ? svg.getAnimations().find((a) => a.animationName === 'acOlcek') : null;
  if (anim) { try { await anim.ready; } catch { /* iptal */ } }
  if (document.hidden || introDone) return null;
  return performance.now() - Number((anim && anim.currentTime) || 0);
})();

async function intro() {
  const el = document.getElementById('acilis');
  const skeleton = catalog.byId.get('iskelet');
  viewer.setLayout(0, 0, window.innerWidth, window.innerHeight);
  let seen = false;
  try { seen = sessionStorage.getItem('corpus-acilis') === '1'; sessionStorage.setItem('corpus-acilis', '1'); } catch { /* gizli sekme */ }
  const idleScreen = () => !current && !busy;
  // İskeleti yerleştir (görünmez); yerleşince değeri: üst y ya da null (bu arada başka bir şey açıldıysa)
  let yerlesti;
  const yerles = () => {
    if (!skeleton) return Promise.resolve(null);
    if (!yerlesti) yerlesti = viewer.introPlace(skeleton, idleScreen).catch(() => null);
    return yerlesti;
  };
  // Animasyonsuz yol: iskelet yerleşince doğrudan soluk hâline geçer
  const quiet = () => { yerles().then((y) => { if (y !== null && idleScreen()) viewer.introSkip(); }); };
  introAtlandi = quiet;
  const start = (reduced || seen || !skeleton || document.hidden) ? null : await introBasla;
  if (start === null) { el.classList.remove('oynat'); showUI(); quiet(); return; }

  // İskelet harfler görünürken arka planda yüklenip yerleşir
  let hazir = false;
  yerles().then((y) => { hazir = y !== null; });
  const an = (sn) => sleep(Math.max(0, start + sn * 1000 - performance.now()));

  await an(1.84);
  if (introDone) return;
  // Kamera "o"nun içinden geçerken iskelet derinden öne odaklanır; henüz yüklenmediyse yüklenince soluk gelir
  if (hazir && idleScreen()) viewer.introEmerge(0.76); else quiet();
  await an(2.08);
  showUI(true);
}

(async () => {
  try {
    catalog = await loadCatalog();
    ui.renderCredits(catalog.credits, catalog.organs);
    // #kalp gibi bir adresle doğrudan açılabilir; o zaman açılış oynamaz
    const q = adresSorgusu();
    if (q) { showUI(false, { odak: false }); ui.input.value = q; request(q); }
    else intro();
    // Paylaşılan bir bağlantı açık sayfada değişirse onu da aç
    window.addEventListener('hashchange', () => {
      const h = adresSorgusu();
      if (h) { showUI(false, { odak: false }); request(h); }
    });
  } catch (err) {
    console.error(err);
    showUI();
    ui.showError(() => location.reload());
  }
})();

// Hata ayıklama için
window.corpus = { viewer, THREE, get current() { return current; } };
