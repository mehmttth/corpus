// Sınav kurulumu: konu, soru sayısı, dil ve zorluk. Yalnızca DOM; seçilenleri main.js'e iletir.
const $ = (id) => document.getElementById(id);

export class SinavKur {
  // sayi(konu, zorluk): o seçimle en çok kaç soru çıkar
  constructor({ zorluklar, diller, sayi, onBasla }) {
    this.zorluklar = zorluklar; this.sayi = sayi;
    this.dlg = $('sinavKur'); this.liste = $('konuListe'); this.acDugme = $('konuAc'); this.adet = $('soruAdet');
    $('dilSec').replaceChildren(...Object.entries(diller).map(([k, ad]) => this.secenek('radio', 'sinav-dil', k, ad)));
    $('zorlukSec').replaceChildren(...Object.entries(zorluklar).map(([k, z]) => this.secenek('radio', 'sinav-zorluk', k, z.ad)));

    this.acDugme.addEventListener('click', () => this.listeAc(this.liste.hidden));
    this.dlg.addEventListener('pointerdown', (e) => { if (!$('konuKutu').contains(e.target)) this.listeAc(false); });
    $('konuKutu').addEventListener('focusout', (e) => { const x = e.relatedTarget; if (x && x !== this.dlg && !$('konuKutu').contains(x)) this.listeAc(false); });
    this.dlg.addEventListener('keydown', (e) => {
      // Esc önce açık listeyi kapatır, sonra pencereyi
      if (e.key === 'Escape' && !this.liste.hidden) { e.preventDefault(); this.listeAc(false); this.acDugme.focus(); }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && $('konuKutu').contains(e.target)) {
        e.preventDefault();
        this.listeAc(true);
        const k = [...this.liste.querySelectorAll('input')], i = k.indexOf(document.activeElement);
        k[i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : -1) + k.length) % k.length].focus();
      }
    });
    this.liste.addEventListener('change', (e) => {
      const { value, checked } = e.target;
      if (!value) this.konu.clear(); else if (checked) this.konu.add(value); else this.konu.delete(value);
      // Bütün sistemler seçiliyse zaten karışıktır
      if (this.konular.filter((k) => !k.organ).every((k) => this.konu.has(k.id))) this.konu.clear();
      this.yaz();
    });
    this.dlg.addEventListener('change', (e) => { if (e.target.type === 'radio') this.yaz(); });
    this.adet.addEventListener('input', () => this.yaz());
    $('sinavKurKapat').addEventListener('click', () => this.dlg.close());
    $('sinavForm0').addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.hata()) { this.adet.focus(); this.adet.select(); return; }
      this.dlg.close();
      onBasla({ konu: [...this.konu], adet: +this.adet.value, dil: this.deger('sinav-dil'), zorluk: this.deger('sinav-zorluk') });
    });
  }

  secenek(type, name, value, ad) {
    const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
    Object.assign(i, { type, name, value }); s.textContent = ad; l.append(i, s);
    return l;
  }

  deger(ad) { return this.dlg.querySelector(`input[name="${ad}"]:checked`).value; }

  // konular: [{ id, ad, organ? }]; ayar: { konu, adet, dil, zorluk }
  ac(konular, ayar) {
    this.konular = konular;
    this.konu = new Set(ayar.konu.filter((x) => konular.some((k) => k.id === x)));
    this.liste.replaceChildren(...[{ id: '', ad: 'Karışık' }, ...konular].map((k) => this.secenek('checkbox', 'sinav-konu', k.id, k.ad)));
    this.adet.value = ayar.adet;
    this.dlg.querySelector(`input[name="sinav-dil"][value="${ayar.dil}"]`).checked = true;
    this.dlg.querySelector(`input[name="sinav-zorluk"][value="${ayar.zorluk}"]`).checked = true;
    this.listeAc(false);
    this.yaz();
    this.dlg.showModal();
    $('sinavBasla').focus({ preventScroll: true });
  }

  listeAc(on) { this.liste.hidden = !on; this.acDugme.setAttribute('aria-expanded', String(on)); }

  hata() {
    const v = this.adet.value.trim();
    if (!/^\d+$/.test(v) || +v < 1) return 'Bir sayı yaz, en az 1.';
    return +v > this.enCok ? `Bu seçimle en çok ${this.enCok} soru çıkar.` : '';
  }

  yaz() {
    this.enCok = this.sayi([...this.konu], this.deger('sinav-zorluk'));
    for (const i of this.liste.querySelectorAll('input')) i.checked = i.value ? this.konu.has(i.value) : !this.konu.size;
    $('konuAd').textContent = this.konu.size ? this.konular.filter((k) => this.konu.has(k.id)).map((k) => k.ad).join(', ') : 'Karışık';
    $('zorlukAcik').textContent = this.zorluklar[this.deger('sinav-zorluk')].aciklama;
    const h = this.hata(), s = $('soruSinir');
    s.textContent = h || `en çok ${this.enCok}`; s.classList.toggle('hatali', !!h);
    this.adet.setAttribute('aria-invalid', String(!!h));
  }
}
