// Çubuk hareketleri: beyaz hap seçili düğmeye uzayarak kayar, gölge imlecin üstüne geldiğini izler.
const aktifBul = (c) => c.querySelector('[aria-pressed="true"], [aria-checked="true"], label:has(:checked)');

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

// Beyaz hap parmakla (ya da fareyle) sürüklenir, bırakılınca en yakın seçeneğe oturur. Kısa ve hızlı itiş de komşusuna geçirir
function surukle(c, hap, yenile) {
  let d = null, yut = 0;
  const birak = (e) => {
    if (!d || e.pointerId !== d.id) return;
    const { suruyor, b, i, k, t } = d, hiz = e.timeStamp - t > 80 ? 0 : d.hiz; d = null; // durup kalkan parmak itmez
    if (!suruyor) return;
    yut = e.timeStamp + 400;
    void hap.offsetWidth; hap.style.transition = '';
    const it = Math.abs(hiz) > 0.2 ? Math.sign(hiz) : 0;
    const son = e.type !== 'pointerup' ? i : it && Math.round(k) === i ? Math.min(b.length - 1, Math.max(0, i + it)) : Math.round(k);
    if (son !== i) b[son].click();
    else yenile();
  };
  c.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    const b = [...c.querySelectorAll(':scope > button, :scope > label')], i = b.indexOf(aktifBul(c));
    d = i < 0 || b.length < 2 ? null : { id: e.pointerId, b, i, k: i, x0: e.clientX, y0: e.clientY, x: e.clientX, t: e.timeStamp, hiz: 0, suruyor: false };
  });
  c.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0;
    if (!d.suruyor) {
      if (Math.abs(dx) < 5) return;
      if (Math.abs(e.clientY - d.y0) > Math.abs(dx)) { d = null; return; }
      d.suruyor = true; c.setPointerCapture(d.id); hap.style.transition = 'transform .4s var(--cik)';
    }
    if (e.timeStamp > d.t) { d.hiz = d.hiz * 0.4 + 0.6 * (e.clientX - d.x) / (e.timeStamp - d.t); d.x = e.clientX; d.t = e.timeStamp; }
    // Hapın ortası parmak kadar gider; yeri ve eni iki komşu seçeneğin arasında karışır
    const orta = d.b.map((x) => x.offsetLeft + x.offsetWidth / 2), m = Math.min(orta.at(-1), Math.max(orta[0], orta[d.i] + dx));
    let n = 0; while (n < orta.length - 2 && m > orta[n + 1]) n++;
    const o = (m - orta[n]) / (orta[n + 1] - orta[n]), en = d.b[n].offsetWidth * (1 - o) + d.b[n + 1].offsetWidth * o;
    d.k = n + o;
    hap.style.left = `${m - en / 2}px`; hap.style.right = `${c.clientWidth - m - en / 2}px`;
  });
  c.addEventListener('pointerup', birak);
  c.addEventListener('pointercancel', birak);
  // Sürüklemenin ardından gelen dokunma tıklaması seçimi geri çevirmesin
  c.addEventListener('click', (e) => { if (e.isTrusted && e.detail && e.timeStamp < yut) { e.preventDefault(); e.stopPropagation(); } }, true);
}

export function cubuklariBagla(kok = document) {
  const tekli = [];
  const yenile = (c, hemen) => yerlestir(c, c.querySelector(':scope > .hap'), aktifBul(c), hemen);

  for (const c of kok.querySelectorAll('.cubuk, .eksenler')) {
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
    surukle(c, hap, () => yenile(c, false));

    // Programla ya da tıklamayla seçim değişince hap yeni düğmeye kayar
    const goz = new MutationObserver(() => yenile(c, false));
    goz.observe(c, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-checked'] });
    c.addEventListener('change', () => yenile(c, false));

    // Pencere açılınca (dialog) ya da ekran boyu değişince hap zıplamadan oturur
    new ResizeObserver(() => yenile(c, true)).observe(c);
    yenile(c, true);
  }

  if (document.fonts) {
    document.fonts.ready.then(() => { for (const c of tekli) yenile(c, true); }).catch(() => {});
  }
}
