// Akış: bir yol (organın kendi koordinatında nokta listesi) boyunca ilerleyen parlak noktalar.
// İdrarın üreterden inişi, kanın aortta akışı, havanın soluk borusundan inişi gibi.
import * as THREE from 'three';

let tex = null;
function dotTexture() {
  if (tex) return tex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.5)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Flow {
  constructor(path, color) {
    this.pts = path.map((p) => new THREE.Vector3().fromArray(p));
    this.cum = [0];
    for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1] + this.pts[i].distanceTo(this.pts[i - 1]));
    this.len = this.cum[this.cum.length - 1] || 1;
    const n = Math.round(THREE.MathUtils.clamp(this.len * 22, 8, 46));
    this.u = Float32Array.from({ length: n }, (_, i) => (i + Math.random() * 0.6) / n);
    this.jit = Float32Array.from({ length: n * 3 }, () => (Math.random() - 0.5) * 0.025);
    this.speed = 0.55 / this.len; // görünümde saniyede ~0,55 birim
    this.color = new THREE.Color(color);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const mat = new THREE.PointsMaterial({ size: 0.05, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    this.points = new THREE.Points(geo, mat);
    this.points.renderOrder = 20;
    this.points.frustumCulled = false;
    this.tmp = new THREE.Vector3();
    this.tick(0);
  }

  at(u, out) {
    const d = u * this.len;
    let i = 1;
    while (i < this.cum.length - 1 && this.cum[i] < d) i++;
    const seg = this.cum[i] - this.cum[i - 1] || 1;
    return out.lerpVectors(this.pts[i - 1], this.pts[i], (d - this.cum[i - 1]) / seg);
  }

  tick(dt) {
    const pos = this.points.geometry.attributes.position.array;
    const col = this.points.geometry.attributes.color.array;
    for (let i = 0; i < this.u.length; i++) {
      this.u[i] = (this.u[i] + dt * this.speed) % 1;
      this.at(this.u[i], this.tmp);
      pos[i * 3] = this.tmp.x + this.jit[i * 3];
      pos[i * 3 + 1] = this.tmp.y + this.jit[i * 3 + 1];
      pos[i * 3 + 2] = this.tmp.z + this.jit[i * 3 + 2];
      // uçlarda sön, ortada parla
      const f = Math.pow(Math.sin(Math.PI * this.u[i]), 0.6);
      col[i * 3] = this.color.r * f; col[i * 3 + 1] = this.color.g * f; col[i * 3 + 2] = this.color.b * f;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }

  dispose() {
    this.points.parent && this.points.parent.remove(this.points);
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}
