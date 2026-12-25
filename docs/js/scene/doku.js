// Doku ve renk: et, kemik ve damar yüzeyleri. Desenler hesapla üretilir, resim dosyası yoktur.
import * as THREE from 'three';
import { GOLGE_EN } from './golge.js';

// Film tonu: ACES eğrisinin üstüne biraz kontrast
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) {
    vec3 c = ACESFilmicToneMapping( color );
    vec3 s = pow( c, vec3( 0.4545 ) );
    s = mix( s, s * s * ( 3.0 - 2.0 * s ), 0.36 );
    return pow( s, vec3( 2.2 ) );
  }`,
);

// Değer gürültüsü ve eğimi tek hesapta (x: değer, yzw: eğim)
const GURULTU = `
float dkH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec4 dkN(vec3 x) {
  vec3 i = floor(x), w = fract(x);
  vec3 u = w * w * (3.0 - 2.0 * w), du = 6.0 * w * (1.0 - w);
  float a = dkH(i), b = dkH(i + vec3(1,0,0)), c = dkH(i + vec3(0,1,0)), d = dkH(i + vec3(1,1,0));
  float e = dkH(i + vec3(0,0,1)), f = dkH(i + vec3(1,0,1)), g = dkH(i + vec3(0,1,1)), h = dkH(i + vec3(1,1,1));
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = -a + b + c - d + e - f - g + h;
  return vec4(a + k1*u.x + k2*u.y + k3*u.z + k4*u.x*u.y + k5*u.y*u.z + k6*u.z*u.x + k7*u.x*u.y*u.z,
    du * vec3(k1 + k4*u.y + k6*u.z + k7*u.y*u.z, k2 + k5*u.z + k4*u.x + k7*u.z*u.x, k3 + k6*u.x + k5*u.y + k7*u.x*u.y));
}
`;

const ISIK_PARCA = THREE.ShaderChunk.lights_fragment_begin.replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  'getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= UNROLLED_LOOP_INDEX == 0 ? dkAna : dkKenar;',
);

// ortak: Golge.u ve sahnenin paylaştığı değerler; o: { sik, kabart, leke, kenar, sis, kay }
function yama(mat, ortak, o) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, ortak, {
      uSik: { value: o.sik }, uKabart: { value: o.kabart }, uLeke: { value: o.leke }, uKenarR: { value: new THREE.Color(o.kenar) },
      uSis: { value: o.sis }, uKayN: { value: o.kay },
    });
    sh.vertexShader = `varying vec3 vDk; varying vec4 vGok; varying vec4 vGol;
