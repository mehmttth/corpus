// Açılış: dev "Corpus" yükselir, ince bir çizgi ortadan keser, iki yarı ayrılır ve aradan ana ekran çıkar. Yalnızca DOM.
import { CIK, GEC } from './gecis.js';

// Kesik başladıktan sonraki anlar (ms): yarılar kayar, aralık açılır, üst satır iner, perde biter
const AN = { kay: 380, ac: 550, ust: 980, son: 1430 };

export class Acilis {
  constructor(el) { this.el = el; this.yarilar = [...el.children]; this.an = []; }

  oynat(el, kare, ayar) {
    const a = el.animate(kare, { easing: CIK, fill: 'backwards', ...ayar });
    this.an.push(a);
    return a.finished.catch(() => {}); // atlanınca iptal olur
  }

  // Yazı iki katta da aynı anda yükselir
  yazi() {
    this.el.classList.add('oynat');
    return Promise.all(this.yarilar.flatMap((y) => [...y.querySelectorAll('b')].map((h, i) => (
      this.oynat(h, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { delay: 40 + i * 34, duration: 640 })))));
  }

  // ust: kenarlardaki öğeler, her biri yakın olduğu kenardan gelir (telefonda dizin düğmesi alttadır); dizin: aralıktan çıkan ana ekran.
  // perde: yarılar ekrandan çıkınca, hepsi: ana ekran da yerleşince biter
  kes(ust, dizin) {
    const x = Math.min(16, window.innerWidth * 0.0111), y1 = window.innerHeight / 2 + 4, oynat = (...a) => this.oynat(...a);
    const perde = Promise.all(this.yarilar.map((y, i) => {
      const yon = i ? 1 : -1, clipPath = i ? 'inset(50% 0 0)' : 'inset(0 0 calc(50% - 1.5px))';
      oynat(y.lastElementChild, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: AN.kay, easing: GEC, fill: 'both' });
      return oynat(y, [
        { transform: 'none', clipPath, easing: CIK }, { offset: (AN.ac - AN.kay) / (AN.son - AN.kay), transform: `translate(${yon * x}px, 0)`, easing: 'cubic-bezier(.75, 0, .15, 1)' },
        { transform: `translate(${yon * x}px, ${yon * y1}px)`, clipPath },
      ], { delay: AN.kay, duration: AN.son - AN.kay, easing: 'linear', fill: 'forwards' }); // önceden kesik görünmesin
    }));
    const ev = [...ust].map((e, i) => {
      const r = e.getBoundingClientRect(), H = window.innerHeight, y = r.top + r.height / 2 > H / 2 ? Math.ceil(H - r.top) : -Math.ceil(r.bottom);
      return oynat(e, [{ translate: `0 ${y}px` }, { translate: '0 0' }], { delay: AN.ust + i * 70, duration: 800 });
    });
    return { perde, hepsi: Promise.all([perde, ...ev, ...dizin.acil(oynat, AN.ac)]) };
  }

  kapat() { this.el.classList.remove('oynat'); }
  bitir() { this.kapat(); for (const a of this.an) a.cancel(); this.an = []; }
}
