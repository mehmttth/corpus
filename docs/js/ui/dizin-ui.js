// Ana ekran: dev harflerle organ ve sistem dizini, seçilenin görseli, köşede vücuttaki yeri. Yalnızca DOM; olayları main.js'e iletir.
import { Cark, ton } from './cark.js';

const $ = (id) => document.getElementById(id);
const EN = 6.1; // bir adın en çok kaplayacağı genişlik (yazı boyunun katı); uzun ad küçülür

// Üst üste iki görsel: yenisi hazır olunca alttakinin üstünde belirir
class IkiKat {
  constructor(el) { this.kat = [...el.querySelectorAll('img')]; this.ust = 0; }
  async goster(src) {
    if (this.src === src) return true;
    this.src = src;
    const r = new Image(); r.src = src;
    try { await r.decode(); } catch { return false; }
    if (this.src !== src) return false; // bu arada başkası seçildi
    this.ust ^= 1;
    this.kat[this.ust].src = src;
    this.kat.forEach((k, i) => k.classList.toggle('acik', i === this.ust));
    return true;
  }
}

// Öğenin görseli; ilk alt başlığınki sistemin kendi görselidir
const gorsel = (o) => (o.alt ? o.altlar[o.alt].organ : o.id);

export class DizinUI {
  // h: { onSec(oge), onGir(), onSekme(tab), onDokun(organId), onIpucu(organId, x, y) }
  constructor(h) {
    this.h = h;
    this.kok = $('dizin');
    this.tab = 0; this.n = 0; this.listeler = [[], []];
    this.poster = new IkiKat($('poster'));
    this.vucut = new IkiKat($('vucut'));
    this.cark = new Cark($('dizinListe'), { boya: (li, d) => { li.firstChild.style.color = ton(d); }, onOrta: (i) => this.sec(this.tab, i, false) });
    for (const b of $('sekme').querySelectorAll('button')) b.addEventListener('click', () => { if (+b.dataset.tab !== this.tab) this.h.onSekme(+b.dataset.tab); });
    $('iceriGir').addEventListener('click', () => h.onGir());
    this.vucutAcik = false;
    $('vucutAc').addEventListener('click', () => this.vucutAc(!this.vucutAcik));
    $('vucutKucuk').addEventListener('click', () => this.vucutAc(true));
    const alan = $('vucutAlan');
    alan.addEventListener('click', (e) => { const id = this.neresi(e); if (id) h.onDokun(id); });
    alan.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const id = this.neresi(e); alan.style.cursor = id ? 'pointer' : ''; h.onIpucu(id, e.clientX, e.clientY); });
    alan.addEventListener('pointerleave', () => h.onIpucu(null));
    document.addEventListener('keydown', (e) => this.tus(e));
  }

  get secili() { return this.listeler[this.tab][this.n]; }

  // harita: vücut görselinin dokunma haritası (data/vucut.json)
  kur(organlar, sistemler, harita) {
    this.listeler = [organlar, sistemler];
    this.harita = harita;
    const c = document.createElement('canvas').getContext('2d');
    c.font = "300 100px 'Host Grotesk', 'Segoe UI', Arial";
    this.olc = (ad) => Math.min(1, EN / ((c.measureText(ad).width - ad.length * 5.5) / 100));
  }

  // Yazı tipi sonradan gelirse uzun adların boyu yeniden ölçülür
  yenidenOlc() { for (const li of this.cark.liste.children) li.style.setProperty('--k', this.olc(li.firstChild.textContent).toFixed(3)); }

  // Listeyi değiştir; n: açılacak satır
  listele(tab, n) {
    this.tab = tab;
    for (const b of $('sekme').querySelectorAll('button')) b.setAttribute('aria-pressed', String(+b.dataset.tab === tab));
    $('dizinListe').setAttribute('aria-label', tab ? 'Sistemler' : 'Organlar');
    this.cark.kur(this.listeler[tab].map((o, i) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.textContent = o.ad; b.tabIndex = -1;
      li.style.setProperty('--k', this.olc(o.ad).toFixed(3));
      b.addEventListener('click', () => (i === this.n && !this.vucutAcik ? this.h.onGir() : this.sec(this.tab, i)));
      li.append(b);
      if (o.altlar) {
        const d = document.createElement('div');
        d.className = 'dizin-altlar';
        d.append(...o.altlar.map((a, k) => {
          const x = document.createElement('button');
          x.type = 'button'; x.textContent = a.ad;
          x.addEventListener('click', () => (k === o.alt && !this.vucutAcik ? this.h.onGir() : this.altSec(k)));
          return x;
        }));
        li.append(d);
      }
      return li;
    }), n);
    this.sec(tab, n, false);
  }

  // kaydir: liste de o satıra gitsin (kaydırarak seçildiyse zaten ordadır)
  sec(tab, n, kaydir = true) {
    if (tab !== this.tab) { this.listele(tab, n); return; }
    this.n = n;
    [...this.cark.liste.children].forEach((li, i) => {
      const b = li.firstChild;
      if (i === n) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      b.tabIndex = i === n ? 0 : -1;
    });
    if (kaydir) this.cark.git(n);
    for (const k of [n - 1, n + 1]) { const y = this.listeler[tab][k]; if (y) for (const t of ['dizin', 'vucut']) new Image().src = `img/${t}/${gorsel(y)}.webp`; }
    this.goster();
  }

  // Alt başlık: satır aynı kalır, gösterilen organ değişir
  altSec(k) {
    const o = this.secili;
    if (!o.altlar || !o.altlar[k] || k === o.alt) return;
    o.alt = k;
    this.goster();
  }

  goster() {
    const o = this.secili, altlar = this.cark.liste.children[this.n].querySelector('.dizin-altlar');
    if (altlar) [...altlar.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === o.alt)));
    this.poster.goster(`img/dizin/${gorsel(o)}.webp`);
    this.vucut.goster(`img/vucut/${gorsel(o)}.webp`);
    this.halka(o.organ && this.harita && this.harita.yer[o.id]);
    this.bilgi(o);
    this.h.onSec(o);
  }

  // Küçük organın vücuttaki yerini halka gösterir
  halka(yer) {
    const c = $('vucutHalka'), var_ = !!yer && yer[2] < 0.14;
    c.style.opacity = var_ ? 1 : 0;
    if (!var_) return;
    c.setAttribute('cx', yer[0] * 100); c.setAttribute('cy', yer[1] * 100);
    this.halkaR = [Math.max(4.2, yer[2] * 62), Math.max(2, yer[2] * 62)];
    c.setAttribute('r', this.halkaR[+!!this.vucutAcik]);
  }

  bilgi(o) {
    // Alt başlıkta açık olan organın adı ve parça sayısı yazar
    const x = o.altlar ? this.listeler[0].find((y) => y.id === o.altlar[o.alt].organ) : o, tam = o.altlar ? x.tam || x.ad : o.tam;
    $('dizinTam').textContent = tam; $('dizinTam').hidden = !tam;
    $('dizinLatin').textContent = x.latince;
    $('dizinSayi').textContent = x.organ ? `${x.organ.parcalar.length} parça` : '';
    const uyeler = o.sistem && !o.altlar && !o.sistem.katman && o.sistem.organlar.length > 1 ? o.sistem.organlar : [];
    $('dizinUyeler').replaceChildren(...uyeler.map((id) => {
      const i = this.listeler[0].findIndex((x) => x.id === id), b = document.createElement('button');
      b.type = 'button'; b.className = 'bag'; b.textContent = this.listeler[0][i].ad;
      b.addEventListener('click', () => { this.vucutAc(false); this.sec(0, i); });
      return b;
    }));
    $('iceriGir').setAttribute('aria-label', `İçine gir: ${tam || o.ad}`);
  }

  modelde(x, y) { const m = this.kare; return !this.vucutAcik && x > m.x && x < m.x + m.s && y > m.y && y < m.y + m.s; }

  bul(id, tab) { return this.listeler[tab].findIndex((x) => x.id === id); }

  // --- Vücut ---
  vucutAc(on) {
    if (this.vucutAcik === on) return;
    this.vucutAcik = on;
    document.body.classList.toggle('vucut-acik', on);
    if (this.halkaR) $('vucutHalka').setAttribute('r', this.halkaR[+on]);
    $('vucutAlan').hidden = !on; $('vucutKucuk').hidden = on;
    $('vucutAc').setAttribute('aria-pressed', String(on));
    $('vucutAcYazi').textContent = on ? 'Modele dön' : 'Vücutta bul';
    if (!on) this.h.onIpucu(null);
  }

  // Dokunulan noktadaki organ (harita vücut görseliyle aynı karedir)
  neresi(e) {
    const r = $('vucut').getBoundingClientRect(), h = this.harita;
    if (!h) return null;
    const x = Math.floor((e.clientX - r.left) / r.width * h.n), y = Math.floor((e.clientY - r.top) / r.height * h.n);
    if (x < 0 || y < 0 || x >= h.n || y >= h.n) return null;
    const i = h.harf.indexOf(h.harita[y * h.n + x]);
    return i < 0 ? null : h.organlar[i];
  }

  // Bir satır yukarı ya da aşağı
  adim(d) {
    const n = Math.max(0, Math.min(this.listeler[this.tab].length - 1, this.n + d));
    if (n !== this.n) this.sec(this.tab, n);
  }

  // Modelin üstündeyken tekerlek de listeyi çevirir; dokunmatik yüzeyin küçük adımları birikir
  tekerlek(e) {
    e.preventDefault();
    const t = performance.now();
    if (t - (this.tekerAn || 0) > 250) this.teker = 0;
    this.tekerAn = t;
    this.teker += e.deltaMode ? e.deltaY * 40 : e.deltaY;
    if (Math.abs(this.teker) < 60 || t - (this.adimAn || 0) < 110) return;
    this.adimAn = t; this.adim(Math.sign(this.teker)); this.teker = 0;
  }

  tus(e) {
    if (!document.body.classList.contains('is-dizin') || document.querySelector('dialog[open]') || e.target.matches?.('input') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && this.vucutAcik) { this.vucutAc(false); return; }
    if (e.key === 'Enter' && (e.target === document.body || $('dizinListe').contains(e.target))) { e.preventDefault(); this.h.onGir(); return; }
    if (this.secili.altlar && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); this.altSec(this.secili.alt + (e.key === 'ArrowRight' ? 1 : -1)); return; }
    const son = this.listeler[this.tab].length - 1, n = { ArrowDown: this.n + 1, ArrowUp: this.n - 1, Home: 0, End: son }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    const odakta = $('dizinListe').contains(document.activeElement);
    if (n >= 0 && n <= son && n !== this.n) this.sec(this.tab, n);
    if (odakta) this.cark.liste.children[this.n].firstChild.focus({ preventScroll: true });
  }

  // m: modelin karesi, v: vücudun büyük karesi, k: küçük karesi ({ x, y, s } piksel)
  yerlestir({ m, v, k }) {
    this.kare = m;
    const s = this.kok.style;
    for (const [ad, r] of [['m', m], ['v', v], ['k', k]]) for (const e of ['x', 'y', 's']) s.setProperty(`--${ad}${e}`, r[e].toFixed(1) + 'px');
    s.setProperty('--vk', `translate(${(k.x - v.x).toFixed(1)}px, ${(k.y - v.y).toFixed(1)}px) scale(${(k.s / v.s).toFixed(4)})`);
  }
}
