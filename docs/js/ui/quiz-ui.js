// Sınav ekranı: soru altyazı yerinde, ilerleme zaman çizgisinde. Yalnızca DOM; olayları main.js'e iletir.
import { ZORLUK, soruAdi } from '../logic/quiz.js';

const $ = (id) => document.getElementById(id);
const DUGMELER = ['sinavSonraki', 'sinavYanlislar', 'sinavYeniden', 'sinavAyar', 'sinavBilmem'];

export class QuizUI {
  constructor(h) {
    this.h = h;
    $('sinavKapat').addEventListener('click', () => h.onBitir());
    $('sinavBilmem').addEventListener('click', () => h.onBilmem());
    $('sinavSonraki').addEventListener('click', () => (this.tekrar || h.onSonraki)());
    $('sinavYeniden').addEventListener('click', () => h.onYeniden(false));
    $('sinavYanlislar').addEventListener('click', () => h.onYeniden(true));
    $('sinavAyar').addEventListener('click', () => h.onAyar());
    $('sinavForm').addEventListener('submit', (e) => { e.preventDefault(); h.onCevap($('sinavYazi').value); });
  }

  goster(on) {
    $('sinav').hidden = !on; $('sinavYan').hidden = !on;
    document.body.classList.toggle('is-sinav', on);
  }

  ac(q) {
    this.goster(true);
    document.body.dataset.sinav = q.zorluk;
    $('sinavListe').replaceChildren();
    this.bekle(q);
  }

  kapat() { this.sureDur(); this.goster(false); delete document.body.dataset.sinav; }

  dugme(...acik) { for (const id of DUGMELER) $(id).hidden = !acik.includes(id); }

  baslik(metin, { dil = 'tr', buyuk = true } = {}) {
    const s = $('sinavSoru');
    s.textContent = metin; s.classList.toggle('kisa', !buyuk);
    if (dil === 'la') s.lang = 'la'; else s.removeAttribute('lang');
  }

  durum(q) {
    const n = q.sorular.length, bitti = (i) => i < q.i || (i === q.i && q.cevaplandi);
    $('sinavPuan').textContent = `${q.dogrular} doğru`;
    const cubuk = (dolu, renk) => {
      const d = document.createElement('span'), c = document.createElement('i');
      d.className = 'dolgu'; c.style.setProperty('--dolu', dolu);
      if (renk) c.style.setProperty('--renk', renk);
      d.append(c);
      return d;
    };
    // Çok soruda tek tek çizgi sığmaz: tek çubuk
    $('sinavAdimlar').replaceChildren(...(n > 40 ? [cubuk((Math.min(q.i, n) + (q.cevaplandi && !q.bitti ? 1 : 0)) / n)]
      : q.sorular.map((s, i) => cubuk(bitti(i) ? 1 : 0, bitti(i) && q.yanlislar.includes(s) ? '#ff4b3a' : null))));
  }

  // Sıradaki organ gelirken
  bekle(q) {
    this.tekrar = null;
    this.sureDur();
    $('sinavSira').textContent = `${q.i + 1}/${q.sorular.length}`;
    $('sinavForm').hidden = $('sinavSiklar').hidden = $('sinavIpucu').hidden = true;
    this.baslik('Model geliyor', { buyuk: false });
    this.geri('', '');
    this.durum(q);
    this.dugme();
  }

  hata(tekrar) {
    this.tekrar = tekrar;
    this.baslik('Model yüklenemedi', { buyuk: false });
    this.geri('yanlis', 'Bağlantını kontrol edip yeniden dene.');
    this.dugme('sinavSonraki');
    $('sinavSonraki').textContent = 'Tekrar dene';
  }

