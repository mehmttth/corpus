// 3B sahne: modelleri vücut koordinatında yerleştirme, kamera ve ışık,
// organ/sistem görünümü, seçim, patlatma, kesit, canlı animasyon, akışlar ve anlatım yolları.
// DOM'a dokunmaz; olayları geri çağrılarla bildirir.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Flow } from './flows.js';
import { Yol } from './yol.js';
import { Golge } from './golge.js';
import { malzeme, SILUET } from './doku.js';

const AXES = { x: new THREE.Vector3(-1, 0, 0), y: new THREE.Vector3(0, -1, 0), z: new THREE.Vector3(0, 0, -1) };
const FIT = 2.2; // görünümdeki hedef boy (birim)
const NEAR_OPACITY = 0.12;
const ARKA_OPACITY = 0.3;
const FOV = 25;
const KESIT_SON = 1.4;
// Katman soyma: kaslar 0, iskelet 1; diğer organlar hep görünür. Kaydırıcı 0 (kaslar) .. 2 (organlar)
const PEEL = { kaslar: 0, iskelet: 1 };
const PEEL_MAX = 2;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOut = (k) => 1 - Math.pow(1 - k, 4);
const rad = THREE.MathUtils.degToRad;
const bekle = (sn) => new Promise((r) => setTimeout(r, sn * 1000));

// Işığın kameraya göre yönü ve gücü
const ISIK = { ana: [-2.6, 3, 4.6], kenar: [4, 1, -3], g: 3, kg: 2, gok: 0.62 };

function base64ToBuffer(b64) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(b64).buffer;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

// Organın vücuttaki kutusu (metre). Gizli parçası olan organda kutu yalnızca görünen parçaları kapsar; tam: hepsini
export function organBox(o, tam = false) {
  const g = !tam && o.gorunen, c = new THREE.Vector3().fromArray(o.yer.merkez);
  if (g) c.add(new THREE.Vector3().fromArray(g.kay));
  const h = new THREE.Vector3().fromArray(g ? g.boyut : o.boyut).multiplyScalar(0.005);
  return new THREE.Box3(c.clone().sub(h), c.clone().add(h));
}
export function frameFor(organs, tam = false) {
  const box = new THREE.Box3();
  for (const o of organs) box.union(organBox(o, tam));
  const size = box.getSize(new THREE.Vector3());
  const s = FIT / Math.max(size.x, size.y, size.z);
  return { c: box.getCenter(new THREE.Vector3()), s, b: size.multiplyScalar(s) };
}

// Etiketin gösterdiği nokta. Kutunun ortası çift ya da kıvrık parçada boşluğa düşer:
// ortaya en yakın yerden başlanır, çevresindeki noktaların ortalamasına doğru parçanın içine kayılır
const YER = new WeakMap();
function etiketYeri(g) {
  if (YER.has(g)) return YER.get(g).clone();
  const a = g.attributes.position, adim = Math.max(1, Math.floor(a.count / 3000)), n = [];
  for (let i = 0; i < a.count; i += adim) n.push(new THREE.Vector3().fromBufferAttribute(a, i));
  const yakin = (c) => n.reduce((x, p) => (p.distanceToSquared(c) < x.distanceToSquared(c) ? p : x), n[0]);
  const r = g.boundingBox.getSize(new THREE.Vector3()).length() * 0.12;
  let p = yakin(g.boundingBox.getCenter(new THREE.Vector3()));
  for (let k = 0; k < 4; k++) {
    const c = new THREE.Vector3(), cev = n.filter((x) => x.distanceTo(p) < r);
    for (const x of cev) c.add(x);
    p = yakin(c.divideScalar(cev.length));
  }
  YER.set(g, p);
  return p.clone();
}

// Kabuk ve siluetin arkasındaki parça da görünür: dokunuş önce ona gider
const icGorunur = (part) => part.kabuk || part.siluet;

export class Viewer {
  constructor(canvas, { onHover, onPick } = {}) {
    this.canvas = canvas;
    this.onHover = onHover || (() => {});
    this.onPick = onPick || (() => {});
    this.zayif = this.lowPower();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.oran = Math.min(window.devicePixelRatio, this.zayif ? 1.5 : 2);
    this.renderer.setPixelRatio(this.oran);
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.toneMapping = THREE.CustomToneMapping;
    this.renderer.toneMappingExposure = 0.62;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.localClippingEnabled = true;

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.22;

    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 100);
    this.camera.position.set(0, 0.15, 7.5);

    // Sıra önemli: gölgelendirici ilk yönlü ışığa ana, ikincisine kenar gölgesini uygular
    this.ana = new THREE.DirectionalLight('#fff3ea', 3);
    this.kenar = new THREE.DirectionalLight('#ff4a30', 2);
    this.gok = new THREE.HemisphereLight('#dfe6ff', '#4a3230', 0.6);
    this.scene.add(this.ana, this.kenar, this.gok);
    this.golge = new Golge(this.renderer, { az: this.zayif });
    this.ortak = { ...this.golge.u, uOlcek: { value: 1 } };
    this.isikYon = null;     // gölgesi hesaplanmış yönler

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 22;
    this.controls.enabled = false;
    this.controls.addEventListener('start', () => { this.camAnim = null; });

    // Dünya grubu: vücut koordinatını (metre) görünüme çevirir; ölçek ve merkez canlandırılabilir
    this.world = new THREE.Group();
    // Ana ekranda model imlece doğru birkaç derece eğilir
    this.egik = new THREE.Group();
    this.egik.add(this.world);
    this.scene.add(this.egik);
    this.egim = { x: 0, y: 0 }; // hedef, -1 .. 1
    this.frameNow = { c: new THREE.Vector3(0, 1, 0), s: 1 };
    this.frameAnim = null;

    this.cache = new Map();
    this.wraps = [];          // yerleştirilmiş organlar
    this.parts = new Map();   // seçim anahtarı -> [mesh]
    this.mode = 'organ';      // 'organ' | 'system'
    this.view = null;
    this.selected = new Set();
    this.hovered = null;
    this.explode = 0; this.explodeTarget = 0;
    this.live = true;
    this.context = false;
    this.flows = [];
    this.yollar = [];
    this.vurgu = null;        // anlatım adımı: organ id -> parça anahtarları (boş küme: bütün organ)
    this.kay = 0;             // gölge dokusundaki sıradaki yer
    this.golgeAn = Infinity;  // gölgenin yeniden hesaplanacağı an
    this.section = { on: false, axis: 'z', value: 0, haric: new Set() };
    this.plane = new THREE.Plane(AXES.z.clone(), 100);
    this.bosPlane = new THREE.Plane(AXES.z.clone(), 100); // kesilmeyen parçalar için
    this.clock = new THREE.Clock();
    this.camAnim = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.buildPlaneHelper();
    this.bindPointer();

