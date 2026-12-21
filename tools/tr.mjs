// BodyParts3D (FMA) İngilizce yapı adlarını Türkçe tıbbi terimlere çevirir.
// Kurallar: "Left/Right" -> "Sol/Sağ"; "X of Y" -> "Y X(iyelik eki)"; sözlükte olmayan sözcükler
// (çoğu Latince kas adı: biceps brachii, deltoid) olduğu gibi kalır. Tıp öğrencileri bu terimleri zaten Latince kullanır.

const W = {
  // yön ve konum
  left: 'sol', right: 'sağ', anterior: 'ön', posterior: 'arka', superior: 'üst', inferior: 'alt', middle: 'orta',
  lateral: 'dış', medial: 'iç', upper: 'üst', lower: 'alt', internal: 'iç', external: 'dış', superficial: 'yüzeyel',
  deep: 'derin', proximal: 'yakın', distal: 'uzak', central: 'merkezi', transverse: 'enine', oblique: 'eğik',
  ascending: 'çıkan', descending: 'inen', common: 'ortak', proper: 'asıl', dorsal: 'sırt', palmar: 'avuç içi',
  plantar: 'taban', anterolateral: 'ön dış', posteromedial: 'arka iç', anteromedial: 'ön iç', posterolateral: 'arka dış',
  intermediate: 'ara', apical: 'tepe', basal: 'taban', terminal: 'uç', marginal: 'kenar', median: 'orta hat',
  short: 'kısa', long: 'uzun', great: 'büyük', small: 'küçük', big: 'büyük', little: 'küçük', major: 'büyük', minor: 'küçük',
  white: 'ak', gray: 'boz', grey: 'boz',
  // sayılar
  first: 'birinci', second: 'ikinci', third: 'üçüncü', fourth: 'dördüncü', fifth: 'beşinci', sixth: 'altıncı',
  seventh: 'yedinci', eighth: 'sekizinci', ninth: 'dokuzuncu', tenth: 'onuncu', eleventh: 'on birinci', twelfth: 'on ikinci',
  // yapı türleri
  artery: 'arter', arteries: 'arterler', vein: 'ven', veins: 'venler', nerve: 'sinir', nerves: 'sinirler', muscle: 'kas',
  bone: 'kemik', ligament: 'bağ', tendon: 'kiriş', membrane: 'zar', gland: 'bez', duct: 'kanal', lobe: 'lob', branch: 'dal',
  branches: 'dallar', trunk: 'gövde', tributary: 'kol', tree: 'ağaç', segment: 'segment', segmental: 'segmental',
  part: 'parça', head: 'baş', body: 'gövde', wall: 'duvar', cavity: 'boşluk', chamber: 'oda', valve: 'kapak',
  cusp: 'yaprakçık', leaflet: 'yaprakçık', cartilage: 'kıkırdak', disk: 'disk', plate: 'plak', capsule: 'kapsül',
  tract: 'yol', set: 'grup', network: 'ağ', arch: 'kemer', ring: 'halka', canal: 'kanal', sulcus: 'oluk', gyrus: 'girus',
  hemisphere: 'yarıküre', ventricle: 'karıncık', atrium: 'kulakçık', commissure: 'komissür', division: 'bölüm', root: 'kök',
  septum: 'bölme', raphe: 'rafe', ganglion: 'gangliyon', plexus: 'pleksus', matter: 'madde', limb: 'uzuv',
  phalanx: 'falanks', vertebra: 'omur', rib: 'kaburga', tooth: 'dişi',
  // organlar ve bölgeler
  heart: 'kalp', lung: 'akciğer', liver: 'karaciğer', kidney: 'böbrek', ureter: 'üreter', bladder: 'kese', stomach: 'mide',
  esophagus: 'yemek borusu', colon: 'kolon', rectum: 'rektum', spleen: 'dalak', pancreas: 'pankreas', gallbladder: 'safra kesesi',
  brain: 'beyin', cerebellum: 'beyincik', eye: 'göz', eyeball: 'göz küresi', eyelid: 'göz kapağı', ear: 'kulak', tongue: 'dil',
  hand: 'el', foot: 'ayak', finger: 'parmak', toe: 'ayak parmağı', thumb: 'başparmak', wrist: 'bilek', forearm: 'önkol',
  leg: 'bacak', arm: 'kol', jaw: 'çene', neck: 'boyun', nose: 'burun', mouth: 'ağız', thymus: 'timus', testis: 'testis',
  lens: 'mercek', iris: 'iris', cornea: 'kornea', sclera: 'sklera', retina: 'retina', choroid: 'koroid',
  // sıfatlar
  cerebral: 'serebral', cervical: 'boyun', thoracic: 'göğüs', lumbar: 'bel', sacral: 'sakral', abdominal: 'karın',
  pulmonary: 'pulmoner', bronchial: 'bronş', coronary: 'koroner', hepatic: 'hepatik', renal: 'renal', portal: 'portal',
  femoral: 'femoral', iliac: 'iliak', digital: 'parmak', intervertebral: 'omurlar arası', intercostal: 'kaburgalar arası',
  costal: 'kaburga', interosseous: 'kemikler arası', metacarpal: 'tarak', metatarsal: 'tarak', carpal: 'bilek', tarsal: 'tarsal',
  secondary: 'kalıcı', incisor: 'kesici', canine: 'köpek', premolar: 'küçük azı', molar: 'büyük azı', venous: 'venöz',
  optic: 'görme', nasal: 'burun', lacrimal: 'gözyaşı', vitreous: 'camsı', ciliary: 'silier', occipital: 'oksipital',
  frontal: 'frontal', temporal: 'temporal', parietal: 'parietal', biliary: 'safra', cystic: 'sistik', spinal: 'spinal',
  vertebral: 'vertebral', subclavian: 'köprücük altı', carotid: 'karotis', jugular: 'juguler', axillary: 'koltuk altı',
  brachial: 'brakiyal', radial: 'radiyal', ulnar: 'ulnar', popliteal: 'diz arkası', tibial: 'tibial', fibular: 'fibular',
  gluteal: 'gluteal', saphenous: 'safen', gastric: 'mide', colic: 'kolik', mesenteric: 'mezenterik', suprarenal: 'böbreküstü',
  adrenal: 'böbreküstü', testicular: 'testis', pancreatic: 'pankreas', splenic: 'dalak', cardiac: 'kalp', aortic: 'aort',
  mitral: 'mitral', tricuspid: 'triküspit', papillary: 'papiller', thyroid: 'tiroid', hyoid: 'dil', pharyngeal: 'yutak',
  orbital: 'orbita', facial: 'yüz', lingual: 'dil', dental: 'diş', alveolar: 'alveoler', palatine: 'damak',
  // tam ifadeler sözlükte de kullanılır
  aorta: 'aort', 'vena': 'vena', 'cava': 'kava',
};

