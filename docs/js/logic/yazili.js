// Sınavda elle yazılan cevap doğru mu? Küçük yazım hatası, Türkçe ek, eş anlamlı ve kısaltılmış ad kabul edilir.
import { normalize, distance, SIDE, SAG } from './matcher.js';

// Katalogda yazmayan yaygın adlar
const ES = {
  'idrar kesesi': ['mesane'], 'sag kulakcik': ['sağ atriyum'], 'sol kulakcik': ['sol atriyum'], karinciklar: ['ventriküller'], 'mitral kapak': ['biküspit kapak'],
  'ust ana toplardamar': ['üst vena kava', 'superior vena kava'], 'alt ana toplardamar': ['alt vena kava', 'inferior vena kava'], 'pulmoner govde': ['akciğer atardamarı', 'pulmoner arter'],
  'koroner atardamarlar': ['koroner arterler', 'kalp atardamarları'], 'soluk boru': ['trakea', 'nefes borusu'], 'soluk borusu': ['trakea', 'nefes borusu'], 'yemek borusu': ['özofagus'], 'onikiparmak bagirsagi': ['duodenum', 'onikiparmak'],
  'diz kapagi': ['patella'], 'femur basi': ['uyluk kemiği başı'], 'femur boynu': ['uyluk kemiği boynu'], 'femur cismi': ['uyluk kemiği cismi', 'femur gövdesi'],
  'alin kemigi': ['frontal kemik'], 'art kafa kemigi': ['oksipital kemik', 'ense kemiği'], 'sag yan kafa kemigi': ['sağ parietal kemik'], 'sol yan kafa kemigi': ['sol parietal kemik'],
  'sag sakak kemigi': ['sağ temporal kemik'], 'sol sakak kemigi': ['sol temporal kemik'], 'kama kemigi': ['sfenoid kemik'], 'kalbur kemigi': ['etmoid kemik'], 'ust cene kemikleri': ['maksilla'],
  'alt cene kemigi': ['mandibula', 'çene kemiği'], 'elmacik kemikleri': ['zigomatik kemik'], 'burun kemikleri': ['nazal kemik'],
  'alin lobu': ['frontal lob'], 'yan kafa lobu': ['parietal lob'], 'sakak lobu': ['temporal lob'], 'art kafa lobu': ['oksipital lob'], 'kusak kivrimi': ['singulat girus'], 'ak madde': ['beyaz madde', 'beyaz cevher'], beyincik: ['serebellum'],
  'beyin karinciklari': ['ventriküller', 'beyin ventrikülleri'], 'ara beyin yapilari': ['diensefalon', 'ara beyin'], 'bobrekustu bezleri': ['adrenal bezler', 'sürrenal bezler'], 'bobrek atardamarlari': ['renal arterler'], 'bobrek toplardamarlari': ['renal venler'],
  uretra: ['idrar kanalı', 'siyek'], apendiks: ['apandis', 'apandisit', 'kör bağırsak uzantısı'], rektum: ['düz bağırsak'], 'kapi toplardamari': ['portal ven', 'vena porta'], 'safra yollari': ['safra kanalları'],
  'cikan aort ve aort yayi': ['aort yayı', 'arkus aorta'], 'ortak sah atardamarlari': ['karotis', 'karotis arterler', 'şah damarı'], 'koprucuk alti atardamarlari': ['subklavyen arterler'],
  'girtlak kapagi': ['epiglot'], 'ses telleri': ['vokal kordlar'], 'dil kemigi': ['hiyoid kemik'], 'legen kemigi': ['pelvis', 'kalça kemiği'], omurga: ['bel kemiği'], kafatasi: ['kranyum'],
  'iris ve silier cisim': ['iris'], mercek: ['göz merceği', 'lens'], 'camsi cisim': ['vitreus'], 'gorme siniri': ['optik sinir'], 'dis kulak': ['kulak kepçesi'],
  'hipofiz bezi': ['hipofiz'], 'epifiz bezi': ['epifiz', 'pineal bez'], 'tiroid bezi': ['tiroid'], 'timus loblari': ['timus'], diyafram: ['diyafram kası'], prostat: ['prostat bezi'],
  'cekic kemigi': ['malleus'], 'ors kemigi': ['inkus'], 'uzengi kemigi': ['stapes'], salyangoz: ['koklea'], 'ostaki borusu': ['östaki tüpü'], 'kulak zari': ['timpanik membran'], 'yarim daire kanallari': ['semisirküler kanallar'],
  'kulakalti bezleri': ['parotis', 'parotis bezi'], 'cenealti bezleri': ['submandibular bez'], 'dilalti bezleri': ['sublingual bez'], 'pankreas kanali': ['wirsung kanalı'], 'at kuyrugu': ['kauda ekuina'],
};

