// Ekranlar arası geçiş: ad, dizindeki yerinden organ başlığına (ve geri) kelime kelime uçar. Yalnızca DOM.
export const az = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const GEC = 'cubic-bezier(.7, 0, .12, 1)', CIK = 'cubic-bezier(.16, 1, .3, 1)', DAL = 'cubic-bezier(.4, 0, 1, .7)';

const kucuk = (s) => s.toLocaleLowerCase('tr');

// Bir yazının kelimeleri ve ekrandaki yerleri. El gizliyse boş liste
export function kelimeler(el) {
  const t = el && el.firstChild;
  if (!t || t.nodeType !== 3) return [];
  const boy = parseFloat(getComputedStyle(el).fontSize), r = document.createRange();
  return [...t.data.matchAll(/\S+/g)].map((m) => {
    r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length);
    const k = r.getBoundingClientRect();
    return { yazi: m[0], x: k.left, y: k.top, en: k.width, boy };
  }).filter((k) => k.en > 0);
}

let sondur = null; // süren uçuşu bitirir

// bas: kalkıştaki kelimeler; hedef: yazının varacağı öğe. Hedefte de geçen kelimeler uçar, gerisi varınca belirir.
// Uçacak kelime yoksa false
export function adUcur(bas, hedef, sure = 950) {
  if (sondur) sondur();
  if (az() || !bas || !bas.length) return false;
  const son = kelimeler(hedef), cift = [];
  for (const k of son) { const b = bas.find((x) => kucuk(x.yazi) === kucuk(k.yazi)); if (b) cift.push([b, k]); }
  if (!cift.length) return false;
  const kutu = document.createElement('div');
  kutu.className = 'ucan'; kutu.setAttribute('aria-hidden', 'true');
  document.body.append(kutu);
  const anlar = cift.map(([b, k]) => {
    const s = document.createElement('span');
    s.textContent = k.yazi; s.style.fontSize = k.boy + 'px'; kutu.append(s);
    const [y] = kelimeler(s);
    s.style.left = k.x - y.x + 'px'; s.style.top = k.y - y.y + 'px';
    // Dönüşüm kutunun sol üst köşesinden: harflerin kutuya uzaklığı da ölçekle büyür
    const o = b.boy / k.boy, dx = b.x - k.x + y.x * (1 - o), dy = b.y - k.y + y.y * (1 - o);
    return s.animate([{ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${o.toFixed(4)})` }, { transform: 'none' }], { duration: sure, easing: GEC });
  });
  // Hedef yazı uçuş boyunca görünmez; varınca uçanın altında belirir, sonra uçan kalkar
  const tam = cift.length === son.length, gizle = hedef.animate([{ opacity: 0 }, { opacity: 0 }], { duration: sure, fill: 'forwards' });
  const bitir = () => { if (sondur !== bitir) return; sondur = null; gizle.cancel(); kutu.remove(); };
  sondur = bitir;
  Promise.all(anlar.map((a) => a.finished)).then(async () => {
    if (sondur !== bitir) return;
    if (!tam) { gizle.cancel(); await hedef.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease' }).finished; }
    bitir();
  }).catch(bitir);
  return true;
}
export const ucusuKes = () => { if (sondur) sondur(); };
