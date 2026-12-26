// Telefonda sayfa ekrana sabit durur. iOS Safari, kaymayan sayfayı da parmakla aşağı çekebiliyor ve bazen öyle bırakıyor:
// üst satır iner, alttaki düğmeler Safari'nin çubuğunun arkasında kalır. Yalnızca DOM.
const kayar = (e) => {
  for (; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
    if (e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1) continue;
    const s = getComputedStyle(e);
    if (/auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1) return true;
    if (/auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1) return true;
  }
  return false;
};

export function sayfayiSabitle() {
  let serbest = true;
  // Kendi kayan listelerin dışında başlayan sürükleme sayfayı oynatmaz
  document.addEventListener('touchstart', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    serbest = e.touches.length > 1 || !t || !!t.closest('input, textarea') || kayar(t);
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!serbest && e.touches.length === 1 && e.cancelable) e.preventDefault();
  }, { passive: false });

  // Kaymış kaldıysa yerine döner. Yazı yazılırken ve yakınlaştırılmışken dokunulmaz
  const duzelt = () => {
    const v = window.visualViewport;
    if ((v && v.scale > 1.01) || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
    if (window.scrollX || window.scrollY || document.body.scrollTop || (v && Math.abs(v.offsetTop) > 0.5)) { document.body.scrollTop = 0; window.scrollTo(0, 0); }
  };
  let saat = 0;
  const birazdan = () => { clearTimeout(saat); saat = setTimeout(duzelt, 120); };
  for (const ad of ['pageshow', 'scroll', 'orientationchange', 'focusout']) window.addEventListener(ad, birazdan, { passive: true });
  document.addEventListener('visibilitychange', birazdan);
  document.addEventListener('touchend', birazdan, { passive: true });
  window.visualViewport?.addEventListener('resize', birazdan);
  window.visualViewport?.addEventListener('scroll', birazdan);
}
