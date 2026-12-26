// Telefondaki menü: menü düğmesinin altından inen dört yuvarlak düğme. Yalnızca DOM; seçileni main.js'e iletir.
import { az, DAL } from './gecis.js';

const $ = (id) => document.getElementById(id);

export class Menu {
  // h: { nerede(): açık dizin (0 organlar, 1 sistemler) ya da -1, sekme(tab), sinav(), kaynaklar() }
  constructor(h) {
    this.h = h; this.dlg = $('menu');
    $('menuAc').addEventListener('click', () => this.ac());
    $('menuKapat').addEventListener('click', () => this.kapat());
    this.dlg.addEventListener('cancel', (e) => { e.preventDefault(); this.kapat(); });
    this.dlg.addEventListener('close', () => { this.kapanan = false; $('menuAc').setAttribute('aria-expanded', 'false'); });
    this.dlg.addEventListener('click', (e) => {
      const b = e.target.closest('[data-git]');
      if (this.kapanan) return;
      if (!b) { this.kapat(); return; } // boş yere dokunmak kapatır
      const git = b.dataset.git;
      if (git === 'sinav' || git === 'kaynaklar') { this.dlg.close(); h[git](); return; }
      this.kapat(); h.sekme(+git);
    });
    // Ekran genişleyince (telefon yan dönünce) düğmeler üst satıra sığar
    matchMedia('(min-width: 761px)').addEventListener('change', (e) => { if (e.matches && this.dlg.open) this.dlg.close(); });
  }

  ac() {
    if (this.dlg.open) return;
    const n = this.h.nerede();
    for (const b of this.dlg.querySelectorAll('[data-git]')) {
      if (b.dataset.git === String(n)) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
    $('menuAc').setAttribute('aria-expanded', 'true');
    this.dlg.showModal();
  }

  // Düğmeler geldikleri yere toplanır
  kapat() {
    if (!this.dlg.open || this.kapanan) return;
    if (az()) { this.dlg.close(); return; }
    this.kapanan = true;
    [...this.dlg.querySelectorAll('li i')].forEach((e, i) => e.animate([{}, { transform: `translateY(${-30 - i * 26}px) scale(.7)` }], { duration: 220, easing: DAL, fill: 'forwards' }).finished.then((x) => setTimeout(() => x.cancel(), 60), () => {}));
    const a = this.dlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
    const bitir = () => { this.dlg.close(); a.cancel(); };
    a.finished.then(bitir, bitir);
  }
}
