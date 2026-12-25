// Çalışma anlatımı: "Nasıl çalışır" düğmesi, film ekranı (iri tek cümle, ince ilerleme çizgisi). Sahneyi bilmez; adım değişince haber verir.
const $ = (id) => document.getElementById(id);
const SEKIL = { oynat: 'M5 2.5v15l12-7.5z', duraklat: 'M5 3h4v14H5zM11 3h4v14h-4z', bastan: 'M10 3.6V1L5.4 4.9 10 8.8V6a4.8 4.8 0 1 1-4.8 4.8H2.8A7.2 7.2 0 1 0 10 3.6z' };
const GIRIS = 3400; // film, bütün modelin üstünde tek cümlelik özetle açılır

export class FilmUI {
  // onAdim(i): -1 özet, 0.. adım. onAcik(on): film ekranı açıldı ya da kapandı
  constructor({ onAdim, onAcik }) {
    this.onAdim = onAdim; this.onAcik = onAcik;
    this.a = null; this.n = -1; this.oynuyor = false; this.acik = false;
    $('filmAc').addEventListener('click', () => this.ac());
    $('filmKapat').addEventListener('click', () => this.cik());
    $('oynat').addEventListener('click', () => this.degistir());
    // Düğmeye basınca fare çizginin üstünde kalır: kıpırdayana kadar altındaki adımın adı yazılmaz
    $('adimlar').addEventListener('pointermove', (e) => { if (e.movementX || e.movementY) $('adimlar').classList.add('fare'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.duraklat(); });
    document.addEventListener('keydown', (e) => {
      if (!this.acik || document.querySelector('dialog[open]')) return;
      if (e.key === ' ' && !e.target.closest?.('button')) { e.preventDefault(); this.degistir(); }
      const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (y) { e.preventDefault(); this.atla(Math.max(0, Math.min(this.a.adimlar.length - 1, this.n + y))); }
    });
  }

  // renk(i): adımın ilerleme çizgisindeki rengi
  kur(anlatim, renk = () => '#fff') {
    this.sil();
    this.a = anlatim;
    if (!anlatim) return;
    $('film').setAttribute('aria-label', anlatim.baslik);
    $('adimlar').replaceChildren(...anlatim.adimlar.map((s, i) => {
      const b = document.createElement('button'); b.type = 'button';
      const d = document.createElement('span'); d.className = 'dolgu'; d.setAttribute('aria-hidden', 'true');
      const c = document.createElement('i'); c.style.setProperty('--renk', renk(i)); d.append(c);
      const ad = document.createElement('span'); ad.className = 'adim-ad'; ad.textContent = s.baslik;
      b.append(d, ad);
      b.addEventListener('click', () => this.atla(i));
      return b;
    }));
    $('film').hidden = $('filmAc').hidden = false;
  }

  // Görünüm değişiyor: film de düğmesi de kalkar
  sil() { this.cik(false); this.a = null; $('film').hidden = $('filmAc').hidden = true; }

  ac() {
    if (!this.a || this.acik) return;
    this.acik = true;
    $('adimlar').classList.remove('fare');
    document.body.classList.add('is-film');
    this.onAcik(true);
    this.oynuyor = true; this.dugme();
    this.git(-1);
    this.saat = setTimeout(() => this.ilerle(0), GIRIS);
    $('oynat').focus({ preventScroll: true });
  }

  cik(bildir = true) {
    if (!this.acik) return;
    this.duraklat();
    this.acik = false; this.n = -1;
    document.body.classList.remove('is-film');
    if (!bildir) return;
    this.onAcik(false);
    $('filmAc').focus({ preventScroll: true });
  }

  // Okuma hızına göre: kısa cümle 4,5 saniye, uzun cümle 9 saniyeye kadar
  sure(i) { return Math.min(9000, Math.max(4500, 1400 + this.a.adimlar[i].metin.length * 52)); }

  git(i) {
    this.n = i;
    const y = $('altyazi');
    // "12–18" gibi aralıklar satır sonunda bölünmesin
    y.textContent = (i < 0 ? this.a.ozet : this.a.adimlar[i].metin).replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2');
    y.classList.remove('degis'); void y.offsetWidth; y.classList.add('degis');
    [...$('adimlar').children].forEach((b, k) => {
      if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      this.cubuk(b, k < i ? 1 : 0, 0);
    });
    if (i >= 0) this.cubuk($('adimlar').children[i], 1, this.oynuyor ? this.sure(i) : 900);
    this.onAdim(i);
  }

  cubuk(b, dolu, ms) {
    const c = b.querySelector('i');
    c.getAnimations().forEach((x) => x.cancel());
    c.style.setProperty('--dolu', dolu);
    if (ms) c.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, easing: this.oynuyor ? 'linear' : 'cubic-bezier(.5,0,.2,1)' });
  }

  ilerle(i) {
    clearTimeout(this.saat);
    this.git(i);
    this.saat = setTimeout(() => (i < this.a.adimlar.length - 1 ? this.ilerle(i + 1) : this.duraklat()), this.sure(i));
  }

  // Bir adıma geç: oynuyorsa oradan sürer
  atla(i) { if (this.oynuyor) this.ilerle(i); else { this.git(i); this.dugme(); } }

  degistir() { if (this.oynuyor) this.duraklat(); else this.oynat(); }

  oynat() {
    if (!this.acik) return;
    this.oynuyor = true; this.dugme();
    this.ilerle(this.n < 0 || this.n === this.a.adimlar.length - 1 ? 0 : this.n);
  }

  duraklat() {
    clearTimeout(this.saat);
    if (!this.oynuyor) return;
    this.oynuyor = false; this.dugme();
    const b = $('adimlar').children[this.n];
    if (b) this.cubuk(b, 1, 0);
  }

  dugme() {
    const son = !this.oynuyor && this.a && this.n === this.a.adimlar.length - 1, ad = this.oynuyor ? 'duraklat' : son ? 'bastan' : 'oynat';
    $('oynatSekil').setAttribute('d', SEKIL[ad]);
    $('oynat').setAttribute('aria-label', { duraklat: 'Duraklat', bastan: 'Baştan izle', oynat: 'Oynat' }[ad]);
  }
}
