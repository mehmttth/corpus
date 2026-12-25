// Çalışma anlatımı oynatıcısı: altyazı, zaman çizgisi ve oynat düğmesi. Sahneyi bilmez; adım değişince haber verir.
const $ = (id) => document.getElementById(id);
const OYNAT = 'M5 2.5v15l12-7.5z', DURAKLAT = 'M5 3h4v14H5zM11 3h4v14h-4z';

export class FilmUI {
  constructor({ onAdim }) {
    this.onAdim = onAdim;
    this.a = null; this.n = -1; this.oynuyor = false;
    $('oynat').addEventListener('click', () => (this.oynuyor ? this.duraklat() : this.oynat()));
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.oynuyor) this.duraklat(); });
  }

  // renk(i): adımın zaman çizgisindeki rengi
  kur(anlatim, renk = () => '#fff') {
    this.kapat();
    this.a = anlatim;
    if (!anlatim) return;
    $('film').setAttribute('aria-label', anlatim.baslik);
    $('adimlar').replaceChildren(...anlatim.adimlar.map((s, i) => {
      const b = document.createElement('button'); b.type = 'button';
      const d = document.createElement('span'); d.className = 'dolgu'; d.setAttribute('aria-hidden', 'true');
      const c = document.createElement('i'); c.style.setProperty('--renk', renk(i)); d.append(c);
      const ad = document.createElement('span'); ad.className = 'adim-ad'; ad.textContent = s.baslik;
      b.append(d, ad);
      b.addEventListener('click', () => { this.duraklat(); this.git(i); });
      return b;
    }));
    $('film').hidden = false;
    this.git(-1);
  }

  kapat() { this.duraklat(); this.a = null; this.n = -1; $('film').hidden = true; }

  // Okuma hızına göre: kısa cümle 4,5 saniye, uzun cümle 9 saniyeye kadar
  sure(i) { return Math.min(9000, Math.max(4500, 1400 + this.a.adimlar[i].metin.length * 52)); }

  git(i) {
    if (!this.a) return;
    this.n = i;
    const y = $('altyazi');
    y.textContent = i < 0 ? this.a.ozet : this.a.adimlar[i].metin;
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

  oynat() {
    if (!this.a) return;
    this.oynuyor = true; this.dugme();
    const son = this.a.adimlar.length - 1;
    const ilerle = (i) => {
      this.git(i);
      this.saat = setTimeout(() => (i < son ? ilerle(i + 1) : this.duraklat()), this.sure(i));
    };
    ilerle(this.n >= son || this.n < 0 ? 0 : this.n);
  }

  duraklat() {
    clearTimeout(this.saat);
    if (!this.oynuyor) return;
    this.oynuyor = false; this.dugme();
    const b = $('adimlar').children[this.n];
    if (b) this.cubuk(b, 1, 0);
  }

  dugme() {
    $('oynatSekil').setAttribute('d', this.oynuyor ? DURAKLAT : OYNAT);
    $('oynat').setAttribute('aria-label', this.oynuyor ? 'Duraklat' : 'Oynat');
  }
}
