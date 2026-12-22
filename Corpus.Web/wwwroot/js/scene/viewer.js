// 3B sahne: modelleri vücut koordinatında yerleştirme, oluşum (tarama) animasyonu,
// organ/sistem görünümü, seçim, patlatma, kesit, canlı animasyon ve akışlar.
// DOM'a dokunmaz; olayları geri çağrılarla bildirir.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Flow } from './flows.js';

const ACCENT = new THREE.Color('#ff6b57');
const AXES = { x: new THREE.Vector3(-1, 0, 0), y: new THREE.Vector3(0, -1, 0), z: new THREE.Vector3(0, 0, -1) };
const FIT = 2.2; // görünümdeki hedef boy (birim)
const NEAR_OPACITY = 0.13;
const GHOST_OPACITY = 0.3;
// Katman soyma: kaslar 0, iskelet 1; diğer organlar hep görünür. Kaydırıcı 0 (kaslar) .. 2 (organlar)
const PEEL = { kaslar: 0, iskelet: 1 };
const PEEL_MAX = 2;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOut = (k) => 1 - Math.pow(1 - k, 3);

function makeMaterial(part) {
  const color = new THREE.Color(part.renk);
  const common = { color, side: THREE.DoubleSide };
  let m;
  switch (part.tur) {
    case 'kabuk':
      m = new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.3, transparent: true, opacity: 0.26, depthWrite: false });
      break;
    case 'kas':
      m = new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.5, sheen: 0.35, sheenRoughness: 0.55, sheenColor: new THREE.Color('#e88a7c'), clearcoat: 0.3, clearcoatRoughness: 0.42 });
      break;
    case 'organ': case 'bez':
      m = new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.46, sheen: 0.3, sheenRoughness: 0.55, sheenColor: new THREE.Color('#f0a898'), clearcoat: 0.4, clearcoatRoughness: 0.36 });
      break;
    case 'arter': case 'ven':
      m = new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2 });
      break;
    case 'kanal':
      m = new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 });
      break;
    case 'kapak': case 'kikirdak': case 'brons':
      m = new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') });
      break;
    case 'dis':
      m = new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.18, clearcoat: 1 });
      break;
    case 'sivi':
      m = new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.75 });
      break;
    case 'beyin':
      m = new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.62, sheen: 0.8, sheenRoughness: 0.6, sheenColor: new THREE.Color('#fff0ea') });
      break;
    default: // kemik
      m = new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.68, clearcoat: 0.15, clearcoatRoughness: 0.6 });
  }
  m.userData.baseOpacity = m.opacity;
  m.userData.baseTransparent = m.transparent;
  m.userData.baseDepthWrite = m.depthWrite;
  m.emissive = new THREE.Color(0x000000);
  return m;
}

// Tarama: model yukarıdan aşağı, parlayan bir çizginin arkasında belirir.
// Eşik dünya koordinatında y'dir; aynı katmandaki tüm malzemeler aynı uniform nesnelerini paylaşır.
function revealUniforms(color) {
  return { y: { value: 1e9 }, on: { value: 1 }, color: { value: new THREE.Color(color) }, band: { value: 0.08 }, sharp: { value: 0 } };
}
// sis: çok ince parçalar (lenf düğümleri, sinirler) görünsün diye yüzeyi biraz şişirir
function patchReveal(mat, R, sis = 0) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uRevY = R.y; sh.uniforms.uRevOn = R.on; sh.uniforms.uRevCol = R.color; sh.uniforms.uRevBand = R.band; sh.uniforms.uRevSharp = R.sharp;
    sh.uniforms.uSis = { value: sis };
    sh.vertexShader = 'varying vec3 vRevPos;\nuniform float uSis;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += normal * uSis;').replace('#include <project_vertex>',
      '#include <project_vertex>\n  vRevPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vRevPos;\nuniform float uRevY;\nuniform float uRevOn;\nuniform vec3 uRevCol;\nuniform float uRevBand;\nuniform float uRevSharp;\n' + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (uRevOn > 0.5 && vRevPos.y < uRevY) discard;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  if (uRevOn > 0.5) { float rd = vRevPos.y - uRevY;'
        // Açılış taraması: ince parlak çekirdek ve arkasında sönen sıcak iz. Organ geçişlerinde eski geniş bant.
        + ' if (uRevSharp > 0.5) { float core = 1.0 - smoothstep(0.0, uRevBand * 0.18, rd); float trail = 1.0 - smoothstep(0.0, uRevBand, rd); totalEmissiveRadiance += uRevCol * (core * 4.0 + trail * 0.85); }'
        + ' else { totalEmissiveRadiance += uRevCol * (1.0 - smoothstep(0.0, uRevBand, rd)) * 3.0; } }');
  };
  mat.customProgramCacheKey = () => 'corpus-reveal';
}

