// Telefondaki bilgi paneli: ekranın alt yarısına açılır, model üstte görünür kalır.
// Geniş ekranda panel yan sütunlardır ve bu sınıf bir şey yapmaz. Yalnızca DOM.
const KAPAT_PX = 80, KAPAT_HIZ = 0.5; // bu kadar aşağı çekilince ya da bu hızla (piksel/ms) itilince kapanır

export class Panel {
  // onDegis(acik): model yeni boşluğa göre yerleşsin
  constructor(el, { ac, kapat, onDegis }) {
    this.el = el; this.ac = ac; this.onDegis = onDegis;
    ac.addEventListener('click', () => { this.degis(true); kapat.focus({ preventScroll: true }); });
    kapat.addEventListener('click', () => this.degis(false));
    this.cekme();
  }

  get acik() { return this.el.classList.contains('acik'); }

  // sessiz: model zaten yeniden yerleşecek, ayrıca haber verme
  degis(on, sessiz = false) {
    if (this.acik === on) return;
    if (on) this.el.scrollTop = 0;
    else if (this.el.contains(document.activeElement)) this.ac.focus({ preventScroll: true });
    this.el.classList.toggle('acik', on);
    this.ac.setAttribute('aria-expanded', String(on));
    if (!sessiz) this.onDegis(on);
  }

  // Yazı en üstteyken aşağı çekmek paneli indirir
  cekme() {
    const el = this.el;
    let d = null;
    const birak = (e) => {
      if (!d) return;
      const { y, suruyor, hiz } = d; d = null;
      if (!suruyor) return;
      el.classList.remove('cekiliyor');
      el.style.transform = '';
      if (e.type === 'touchend' && (y > KAPAT_PX || (y > 12 && hiz > KAPAT_HIZ))) this.degis(false);
    };
    el.addEventListener('touchstart', (e) => {
      d = this.acik && e.touches.length === 1 && el.scrollTop <= 0 && !e.target.closest('input[type="range"]')
        ? { x0: e.touches[0].clientX, y0: e.touches[0].clientY, y: 0, son: e.timeStamp, hiz: 0, suruyor: false } : null;
    }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (!d) return;
      const t = e.touches[0], y = t.clientY - d.y0;
      if (!d.suruyor) {
        if (Math.abs(y) < 6 && Math.abs(t.clientX - d.x0) < 6) return;
        if (y <= 0 || Math.abs(t.clientX - d.x0) > y || !e.cancelable) { d = null; return; } // kaydırma ya da yana hareket
        d.suruyor = true; el.classList.add('cekiliyor');
      }
      if (e.cancelable) e.preventDefault();
      const yeni = Math.max(0, y);
      d.hiz = (yeni - d.y) / Math.max(1, e.timeStamp - d.son); d.son = e.timeStamp; d.y = yeni;
      el.style.transform = `translateY(${yeni}px)`;
    }, { passive: false });
    el.addEventListener('touchend', birak);
    el.addEventListener('touchcancel', birak);
  }
}
