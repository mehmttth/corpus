// Yumuşak gölge. Her köşe noktasının gökyüzünü, ana ışığı ve kenar ışığını ne kadar gördüğü ekran kartında
// hesaplanıp küçük bir dokuda saklanır (nokta başına bir piksel). Model dururken her karede gölge çizilmez;
// yalnızca kesit, seçim, patlatma ya da ışığın yönü değişince birkaç kare içinde yeniden hesaplanır.
import * as THREE from 'three';

export const GOLGE_EN = 1024;
const DERIN = 1024;

// Aralığa dengeli dağılan sayılar
const vdc = (i, b) => { let r = 0, f = 1 / b; while (i > 0) { r += f * (i % b); i = Math.floor(i / b); f /= b; } return r; };

const GORUR = `
uniform mat4 uIsikM; uniform vec3 uYon; uniform sampler2D tDerin; uniform int uKay; uniform vec2 uBoy; uniform float uPay; uniform float uAg; uniform int uTur;
varying vec4 vS;
float gorur(vec3 p) {
  vec3 u = (uIsikM * vec4(p, 1.0)).xyz * 0.5 + 0.5;
  return step(u.z, texture2D(tDerin, u.xy).r);
}
void main() {
  vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
  vec3 n = normalize(mat3(modelMatrix) * normal);
  float c = dot(n, uYon);
  float on = max(c, 0.0), ar = max(-c, 0.0);
  float gOn = c > 0.0 ? gorur(wp + (n + uYon) * uPay) : 0.0;
  float gAr = c < 0.0 ? gorur(wp + (uYon - n) * uPay) : 0.0;
  // 0: gökyüzü (ön ve arka yüz: gören / bütün), 1: ana ışık, 2: kenar ışığı
  if (uTur == 0) vS = vec4(gOn * on, on, gAr * ar, ar) * uAg;
  else if (uTur == 1) vS = vec4(gOn, gAr, 0.0, 0.0) * uAg;
  else vS = vec4(0.0, 0.0, gOn, gAr) * uAg;
  int id = gl_VertexID + uKay;
  gl_Position = vec4((vec2(float(id % ${GOLGE_EN}), float(id / ${GOLGE_EN})) + 0.5) / uBoy * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;

const doku = (h) => new THREE.WebGLRenderTarget(GOLGE_EN, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });

export class Golge {
  constructor(renderer, { az = false } = {}) {
    this.r = renderer;
    this.var = renderer.extensions.has('EXT_color_buffer_float');
    this.sayi = az ? { gok: 24, ana: 6, kenar: 3 } : { gok: 48, ana: 12, kenar: 6 };
    this.hiz = az ? 3 : 6; // bir karede işlenen yön
    // Malzemelerle paylaşılan değerler
    this.u = { uGok: { value: null }, uGol: { value: null }, uGolVar: { value: 0 } };
    this.isler = [];
    this.uyeler = [];
    if (!this.var) return;
    this.derin = new THREE.WebGLRenderTarget(DERIN, DERIN, { depthTexture: new THREE.DepthTexture(DERIN, DERIN, THREE.UnsignedIntType) });
    this.sahneD = new THREE.Scene(); this.sahneN = new THREE.Scene();
    this.sahneD.matrixWorldAutoUpdate = this.sahneN.matrixWorldAutoUpdate = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    this.nMat = new THREE.ShaderMaterial({
      vertexShader: GORUR, fragmentShader: 'varying vec4 vS; void main() { gl_FragColor = vS; }',
      uniforms: { uIsikM: { value: new THREE.Matrix4() }, uYon: { value: new THREE.Vector3() }, tDerin: { value: this.derin.depthTexture }, uKay: { value: 0 }, uBoy: { value: new THREE.Vector2() }, uPay: { value: 0.005 }, uAg: { value: 1 }, uTur: { value: 0 } },
      depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    });
  }

  // Yeni görünüm: her parçaya dokuda yer ayır
  kur(meshler) {
    this.birak();
    if (!this.var || !meshler.length) return;
    let son = 0;
    for (const m of meshler) {
      const geo = m.geometry;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal);
      const nokta = new THREE.Points(g, this.nMat), k = m.userData.golgeKay;
      nokta.frustumCulled = false; nokta.matrixAutoUpdate = false;
      nokta.onBeforeRender = () => { this.nMat.uniforms.uKay.value = k; this.nMat.uniformsNeedUpdate = true; };
      const dMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
      const govde = new THREE.Mesh(geo, dMat);
      govde.frustumCulled = false; govde.matrixAutoUpdate = false;
      this.sahneN.add(nokta); this.sahneD.add(govde);
      this.uyeler.push({ m, nokta, govde });
      son = Math.max(son, k + geo.attributes.position.count);
    }
    const h = Math.max(1, Math.ceil(son / GOLGE_EN));
    this.nMat.uniforms.uBoy.value.set(GOLGE_EN, h);
    this.cift = { gok: [doku(h), doku(h)], isik: [doku(h), doku(h)] };
  }

  birak() {
    this.isler = []; this.simdi = null;
    for (const u of this.uyeler) {
      // Köşe verisi modelle ortak: önce bağını kopar, yoksa dispose modelin ekran kartındaki verisini de siler
      const g = u.nokta.geometry; g.deleteAttribute('position'); g.deleteAttribute('normal'); g.dispose();
      u.govde.material.dispose(); this.sahneN.remove(u.nokta); this.sahneD.remove(u.govde);
    }
    this.uyeler = [];
    if (this.cift) for (const c of Object.values(this.cift)) for (const d of c) d.dispose();
    this.cift = null;
    this.u.uGok.value = this.u.uGol.value = null; this.u.uGolVar.value = 0;
  }

  // Yeniden hesap sırası. ne: 'gok' ya da 'isik'. isik: { ana, kenar } dünya yönleri (birim)
  iste(ne, { isik, bitti } = {}) {
    if (!this.var || !this.cift) { bitti && bitti(); return; }
    const is = { ne, i: 0, bitti, yonler: [] };
    if (ne === 'gok') {
      for (let i = 1; i <= this.sayi.gok; i++) {
        const z = 1 - 1.6 * vdc(i, 2), f = 2 * Math.PI * vdc(i, 3), r = Math.sqrt(Math.max(0, 1 - z * z));
        is.yonler.push({ y: new THREE.Vector3(r * Math.cos(f), z, r * Math.sin(f)), tur: 0, ag: 1 / 16 });
      }
    } else {
      const sac = (d, n, genis, tur) => {
        for (let i = 1; i <= n; i++) {
          const s = new THREE.Vector3(vdc(i, 2) - 0.5, vdc(i, 3) - 0.5, vdc(i, 5) - 0.5).multiplyScalar(genis * 2);
          is.yonler.push({ y: d.clone().add(s).normalize(), tur, ag: 1 / n });
        }
      };
      sac(isik.ana, this.sayi.ana, 0.15, 1);
      sac(isik.kenar, this.sayi.kenar, 0.15, 2);
    }
    this.isler = this.isler.filter((x) => x.ne !== ne || x === this.simdi);
    this.isler.push(is);
  }

  mesgul(ne) { return this.isler.some((x) => x.ne === ne); }

  // Bütün sırayı bir kerede bitir (yeni model görünmeden önce)
  tam() { while (this.isler.length) this.adim(64); }

  // Her karede çağrılır: sıradaki yönlerin birkaçını işler
  adim(n = this.hiz) {
    const is = this.isler[0];
    if (!is) return;
    this.simdi = is;
    const r = this.r, hedef = this.cift[is.ne][1];
    const eskiRT = r.getRenderTarget(), eskiClear = r.autoClear, alfa = r.getClearAlpha(), renk = r.getClearColor(new THREE.Color());
    r.setClearColor(0x000000, 0);
    if (is.i === 0) {
      // Konumları ve kesiti bu işin başındaki hâliyle dondur
      const kutu = new THREE.Box3(), b = new THREE.Box3();
      for (const u of this.uyeler) {
        u.m.updateWorldMatrix(true, false);
        u.nokta.matrixWorld.copy(u.m.matrixWorld); u.govde.matrixWorld.copy(u.m.matrixWorld);
        u.govde.visible = u.m.visible && u.m.material.opacity > 0.6;
        u.govde.material.clippingPlanes = u.m.material.clippingPlanes;
        if (u.govde.visible) kutu.union(b.copy(u.m.geometry.boundingBox).applyMatrix4(u.m.matrixWorld));
      }
      is.kure = kutu.isEmpty() ? new THREE.Sphere(new THREE.Vector3(), 1) : kutu.getBoundingSphere(new THREE.Sphere());
      r.setRenderTarget(hedef); r.clear(true, false, false);
    }
    const { center, radius: R } = is.kure, c = this.cam, un = this.nMat.uniforms;
    c.left = c.bottom = -R; c.right = c.top = R; c.near = R * 0.5; c.far = R * 3.5; c.updateProjectionMatrix();
    un.uPay.value = R * 0.0045;
    for (let k = 0; k < n && is.i < is.yonler.length; k++, is.i++) {
      const y = is.yonler[is.i];
      c.up.set(Math.sin(is.i * 2.4), Math.cos(is.i * 2.4), 0.31).normalize();
      c.position.copy(center).addScaledVector(y.y, R * 2); c.lookAt(center); c.updateMatrixWorld(true);
      r.autoClear = true;
      r.setRenderTarget(this.derin); r.render(this.sahneD, c);
      un.uIsikM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
      un.uYon.value.copy(y.y); un.uTur.value = y.tur; un.uAg.value = y.ag;
      r.autoClear = false;
      r.setRenderTarget(hedef); r.render(this.sahneN, c);
    }
    r.setRenderTarget(eskiRT); r.autoClear = eskiClear; r.setClearColor(renk, alfa);
    if (is.i >= is.yonler.length) {
      this.isler.shift(); this.simdi = null;
      this.cift[is.ne].reverse();
      this.u[is.ne === 'gok' ? 'uGok' : 'uGol'].value = this.cift[is.ne][0].texture;
      if (this.u.uGok.value && this.u.uGol.value) this.u.uGolVar.value = 1;
      is.bitti && is.bitti();
    }
  }
}