function base64ToBuffer(b64) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(b64).buffer;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

// Organın vücuttaki kutusu (metre)
export function organBox(o) {
  const c = new THREE.Vector3().fromArray(o.yer.merkez);
  const h = new THREE.Vector3().fromArray(o.boyut).multiplyScalar(0.005);
  return new THREE.Box3(c.clone().sub(h), c.clone().add(h));
}
export function frameFor(organs) {
  const box = new THREE.Box3();
  for (const o of organs) box.union(organBox(o));
  const size = box.getSize(new THREE.Vector3());
  const s = FIT / Math.max(size.x, size.y, size.z);
  return { c: box.getCenter(new THREE.Vector3()), s, b: size.multiplyScalar(s) };
}

export class Viewer {
  constructor(canvas, { onHover, onPick } = {}) {
    this.canvas = canvas;
    this.onHover = onHover || (() => {});
    this.onPick = onPick || (() => {});
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.lowPower() ? 1.5 : 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.localClippingEnabled = true;

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.05, 100);
    this.camera.position.set(0, 0.15, 7.5);

    const key = new THREE.DirectionalLight('#fff1e6', 2.2); key.position.set(3, 4, 5);
    const rim = new THREE.DirectionalLight('#9fc4ff', 1.6); rim.position.set(-4, 2, -5);
    const fill = new THREE.HemisphereLight('#ffe9e0', '#1a0d10', 0.6);
    this.scene.add(key, rim, fill);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 1.6;
    this.controls.maxDistance = 14;
    this.controls.enabled = false;

    // Dünya grubu: vücut koordinatını (metre) görünüme çevirir; ölçek ve merkez canlandırılabilir
    this.world = new THREE.Group();
    this.scene.add(this.world);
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
    this.context = true;
    this.layer = { main: 1, near: 0, ghost: 0 };
    this.layerAnims = [];
    this.scans = [];
    this.waits = [];
    this.flows = [];
    this.reveal = { main: revealUniforms('#ff6b57'), ghost: revealUniforms('#ffc2a8') };
    this.section = { on: false, axis: 'z', value: 0 };
    this.plane = new THREE.Plane(AXES.z.clone(), 100);
    this.clock = new THREE.Clock();
    this.camAnim = null;
    this.tickers = new Set();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.buildPlaneHelper();
    this.bindPointer();

    this.avail = null;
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

  // Paneller yer kaplarken modeli boş alanın ortasına koy.
  // x, y: kaydırma (piksel); w, h: modelin sığacağı boş alan (piksel)
  setLayout(x, y, w, h) {
    this.offset = { x, y };
    this.avail = { w, h };
    this.resize();
  }

  // Modelin ekrandaki ortası, ekran ortasına göre kaç piksel kaymış
  viewOffsetX() { return -((this.offset && this.offset.x) || 0); }

  fitDistance() {
    const r = 1.35;
    const vfov = THREE.MathUtils.degToRad(this.camera.fov);
    const W = this.canvas.clientWidth || window.innerWidth, H = this.canvas.clientHeight || window.innerHeight;
    const a = this.avail || { w: W, h: H };
    const tv = Math.tan(vfov / 2);
    // Modelin gerçek en ve boyuna göre: uzun ince modeller (iskelet, sinirler) küçük kalmasın
    const b = this.view && this.view.main.length && this.view.target.b;
    if (b) return Math.max(b.y / 2 / (tv * a.h / H), Math.max(b.x, b.z * 0.8) / 2 / (tv * a.w / H)) * 1.12 + b.z / 2;
    const half = Math.min(Math.atan(tv * Math.max(0.2, a.w / H)), Math.atan(tv * Math.max(0.2, a.h / H)));
    return (r / Math.sin(half)) * 1.08;
  }