    this.avail = null;
    this.buyut = 1;           // filmde model büyür
    this.sinema = false;      // filmde kesitin tutamağı görünmez
    this.hepsi = false;       // sınavda gizli parçalar da görünür
    this.vitrin = false;      // ana ekranda: model karesinden taşmaz, parçalar tek tek parlamaz
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.renderer.setAnimationLoop(() => this.frame());
  }

  lowPower() {
    return (navigator.hardwareConcurrency || 8) <= 4 || Math.min(screen.width, screen.height) < 500;
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const o = this.offset || { x: 0, y: 0 };
    if (o.x || o.y) this.camera.setViewOffset(w, h, o.x, o.y, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  // Yazılar yer kaplarken modeli boş alanın ortasına koy.
  // x, y: kaydırma (piksel); w, h: modelin sığacağı boş alan (piksel). sn: kaydırma kamerayla birlikte sürsün
  setLayout(x, y, w, h, sn = 0) {
    this.avail = { w, h };
    if (sn > 0) { this.kayAnim = { t: 0, d: sn, a: { ...(this.offset || { x: 0, y: 0 }) }, b: { x, y } }; return; }
    this.kayAnim = null;
    this.offset = { x, y };
    this.resize();
  }

  // Modelin ekrandaki ortası, ekran ortasına göre kaç piksel kaymış
  viewOffsetX() { return -((this.offset && this.offset.x) || 0); }

  // b boyutundaki bir kutunun boş alana sığdığı uzaklık
  uzaklik(b) {
    const W = this.canvas.clientWidth || window.innerWidth, H = this.canvas.clientHeight || window.innerHeight;
    const a = this.avail || { w: W, h: H }, tv = Math.tan(rad(FOV) / 2);
    return Math.max(b.y / 2 / (tv * a.h / H), Math.max(b.x, b.z * 0.8) / 2 / (tv * a.w / H)) * 1.06 + b.z / 2;
  }

  fitDistance() {
    const v = this.view;
    if (!v || !v.target.b) return 7;
    // Kadrajdan taşma geniş ekranda güzel; dik ekranda yazıya değmesin diye azaltılır
    const tasma = this.vitrin ? 1 : (v.kadraj && v.kadraj.tasma) || 1;
    return this.uzaklik(v.target.b) / (1 + (tasma - 1) * (this.camera.aspect < 0.9 ? 0.35 : 0.5)) / this.buyut;
  }

  // Kameranın yeri: hedefe göre açı (derece) ve uzaklık
  yerden([az, el], d, hedef = new THREE.Vector3()) {
    const a = rad(az), e = rad(el);
    return { pos: new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d).add(hedef), target: hedef };
  }

  homeCamera() { return this.yerden((this.view && this.view.kadraj && this.view.kadraj.yon) || [7, 3], this.fitDistance()); }

  // Yeni model çok yakından başlar
  yakinKamera() { return this.yerden([26, 6], this.fitDistance() * 0.4, new THREE.Vector3(0.1, 0.1, 0)); }

  koy({ pos, target }) { this.camAnim = null; this.camera.position.copy(pos); this.controls.target.copy(target); this.controls.update(); }

  // Hedefin çevresinde dönerek ilerler; modelin içinden geçmez. yay: yolda bu kadar yana açılıp döner (radyan)
  flyTo({ pos, target }, dur = 1.2, fn = easeOut, yay = 0) {
    const k = (p, t) => new THREE.Spherical().setFromVector3(p.clone().sub(t));
    const a = k(this.camera.position, this.controls.target), b = k(pos, target);
    while (b.theta - a.theta > Math.PI) b.theta -= 2 * Math.PI;
    while (a.theta - b.theta > Math.PI) b.theta += 2 * Math.PI;
    this.camAnim = { t: 0, d: dur, a, b, t0: this.controls.target.clone(), t1: target.clone(), fn, yay };
  }

  // Boş alan değişince: bakış yönü ve hedef korunur, uzaklık k katına çıkar. Süren hareket varsa onun varacağı yerden
  oranla(k, dur) {
    const a = this.camAnim, target = (a ? a.t1 : this.controls.target).clone();
    const yon = a ? new THREE.Vector3().setFromSpherical(a.b) : this.camera.position.clone().sub(target);
    const son = { pos: target.clone().addScaledVector(yon, k), target };
    if (dur > 0) this.flyTo(son, dur); else this.koy(son);
  }

  // Verilen parçaları kadraja al: bakış yönü korunur, kamera onlara yaklaşır. Liste boşsa bütün model
  cercevele(meshler, sn = 1.6) {
    const home = this.homeCamera(), yon = this.camera.position.clone().sub(this.controls.target).normalize();
    let hedef = new THREE.Vector3(), d = this.fitDistance();
    if (meshler.length) {
      const kutu = new THREE.Box3(), b = new THREE.Box3();
      this.world.updateMatrixWorld(true);
      for (const m of meshler) kutu.union(b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
      const c = kutu.getCenter(new THREE.Vector3()), s = kutu.getSize(new THREE.Vector3());
      const konuk = meshler.some((m) => m.userData.kind === 'konuk');
      const uz = this.uzaklik(s) * 1.35;
      // Çok küçük parçada (hipofiz) bile çevresinden bir şey görünsün
      const genis = uz > home.pos.length() && meshler.some((m) => m.userData.part.gizli); // gizli parça kadrajın dışına uzanabilir
      d = konuk || genis ? uz : THREE.MathUtils.clamp(uz, home.pos.length() * (this.mode === 'system' ? 0.24 : this.view.tam ? 0.62 : 0.36), home.pos.length());
      // Çok yaklaşılınca arada kalan soluk organlar (iç kulağın önündeki göz gibi) görüşü kapatmasın
      if (!konuk && d < home.pos.length() * 0.3) {
        const isin = new THREE.Ray(c, yon), p = new THREE.Vector3();
        this.engel = new Set(this.meshler((m) => m.userData.kind === 'main' && !this.vurgulu(m) && isin.intersectBox(b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld), p) && p.distanceTo(c) < d));
        this.styleAll();
      }
      hedef = konuk || genis ? c : c.multiplyScalar(Math.min(1, 1 - (d / home.pos.length() - 0.5) * 0.9));
    }
    this.flyTo({ pos: hedef.clone().addScaledVector(yon, d), target: hedef }, sn, ease);
  }

  // --- Yükleme ---
  loadModel(organ, onProgress) {
    if (this.cache.has(organ.id)) { onProgress && onProgress(1, 1); return this.cache.get(organ.id); }
    const loader = new GLTFLoader();
    const p = new Promise((resolve, reject) => {
      const done = (buf) => loader.parse(buf, '', (g) => resolve(g.scene), reject);
      if (/\.json(\?|$)/i.test(organ.model)) {
        const fl = new THREE.FileLoader();
        fl.setResponseType('json');
        fl.load(organ.model, (j) => { try { done(base64ToBuffer(j.glb)); } catch (err) { reject(err); } },
          (e) => onProgress && onProgress(e.loaded, e.total || organ.dosya || e.loaded * 2), reject);
      } else {
        loader.load(organ.model, (g) => resolve(g.scene), (e) => onProgress && onProgress(e.loaded, e.total), reject);
      }
    });
    this.cache.set(organ.id, p);
    p.catch(() => this.cache.delete(organ.id));
    return p;
  }

  // Bir organı vücuttaki yerine koy. kind: 'main' | 'near' (soluk komşu) | 'arka' (yer göstersin diye arkada duran soluk organ) | 'konuk' (yalnızca anlatımda görünür)
  place(organ, src, kind) {
    const wrap = new THREE.Group();
    wrap.position.fromArray(organ.yer.merkez);
    wrap.scale.setScalar(1 / organ.yer.olcek);
    const inner = new THREE.Group();
    wrap.add(inner);
    const byKey = new Map(organ.parcalar.map((p) => [p.key, p]));
    // Lenf düğümleri ve sinirler çok ince: uzaktan da seçilsin diye yüzeyleri biraz şişirilir
    const kalin = organ.id === 'lenfdugum' ? 0.009 : organ.id === 'sinirler' || organ.id === 'yapi:sinir' ? 0.004 : 0;
    src.traverse((o) => {
      if (!o.isMesh) return;
      const part = byKey.get(o.name) || byKey.get(o.name.replace(/_\d+$/, '')) || byKey.get(o.parent?.name);
      if (!part) return;
      const geo = o.geometry, soluk = kind === 'near' || kind === 'arka';
      const kay = soluk || part.siluet || part.tur === 'kabuk' || part.tur === 'sivi' ? -1 : this.kay;
      if (kay >= 0) this.kay += geo.attributes.position.count;
      const mat = malzeme(part, this.ortak, { soluk, kay, sis: kind === 'main' ? kalin * organ.yer.olcek / this.view.target.s : 0 });
      if (soluk) mat.userData.baseOpacity = Math.min(mat.userData.baseOpacity, kind === 'arka' ? ARKA_OPACITY : NEAR_OPACITY);
      const m = new THREE.Mesh(geo, mat);
      m.name = o.name;
      if (!geo.boundingBox) geo.computeBoundingBox();
      // Patlatmada parçalar görünen kısmın ortasından dağılır
      const c = geo.boundingBox.getCenter(new THREE.Vector3());
      if (organ.gorunen) c.sub(new THREE.Vector3().fromArray(organ.gorunen.kay).multiplyScalar(organ.yer.olcek));
      m.userData = { part, organ, kind, golgeKay: kay, dir: c.clone().multiplyScalar(0.9).add(c.clone().normalize().multiplyScalar(0.35)), op: kind === 'main' ? mat.userData.baseOpacity : 0 };
      m.renderOrder = soluk ? 3 : (part.kabuk ? 2 : 1);
      if (part.siluet) {
        // Üst üste binen iç yüzeyler koyulaşmasın: önce yalnızca derinlik yazılır, sonra en öndeki yüzey boyanır
        const on = new THREE.Mesh(geo, mat.clone());
        on.material.colorWrite = false; on.material.depthWrite = true;
        on.renderOrder = 4; m.renderOrder = 5;
        m.add(on);
      }
      inner.add(m);
    });
    wrap.userData = { organ, inner, kind, base: wrap.position.clone() };
    this.world.add(wrap);
    this.wraps.push(wrap);
    return wrap;
  }

  meshler(kosul = () => true) {
    const l = [];
    for (const w of this.wraps) for (const m of w.userData.inner.children) if (m.isMesh && m.userData.part && kosul(m)) l.push(m);
    return l;
  }

  // Sahneyi karart ya da aç (arka plan siyah, tuvalin saydamlığı yeter)
  perde(op, sn) {
    this.canvas.style.transition = sn > 0 ? `opacity ${sn}s ease` : 'none';
    this.canvas.style.opacity = op;
    return bekle(sn);
  }

  get acik() { return this.canvas.style.opacity === '1'; }

  // Eski görünüm çekilir: kamera içeri dalarken sahne kararır. Yeni model bu arada yüklenir.
  fadeOut(dur = 0.5) {
    if (!this.wraps.length) { this.perde(0, 0); return Promise.resolve(); }
    this.label = null;
    this.controls.enabled = false;
    const yon = this.camera.position.clone().sub(this.controls.target);
    this.flyTo({ pos: yon.multiplyScalar(0.72).add(this.controls.target), target: this.controls.target.clone() }, dur * 1.3, (k) => k * k);
    return this.perde(0, dur);
  }

  // Bir görünümü kur. view: { mode, main: organ[], near: organ[], target: {c,s,b}, kadraj }
  // gecerli() yükleme bitince sorulur: false ise (başka bir şey istendi) sahneye dokunulmaz
  async show(view, onProgress, before = null, gecerli = () => true) {
    const arka = view.arka || [], all = [...view.main, ...arka];
    const prog = new Map(all.map((o) => [o.id, [0, o.dosya || 1]]));
    const report = () => {
      let a = 0, b = 0; for (const [l, t] of prog.values()) { a += l; b += t; }
      onProgress && onProgress(b ? a / b : 1);
    };
    const scenes = await Promise.all(all.map((o) => this.loadModel(o, (l, t) => { prog.set(o.id, [l, t]); report(); })));
    if (before) await before; // eski görünümün çekilmesini bekle
    await this.hazirlik;      // önceki model derlenirken sahne boşaltılmaz
    if (!gecerli()) return false;

    this.clear();
    this.peel = view.peel ? 0 : null;
    this.peelInside = false;
    this.view = view;
    this.mode = view.mode;
    this.context = false;
    if (this.hepsi && view.tam) view.target = view.tam;
    this.ortak.uOlcek.value = view.target.s / view.main[0].yer.olcek;
    view.main.forEach((o, i) => this.place(o, scenes[i], 'main'));
    arka.forEach((o, i) => this.place(o, scenes[view.main.length + i], 'arka'));

    // Seçim anahtarları: organ görünümünde parça, sistem görünümünde organ
    for (const m of this.meshler((x) => x.userData.kind === 'main')) {
      const k = this.keyOf(m);
      if (!this.parts.has(k)) this.parts.set(k, []);
      this.parts.get(k).push(m);
    }
    for (const w of this.wraps) {
      const o = w.userData.organ;
      if (w.userData.kind === 'main' && o.akislar && (o.canli === 'akis' || o.canli === 'nefes')) {
        for (const a of o.akislar) {
          const f = new Flow(a.yol, a.renk);
          w.userData.inner.add(f.points);
          this.flows.push(f);
        }
      }
    }
    this.sysCenter = view.target.c.clone();
    this.applyFrame(view.target);
    this.applySection();
    this.styleAll(true);
    this.golge.kur(this.meshler((m) => m.userData.golgeKay >= 0));
    return true;
  }

  // Işığı ve gölgeyi hemen hesapla, gölgelendiriciyi derle: model ekrana takılmadan gelsin
  async hazirla() {
    this.world.updateMatrixWorld(true);
    this.golge.iste('gok');
    this.isikGuncelle(true);
    this.golge.tam();
    this.hazirlik = this.renderer.compileAsync(this.scene, this.camera).catch(() => { /* eski tarayıcı: ilk karede derlenir */ });
    await this.hazirlik;
  }

  // Komşular ya da anlatımdaki başka organlar sonradan yüklenir
  async ekle(organlar, kind) {
    const v = this.view;
    const yeni = organlar.filter((o) => !this.wraps.some((w) => w.userData.organ.id === o.id && w.userData.kind === kind));
    if (!yeni.length) return;
    const srcs = await Promise.all(yeni.map((o) => this.loadModel(o)));
    if (this.view !== v) return;
    yeni.forEach((o, i) => { if (!this.wraps.some((w) => w.userData.organ.id === o.id && w.userData.kind === kind)) this.place(o, srcs[i], kind); });
    this.styleAll();
    if (kind === 'konuk') { this.golge.kur(this.meshler((m) => m.userData.golgeKay >= 0)); this.golge.iste('gok'); this.isikGuncelle(true); this.golge.tam(); }
  }

  // Dizinde gezinirken yüklenen modeller birikmesin: en eskiler bellekten bırakılır
  buda(kalacak = 12) {
    const sahnede = new Set(this.wraps.map((w) => w.userData.organ.id));
    for (const [id, p] of this.cache) {
      if (this.cache.size <= kalacak) break;
      if (sahnede.has(id)) continue;
      this.cache.delete(id);
      p.then((s) => s.traverse((o) => { if (o.isMesh) o.geometry.dispose(); })).catch(() => {});
    }
  }

  keyOf(m) { return this.mode === 'system' ? m.userData.organ.id : m.userData.part.key; }

  clear() {
    for (const w of this.wraps) {
      w.traverse((o) => { if (o.isMesh) o.material.dispose(); });
      this.world.remove(w);
    }
    for (const f of this.flows) f.dispose();
    for (const y of this.yollar) y.yol.dispose();
    this.golge.birak();
    this.flows = [];
    this.yollar = [];
    this.wraps = [];
    this.kay = 0;
    this.vurgu = this.engel = null;
    this.parts.clear();
    this.selected.clear();
    this.label = null; this.lastHit = null;
    this.hovered = null;
    this.explode = this.explodeTarget = 0;
    this.secAnim = null; this.golgeAn = Infinity;
    this.section.on = false; this.section.haric = new Set();
  }

  // --- Çerçeve (vücuttan görünüme) ---
  applyFrame(f) {
    this.frameNow = { c: f.c.clone(), s: f.s };
    this.world.scale.setScalar(f.s);
    this.world.position.copy(f.c).multiplyScalar(-f.s);
  }

  toFrame(f, dur, fn = ease) {
    return new Promise((resolve) => {
      this.frameAnim = { t: 0, d: dur, c0: this.frameNow.c.clone(), c1: f.c.clone(), s0: this.frameNow.s, s1: f.s, fn, done: resolve };
    });
  }

  // Model karanlıktan, çok yakından açılır; kamera geri çekilince bütünü görünür
  async intro(reduced, gecerli = () => true) {
    this.applyFrame(this.view.target);
    this.koy(reduced ? this.homeCamera() : this.yakinKamera());
    await this.hazirla();
    if (!gecerli()) return;
    if (reduced) { this.perde(1, 0); this.controls.enabled = true; return; }
    this.perde(1, 0.7);
    this.flyTo(this.homeCamera(), 1.9, ease);
    await bekle(1.5);
    if (gecerli()) this.controls.enabled = true;
  }

  // Sınavda sıradaki organ ya da dizinde seçilen: dalış yok, kısa bir belirme. gecerli() false dönerse sahne kapalı kalır
  async gel(reduced, { sn = 0.45, gecerli = () => true } = {}) {
    this.applyFrame(this.view.target);
    this.koy(this.homeCamera());
    this.egik.rotation.set(0, 0, 0); // görselin duruşuyla aynı başlasın
    await this.hazirla();
    if (!gecerli()) return false;
    this.perde(1, reduced ? 0 : sn);
    this.controls.enabled = true;
    return true;
  }

  // Çevredeki soluk organları aç/kapat (ilk açılışta yüklenir)
  async setContext(on) {
    this.context = on;
    if (on) await this.ekle(this.view.near, 'near');
    this.styleAll();
  }

  resetView() {
    this.select([]);
    this.setExplode(false);
    this.setSection({ on: false });
    this.flyTo(this.homeCamera(), 1.2);
  }

  // --- Görünüm ---
  // Anlatım adımı: verilen organ ve parçalar öne çıkar, ötekiler solar. liste: [{ organ, parcalar }] ya da null
  setVurgu(liste) {
    this.vurgu = liste && liste.length ? new Map(liste.map((x) => [x.organ, new Set(x.parcalar)])) : null;
    this.engel = null;
    this.styleAll();
    this.golgeIste(0.45);
  }

  // Sınavda gizli parçalar da görünür; kadraj onları da alacak kadar genişler
  hepsiAc(on) {
    if (this.hepsi === on) return;
    this.hepsi = on;
    const v = this.view;
    if (v && v.tam) { v.target = on ? v.tam : v.dar; this.toFrame(v.target, 0.8); }
    this.styleAll();
    this.golgeIste(0.45);
  }

  // Gizli parça: yalnızca seçilince, adının üstüne gelince ya da anlatımda sözü geçince görünür
  gizli(m) {
    const { part, organ } = m.userData, v = this.vurgu && this.vurgu.get(organ.id);
    return !!part.gizli && !this.hepsi && !(v && v.has(part.key))
      && !(this.mode === 'organ' && (this.selected.has(part.key) || this.hovered === part.key));
  }

  vurgulu(m) {
    const v = this.vurgu && this.vurgu.get(m.userData.organ.id);
    return !!v && (!v.size || v.has(m.userData.part.key));
  }

  // Parçanın varacağı saydamlık; frame() oraya yumuşakça götürür
  styleAll(hemen = false) {
    for (const m of this.meshler()) {
      const { kind, part, organ } = m.userData;
      let op = m.material.userData.baseOpacity, hot = 0;
      if (kind === 'near') op = this.context && !part.gizli ? op : 0;
      else if (kind === 'arka') op *= this.explodeTarget ? 0 : this.selected.size || this.vurgu ? 0.4 : 1;
      else if (this.gizli(m)) op = 0;
      else if (kind === 'konuk') op = this.vurgulu(m) ? op : 0;
      else {
        if (this.peel !== null && PEEL[organ.id] !== undefined) op *= THREE.MathUtils.clamp(PEEL[organ.id] + 1 - this.peel, 0, 1);
        const key = this.keyOf(m), sel = this.selected.size > 0, isSel = this.selected.has(key);
        const geride = sel ? !isSel : this.vurgu && !this.vurgulu(m);
        if (part.siluet) op = geride ? SILUET.geride : isSel || this.vurgu ? SILUET.secili : this.hovered === key ? SILUET.uzerinde : op;
        else if (geride) op *= this.engel && this.engel.has(m) ? 0.03 : part.kabuk ? 0.35 : 0.13;
        // Kornea, camsı cisim ve akciğer lobu gibi saydam parçalar seçilince belirginleşir
        else if (isSel && op > 0) op = Math.max(op, 0.62);
        hot = isSel ? 0.1 : this.hovered === key ? 0.16 : 0;
      }
      m.userData.hedefOp = op;
      if (hemen || Math.abs(m.userData.op - op) < 0.003) this.opaklik(m, op);
      if (part.siluet) continue;
      const mat = m.material;
      mat.emissive.copy(mat.color).multiplyScalar(hot);
      // Lenf düğümleri birkaç milimetre: uzaktan da seçilsin diye kendi renginde ışır
      if (kind !== 'near' && organ.id === 'lenfdugum' && !hot) mat.emissive.copy(mat.color).multiplyScalar(0.55);
    }
  }

  opaklik(m, op) {
    const mat = m.material;
    m.userData.op = op;
    m.visible = op > 0.004;
    const saydam = op < 0.995;
    if (mat.transparent !== saydam) { mat.transparent = saydam; mat.needsUpdate = true; }
    mat.opacity = op;
    mat.depthWrite = op > 0.6;
  }

  // Gölgeyi sn saniye sonra yeniden hesapla (geçiş bitsin diye)
  golgeIste(sn = 0) { this.golgeAn = this.clock.elapsedTime + sn; }

  // Işık kamerayla birlikte döner; gölgesi hazır olunca yönü değişir
  isikGuncelle(hemen = false) {
    const a = Math.atan2(this.camera.position.x - this.controls.target.x, this.camera.position.z - this.controls.target.z);
    const Y = new THREE.Vector3(0, 1, 0);
    const yon = (ad) => new THREE.Vector3().fromArray(ISIK[ad]).normalize().applyAxisAngle(Y, a);
    this.ana.intensity = ISIK.g; this.kenar.intensity = ISIK.kg; this.gok.intensity = ISIK.gok;
    const y = { ana: yon('ana'), kenar: yon('kenar') };
    if (!hemen && this.isikYon && this.isikYon.ana.angleTo(y.ana) < 0.025) return;
    if (!hemen && this.golge.mesgul('isik')) return;
    this.isikYon = y;
    this.golge.iste('isik', { isik: y, bitti: () => { this.ana.position.copy(y.ana).multiplyScalar(7); this.kenar.position.copy(y.kenar).multiplyScalar(7); } });
  }

  // --- Anlatım yolları ---
  // liste: [{ adim, organ, renk, noktalar }] (noktalar organın kendi koordinatında)
  yolKur(liste) {
    for (const y of this.yollar) { y.yol.mesh.removeFromParent(); y.yol.dispose(); }
    this.yollar = [];
    for (const x of liste) {
      const w = this.wraps.find((q) => q.userData.organ.id === x.organ && q.userData.kind !== 'near');
      if (!w) continue;
      const yol = new Yol(x.noktalar, x.renk, 0.0145 * x.kalin * w.userData.organ.yer.olcek / this.view.target.s);
      w.userData.inner.add(yol.mesh);
      this.yollar.push({ ...x, yol });
    }
  }

  // n. adıma kadarki yollar çizili kalır, n parlaktır; -1 hepsini siler
  yolGoster(n) { for (const y of this.yollar) y.yol.ayarla(y.adim === n ? 'simdi' : y.adim < n && !y.gecici ? 'gecti' : 'gizli'); }

  // v: 0 (kaslar) .. 2 (iç organlar)
  setPeel(v, dur = 0) {
    if (this.peel === null) return;
    if (dur > 0) { this.peelAnim = { t: 0, d: dur, from: this.peel, to: v }; return; }
    this.peelAnim = null;
    this.peel = v;
    this.peelZoom();
    this.styleAll();
    this.golgeIste(0.3);
  }

  // Organlara inilince kamera gövdeye yaklaşır, geri çıkınca bütün beden görünür
  peelZoom() {
    const f = this.view && this.view.peelFrames;
    if (!f || this.frameAnim) return;
    const inside = this.peel > PEEL_MAX - 0.5;
    if (inside === this.peelInside) return;
    this.peelInside = inside;
    this.toFrame(inside ? f.organs : f.full, 1.1);
  }

  select(keys) {
    this.selected = new Set(keys || []);
    this.styleAll();
    this.golgeIste(0.45);
    this.setLabelTarget(keys && keys.length === 1 ? keys[0] : null);
  }

  // Seçilen parçanın etiket noktası: dokunulduysa o nokta, listeden seçildiyse parçanın ortası
  setLabelTarget(key) {
    this.label = null;
    if (!key) return;
    const meshes = this.parts.get(key) || [];
    if (!meshes.length) return;
    const lh = this.lastHit;
    if (lh && meshes.includes(lh.object)) this.label = { object: lh.object, local: lh.local };
    else {
      const m = meshes.reduce((a, b) => (b.geometry.boundingSphere?.radius || 0) > (a.geometry.boundingSphere?.radius || 0) ? b : a);
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      this.label = { object: m, local: etiketYeri(m.geometry) };
    }
    this.lastHit = null;
  }

  // Etiket noktasının ekrandaki yeri (piksel) ya da null
  labelPoint() {
    if (!this.label || !this.label.object.visible) return null;
    const p = this.label.object.localToWorld(this.label.local.clone());
    const v = p.clone().project(this.camera);
    if (v.z > 1) return null;
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }

  // Seçilen anahtarların dünya merkezi
  centerOf(keys) {
    const box = new THREE.Box3();
    this.world.updateMatrixWorld(true);
    for (const k of keys) for (const m of this.parts.get(k) || []) box.expandByObject(m);
    return box.isEmpty() ? null : box.getCenter(new THREE.Vector3());
  }

  setExplode(on) {
    if (this.explodeTarget === (on ? 1 : 0)) return;
    this.explodeTarget = on ? 1 : 0;
    this.styleAll();
    // Ayrılan parçalar yazılara taşmasın: aynı açıdan biraz geri çekil
    const yon = this.camera.position.clone().sub(this.controls.target).normalize();
    this.flyTo({ pos: yon.multiplyScalar(this.fitDistance() * (on ? 1.65 : 1)), target: new THREE.Vector3() }, 1.1);
    this.golgeIste(1.2);
  }

  setLive(on) {
    this.live = on;
    if (!on) for (const w of this.wraps) { w.userData.inner.scale.set(1, 1, 1); w.userData.inner.position.set(0, 0, 0); }
    for (const f of this.flows) f.points.visible = on;
  }

  hasLive() {
    return this.wraps.some((w) => w.userData.kind === 'main' && ['nefes', 'atis', 'akis'].includes(w.userData.organ.canli));
  }

  // haric: kesilmeyen parçaların anahtarları (ör. kalbin kapakları kesit açıkken de bütün görünür)
  setSection(opts) {
    this.secAnim = null;
    if (opts.haric) opts = { ...opts, haric: new Set(opts.haric) };
    else if (opts.on === false || (opts.axis && opts.axis !== this.section.axis)) opts = { ...opts, haric: new Set() };
    Object.assign(this.section, opts);
    this.applySection();
    this.golgeIste(0);
  }

  // Kesit düzlemi önden girip yerine kayar
  kesitAc({ axis, value, haric = [] }, sn = 1.4) {
    this.setSection({ on: true, axis, value: sn > 0 ? 1.15 : value, haric });
    if (sn > 0) this.secAnim = { t: 0, d: sn, a: 1.15, b: value };
  }

  // Seçilen parçanın ortasından kesit
  sectionThrough(keys, axis = 'z') {
    const c = this.centerOf(keys);
    if (!c) return null;
    const value = THREE.MathUtils.clamp(c[axis], -KESIT_SON, KESIT_SON);
    this.setSection({ on: true, axis, value, haric: [] });
    return value;
  }

  applySection() {
    const { on, axis, value, haric } = this.section;
    this.plane.normal.copy(AXES[axis]);
    this.plane.constant = on ? value : 100;
    for (const m of this.meshler((x) => x.userData.kind === 'main' || x.userData.kind === 'arka')) {
      const p = haric.has(m.userData.part.key) ? this.bosPlane : this.plane;
      if (!m.material.clippingPlanes || m.material.clippingPlanes[0] !== p) for (const x of [m, ...m.children]) x.material.clippingPlanes = [p];
    }
    this.planeHelper.visible = on && !this.sinema;
    if (on) {
      this.planeHelper.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), AXES[axis].clone().negate());
      this.planeHelper.position.copy(AXES[axis]).multiplyScalar(-value);
      this.tutamakYeri();
    }
  }

  // Tutamak düzlemin üstünde, ekranın boş köşesine yakın durur; uzaklık değişse de boyu aynı kalır
  tutamakYeri() {
    const { axis } = this.section, d = this.camera.position.distanceTo(this.controls.target);
    const H = this.canvas.clientHeight || window.innerHeight, y = Math.min(1.3, d * Math.tan(rad(FOV) / 2) * 0.8 * ((this.avail ? this.avail.h : H) / H)), x = y * 0.72;
    const yer = axis === 'z' ? new THREE.Vector3(x, y, 0) : axis === 'x' ? new THREE.Vector3(0, y, x) : new THREE.Vector3(x, 0, y);
    this.grip.position.copy(yer.applyQuaternion(this.planeHelper.quaternion.clone().invert()));
    this.grip.scale.setScalar(d / 8);
  }

  buildPlaneHelper() {
    const g = new THREE.Group();
    this.kenarCizgi = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2.7, 2.7)),
      new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, toneMapped: false }));
    // Düzlem yandan çizgi gibi görünürken de tutulabilsin diye tutamak bir küre; görünmez kılıfı dokunmayı kolaylaştırır
    const beyaz = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
    const grip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 24, 16), beyaz);
    grip.add(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.007, 12, 48), beyaz));
    grip.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })));
    this.grip = grip;
    g.add(this.kenarCizgi, grip);
    g.visible = false;
    g.renderOrder = 5;
    this.planeHelper = g;
    this.scene.add(g);
  }

  bindPointer() {
    const el = this.canvas;
    let down = null, drag = null;
    const toNdc = (e) => {
      const r = el.getBoundingClientRect();
      this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.raycaster.setFromCamera(this.pointer, this.camera);
    };
    el.addEventListener('pointerdown', (e) => {
      down = { x: e.clientX, y: e.clientY };
      // Kesiti yalnızca tutamak kaydırır; düzlemin geri kalanı modeli döndürmeye açıktır
      if (this.planeHelper.visible && this.controls.enabled) {
        toNdc(e);
        const hit = this.raycaster.intersectObject(this.grip, true)[0];
        if (hit) {
          const n = this.camera.getWorldDirection(new THREE.Vector3()).negate();
          drag = { plane: new THREE.Plane().setFromNormalAndCoplanarPoint(n, hit.point), axis: AXES[this.section.axis].clone().negate(), start: hit.point.clone(), v0: this.section.value };
          this.controls.enabled = false;
          el.setPointerCapture(e.pointerId);
        }
      }
    });
    el.addEventListener('pointermove', (e) => {
      toNdc(e);
      if (drag) {
        const p = this.raycaster.ray.intersectPlane(drag.plane, new THREE.Vector3());
        if (p) {
          const v = THREE.MathUtils.clamp(drag.v0 + p.sub(drag.start).dot(drag.axis), -KESIT_SON, KESIT_SON);
          this.setSection({ value: v });
          this.cizgiAn = this.clock.elapsedTime;
          this.onSectionDrag && this.onSectionDrag(v);
        }
        return;
      }
      if (e.pointerType === 'mouse') this.hoverAt(e);
    });
    const end = (e) => {
      if (drag) { drag = null; this.controls.enabled = true; return; }
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) { toNdc(e); this.pickAt(); }
      down = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', () => { if (drag) { drag = null; this.controls.enabled = true; } down = null; });
    el.addEventListener('pointerleave', () => { if (this.hovered) { this.hovered = null; this.styleAll(); this.onHover(null); } });
  }

  // Yalnızca net görünen parçalar tutulur. Soluk olanlar (seçim dışı kalan parçalar, komşular)
  // dokunuşu yutmaz: arkalarındaki net parça seçilir; arkada bir şey yoksa `soluk` döner ve seçim yerinde kalır.
  hit() {
    if (!this.controls.enabled) return { h: null, soluk: false };
    const net = [], soluk = [];
    for (const m of this.meshler((x) => x.visible && x.userData.kind !== 'konuk' && x.userData.kind !== 'arka')) {
      const secimDisi = m.userData.kind === 'near' || (this.selected.size && !this.selected.has(this.keyOf(m)));
      (secimDisi || (!icGorunur(m.userData.part) && m.material.opacity < 0.5) ? soluk : net).push(m);
    }
    const kesik = (h) => this.section.on && h.object.userData.kind === 'main' && !this.section.haric.has(h.object.userData.part.key) && this.plane.distanceToPoint(h.point) < 0;
    const isabet = (l) => this.raycaster.intersectObjects(l, false).filter((h) => !kesik(h));
    let hits = isabet(net);
    // Anlatım sırasında solan parçalar da seçilebilir: önlerinde net bir parça yoksa
    if (!hits.length && this.vurgu && !this.selected.size) hits = isabet(soluk.filter((m) => m.userData.kind === 'main'));
    if (!hits.length) return { h: null, soluk: isabet(soluk).length > 0 };
    const inner = hits.find((h) => !icGorunur(h.object.userData.part));
    if (icGorunur(hits[0].object.userData.part) && inner && inner.distance - hits[0].distance < 0.9) return { h: inner, soluk: false };
    return { h: hits[0], soluk: false };
  }

  hoverAt(e) {
    const tut = this.planeHelper.visible && this.controls.enabled && this.raycaster.intersectObject(this.grip, true).length > 0;
    const { h } = tut ? { h: null } : this.hit();
    const key = h && !this.vitrin ? this.keyOf(h.object) : null;
    if (key !== this.hovered) { this.hovered = key; this.styleAll(); }
    this.canvas.style.cursor = tut ? 'grab' : h ? 'pointer' : '';
    this.onHover(h ? h.object.userData : null, e.clientX, e.clientY);
  }

  pickAt() {
    if (this.dokunma && this.dokunma()) return; // filmde her dokunuş oynatır ya da duraklatır
    const { h, soluk } = this.hit();
    if (!h && soluk) return; // soluk bir yere kayan dokunuş seçimi bozmasın
    // Etiket dokunulan noktaya bağlansın (nesnenin kendi koordinatında; nefes ve patlatmada da yerinde kalır)
    this.lastHit = h ? { object: h.object, local: h.object.worldToLocal(h.point.clone()) } : null;
    this.onPick(h ? h.object.userData : null);
  }

  frame() {
    // Zamanlı geçişler (kamera, tarama, solma) gerçek zamanla ilerler; yavaş cihazda süre uzamaz.
    // Akış ve nefes gibi sürekli hareketler kısa adımla, sıçramadan.
    const raw = Math.min(this.clock.getDelta(), 0.25);
    const dt = Math.min(raw, 0.05);
    const t = this.clock.elapsedTime;

    if (this.kayAnim) {
      const a = this.kayAnim; a.t += raw;
      const k = Math.min(a.t / a.d, 1), e = ease(k);
      this.offset = { x: a.a.x + (a.b.x - a.a.x) * e, y: a.a.y + (a.b.y - a.a.y) * e };
      this.resize();
      if (k >= 1) this.kayAnim = null;
    }
    if (this.camAnim) {
      const a = this.camAnim; a.t += raw;
      const k = Math.min(a.t / a.d, 1), e = a.fn(k);
      const r = Math.exp(Math.log(a.a.radius) + (Math.log(a.b.radius) - Math.log(a.a.radius)) * e);
      this.controls.target.lerpVectors(a.t0, a.t1, e);
      this.camera.position.setFromSphericalCoords(r, a.a.phi + (a.b.phi - a.a.phi) * e, a.a.theta + (a.b.theta - a.a.theta) * e + a.yay * Math.sin(Math.PI * e)).add(this.controls.target);
      if (k >= 1) this.camAnim = null;
    }
    const eg = this.egik.rotation, ex = this.vitrin ? this.egim.y * 0.09 : 0, ey = this.vitrin ? this.egim.x * 0.15 : 0;
    if (this.acik && (eg.x !== ex || eg.y !== ey)) {
      const k = Math.min(1, raw * 5), ilerle = (a, b) => (Math.abs(b - a) < 0.0004 ? b : a + (b - a) * k);
      eg.set(ilerle(eg.x, ex), ilerle(eg.y, ey), 0);
    }
    if (this.frameAnim) {
      const a = this.frameAnim; a.t += raw;
      const k = Math.min(a.t / a.d, 1), e = (a.fn || ease)(k);
      const s = Math.exp(Math.log(a.s0) + (Math.log(a.s1) - Math.log(a.s0)) * e);
      // Hedef nokta ekranda düz bir çizgide ortaya gelsin: (c1 - c) * s = (1 - e) * (c1 - c0) * s0
      const c = a.c1.clone().sub(a.c1.clone().sub(a.c0).multiplyScalar((1 - e) * a.s0 / s));
      this.applyFrame({ c, s });
      if (k >= 1) { this.applyFrame({ c: a.c1, s: a.s1 }); this.frameAnim = null; a.done(); this.golgeIste(0); }
    }
    if (this.secAnim) {
      const a = this.secAnim; a.t += raw;
      const k = Math.min(a.t / a.d, 1);
      this.section.value = a.a + (a.b - a.a) * ease(k);
      this.applySection();
      this.onSectionDrag && this.onSectionDrag(this.section.value);
      if (!this.golge.mesgul('gok')) this.golgeIste(0);
      if (k >= 1) { this.secAnim = null; this.golgeIste(0); }
    }
    if (this.section.on) {
      this.tutamakYeri();
      this.kenarCizgi.material.opacity = 0.5 * Math.max(0, 1 - Math.max(0, t - (this.cizgiAn || -9) - 0.4) / 0.6);
    }
    if (this.peelAnim) {
      const a = this.peelAnim; a.t += raw;
      const k = Math.min(a.t / a.d, 1);
      this.peel = a.from + (a.to - a.from) * ease(k);
      this.styleAll();
      this.onPeel && this.onPeel(this.peel);
      this.peelZoom();
      if (k >= 1) { this.peelAnim = null; this.golgeIste(0.2); }
    }
    // Saydamlık geçişleri
    for (const w of this.wraps) {
      for (const m of w.userData.inner.children) {
        const u = m.userData;
        if (!m.isMesh || !u.part || u.op === u.hedefOp) continue;
        const f = u.hedefOp - u.op;
        this.opaklik(m, Math.abs(f) < 0.004 ? u.hedefOp : u.op + f * Math.min(1, raw * 9));
      }
    }
    if (this.wraps.length) {
      if (t >= this.golgeAn) { this.golgeAn = Infinity; this.golge.iste('gok'); this.isikGuncelle(true); }
      this.isikGuncelle();
      this.golge.adim();
    }

    // Patlatılmış görünüm
    if (Math.abs(this.explode - this.explodeTarget) > 0.001) {
      this.explode += (this.explodeTarget - this.explode) * Math.min(1, dt * 5);
      for (const w of this.wraps) {
        if (w.userData.kind !== 'main') continue;
        if (this.mode === 'system') {
          const off = w.userData.base.clone().sub(this.sysCenter).multiplyScalar(0.7 * this.explode);
          w.position.copy(w.userData.base).add(off);
        } else {
          for (const m of w.userData.inner.children) if (m.userData.part) m.position.copy(m.userData.dir).multiplyScalar(this.explode);
        }
      }
    }
    // Canlı organlar: nefes, kalp atışı, akış
    if (this.live) {
      const breath = Math.sin(t * 1.25) * 0.5 + 0.5; // ~5 sn'de bir nefes
      const ph = (t * 1.15) % 1;                     // dakikada ~70 atış
      const beat = Math.exp(-Math.pow((ph - 0.08) / 0.05, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.3) / 0.06, 2));
      for (const w of this.wraps) {
        const { organ, inner } = w.userData;
        if (organ.canli === 'nefes') {
          if (organ.id === 'diyafram') inner.position.y = -0.12 * breath;
          else inner.scale.set(1 + 0.045 * breath, 1 + 0.03 * breath, 1 + 0.05 * breath);
        } else if (organ.canli === 'atis') {
          inner.scale.setScalar(1 + 0.045 * beat);
        }
      }
      // Katman soyma görünümünde akışlar yalnızca organlara inilince görünür (derinlik testi yok, kasların üstüne taşar)
      const flowsOn = (this.peel === null || this.peel > PEEL_MAX - 0.4) && !this.selected.size && !this.vurgu && !this.akisGizli;
      for (const f of this.flows) { f.points.visible = flowsOn; f.tick(dt); }
    }
    for (const y of this.yollar) y.yol.tick(dt, this.live);
    if (!this.wraps.length) return; // açılışta sahne boş: çizecek bir şey yok
    this.uyarla(raw);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    if (this.onLabel) this.onLabel(this.labelPoint());
  }

  // Kare süresi uzun sürerse çözünürlüğü kademeli düşür: zayıf ekran kartında da akıcı kalsın.
  // Düşürmek hızlandırmadıysa darboğaz ekran kartı değildir (arka plandaki sekme, pil tasarrufu): eski netliğe dönülür
  uyarla(raw) {
    if (document.hidden || raw > 0.2 || this.uyarlaBitti) return;
    this.olc = (this.olc || 0) * 0.95 + raw * 0.05;
    this.olcN = (this.olcN || 0) + 1;
    if (this.olcN < 90) return;
    if (this.onceki && this.olc > this.onceki.olc * 0.92) { this.uyarlaBitti = true; this.oranKur(this.onceki.oran); return; }
    this.onceki = null;
    if (this.olc < 0.03 || this.oran <= 0.8) return;
    this.onceki = { oran: this.oran, olc: this.olc };
    this.oranKur(Math.max(0.8, this.oran * 0.8));
  }

  oranKur(oran) {
    this.oran = oran; this.olcN = 0; this.olc = 0;
    this.renderer.setPixelRatio(oran);
    this.resize();
  }
}
