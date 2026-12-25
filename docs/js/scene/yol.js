// Yol: çalışma anlatımında kanın, havanın, idrarın ya da besinin izlediği yolu modelin içinde çizen çizgi.
// Kesitin ve duvarların üstünden görünür; model dönerken onunla döner.
import * as THREE from 'three';

export class Yol {
  // noktalar organın kendi koordinatında; r: organ koordinatında yarıçap
  constructor(noktalar, renk, r) {
    const egri = new THREE.CatmullRomCurve3(noktalar.map((p) => new THREE.Vector3().fromArray(p)), false, 'centripetal');
    const geo = new THREE.TubeGeometry(egri, Math.max(60, noktalar.length * 14), r, 10, false);
    this.u = { uDolu: { value: 0 }, uKalin: { value: 1 }, uAk: { value: 0 }, uBoyu: { value: egri.getLength() / (r * 26) }, uR: { value: r } };
    const mat = new THREE.MeshBasicMaterial({ color: renk, toneMapped: false, transparent: true, depthTest: false, depthWrite: false });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = 'varying float vBoy; uniform float uKalin, uR;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vBoy = uv.x; transformed += normal * uR * (uKalin - 1.0);');
      sh.fragmentShader = 'varying float vBoy; uniform float uDolu, uAk, uBoyu;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  if (vBoy > uDolu) discard;
  float dalga = fract(vBoy * uBoyu - uAk);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.5 * smoothstep(0.55, 1.0, dalga) * step(0.001, uAk));`);
    };
    mat.customProgramCacheKey = () => 'corpus-yol';
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.renderOrder = 30;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.hedef = { dolu: 0, op: 0, kalin: 0.6 };
    mat.opacity = 0;
  }

  // durum: 'gizli' | 'simdi' | 'gecti'
  ayarla(durum, hemen = false) {
    if (durum === 'simdi') { if (this.hedef.op !== 1) this.u.uDolu.value = 0; this.hedef = { dolu: 1, op: 1, kalin: 1 }; }
    else if (durum === 'gecti') this.hedef = { dolu: 1, op: 0.42, kalin: 0.55 };
    else this.hedef = { dolu: 0, op: 0, kalin: 0.55 };
    if (hemen) { this.u.uDolu.value = this.hedef.dolu; this.u.uKalin.value = this.hedef.kalin; this.mesh.material.opacity = this.hedef.op; }
  }

  tick(dt, akis) {
    const h = this.hedef, m = this.mesh.material;
    const k = 1 - Math.exp(-dt * 6);
    if (h.dolu === 1) this.u.uDolu.value = Math.min(1, this.u.uDolu.value + dt * Math.max(0.35, 1.5 * (1.02 - this.u.uDolu.value)));
    this.u.uKalin.value += (h.kalin - this.u.uKalin.value) * k;
    m.opacity += (h.op - m.opacity) * k;
    if (akis) this.u.uAk.value += dt * 0.9;
    this.mesh.visible = m.opacity > 0.01;
    if (!this.mesh.visible && h.op === 0) this.u.uDolu.value = 0;
  }

  dispose() { this.mesh.parent && this.mesh.parent.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