  homeCamera() {
    const d = this.fitDistance();
    return { pos: new THREE.Vector3(d * 0.12, d * 0.05, d), target: new THREE.Vector3(0, 0, 0) };
  }

  flyTo({ pos, target }, dur = 1.2) {
    this.camAnim = { t: 0, d: dur, p0: this.camera.position.clone(), p1: pos, t0: this.controls.target.clone(), t1: target };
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

  // Bir organı vücuttaki yerine koy. kind: 'main' | 'near' | 'ghost'
  place(organ, src, kind) {
    const wrap = new THREE.Group();
    wrap.position.fromArray(organ.yer.merkez);
    wrap.scale.setScalar(1 / organ.yer.olcek);
    const inner = new THREE.Group();
    wrap.add(inner);
    const byKey = new Map(organ.parcalar.map((p) => [p.key, p]));
    src.traverse((o) => {
      if (!o.isMesh) return;
      const part = byKey.get(o.name) || byKey.get(o.name.replace(/_\d+$/, '')) || byKey.get(o.parent?.name);
      if (!part) return;
      let mat;
      if (kind === 'ghost') {
        mat = new THREE.MeshPhysicalMaterial({ color: '#efe2cf', roughness: 0.55, transparent: true, opacity: GHOST_OPACITY, depthWrite: false, side: THREE.FrontSide });
        mat.userData.baseOpacity = GHOST_OPACITY; mat.userData.baseTransparent = true; mat.userData.baseDepthWrite = false;
        mat.emissive = new THREE.Color(0);
        patchReveal(mat, this.reveal.ghost);
      } else {
        mat = makeMaterial(part);
        if (kind === 'near') {
          // Komşular soluk ve rengi kısılmış: göz ana organda kalsın
          mat.color.lerp(new THREE.Color('#d9c9bf'), 0.55);
          mat.side = THREE.FrontSide;
          mat.userData.baseOpacity = Math.min(mat.userData.baseOpacity, NEAR_OPACITY);
          mat.userData.baseTransparent = true; mat.userData.baseDepthWrite = false;
        } else {
          mat.clippingPlanes = [this.plane];
          const kalin = organ.id === 'lenfdugum' ? 0.009 : organ.id === 'sinirler' || organ.id === 'yapi:sinir' ? 0.004 : 0;
          patchReveal(mat, this.reveal.main, kalin * organ.yer.olcek / this.view.target.s);
        }
      }
      const geo = o.geometry;
      const m = new THREE.Mesh(geo, mat);
      m.name = o.name;
      if (!geo.boundingBox) geo.computeBoundingBox();
      const c = geo.boundingBox.getCenter(new THREE.Vector3());
      m.userData = { part, organ, kind, center: c, dir: c.clone().multiplyScalar(0.9).add(c.clone().normalize().multiplyScalar(0.35)) };
      m.renderOrder = kind === 'ghost' ? 0 : kind === 'near' ? 3 : (part.kabuk ? 2 : 1);
      inner.add(m);
    });
    wrap.userData = { organ, inner, kind, base: wrap.position.clone() };
    this.world.add(wrap);
    this.wraps.push(wrap);
    return wrap;
  }

  // Bir görünümü kur. view: { mode, main: organ[], near: organ[], ghost: organ|null, target: {c,s} }
  // Eski görünüm çekilir: katmanlar söner, model biraz uzaklaşır. Yeni model bu arada yüklenir.
  fadeOut(dur = 0.5) {
    if (!this.wraps.length) return Promise.resolve();
    this.idle = false;
    this.label = null;
    this.fading = true;
    for (const f of this.flows) f.points.visible = false;
    for (const k of ['main', 'near', 'ghost']) this.fadeLayer(k, 0, dur);
    if (this.frameNow) this.toFrame({ c: this.frameNow.c, s: this.frameNow.s * 0.86 }, dur);
    this.controls.enabled = false;
    return this.wait(dur);
  }

  async show(view, onProgress, before = null) {
    const all = [...view.main, ...view.near, ...(view.ghost ? [view.ghost] : [])];
    const prog = new Map(all.map((o) => [o.id, [0, o.dosya || 1]]));
    const report = () => {
      let a = 0, b = 0; for (const [l, t] of prog.values()) { a += l; b += t; }
      onProgress && onProgress(b ? a / b : 1);
    };
    const scenes = await Promise.all(all.map((o) => this.loadModel(o, (l, t) => { prog.set(o.id, [l, t]); report(); })));
    const srcOf = new Map(all.map((o, i) => [o.id, scenes[i]]));
    if (before) await before; // eski görünümün çekilmesini bekle

    this.clear();
    this.idle = false;
    this.world.rotation.set(0, 0, 0);
    this.peel = view.peel ? 0 : null;
    this.peelInside = false;
    this.fading = false;
    this.view = view;
    this.mode = view.mode;
    if (view.ghost) this.place(view.ghost, srcOf.get(view.ghost.id), 'ghost');
    for (const o of view.main) this.place(o, srcOf.get(o.id), 'main');
    for (const o of view.near) this.place(o, srcOf.get(o.id), 'near');

    // Seçim anahtarları: organ görünümünde parça, sistem görünümünde organ
    for (const w of this.wraps) {
      if (w.userData.kind !== 'main') continue;
      for (const m of w.userData.inner.children) {
        const k = this.keyOf(m);
        if (!this.parts.has(k)) this.parts.set(k, []);
        this.parts.get(k).push(m);
      }
      // Akışlar
      const o = w.userData.organ;
      if (o.akislar && (o.canli === 'akis' || o.canli === 'nefes')) {
        for (const a of o.akislar) {
          const f = new Flow(a.yol, a.renk);
          w.userData.inner.add(f.points);
          this.flows.push(f);
        }
      }
    }
    this.sysCenter = view.target.c.clone();
    this.layer = { main: 1, near: 0, ghost: 1 };
    this.reveal.main.on.value = 1; this.reveal.main.y.value = 1e9;
    this.reveal.ghost.on.value = 1; this.reveal.ghost.y.value = 1e9;
    this.applySection();
    this.styleAll();
  }

  keyOf(m) { return this.mode === 'system' ? m.userData.organ.id : m.userData.part.key; }

  clear() {
    for (const w of this.wraps) {
      w.traverse((o) => { if (o.isMesh) o.material.dispose(); });
      this.world.remove(w);
    }
    for (const f of this.flows) f.dispose();
    this.flows = [];
    this.wraps = [];
    this.parts.clear();
    this.selected.clear();
    this.label = null; this.lastHit = null;
    this.hovered = null;
    this.explode = this.explodeTarget = 0;
    this.layerAnims = []; this.scans = [];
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

  wait(sec) { return new Promise((resolve) => this.waits.push({ t: 0, d: sec, done: resolve })); }

  // Katmanı yukarıdan aşağı tara
  scan(kind, dur, opts = {}) {
    const R = this.reveal[kind];
    const box = new THREE.Box3();
    this.world.updateMatrixWorld(true);
    for (const w of this.wraps) if (w.userData.kind === kind) box.expandByObject(w);
    if (box.isEmpty()) { R.on.value = 0; return Promise.resolve(); }
    const band = Math.max(0.03, (box.max.y - box.min.y) * 0.07);
    R.band.value = band; R.on.value = 1;
    return new Promise((resolve) => {
      // Işık hemen modelin tepesinden başlar, bant ayakların altına tamamen inince söner
      R.sharp.value = opts.sharp ? 1 : 0;
      this.scans.push({
        R, y0: box.max.y + band * 0.05, y1: box.min.y - band, t: 0, d: dur, even: !!opts.even, onY: opts.onY || null,
        cx: (box.min.x + box.max.x) / 2, cz: (box.min.z + box.max.z) / 2,
        done: () => { R.on.value = 0; R.sharp.value = 0; resolve(); },
      });
    });
  }

  fadeLayer(kind, to, dur) {
    this.layerAnims = this.layerAnims.filter((a) => a.kind !== kind);
    if (dur <= 0) { this.layer[kind] = to; this.styleAll(); return; }
    this.layerAnims.push({ kind, from: this.layer[kind], to, t: 0, d: dur });
  }

  // Organ kadrajda taranarak oluşur, ardından soluk komşuları gelir
  async intro(reduced) {
    const v = this.view;
    this.camAnim = null;
    const home = this.homeCamera();
    this.camera.position.copy(home.pos); this.controls.target.copy(home.target);
    this.controls.enabled = false;
    if (reduced) {
      this.applyFrame(v.target);
      this.reveal.main.on.value = 0; this.reveal.ghost.on.value = 0;
      this.layer = { main: 1, near: 1, ghost: 0 };
      if (!this.context) this.layer.near = 0;
      this.styleAll();
      this.controls.enabled = true;
      return;
    }
    this.applyFrame(v.target);
    this.reveal.ghost.on.value = 0;
    await this.scan('main', this.mode === 'system' ? 1.6 : 1.4);
    if (this.context) this.fadeLayer('near', 1, 0.8);
    this.controls.enabled = true;
  }

  // --- Açılış ekranı: yalnızca iskelet ---
  // İskeleti yerleştirir (görünmez, taramayı bekler) ve tepesinin ekrandaki y konumunu (piksel) döndürür
  // canPlace: yükleme bitince hâlâ açılış ekranında mıyız (kullanıcı bu arada bir organ açtıysa iskelet konmaz)
  async introPlace(skeleton, canPlace = () => true) {
    const src = await this.loadModel(skeleton);
    if (!canPlace()) return null;
    this.clear();
    this.idle = false;
    this.world.rotation.set(0, 0, 0);
    this.view = { mode: 'organ', main: [], near: [], ghost: skeleton, target: frameFor([skeleton]) };
    this.mode = 'organ';
    this.place(skeleton, src, 'ghost');
    this.layer = { main: 1, near: 0, ghost: 1 };
    this.reveal.ghost.on.value = 1; this.reveal.ghost.y.value = 1e9;
    this.applyFrame(this.view.target);
    const home = this.homeCamera();
    this.camera.position.copy(home.pos); this.controls.target.copy(home.target); this.controls.update();
    this.camera.updateMatrixWorld(true); // project() bir sonraki karenin değil, şimdiki kameranın matrisini kullansın
    this.controls.enabled = false;
    this.styleAll();
    this.world.updateMatrixWorld(true);
    // Gölgelendiriciyi şimdi derle: ilk tarama karesinde takılma olmasın
    try { await this.renderer.compileAsync(this.scene, this.camera); } catch { /* eski tarayıcı: ilk karede derlenir */ }
    if (!canPlace()) return null;
    const box = new THREE.Box3().setFromObject(this.world);
    const top = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2).project(this.camera);
    const r = this.canvas.getBoundingClientRect();
    return r.top + (1 - (top.y + 1) / 2) * r.height;
  }

  // İskelet arayüze yer açar: soluklaşır
  introRecede(dur = 1.05) { if (Math.abs(this.layer.ghost - 0.17) > 0.005) this.fadeLayer('ghost', 0.17, dur); }

  // Tarama bitti: iskelet soluk kalır ve arka planda çok yavaş salınır ("hareketi azalt" açıksa durur)
  introRest(dur = 0.65, salinim = true) {
    const azalt = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.introRecede(azalt ? 0 : dur);
    if (salinim) { this.idle = !azalt; this.idleT = 0; }
  }

  // Açılışı atla: iskelet hemen soluk hâline geçer
  introSkip() {
    for (const sc of this.scans) sc.done();
    this.scans = [];
    // Henüz gizliyse (tarama eşiği yukarıda) önce tam saydam yap: parlak hâliyle bir an görünmesin
    if (this.reveal.ghost.on.value > 0.5) { this.layer.ghost = 0; this.styleAll(); }
    this.reveal.ghost.on.value = 0;
    this.introRest(0.5);
  }

  // Açılış dalışı: kamera harfin içinden geçerken iskelet derinden öne (küçükten büyüğe) odaklanır
  introEmerge(dur = 0.76) {
    const t = this.view && this.view.target;
    if (!t) { this.introSkip(); return; }
    this.reveal.ghost.on.value = 0;
    this.layer.ghost = 0; this.styleAll();
    this.applyFrame({ c: t.c, s: t.s * 0.84 });
    // Hızlı başlar, yumuşakça oturur; salınım ancak iskelet yerine oturunca başlar
    this.introRest(dur, false);
    this.toFrame(t, dur, easeOut).then(() => {
      if (!this.fading && this.view && !this.view.main.length) {
        this.idle = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.idleT = 0;
      }
    });
  }

  // Çevredeki soluk organları aç/kapat
  setContext(on) {
    this.context = on;
    this.fadeLayer('near', on ? 1 : 0, 0.6);
  }

  resetView() {
    this.select([]);
    this.setExplode(false);
    this.setSection({ on: false });
    this.flyTo(this.homeCamera(), 1.2);
  }

  // --- Görünüm ---
  styleAll() {
    for (const w of this.wraps) for (const m of w.userData.inner.children) if (m.isMesh) this.styleMesh(m);
  }

  styleMesh(m) {
    const mat = m.material;
    const kind = m.userData.kind;
    let base = mat.userData.baseOpacity;
    let baseTransparent = mat.userData.baseTransparent;
    let hot = 0;
    if (this.peel !== null && kind === 'main') {
      const L = PEEL[m.userData.organ.id];
      if (L !== undefined) {
        base *= THREE.MathUtils.clamp(L + 1 - this.peel, 0, 1);
      }
    }
    let op = base * this.layer[kind];
    if (kind === 'main') {
      const key = this.keyOf(m);
      const sel = this.selected.size > 0;
      const isSel = this.selected.has(key);
      if (sel && !isSel) op *= m.userData.part.kabuk ? 0.35 : 0.14;
      hot = isSel ? 0.32 : (this.hovered === key ? 0.14 : 0);
    }
    m.visible = op > 0.004;
    const transparent = baseTransparent || op < 0.999;
    if (mat.transparent !== transparent) { mat.transparent = transparent; mat.needsUpdate = true; }
    mat.opacity = op;
    mat.depthWrite = !transparent || ((mat.userData.baseDepthWrite || !baseTransparent) && !(this.selected.size && kind === 'main' && !this.selected.has(this.keyOf(m))));
    mat.emissive.copy(ACCENT).multiplyScalar(hot);
    // Lenf düğümleri birkaç milimetre: uzaktan da seçilsin diye kendi renginde ışır
    if (kind === 'main' && m.userData.organ.id === 'lenfdugum' && !hot) mat.emissive.copy(mat.color).multiplyScalar(0.75);
  }

  // v: 0 (kaslar) .. 2 (iç organlar)
  setPeel(v, dur = 0) {
    if (this.peel === null) return;
    if (dur > 0) { this.peelAnim = { t: 0, d: dur, from: this.peel, to: v }; return; }
    this.peelAnim = null;
    this.peel = v;
    this.peelZoom();
    this.styleAll();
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
      this.label = { object: m, local: m.geometry.boundingBox.getCenter(new THREE.Vector3()) };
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
    // Ayrılan parçalar yazılara taşmasın: aynı açıdan biraz geri çekil
    const yon = this.camera.position.clone().sub(this.controls.target).normalize();
    this.flyTo({ pos: yon.multiplyScalar(this.fitDistance() * (on ? 1.65 : 1)), target: new THREE.Vector3() }, 0.9);
  }

  setLive(on) {
    this.live = on;
    if (!on) for (const w of this.wraps) { w.userData.inner.scale.set(1, 1, 1); w.userData.inner.position.set(0, 0, 0); }
    for (const f of this.flows) f.points.visible = on;
  }

  hasLive() {
    return this.wraps.some((w) => w.userData.kind === 'main' && ['nefes', 'atis', 'akis'].includes(w.userData.organ.canli));
  }

  setSection(opts) {
    Object.assign(this.section, opts);
    this.applySection();
  }

  // Seçilen parçanın ortasından kesit
  sectionThrough(keys, axis = 'z') {
    const c = this.centerOf(keys);
    if (!c) return null;
    const value = THREE.MathUtils.clamp(c[axis], -1.4, 1.4);
    this.setSection({ on: true, axis, value });
    return value;
  }

  applySection() {
    const { on, axis, value } = this.section;
    this.plane.normal.copy(AXES[axis]);
    this.plane.constant = on ? value : 100;
    this.planeHelper.visible = on;
    if (on) {
      this.planeHelper.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), AXES[axis].clone().negate());
      this.planeHelper.position.copy(AXES[axis]).multiplyScalar(-value);
      // Tutamak üst kenarın ortasında; yatay kesitte öne bakan kenarın ortasında
      const uc = axis === 'y' ? new THREE.Vector3(0, 0, 1.6) : new THREE.Vector3(0, 1.6, 0);
      this.grip.position.copy(uc.applyQuaternion(this.planeHelper.quaternion.clone().invert()));
    }
  }

  buildPlaneHelper() {
    const g = new THREE.Group();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2),
      new THREE.MeshBasicMaterial({ color: '#ff6b57', transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false }));
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(3.2, 3.2)),
      new THREE.LineBasicMaterial({ color: '#ff6b57', transparent: true, opacity: 0.7 }));
    // Düzlem yandan çizgi gibi görünürken de tutulabilsin diye tutamak bir küre; görünmez kılıfı dokunmayı kolaylaştırır
    const grip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 24, 16), new THREE.MeshBasicMaterial({ color: '#ff6b57' }));
    grip.add(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.01, 12, 48), grip.material));
    const kilif = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    grip.add(kilif);
    this.grip = grip;
    g.add(quad, edge, grip);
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
      if (this.section.on && this.controls.enabled) {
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
          const v = THREE.MathUtils.clamp(drag.v0 + p.sub(drag.start).dot(drag.axis), -1.4, 1.4);
          this.setSection({ value: v });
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

  // Yalnızca net görünen parçalar tutulur. Soluk olanlar (seçim dışı kalan parçalar, komşular, iskelet)
  // dokunuşu yutmaz: arkalarındaki net parça seçilir; arkada bir şey yoksa `soluk` döner ve seçim yerinde kalır.
  hit() {
    if (!this.controls.enabled) return { h: null, soluk: false };
    const net = [], soluk = [];
    for (const w of this.wraps) {
      if (w.userData.kind === 'ghost') continue;
      for (const m of w.userData.inner.children) {
        if (!m.isMesh || !m.visible) continue;
        const secimDisi = w.userData.kind === 'near' || (this.selected.size && !this.selected.has(this.keyOf(m)));
        (secimDisi || (!m.userData.part.kabuk && m.material.opacity < 0.5) ? soluk : net).push(m);
      }
    }
    const isabet = (l) => { const hs = this.raycaster.intersectObjects(l, false); return this.section.on ? hs.filter((h) => h.object.userData.kind !== 'main' || this.plane.distanceToPoint(h.point) >= 0) : hs; };
    const hits = isabet(net);
    if (!hits.length) return { h: null, soluk: isabet(soluk).length > 0 };
    const inner = hits.find((h) => !h.object.userData.part.kabuk);
    if (hits[0].object.userData.part.kabuk && inner && inner.distance - hits[0].distance < 0.9) return { h: inner, soluk: false };
    return { h: hits[0], soluk: false };
  }

  hoverAt(e) {
    const tut = this.section.on && this.controls.enabled && this.raycaster.intersectObject(this.grip, true).length > 0;
    const { h } = tut ? { h: null } : this.hit();
    const key = h ? this.keyOf(h.object) : null;
    if (key !== this.hovered) { this.hovered = key; this.styleAll(); }
    this.canvas.style.cursor = tut ? 'grab' : key ? 'pointer' : '';
    this.onHover(h ? h.object.userData : null, e.clientX, e.clientY);
  }

  pickAt() {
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

    if (this.camAnim) {
      const a = this.camAnim; a.t += raw;
      const k = Math.min(a.t / a.d, 1), e = 1 - Math.pow(1 - k, 4);
      this.camera.position.lerpVectors(a.p0, a.p1, e);
      this.controls.target.lerpVectors(a.t0, a.t1, e);
      if (k >= 1) this.camAnim = null;
    }
    if (this.frameAnim) {
      const a = this.frameAnim; a.t += raw;
      const k = Math.min(a.t / a.d, 1), e = (a.fn || ease)(k);
      const s = Math.exp(Math.log(a.s0) + (Math.log(a.s1) - Math.log(a.s0)) * e);
      // Hedef nokta ekranda düz bir çizgide ortaya gelsin: (c1 - c) * s = (1 - e) * (c1 - c0) * s0
      const c = a.c1.clone().sub(a.c1.clone().sub(a.c0).multiplyScalar((1 - e) * a.s0 / s));
      this.applyFrame({ c, s });
      if (k >= 1) { this.applyFrame({ c: a.c1, s: a.s1 }); this.frameAnim = null; a.done(); }
    }
    for (const sc of this.scans) {
      sc.t += raw;
      const k = Math.min(sc.t / sc.d, 1);
      // Açılışta ışık kafadan ayağa neredeyse sabit hızla iner; organ geçişlerinde başta hızlı, sonda yavaş
      const e = sc.even ? k * 0.75 + k * k * (3 - 2 * k) * 0.25 : 1 - Math.pow(1 - k, 2.2);
      sc.R.y.value = sc.y0 + (sc.y1 - sc.y0) * e;
      if (k >= 1) sc.done();
    }
    this.scans = this.scans.filter((sc) => sc.t < sc.d);
    if (this.layerAnims.length) {
      for (const a of this.layerAnims) {
        a.t += raw;
        const k = Math.min(a.t / a.d, 1);
        this.layer[a.kind] = a.from + (a.to - a.from) * ease(k);
      }
      this.layerAnims = this.layerAnims.filter((a) => a.t < a.d);
      this.styleAll();
    }
    if (this.peelAnim) {
      const a = this.peelAnim; a.t += raw;
      const k = Math.min(a.t / a.d, 1);
      this.peel = a.from + (a.to - a.from) * ease(k);
      this.styleAll();
      this.onPeel && this.onPeel(this.peel);
      this.peelZoom();
      if (k >= 1) this.peelAnim = null;
    }
    for (const wt of this.waits) { wt.t += raw; if (wt.t >= wt.d) wt.done(); }
    // Açılış ekranında iskelet sağa sola yavaşça döner
    if (this.idle) { this.idleT += dt; this.world.rotation.y = Math.sin(this.idleT * 0.24) * 0.16; }
    this.waits = this.waits.filter((wt) => wt.t < wt.d);

    // Patlatılmış görünüm
    if (Math.abs(this.explode - this.explodeTarget) > 0.001) {
      this.explode += (this.explodeTarget - this.explode) * Math.min(1, dt * 5);
      for (const w of this.wraps) {
        if (w.userData.kind !== 'main') continue;
        if (this.mode === 'system') {
          const off = w.userData.base.clone().sub(this.sysCenter).multiplyScalar(0.7 * this.explode);
          w.position.copy(w.userData.base).add(off);
        } else {
          for (const m of w.userData.inner.children) if (m.isMesh) m.position.copy(m.userData.dir).multiplyScalar(this.explode);
        }
      }
    }
    // Canlı organlar: nefes, kalp atışı, akış
    if (this.live) {
      const breath = Math.sin(t * 1.25) * 0.5 + 0.5; // ~5 sn'de bir nefes
      const ph = (t * 1.15) % 1;                     // dakikada ~70 atış
      const beat = Math.exp(-Math.pow((ph - 0.08) / 0.05, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.3) / 0.06, 2));
      for (const w of this.wraps) {
        if (w.userData.kind === 'ghost') continue;
        const { organ, inner } = w.userData;
        if (organ.canli === 'nefes') {
          if (organ.id === 'diyafram') inner.position.y = -0.12 * breath;
          else inner.scale.set(1 + 0.045 * breath, 1 + 0.03 * breath, 1 + 0.05 * breath);
        } else if (organ.canli === 'atis') {
          inner.scale.setScalar(1 + 0.045 * beat);
        }
      }
      // Katman soyma görünümünde akışlar yalnızca organlara inilince görünür (derinlik testi yok, kasların üstüne taşar)
      const flowsOn = !this.fading && (this.peel === null || this.peel > PEEL_MAX - 0.4);
      for (const f of this.flows) { f.points.visible = flowsOn; f.tick(dt); }
    }
    for (const f of this.tickers) f(dt, t);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    if (this.onLabel) this.onLabel(this.labelPoint());
  }
}