  soru(q) {
    const s = q.soru, la = s.dil === 'la', z = q.zorluk;
    $('sinavIpucu').hidden = z !== 'orta';
    this.durum(q);
    this.dugme('sinavBilmem');
    if (z === 'orta') {
      this.baslik(soruAdi(s), { dil: s.dil });
      this.geri('', 'Modelde bu parçaya dokun.');
      return;
    }
    this.baslik(z === 'kolay' ? `Parlayan parçanın ${la ? 'Latincesi' : 'adı'} ne?` : `Parlayan parçanın ${la ? 'Latincesini' : 'adını'} yaz.`, { buyuk: false });
    this.geri('', '');
    if (z === 'kolay') {
      const k = $('sinavSiklar');
      k.hidden = false;
      k.replaceChildren(...s.siklar.map((ad) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = ad;
        if (la) b.lang = 'la';
        b.addEventListener('click', () => this.h.onCevap(ad));
        return b;
      }));
      return;
    }
    const y = $('sinavYazi');
    $('sinavForm').hidden = false;
    y.value = ''; y.disabled = false; y.lang = la ? 'la' : 'tr';
    y.setAttribute('aria-label', la ? 'Parçanın Latince adı' : 'Parçanın adı');
    y.focus({ preventScroll: true });
    this.sureBasla(q.sure);
  }

  // Kalan süre: yazı kutusunun altındaki çizgi boşalır, son beş saniyede kızarır
  sureBasla(sn) {
    this.sureDur();
    const son = 1 - 5 / sn;
    this.sayac = $('sinavSure').animate([
      { transform: 'scaleX(1)', background: '#fff' }, { transform: `scaleX(${1 - son})`, background: '#fff', offset: son },
      { transform: `scaleX(${(1 - son) * 0.94})`, background: '#ff4b3a', offset: son + 0.015 }, { transform: 'scaleX(0)', background: '#ff4b3a' },
    ], { duration: sn * 1000, fill: 'both' });
    this.sayac.onfinish = () => this.h.onSure();
  }

  sureDur(kalsin = false) {
    if (!this.sayac) return;
    this.sayac.onfinish = null;
    if (kalsin) this.sayac.pause(); else { this.sayac.cancel(); this.sayac = null; }
  }

  // tur: '' | 'dogru' | 'yanlis'
  geri(tur, metin) { const g = $('sinavGeri'); g.dataset.tur = tur; g.textContent = metin; }

  // r.durum: dogru | tekrar | yanlis | bos | yon | dil | goster (bilmiyorum) | sure (süre bitti)
  sonucGeri(q, r) {
    const s = q.soru, la = s.dil === 'la';
    if (r.durum === 'bos') { this.geri('', 'Önce parçanın adını yaz.'); return; }
    if (r.durum === 'yon') { this.geri('', 'Hangi taraf? Sağ mı sol mu, onu da yaz.'); return; }
    if (r.durum === 'dil') { this.geri('', `Doğru parça, ama ${la ? 'Latincesini' : 'Türkçesini'} yaz.`); return; }
    if (r.durum === 'tekrar') this.geri('yanlis', q.zorluk === 'orta' ? `Bu değil, dokunduğun: ${r.verilen}. Bir hakkın daha var.` : 'Bu değil. Bir hakkın daha var.');
    for (const b of $('sinavSiklar').children) {
      if (q.elenen.has(b.textContent) || (q.cevaplandi && b.textContent !== soruAdi(s))) b.disabled = true;
      if (q.cevaplandi && b.textContent === soruAdi(s)) b.classList.add('dogru');
    }
    this.durum(q);
    if (!q.cevaplandi) return;

    this.sureDur(true);
    $('sinavYazi').disabled = true;
    const ikisi = `${s.ad}, ${s.latince}`, diger = la ? `Türkçesi: ${s.ad}` : `Latincesi: ${s.latince}`;
    if (r.durum === 'dogru') this.geri('dogru', `Doğru. ${q.zorluk === 'zor' ? ikisi : diger}`);
    else if (q.zorluk === 'orta') this.geri(r.durum === 'yanlis' ? 'yanlis' : '', `${r.durum === 'yanlis' ? `Bu da değil, dokunduğun: ${r.verilen}. ` : ''}Doğrusu modelde görünen parça. ${diger}`);
    else this.geri(r.durum === 'goster' ? '' : 'yanlis', `${{ yanlis: 'Bu değil. ', sure: 'Süre bitti. ' }[r.durum] || ''}Doğrusu: ${ikisi}`);
    this.dugme('sinavSonraki');
    const b = $('sinavSonraki');
    b.textContent = q.i + 1 === q.sorular.length ? 'Sonucu gör' : 'Sonraki soru';
    b.focus({ preventScroll: true });
  }

  sonuc(q) {
    this.sureDur();
    document.body.dataset.sinav = 'bitti';
    $('sinavForm').hidden = $('sinavSiklar').hidden = $('sinavIpucu').hidden = true;
    this.baslik(`${ZORLUK[q.zorluk].ad}, ${q.sorular.length} sorudan ${q.dogrular} doğru`);
    $('sinavSira').textContent = 'Bitti';
    this.durum(q);
    this.geri('', q.yanlislar.length ? 'İlk denemede bilemediklerin listede.' : 'Hepsini ilk denemede bildin.');
    $('sinavListe').replaceChildren(...q.yanlislar.map((x) => {
      const li = document.createElement('li'); li.textContent = x.ad;
      const i = document.createElement('i'); i.lang = 'la'; i.textContent = x.latince; li.append(i);
      return li;
    }));
    this.dugme('sinavYeniden', 'sinavAyar', ...(q.yanlislar.length ? ['sinavYanlislar'] : []));
    (q.yanlislar.length ? $('sinavYanlislar') : $('sinavYeniden')).focus({ preventScroll: true });
  }
}