// Tek parça hâlinde çevrilmesi gereken ifadeler (sözcük sözcük çevrilince bozulanlar)
const PHRASE = [
  [/\bvena cava\b/gi, 'ana toplardamar'],
  [/\bwhite matter\b/gi, 'ak madde'],
  [/\bhip bone\b/gi, 'kalça kemiği'],
  [/\bcorpus callosum\b/gi, 'korpus kallozum'],
  [/\bmedulla oblongata\b/gi, 'omurilik soğanı'],
  [/\bpituitary gland\b/gi, 'hipofiz bezi'],
  [/\bpineal body\b/gi, 'epifiz bezi'],
  [/\bseminal vesicle\b/gi, 'meni kesesi'],
  [/\bdeferent duct\b/gi, 'sperm kanalı'],
  [/\burinary bladder\b/gi, 'idrar kesesi'],
  [/\bsmall intestine\b/gi, 'ince bağırsak'],
  [/\blarge intestine\b/gi, 'kalın bağırsak'],
  [/\bcommon tendinous ring\b/gi, 'ortak kiriş halkası'],
  [/\bvitreous body\b/gi, 'camsı cisim'],
  [/\bhair of head\b/gi, 'saç'],
  [/\bpubic hair\b/gi, 'kasık kılı'],
  [/\bexternal ear\b/gi, 'dış kulak'],
  [/\bbig toe\b/gi, 'ayak başparmağı'],
  [/\bindex finger\b/gi, 'işaret parmağı'],
  [/\bmiddle finger\b/gi, 'orta parmak'],
  [/\bring finger\b/gi, 'yüzük parmağı'],
  [/\blittle finger\b/gi, 'serçe parmak'],
  [/\blittle toe\b/gi, 'ayak serçe parmağı'],
];

// Ünlü uyumuna göre iyelik eki: kas -> kası, kemik -> kemiği değil "kemiği" için ünsüz yumuşaması da gerekir
const VOWELS = 'aeıioöuü';
function possessive(word) {
  const lower = word.toLocaleLowerCase('tr');
  const last = [...lower].reverse().find((c) => VOWELS.includes(c)) || 'e';
  const v = { a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[last];
  const end = lower.at(-1);
  if (VOWELS.includes(end)) return word + 's' + v;
  // sık kullanılan sözcüklerde ünsüz yumuşaması (p, ç, t, k)
  const soft = { p: 'b', ç: 'c', t: 'd', k: 'ğ' };
  if (soft[end] && /(kemik|yaprakçık|kulakçık|karıncık|parmak|kalp|ağaç|kanal|dil|kök|bölüm|grup)$/.test(lower) && !/kanal|dil|bölüm/.test(lower)) {
    return word.slice(0, -1) + soft[end] + v;
  }
  return word + v;
}

function words(s) {
  return s.split(/\s+/).filter(Boolean).map((w) => {
    const k = w.toLowerCase();
    return W[k] ?? k;
  }).join(' ');
}

// "Body of sternum" -> "sternum gövdesi"; iç içe "of" sağdan sola işlenir
function translateCore(s) {
  const i = s.toLowerCase().indexOf(' of ');
  if (i < 0) return words(s);
  const head = s.slice(0, i), tail = s.slice(i + 4);
  const owner = translateCore(tail);
  const owned = words(head).split(' ');
  owned[owned.length - 1] = possessive(owned[owned.length - 1]);
  return owner + ' ' + owned.join(' ');
}

export function tr(name) {
  let s = name.trim();
  const kc = s.match(/^Hepatovenous segment ([IVX]+)$/i);
  if (kc) return 'Karaciğer segmenti ' + kc[1].toUpperCase();
  for (const [rx, rep] of PHRASE) s = s.replace(rx, rep);
  // Yön en başa: "Body of left femur" -> "Sol femur gövdesi"
  let side = '';
  const m = s.match(/\b(left|right)\b/i);
  if (m) { side = m[1].toLowerCase() === 'left' ? 'Sol ' : 'Sağ '; s = s.replace(/\s*\b(left|right)\b\s*/i, ' ').trim(); }
  let out = translateCore(s).replace(/\s+/g, ' ').trim();
  out = side + out;
  return out.charAt(0).toLocaleUpperCase('tr') + out.slice(1);
}

// Komut satırından deneme: node tr.mjs "Body of left femur"
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('tr.mjs')) {
  for (const n of process.argv.slice(2)) console.log(n, '->', tr(n));
}
