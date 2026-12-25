// Sınav ekranı: soru altyazı yerinde, ilerleme zaman çizgisinde. Yalnızca DOM; olayları main.js'e iletir.
const $ = (id) => document.getElementById(id);
const ad = (x, dil) => (dil === 'la' ? x.latince : x.ad);

export class QuizUI {
  constructor(h) {
    for (const b of document.querySelectorAll('[data-dil]')) b.addEventListener('click', () => h.onDil(b.dataset.dil));
    $('sinavKapat').addEventListener('click', () => h.onBitir());
    $('sinavBilmem').addEventListener('click', () => h.onBilmem());
    $('sinavSonraki').addEventListener('click', () => h.onSonraki());
    $('sinavYeniden').addEventListener('click', () => h.onYeniden(false));
    $('sinavYanlislar').addEventListener('click', () => h.onYeniden(true));
  }

  goster(on) { $('sinav').hidden = !on; $('sinavYan').hidden = !on; document.body.classList.toggle('is-sinav', on); }
  ac() { this.goster(true); }
  kapat() { this.goster(false); }

  dil(d) { for (const b of document.querySelectorAll('[data-dil]')) b.setAttribute('aria-checked', String(b.dataset.dil === d)); }

  dugme(...acik) { for (const id of ['sinavSonraki', 'sinavYanlislar', 'sinavYeniden', 'sinavBilmem']) $(id).hidden = !acik.includes(id); }

  durum(q) {
    $('sinavPuan').textContent = `${q.dogrular} doğru`;
    $('sinavAdimlar').replaceChildren(...q.sorular.map((s, i) => {
      const d = document.createElement('span'); d.className = 'dolgu';
      const c = document.createElement('i');
      const bitti = i < q.i || (i === q.i && q.cevaplandi);
      c.style.setProperty('--dolu', bitti ? 1 : 0);
      if (bitti && q.yanlislar.includes(s)) c.style.setProperty('--renk', '#ff4b3a');
      d.append(c);
      return d;
    }));
  }

  soru(q, dil) {
    $('sinavListe').replaceChildren();
    $('sinavIpucu').hidden = false;
    $('sinavSira').textContent = `${q.i + 1}/${q.sorular.length}`;
    const s = $('sinavSoru');
    s.textContent = ad(q.soru, dil);
    if (dil === 'la') s.lang = 'la'; else s.removeAttribute('lang');
    this.durum(q);
    if (!q.cevaplandi) { this.geri('', q.hak === 2 ? 'Modelde bu parçaya dokun.' : 'Bir hakkın daha var.'); this.dugme('sinavBilmem'); }
  }

  // tur: '' | 'dogru' | 'yanlis'
  geri(tur, metin) { const g = $('sinavGeri'); g.dataset.tur = tur; g.textContent = metin; }

  sonucGeri(q, r, dil) {
    const s = q.soru, diger = `${dil === 'la' ? 'Türkçesi' : 'Latincesi'}: ${dil === 'la' ? s.ad : s.latince}`;
    if (r.durum === 'dogru') this.geri('dogru', `Doğru. ${diger}`);
    else if (r.durum === 'tekrar') this.geri('yanlis', `Bu değil, dokunduğun: ${ad(r.dokunulan, dil)}. Bir hakkın daha var.`);
    else if (r.durum === 'yanlis') this.geri('yanlis', `Bu da değil, dokunduğun: ${ad(r.dokunulan, dil)}. Doğrusu modelde görünen parça. ${diger}`);
    else this.geri('', `Modelde görünen parça. ${diger}`);
    this.durum(q);
    if (!q.cevaplandi) return;
    this.dugme('sinavSonraki');
    const b = $('sinavSonraki');
    b.textContent = q.i + 1 === q.sorular.length ? 'Sonucu gör' : 'Sonraki soru';
    b.focus({ preventScroll: true });
  }

  sonuc(q) {
    const s = $('sinavSoru'); s.removeAttribute('lang');
    s.textContent = `${q.sorular.length} sorudan ${q.dogrular} doğru`;
    $('sinavSira').textContent = 'Bitti';
    this.durum(q);
    this.geri('', q.yanlislar.length ? 'Bilemediklerinin listesi yanda.' : 'Hepsini ilk denemede buldun.');
    $('sinavIpucu').hidden = true;
    $('sinavListe').replaceChildren(...q.yanlislar.map((x) => {
      const li = document.createElement('li'); li.textContent = x.ad;
      const i = document.createElement('i'); i.lang = 'la'; i.textContent = x.latince; li.append(i);
      return li;
    }));
    this.dugme('sinavYeniden', ...(q.yanlislar.length ? ['sinavYanlislar'] : []));
    (q.yanlislar.length ? $('sinavYanlislar') : $('sinavYeniden')).focus({ preventScroll: true });
  }
}
