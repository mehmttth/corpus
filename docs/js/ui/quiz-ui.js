// Sınav kartı: yalnızca DOM. Olayları main.js'e iletir.
const $ = (id) => document.getElementById(id);
const ad = (x, dil) => (dil === 'la' ? x.latince : x.ad);

export class QuizUI {
  constructor(h) {
    this.h = h;
    this.kart = $('sinav');
    for (const b of document.querySelectorAll('[data-dil]')) b.addEventListener('click', () => h.onDil(b.dataset.dil));
    $('sinavKapat').addEventListener('click', () => h.onBitir());
    $('sinavBilmem').addEventListener('click', () => h.onBilmem());
    $('sinavSonraki').addEventListener('click', () => h.onSonraki());
    $('sinavYeniden').addEventListener('click', () => h.onYeniden(false));
    $('sinavYanlislar').addEventListener('click', () => h.onYeniden(true));
    $('sinavCik').addEventListener('click', () => h.onBitir());
  }

  ac() { this.kart.hidden = false; document.body.classList.add('is-sinav'); }
  kapat() { this.kart.hidden = true; document.body.classList.remove('is-sinav'); }

  dil(d) { for (const b of document.querySelectorAll('[data-dil]')) b.setAttribute('aria-checked', String(b.dataset.dil === d)); }

  soru(q, dil) {
    $('sinavSoruAlani').hidden = false; $('sinavSonuc').hidden = true;
    $('sinavSira').textContent = `${q.i + 1} / ${q.sorular.length}`;
    $('sinavPuan').textContent = `${q.dogrular} doğru`;
    $('sinavIlerleme').style.transform = `scaleX(${q.i / q.sorular.length})`;
    const s = $('sinavSoru');
    s.textContent = ad(q.soru, dil);
    if (dil === 'la') s.lang = 'la'; else s.removeAttribute('lang');
    if (!q.cevaplandi) {
      this.geri('', q.hak === 2 ? 'Modelde bu parçaya dokun.' : 'Bir hakkın daha var.');
      $('sinavSonraki').hidden = true; $('sinavBilmem').hidden = false;
    }
  }

  // Doğrudan metin: tur '' | 'dogru' | 'yanlis'
  geri(tur, metin) { const g = $('sinavGeri'); g.dataset.tur = tur; g.textContent = metin; }

  sonucGeri(q, r, dil) {
    const s = q.soru, diger = dil === 'la' ? s.ad : s.latince;
    if (r.durum === 'dogru') this.geri('dogru', `Doğru! ${dil === 'la' ? 'Türkçesi' : 'Latincesi'}: ${diger}`);
    else if (r.durum === 'tekrar') this.geri('yanlis', `Bu değil, dokunduğun: ${ad(r.dokunulan, dil)}. Bir hakkın daha var.`);
    else if (r.durum === 'yanlis') this.geri('yanlis', `Bu da değil, dokunduğun: ${ad(r.dokunulan, dil)}. Doğrusu modelde parlıyor (${diger}).`);
    else this.geri('', `Modelde parlayan parça. ${dil === 'la' ? 'Türkçesi' : 'Latincesi'}: ${diger}`);
    $('sinavPuan').textContent = `${q.dogrular} doğru`;
    if (!q.cevaplandi) return;
    $('sinavBilmem').hidden = true;
    const b = $('sinavSonraki'); b.hidden = false;
    b.textContent = q.i + 1 === q.sorular.length ? 'Sonucu gör' : 'Sonraki soru';
    b.focus({ preventScroll: true });
  }

  sonuc(q) {
    $('sinavSoruAlani').hidden = true; $('sinavSonuc').hidden = false;
    $('sinavIlerleme').style.transform = 'scaleX(1)';
    $('sinavSonucPuan').textContent = `${q.sorular.length} sorudan ${q.dogrular} doğru`;
    $('sinavSonucNot').textContent = q.yanlislar.length ? 'Şunlara bir daha bak:' : 'Hepsini ilk denemede buldun.';
    $('sinavListe').replaceChildren(...q.yanlislar.map((x) => {
      const li = document.createElement('li'); li.textContent = x.ad;
      const i = document.createElement('i'); i.lang = 'la'; i.textContent = x.latince; li.append(i);
      return li;
    }));
    $('sinavYanlislar').hidden = !q.yanlislar.length;
    (q.yanlislar.length ? $('sinavYanlislar') : $('sinavYeniden')).focus({ preventScroll: true });
  }
}
