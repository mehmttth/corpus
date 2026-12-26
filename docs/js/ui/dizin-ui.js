// Ana ekran: dev harflerle organ ve sistem dizini, seçilenin görseli, köşede vücuttaki yeri. Yalnızca DOM; olayları main.js'e iletir.
import { Cark } from './cark.js';
import { az, CIK, DAL, kelimeler, adUcur } from './gecis.js';

const $ = (id) => document.getElementById(id);
const ISIK = [1, 0.57, 0.49, 0.46]; // ortadan uzaklaştıkça adın parlaklığı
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

// Ana ekrandaki model görseli: eskisi listenin gittiği yöne çıkar, yenisi aynı yönden dönerek gelir.
// Dönüş 12 karelik bir resimdir (img/donus, 4x3); son karesi görselin duruşuyla aynıdır
class Poster {
  constructor(el) { this.el = el; this.kat = [...el.children]; this.ust = 0; this.no = 0; this.tut = new Map(); this.geldi = Promise.resolve(); }

  yukle(u) {
    if (!this.tut.has(u)) {
      const r = new Image(); r.src = u;
      this.tut.set(u, r.decode().then(() => r, () => null));
      if (this.tut.size > (innerWidth > 760 ? 4 : 2)) this.tut.delete(this.tut.keys().next().value);
    }
    return this.tut.get(u);
  }

  // yon: 1 aşağı, -1 yukarı, 0 hareketsiz. canli: şu an görselin yerinde canlı model var
  goster(src, { yon = 0, donus = null, canli = false } = {}) {
    if (this.src === src) return;
    this.src = src;
    const no = ++this.no, hareket = yon && !az(), eski = this.kat[this.ust], img = eski.querySelector('img');
    this.el.classList.toggle('hareketli', !!hareket);
    if (hareket) {
      if (img.classList.contains('acik') && !canli) {
        const a = eski.animate([{}, { transform: `translateY(${-yon * 19}%) scale(.94)`, opacity: 0 }], { duration: 230, easing: DAL, fill: 'forwards' });
        a.finished.then(() => { if (this.kat[this.ust] !== eski || this.no === no) img.classList.remove('acik'); a.cancel(); }).catch(() => {});
      } else img.classList.remove('acik');
    }
    this.geldi = this.gel(src, no, hareket ? yon : 0, donus);
  }

  async gel(src, no, yon, donus) {
    const r = new Image(); r.src = src;
    // Dönüş kareleri gecikirse beklenmez, görsel dönmeden gelir
    const [ok, kare] = await Promise.all([r.decode().then(() => true, () => false), yon && donus ? Promise.race([this.yukle(donus), new Promise((f) => setTimeout(f, 450))]) : null]);
    if (!ok || no !== this.no) return;
    this.ust ^= 1;
    const kat = this.kat[this.ust], img = kat.querySelector('img'), eski = this.kat[this.ust ^ 1];
    kat.getAnimations().forEach((a) => a.cancel());
    img.src = src;
    img.classList.add('acik');
    if (!yon || !eski.getAnimations().length) eski.querySelector('img').classList.remove('acik'); // çıkmakta olan kendisi kapanır
    if (!yon) return;
    const a = kat.animate([{ transform: `translateY(${yon * 19}%) scale(.96)`, opacity: 0 }, { opacity: 1, offset: 0.45 }, { transform: 'none', opacity: 1 }], { duration: 850, easing: CIK });
    await Promise.all([a.finished.catch(() => {}), kare && this.dondur(kat, kare, no)]);
  }

