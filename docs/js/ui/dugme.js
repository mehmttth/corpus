// Çubuk hareketleri: beyaz hap seçili düğmeye uzayarak kayar, gölge imlecin üstüne geldiğini izler.
const aktifBul = (c) => c.querySelector('[aria-pressed="true"], label:has(:checked)');

function yerlestir(c, el, hedef, hemen) {
  if (!el) return;
  if (!hedef || !hedef.offsetWidth) { el.style.opacity = 0; return; }
  const l = hedef.offsetLeft, r = c.clientWidth - l - hedef.offsetWidth;
  const once = parseFloat(el.style.left);
  el.classList.toggle('sola', l < once);
  if (hemen || el.style.opacity === '0' || Number.isNaN(once)) {
    el.style.transition = 'none';
    el.style.left = l + 'px';
    el.style.right = r + 'px';
    void el.offsetWidth;
    el.style.transition = '';
  }
  el.style.left = l + 'px';
  el.style.right = r + 'px';
  el.style.opacity = 1;
}

export function cubuklariBagla(kok = document) {
  const tekli = [];
  const yenile = (c, hemen) => yerlestir(c, c.querySelector(':scope > .hap'), aktifBul(c), hemen);

  for (const c of kok.querySelectorAll('.cubuk')) {
    if (c.dataset.bagli) continue;
    c.dataset.bagli = '1';

    const golge = document.createElement('i');
    golge.className = 'golge';
    golge.setAttribute('aria-hidden', 'true');
    c.prepend(golge);

    const dugmeBul = (e) => {
      const b = e.target.closest('button, label');
      return b && b.parentElement === c ? b : null;
    };
    c.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return;
      yerlestir(c, golge, dugmeBul(e));
    });
    c.addEventListener('pointerleave', () => yerlestir(c, golge, null));

    if (!c.classList.contains('tekli')) continue;
    const hap = document.createElement('i');
    hap.className = 'hap';
    hap.setAttribute('aria-hidden', 'true');
    hap.style.opacity = 0;
    golge.after(hap);
    tekli.push(c);

    // Programla ya da tıklamayla seçim değişince hap yeni düğmeye kayar
    const goz = new MutationObserver(() => yenile(c, false));
    goz.observe(c, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
    c.addEventListener('change', () => yenile(c, false));

    // Pencere açılınca (dialog) ya da ekran boyu değişince hap zıplamadan oturur
    new ResizeObserver(() => yenile(c, true)).observe(c);
    yenile(c, true);
  }

  if (document.fonts) {
    document.fonts.ready.then(() => { for (const c of tekli) yenile(c, true); }).catch(() => {});
  }
}
