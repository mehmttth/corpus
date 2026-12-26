// Kaydırılan ad listesi: ortadaki ad seçilidir. Tekerleğin bir adımı bir satırdır. Dokunma tarayıcının kendi kaydırmasıdır, satıra oturmayı CSS (scroll-snap) yapar.
export class Cark {
  // kutu: kayan öğe, içinde eşit yükseklikte satırlar olan bir <ul> vardır
  // boya(li, uzaklik): satır her karede ortaya uzaklığına göre boyanır. onOrta(i): ortadaki ad değişti ve durdu
  // gecerli(): liste şu an kayan bir çark mı (telefonda parça listesi düz bir listedir)
  // suz: satıra yay gibi süzülerek gider; satırlar her karede değil, ortadaki değişince boyanır
  constructor(kutu, { boya, onOrta, bekle = 90, gecerli = () => true, suz = false }) {
    this.kutu = kutu; this.boya = boya; this.onOrta = onOrta; this.bekle = bekle; this.gecerli = gecerli; this.suz = suz;
    this.n = 0;
    this.elle = false;     // hareketi kullanıcı mı başlattı
    this.hedef = null;     // kodla gidilen satır: yolda geçilenler seçilmez
    kutu.addEventListener('scroll', () => this.kaydi(), { passive: true });
    // Süzülme sürüyorsa kesilmez, parmağın kaydırmasına eklenip söner
    kutu.addEventListener('touchstart', () => { this.elle = this.parmak = true; this.hedef = null; }, { passive: true });
    for (const t of ['touchend', 'touchcancel']) kutu.addEventListener(t, (e) => { this.parmak = e.touches.length > 0; if (this.suz && this.elle) this.durulsun(); }, { passive: true });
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
    const bekleyen = this.bekleyen === n;
    this.git(n, false);
    if (bekleyen) this.sonraSec(n);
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
    this.sonraSec(n);
  }

  // Süzülürken seçim, liste neredeyse oturunca yapılır: hızlı geçilen adların görseli hiç yüklenmez
  sonraSec(n) {
    this.bekleyen = n;
    this.saat = setTimeout(() => { this.bekleyen = null; this.onOrta(n); }, this.kayan ? 320 : this.bekle);
  }

  // Bekleyen seçimden vazgeç, ortadaki ad kalsın
  birak() { clearTimeout(this.saat); this.bekleyen = null; this.elle = false; this.n = this.orta; }

  // Parmakla kaydırırken seçim, parmak kalkıp liste durunca yapılır: yolda geçilen adlar seçilmez
  durulsun() {
    clearTimeout(this.saat);
    this.saat = setTimeout(() => {
      if (this.parmak || !this.elle || this.hedef !== null || (this.orta === this.n && this.bekleyen == null)) return;
      this.bekleyen = null; this.n = this.orta; this.onOrta(this.n);
    }, 140);
  }

  kaydi() {
    if (!this.gecerli()) return;
    if (!this.suz && !this.kare) this.kare = requestAnimationFrame(() => { this.kare = 0; this.boyat(); });
    const i = Math.max(0, Math.min(this.liste.children.length - 1, Math.round(this.yer())));
    if (this.hedef !== null) { if (i === this.hedef && Math.abs(this.yer() - i) < 0.02) this.hedef = null; return; }
    if (this.suz) {
      if (i !== this.orta) { this.orta = i; this.boyat(); }
      if (this.elle) this.durulsun();
      return;
    }
    if (i === this.orta) return;
    this.orta = i;
    clearTimeout(this.saat);
    this.saat = setTimeout(() => { if (this.elle && this.hedef === null) { this.n = this.orta; this.onOrta(this.orta); } }, this.bekle);
  }

  boyat() {
    if (!this.gecerli()) return;
    const y = this.suz ? this.orta : this.yer();
    [...this.liste.children].forEach((li, i) => this.boya(li, i - y));
  }

  git(i, yumusak = true) {
    clearTimeout(this.saat); this.bekleyen = null;
    this.n = this.orta = i; this.elle = false;
    if (!this.gecerli()) return;
    const top = i * this.boy();
    if (this.suz) { this.suzul(i, top, yumusak); this.boyat(); return; }
    this.hedef = Math.abs(this.kutu.scrollTop - top) < 1 ? null : i;
    if (this.hedef !== null) this.kutu.scrollTo({ top, behavior: yumusak && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
    this.boyat();
  }

  // Liste hedefe hemen konur, eski yerinden oraya bir yay hareketiyle taşınır. Hareketi tarayıcı kendi çizer:
  // sayfa meşgulken de takılmaz. Yeni adım süren hareketin hızını devralır, adımlar tek kayışa dönüşür
  suzul(i, top, yumusak) {
    const { x: x0, v } = this.kalan(), eski = this.kutu.scrollTop;
    this.kayan?.a.cancel(); this.kayan = null;
    this.kutu.classList.add('kayar'); // satıra oturtma (scroll-snap) araya girmesin
    this.kutu.scrollTo({ top, behavior: 'instant' });
    const x = this.kutu.scrollTop - eski + x0;
    if (!yumusak || Math.abs(x) < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) { this.kutu.classList.remove('kayar'); this.hedef = null; return; }
    this.hedef = i;
    const k = { x, v }, sure = 832, kareler = [];
    for (let t = 0; t < sure; t += 16) kareler.push({ transform: `translateY(${yay(k, t).x.toFixed(2)}px)` });
    kareler.push({ transform: 'none' });
    k.a = this.liste.animate(kareler, { duration: sure });
    this.kayan = k;
    k.a.onfinish = () => { if (this.kayan === k) { this.kayan = null; this.hedef = null; this.kutu.classList.remove('kayar'); } };
  }

  // Süren hareketin şu anki uzaklığı ve hızı
  kalan() { return this.kayan ? yay(this.kayan, Number(this.kayan.a.currentTime) || 0) : { x: 0, v: 0 }; }
}

// Taşmadan duran yay: t ms sonraki uzaklık (px) ve hız (px/ms). Yaklaşık yarım saniyede oturur
const SIKI = 0.012;
const yay = ({ x, v }, t) => { const c = v + SIKI * x, e = Math.exp(-SIKI * t); return { x: (x + c * t) * e, v: (c - SIKI * (x + c * t)) * e }; };

// Uzaklığa göre basamaklı bir tablodan ara değer
export const aradan = (tablo, d) => {
  const a = Math.min(Math.abs(d), tablo.length - 1), i = Math.min(Math.floor(a), tablo.length - 2);
  return tablo[i] + (tablo[i + 1] - tablo[i]) * (a - i);
};
// Beyazdan sönüğe: seçili ad en parlak
const TON = [[255, 255, 255], [147, 138, 136], [125, 117, 115], [118, 110, 108]];
export const ton = (d) => `rgb(${[0, 1, 2].map((k) => Math.round(aradan(TON.map((t) => t[k]), d))).join(' ')})`;