  dondur(kat, kare, no) {
    const c = kat.querySelector('canvas'), x = c.getContext('2d'), t0 = performance.now();
    const koy = (i, s) => { x.globalAlpha = s; x.drawImage(kare, (i % 4) * 680, (i >> 2) * 680, 680, 680, 0, 0, 680, 680); };
    kat.classList.add('doner');
    return new Promise((bitti) => {
      const adim = () => {
        const p = Math.min(1, (performance.now() - t0) / 900), f = 11 * (1 - (1 - p) ** 2.4), i = Math.min(10, Math.floor(f));
        if (p < 1 && no === this.no) { koy(i, 1); koy(i + 1, f - i); requestAnimationFrame(adim); return; }
        kat.classList.remove('doner'); bitti();
      };
      adim();
    });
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
    this.poster = new Poster($('poster'));
    this.donus = false; // dönüş kareleri yüklensin mi (zayıf bilgisayarda hayır)
    this.vucut = new IkiKat($('vucut'));
    this.cark = new Cark($('dizinListe'), { suz: true, boya: (li, d) => { li.style.opacity = ISIK[Math.min(3, Math.abs(d))]; }, onOrta: (i) => this.sec(this.tab, i, false) });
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
    const degisti = this.cark.liste.children.length > 0 && tab !== this.tab && !az() && document.body.classList.contains('is-dizin');
    if (degisti) this.listeCik(tab ? -1 : 1);
    this.tab = tab;
    for (const b of $('sekme').querySelectorAll('button')) b.setAttribute('aria-pressed', String(+b.dataset.tab === tab));
    $('dizinListe').setAttribute('aria-label', tab ? 'Sistemler' : 'Organlar');
    this.cark.kur(this.listeler[tab].map((o, i) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.textContent = o.ad; b.tabIndex = -1;
      li.style.setProperty('--k', this.olc(o.ad).toFixed(3));
      b.addEventListener('click', () => (i !== this.cark.n ? this.cark.cevir(i - this.cark.n) : this.vucutAcik ? this.sec(this.tab, i) : this.h.onGir()));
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
    if (degisti) this.adlarGel(tab ? 120 : -120, false, 170);
  }

  // Eski liste yana çekilirken yenisi yerine kurulur
  listeCik(yon) {
    const l = $('dizinListe'), k = l.cloneNode(true);
    k.removeAttribute('id'); k.inert = true; k.setAttribute('aria-hidden', 'true');
    l.before(k); k.scrollTop = l.scrollTop;
    k.animate([{}, { transform: `translateX(${yon * 90}px)`, opacity: 0 }], { duration: 260, easing: DAL, fill: 'forwards' }).finished.catch(() => {}).then(() => k.remove());
  }

  // Seçilinin çevresindeki adlar sırayla yerine gelir. atla: seçili ad oynamaz
  adlarGel(x, atla = false, bekle = 60) {
    if (az()) return;
    [...this.cark.liste.children].forEach((li, i) => {
      const d = Math.abs(i - this.n);
      if (d < 6 && (d || !atla)) li.firstChild.animate([{ transform: `translateX(${x}px)`, opacity: 0 }, {}], { duration: 700, delay: bekle + d * 45, easing: CIK, fill: 'backwards' });
    });
  }

  // Açılışta: adlar kesik yerinde sıkışık durur, aralık açıldıkça yerlerine yayılır. t: aralığın açıldığı an
  acil(oynat, t) {
    const satir = this.cark.boy();
    return [
      ...[...this.cark.liste.children].flatMap((li, i) => {
        const d = i - this.n;
        return d && Math.abs(d) < 7 ? [oynat(li.firstChild, [{ translate: `0 ${-d * satir / 2}px`, opacity: 0 }, { opacity: 1, offset: 0.6 }, { translate: '0 0', opacity: 1 }], { delay: t + 60, duration: 980 })] : [];
      }),
      oynat($('poster'), [{ transform: 'scale(1.14)' }, { transform: 'none' }], { delay: t, duration: 1300 }),
      oynat($('vucut'), [{ opacity: 0 }, {}], { delay: t + 500, duration: 600, easing: 'ease' }),
      ...[$('vucutAc'), this.kok.querySelector('.dizin-alt p'), $('iceriGir')].map((e, i) => oynat(e, [{ translate: '0 26px', opacity: 0 }, {}], { delay: t + 580 + i * 90, duration: 700 })),
    ];
  }

  // İçine girilince: seçili ad başlığa uçar (kelimeleri döner), öteki adlar sola çekilir
  ayril() {
    const b = this.adDugmesi;
    if (az() || !b) return null;
    [...this.cark.liste.children].forEach((li, i) => {
      const d = Math.abs(i - this.n);
      if (d && d < 6) this.cekil(li.firstChild, [{}, { transform: `translateX(${-110 - d * 26}px)`, opacity: 0 }], (d - 1) * 28, 380);
    });
    const k = kelimeler(b);
    this.cekil(b, [{ opacity: 0 }, { opacity: 0 }], 0, 1);
    return k;
  }
  // Ekran kapandıktan sonra yazılar yerlerine döner
  cekil(el, kare, delay, duration) { const a = el.animate(kare, { delay, duration, endDelay: 700 - delay - duration, easing: DAL, fill: 'both' }); a.finished.then(() => a.cancel()).catch(() => {}); }

  // Dizine dönünce: başlık listedeki yerine uçar
  geriGel(k) {
    const b = this.adDugmesi;
    if (az() || !b) return;
    for (const li of this.cark.liste.children) li.firstChild.getAnimations().forEach((a) => a.cancel());
    const ucar = k && !this.cark.kayan && adUcur(k, b);
    this.adlarGel(-120, ucar);
  }

  get adDugmesi() { return this.cark.liste.children[this.n]?.firstChild; }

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

  // Liste kayarken girilirse ortadaki ad beklenmeden seçilir
  yetis() { if (this.cark.orta !== this.n) { this.cark.birak(); this.sec(this.tab, this.cark.n, false); } }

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
    // Liste hangi yöne gitti: model, Latince ad ve parça sayısı da o yönden gelir
    const e = this.onceki, yer = [this.tab, this.n, o.alt || 0];
    this.yon = !e ? 0 : e[0] !== yer[0] ? 1 : Math.sign(yer[1] - e[1]) || Math.sign(yer[2] - e[2]);
    this.onceki = yer;
    const kare = (x) => (this.donus && x && this.listeler[0].some((y) => y.id === gorsel(x)) ? `img/donus/${gorsel(x)}.webp` : null);
    this.poster.goster(`img/dizin/${gorsel(o)}.webp`, { yon: this.yon, donus: kare(o), canli: document.body.classList.contains('uc-boyut') });
    const sonra = this.yon && kare(this.listeler[this.tab][this.n + this.yon]);
    if (sonra) this.poster.geldi.then(() => { if (this.onceki === yer) this.poster.yukle(sonra); });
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
    if (this.yon && !az()) c.animate([{ transform: 'scale(3.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: CIK });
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
    if (this.yon && !az()) for (const [i, id] of ['dizinTam', 'dizinLatin', 'dizinSayi', 'dizinUyeler'].entries()) $(id).animate([{ transform: `translateY(${this.yon * 16}px)`, opacity: 0 }, {}], { duration: 420, delay: i * 40, easing: CIK, fill: 'backwards' });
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

  // Modelin üstündeyken tekerlek de listeyi çevirir
  tekerlek(e) { this.cark.tekerlek(e); }

  tus(e) {
    if (!document.body.classList.contains('is-dizin') || document.querySelector('dialog[open]') || e.target.matches?.('input') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && this.vucutAcik) { this.vucutAc(false); return; }
    if (e.key === 'Enter' && (e.target === document.body || $('dizinListe').contains(e.target))) { e.preventDefault(); this.h.onGir(); return; }
    if (this.secili.altlar && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); this.altSec(this.secili.alt + (e.key === 'ArrowRight' ? 1 : -1)); return; }
    const son = this.listeler[this.tab].length - 1, n = { ArrowDown: this.cark.n + 1, ArrowUp: this.cark.n - 1, Home: 0, End: son }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    const odakta = $('dizinListe').contains(document.activeElement);
    if (n >= 0 && n <= son) this.cark.cevir(n - this.cark.n);
    if (odakta) this.cark.liste.children[this.cark.n].firstChild.focus({ preventScroll: true });
  }

  // m: modelin karesi, v: vücudun büyük karesi, k: küçük karesi ({ x, y, s } piksel)
  yerlestir({ m, v, k }) {
    this.kare = m;
    const s = this.kok.style;
    for (const [ad, r] of [['m', m], ['v', v], ['k', k]]) for (const e of ['x', 'y', 's']) s.setProperty(`--${ad}${e}`, r[e].toFixed(1) + 'px');
    s.setProperty('--vk', `translate(${(k.x - v.x).toFixed(1)}px, ${(k.y - v.y).toFixed(1)}px) scale(${(k.s / v.s).toFixed(4)})`);
  }
}