const BAG = new Set(['ve', 'ile', 'et']);
function ayir(s) {
  const c = { yon: null, sozcuk: [] };
  for (const w of normalize(s).split(' ')) {
    if (!w || BAG.has(w)) continue;
    if (SIDE.has(w)) c.yon = SAG.has(w) ? 'sag' : 'sol'; else c.sozcuk.push(w);
  }
  return c;
}

// Türkçe ekler: kemiği, kemikleri ve kemik aynı sözcüktür
function kokler(w) {
  const k = new Set([w]);
  for (const e of ['i', 'u', 'si', 'su', 'n', 'in', 'un', 'lar', 'ler', 'lari', 'leri', 'larin', 'lerin']) if (w.endsWith(e) && w.length - e.length >= 3) k.add(w.slice(0, -e.length));
  for (const x of [...k]) if (/[a-z]{3}g$/.test(x)) k.add(x.slice(0, -1) + 'k');
  return k;
}
function yakin(a, b) {
  if (a === b) return true;
  const n = Math.max(a.length, b.length), ka = kokler(a);
  if (n > 3 && [...kokler(b)].some((x) => ka.has(x))) return true;
  return n >= 4 && distance(a, b) <= (n >= 7 ? 2 : 1);
}
const kapsar = (a, b) => b.every((x) => a.some((y) => yakin(x, y)));
// Aynı ad mı: her sözcüğün karşılığı var ya da bitişik yazılınca neredeyse aynı ("atar damar")
function ayniAd(a, b) {
  if (!a.length || !b.length) return false;
  if (kapsar(a, b) && kapsar(b, a)) return true;
  const x = a.join(''), y = b.join('');
  return Math.min(x.length, y.length) >= 6 && distance(x, y) <= 1;
}

// Bir parçanın kabul edilen adları
function adlar(p, dil) {
  if (dil === 'la') return [p.latince, ...p.latince.split(',').filter((x) => normalize(x).length > 4)].map(ayir);
  const parantez = [...p.ad.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]);
  return [p.ad, p.ad.replace(/\([^)]*\)/g, ' '), ...parantez, ...(p.esanlamlilar || []), ...(ES[normalize(p.ad)] || [])].map(ayir);
}

/**
 * @returns 'dogru' | 'yanlis' | 'bos' | 'yon' (sağ mı sol mu yazılmamış) | 'dil' (öbür dilde doğru)
 */
export function yaziliCevap(metin, soru, organ, byId) {
  const u = ayir(metin);
  if (!u.sozcuk.length) return 'bos';
  const parca = organ.parcalar.find((p) => p.key === soru.key), dil = soru.dil === 'la' ? 'la' : 'tr';
  const asil = ayir(dil === 'la' ? parca.latince : parca.ad);
  const yonBak = () => (!asil.yon || u.yon === asil.yon ? 'dogru' : u.yon ? 'yanlis' : 'yon');

  const oteki = organ.parcalar.filter((p) => p !== parca && asil.sozcuk.join() !== ayir(dil === 'la' ? p.latince : p.ad).sozcuk.join()); // yalnız yanı farklı olan eşi hariç
  // Çok benzeyen adlarda (ascendens / descendens) yazılan hangisine daha yakınsa odur
  const uzak = (p) => Math.min(...adlar(p, dil).map((a) => distance(u.sozcuk.join(''), a.sozcuk.join(''))));
  if (adlar(parca, dil).some((a) => ayniAd(u.sozcuk, a.sozcuk))) return oteki.some((p) => uzak(p) < uzak(parca)) ? 'yanlis' : yonBak();
  if (adlar(parca, dil === 'la' ? 'tr' : 'la').some((a) => ayniAd(u.sozcuk, a.sozcuk) && (!a.yon || !u.yon || a.yon === u.yon))) return 'dil';
  // Başka bir parçanın ya da organın adıysa yanlıştır
  if (oteki.some((p) => adlar(p, dil).some((a) => ayniAd(u.sozcuk, a.sozcuk)))) return 'yanlis';
  for (const o of byId.values()) if ([o.ad, o.latince, ...(o.esanlamlilar || [])].some((a) => ayniAd(u.sozcuk, ayir(a).sozcuk))) return 'yanlis';
  // Kısaltılmış ad ("mitral", "koltuk altı lenf düğümleri"): adın yarısını tutmalı ve organda yalnız bu parçayı göstermeli
  const puan = (p) => Math.max(...adlar(p, dil).map((a) => (a.sozcuk.length && kapsar(a.sozcuk, u.sozcuk) ? a.sozcuk.filter((x) => u.sozcuk.some((y) => yakin(x, y))).length / a.sozcuk.length : 0)));
  const benim = puan(parca);
  return benim >= 0.5 && oteki.every((p) => puan(p) < benim) ? yonBak() : 'yanlis';
}
