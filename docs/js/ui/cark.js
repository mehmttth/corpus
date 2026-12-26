// Kaydırılan ad listesi: ortadaki ad seçilidir. Tekerleğin bir adımı bir satırdır. Dokunma tarayıcının kendi kaydırmasıdır, satıra oturmayı CSS (scroll-snap) yapar.
export class Cark {
  // kutu: kayan öğe, içinde eşit yükseklikte satırlar olan bir <ul> vardır
  // boya(li, uzaklik): satır her karede ortaya uzaklığına göre boyanır. onOrta(i): ortadaki ad değişti ve durdu
  // gecerli(): liste şu an kayan bir çark mı (telefonda parça listesi düz bir listedir)
  constructor(kutu, { boya, onOrta, bekle = 90, gecerli = () => true }) {
    this.kutu = kutu; this.boya = boya; this.onOrta = onOrta; this.bekle = bekle; this.gecerli = gecerli;
    this.n = 0;
    this.elle = false;     // hareketi kullanıcı mı başlattı
    this.hedef = null;     // kodla gidilen satır: yolda geçilenler seçilmez
    kutu.addEventListener('scroll', () => this.kaydi(), { passive: true });
    kutu.addEventListener('touchstart', () => { this.elle = true; this.hedef = null; }, { passive: true });
    kutu.addEventListener('wheel', (e) => this.tekerlek(e), { passive: false });
    // Kutunun boyu pencereyle ya da altındaki oynatıcıyla değişir
    new ResizeObserver(() => this.olc()).observe(kutu);
  }

  get liste() { return this.kutu.querySelector('ul'); }
  // Satır boyu küsuratlı olabilir: ilk ve son satırın arasından ölçülür
  boy() {
    const l = this.liste.children, n = l.length;
    return (this.satir ||= (n > 1 ? (l[n - 1].offsetTop - l[0].offsetTop) / (n - 1) : l[0]?.offsetHeight) || 1);
  }
  yer() { return this.kutu.scrollTop / this.boy(); }

  kur(satirlar, n = 0) {
    this.liste.replaceChildren(...satirlar);
    this.elle = false;
    this.olc(n);
  }

  // İlk ve son ad da ortaya gelebilsin diye listenin altı ve üstü boş bırakılır
  olc(n = this.n) {
    this.satir = 0;
    this.liste.style.paddingBlock = '';
    if (!this.gecerli()) { for (const li of this.liste.children) { li.firstChild.style.transform = ''; li.style.color = ''; } this.n = n; return; }
    if (!this.liste.children.length || !this.kutu.clientHeight) return;
    this.liste.style.paddingBlock = `${Math.max(0, (this.kutu.clientHeight - this.boy()) / 2)}px`;
    this.git(n, false);
  }

  // Satır boyu ekrana göre değiştiği için piksel değil adım sayılır. Fare tekerleğinin her tıkı bir satırdır (wheelDelta 120);
  // dokunmatik yüzeyin ve ince tekerleğin küçük parçaları birikir: ilk satır hemen, sonrakiler 100 pikselde bir gelir
  tekerlek(e) {
    if (!this.gecerli() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    e.preventDefault();
    const t = performance.now(), yon = Math.sign(e.deltaY), tik = Math.abs(e.wheelDeltaY || 0) / 120;
    if (t - (this.tekerAn || 0) > 200 || yon !== this.tekerYon) {
      this.tekerYon = yon; this.birikim = 0; this.gidilen = 0;
      this.tikli = e.deltaMode !== 0 || (tik > 0 && Number.isInteger(tik));
    }
    this.tekerAn = t;
    if (this.tikli) { this.cevir(yon * Math.max(1, Math.round(tik))); return; }
    this.birikim += Math.abs(e.deltaY) / 100;
    const adim = Math.floor(this.birikim + 0.7) - this.gidilen;
    if (adim > 0) { this.gidilen += adim; this.cevir(yon * adim); }
  }

  // k satır ilerle; liste durulunca ortadaki seçilir
  cevir(k) {
    const n = Math.max(0, Math.min(this.liste.children.length - 1, this.n + k));
    if (n === this.n) return;
    this.git(n);
    this.saat = setTimeout(() => this.onOrta(n), this.bekle);
  }

  kaydi() {
    if (!this.gecerli()) return;
    if (!this.kare) this.kare = requestAnimationFrame(() => { this.kare = 0; this.boyat(); });
    const i = Math.max(0, Math.min(this.liste.children.length - 1, Math.round(this.yer())));
    if (this.hedef !== null) { if (i === this.hedef && Math.abs(this.yer() - i) < 0.02) this.hedef = null; return; }
    if (i === this.orta) return;
    this.orta = i;
    clearTimeout(this.saat);
    this.saat = setTimeout(() => { if (this.elle && this.hedef === null) { this.n = this.orta; this.onOrta(this.orta); } }, this.bekle);
  }

  boyat() {
    if (!this.gecerli()) return;
    const y = this.yer();
    [...this.liste.children].forEach((li, i) => this.boya(li, i - y));
  }

  git(i, yumusak = true) {
    clearTimeout(this.saat);
    this.n = this.orta = i; this.elle = false;
    if (!this.gecerli()) return;
    const top = i * this.boy();
    this.hedef = Math.abs(this.kutu.scrollTop - top) < 1 ? null : i;
    if (this.hedef !== null) this.kutu.scrollTo({ top, behavior: yumusak && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
    this.boyat();
  }
}

// Uzaklığa göre basamaklı bir tablodan ara değer
export const aradan = (tablo, d) => {
  const a = Math.min(Math.abs(d), tablo.length - 1), i = Math.min(Math.floor(a), tablo.length - 2);
  return tablo[i] + (tablo[i + 1] - tablo[i]) * (a - i);
};
// Beyazdan sönüğe: seçili ad en parlak
const TON = [[255, 255, 255], [147, 138, 136], [125, 117, 115], [118, 110, 108]];
export const ton = (d) => `rgb(${[0, 1, 2].map((k) => Math.round(aradan(TON.map((t) => t[k]), d))).join(' ')})`;