uniform float uSis, uOlcek, uGolVar; uniform int uKayN; uniform sampler2D uGok, uGol;
` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vDk = position * uOlcek;
  transformed += normal * uSis;
  vGok = vec4(1.0); vGol = vec4(1.0);
  if (uGolVar > 0.5 && uKayN >= 0) {
    ivec2 dkP = ivec2((gl_VertexID + uKayN) % ${GOLGE_EN}, (gl_VertexID + uKayN) / ${GOLGE_EN});
    vGok = texelFetch(uGok, dkP, 0); vGol = texelFetch(uGol, dkP, 0);
  }`);
    sh.fragmentShader = `varying vec3 vDk; varying vec4 vGok; varying vec4 vGol;
uniform float uSik, uKabart, uLeke; uniform vec3 uKenarR; uniform mat3 normalMatrix;
` + GURULTU + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  float dkGok = clamp(gl_FrontFacing ? vGok.x / max(vGok.y, 0.02) : vGok.z / max(vGok.w, 0.02), 0.0, 1.0);
  float dkAna = clamp(gl_FrontFacing ? vGol.x : vGol.y, 0.0, 1.0), dkKenar = clamp(gl_FrontFacing ? vGol.z : vGol.w, 0.0, 1.0);
  float dkL = dkN(vDk * uSik * 0.22).x * 0.62 + dkN(vDk * uSik * 0.47 + 3.0).x * 0.38;
  diffuseColor.rgb *= 1.0 + uLeke * (dkL - 0.5) * 2.0;`)
      // Uzaktan bakınca ince desen titremesin: piksel desenden kabalaştıkça söner
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    vec3 p = vDk * uSik; float px = length(fwidth(p));
    vec3 g = dkN(p).yzw * 0.55 * (1.0 - smoothstep(0.5, 1.4, px));
    if (px < 0.7) g += dkN(p * 2.1 + 3.0).yzw * 0.5 * (1.0 - smoothstep(0.25, 0.7, px));
    if (px < 0.34) g += dkN(p * 4.3 + 7.0).yzw * 0.3 * (1.0 - smoothstep(0.12, 0.34, px));
    g = normalMatrix * g;
    normal = normalize(normal - uKabart * (g - dot(g, normal) * normal));
  }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += uKenarR * dkGok * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.6);`)
      .replace('#include <lights_fragment_begin>', ISIK_PARCA)
      // Kuytular kararır ama etin kendi rengi kalır
      .replace('#include <aomap_fragment>', `
  vec3 dkA = pow(vec3(dkGok), 1.0 - 0.45 * clamp(diffuseColor.rgb * 1.6, 0.0, 1.0));
  reflectedLight.indirectDiffuse *= dkA;
  reflectedLight.indirectSpecular *= dkGok * dkGok;
  reflectedLight.directDiffuse *= mix(0.72, 1.0, dkGok);
  #if defined( USE_CLEARCOAT )
    clearcoatSpecularIndirect *= dkGok * dkGok;
  #endif
  #if defined( USE_SHEEN )
    sheenSpecularIndirect *= dkGok;
  #endif`);
  };
  mat.customProgramCacheKey = () => 'corpus-doku';
}

// Katalogdaki renk, gerçek dokuya yakın koyu ve az doygun tona çekilir
function tenRengi(hex, tur) {
  if (tur === 'ven') return new THREE.Color().setHSL(0.635, 0.34, 0.3);
  if (tur === 'arter') return new THREE.Color().setHSL(0.995, 0.74, 0.36);
  const h = {};
  new THREE.Color(hex).getHSL(h);
  return tur === 'kas' || tur === 'organ' || tur === 'bez'
    ? new THREE.Color().setHSL(h.h, h.s * 0.95, h.l * 0.74)
    : new THREE.Color().setHSL(h.h, h.s * 0.7, h.l * 0.92);
}

const ET = new Set(['kas', 'organ', 'bez', 'beyin']);

// Siluet: ışık almayan düz gölge, yalnızca parçanın yerini gösterir
export const SILUET = { op: 0.16, uzerinde: 0.26, secili: 0.34, geride: 0.06 };

export function malzeme(part, ortak, { sis = 0, kay = -1, soluk = false } = {}) {
  if (part.siluet) {
    const m = new THREE.MeshBasicMaterial({ color: '#b9aeac', side: THREE.DoubleSide, transparent: true, opacity: SILUET.op, depthWrite: false });
    m.userData.baseOpacity = SILUET.op;
    return m;
  }
  const { tur } = part, et = ET.has(tur);
  const m = new THREE.MeshPhysicalMaterial({
    color: tenRengi(part.renk, tur), side: soluk ? THREE.FrontSide : THREE.DoubleSide,
    roughness: tur === 'dis' ? 0.2 : tur === 'sivi' ? 0.08 : tur === 'arter' || tur === 'ven' || tur === 'kanal' ? 0.36 : et ? 0.44 : 0.56,
    clearcoat: et ? 0.35 : 0.25, clearcoatRoughness: 0.28,
    sheen: et ? 0.25 : 0, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff9a86'),
  });
  if (tur === 'kabuk') { m.transparent = true; m.opacity = 0.2; m.depthWrite = false; }
  if (tur === 'sivi') { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; }
  m.userData.baseOpacity = m.opacity;
  m.emissive = new THREE.Color(0);
  yama(m, ortak, { sik: et ? 26 : 34, kabart: et ? 0.24 : 0.1, leke: et ? 0.3 : 0.14, kenar: et ? '#3a0606' : '#120505', sis, kay: soluk ? -1 : kay });
  return m;
}
