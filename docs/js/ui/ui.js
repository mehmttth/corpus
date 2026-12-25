// Arayüz: yalnızca DOM. Sahneyi ya da eşleştirmeyi bilmez; olayları main.js'e iletir.

const $ = (id) => document.getElementById(id);
const sayi = (v) => v.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
const boyutYaz = ([en, boy, der]) => `${sayi(en)} cm en, ${sayi(boy)} cm boy, ${sayi(der)} cm derinlik`;
const telefon = () => window.matchMedia('(max-width: 760px)').matches;

export const ORNEKLER = ['kalp', 'böbrek', 'akciğer', 'beyin', 'göz', 'karaciğer'];

export class UI {
  constructor(h) {
    this.h = h;
    this.body = document.body;
    this.input = $('istek');
    this.form = $('form');
    this.msg = $('mesaj');
    this.bar = $('ilerleme');
    this.panel = $('panel');
    this.arac = $('arac');
    this.balon = $('balon');
    this.view = null;
    this.axis = 'z';
    this.current = null; // ayrıntısı açık öğe

    this.form.addEventListener('submit', (e) => { e.preventDefault(); this.submit(this.input.value); });
    this.input.addEventListener('input', () => {
      if (this.msg.dataset.tur === 'bilinmiyor') this.clearMessage();
      this.yaziBoyu();
      this.showSuggestions(h.onSuggest ? h.onSuggest(this.input.value) : []);
    });
    this.input.addEventListener('keydown', (e) => this.suggestKey(e));
    this.input.addEventListener('blur', () => setTimeout(() => this.showSuggestions([]), 120));
    // Sonuçta kutuda açık olanın adı durur; dokununca seçilir, yazmaya başlayınca yerine geçer
    this.input.addEventListener('focus', () => this.input.select());

    // Placeholder yavaşça örnekler arasında döner
    let pi = 0;
    this.phTimer = setInterval(() => {
      const sinif = this.body.classList;
      if (this.input.value || sinif.contains('is-docked') || sinif.contains('marka-yolda') || !sinif.contains('is-ready')) return;
      pi = (pi + 1) % ORNEKLER.length;
      this.input.placeholder = ORNEKLER[pi];
      this.imlecKoy();
    }, 2600);
    this.imlecKoy();
    window.addEventListener('resize', () => this.imlecKoy());
    if (document.fonts) document.fonts.load("300 100px 'Host Grotesk'", ORNEKLER.join('')).then(() => this.imlecKoy()).catch(() => {});

    // Araçlar
    this.bind('dPatlat', (on) => h.onExplode(on));
    this.bind('dCanli', (on) => h.onLive(on));
    this.bind('dCevre', (on) => h.onContext(on));
    this.bind('dKesit', (on) => { $('kesitAyar').hidden = !on; this.sendSection(); if (on) $('kesitAyar').scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    $('dSifirla').addEventListener('click', () => { this.resetTools(); h.onReset(); });
    $('kesitDeger').addEventListener('input', () => { this.setSectionValue(+$('kesitDeger').value); this.sendSection(); });
    for (const b of document.querySelectorAll('[data-eksen]')) {
      b.addEventListener('click', () => {
        this.setAxis(b.dataset.eksen);
        this.setSectionValue(0);
        this.sendSection();
      });
    }

    // Katman soyma
    $('katmanDeger').addEventListener('input', (e) => { h.onPeel && h.onPeel(parseFloat(e.target.value), false); this.setPeelValue(parseFloat(e.target.value)); });
    for (const b of document.querySelectorAll('[data-katman]')) b.addEventListener('click', () => h.onPeel && h.onPeel(+b.dataset.katman, true));

    // Ayrıntı kartı
    $('detayKapat').addEventListener('click', () => h.onSelect(null));
    $('detayKesit').addEventListener('click', () => this.current && h.onSectionThrough(this.current.keys));
    $('detayAc').addEventListener('click', () => this.current && this.current.ac && h.onOpen(this.current.ac));
    // Telefonda bilgi ayrı bir sayfa olarak açılır
    $('bilgiAc').addEventListener('click', () => { this.panel.classList.add('acik'); $('bilgiKapat').focus({ preventScroll: true }); });
    $('bilgiKapat').addEventListener('click', () => this.panel.classList.remove('acik'));

    // Sınav
    $('sinavAc').addEventListener('click', () => h.onQuiz());

    // Kaynaklar penceresi
    const dlg = $('kaynaklar');
    $('kaynaklarAc').addEventListener('click', () => dlg.showModal());
    $('kaynaklarKapat').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

    document.addEventListener('keydown', (e) => {
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') { if (this.panel.classList.contains('acik')) this.panel.classList.remove('acik'); else h.onSelect(null); }
      if (e.key === '/' && document.activeElement !== this.input && !this.body.classList.contains('is-sinav')) { e.preventDefault(); this.input.focus(); }
    });
  }

  bind(id, fn) {
    const b = $(id);
    b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      fn(on);
    });
  }

  setAxis(axis) {
    this.axis = axis;
    for (const o of document.querySelectorAll('[data-eksen]')) o.setAttribute('aria-checked', String(o.dataset.eksen === axis));
  }

  sendSection() {
    this.h.onSection({ on: $('dKesit').getAttribute('aria-pressed') === 'true', axis: this.axis, value: parseFloat($('kesitDeger').value) });
  }

  setSectionValue(v) { const r = $('kesitDeger'); r.value = v.toFixed(2); r.style.setProperty('--k', ((v + 1.4) / 2.8 * 100).toFixed(1) + '%'); }

  // Kesit kodla açıldığında araç çubuğunu eşitle
  showSection(axis, value) {
    $('dKesit').setAttribute('aria-pressed', 'true');
    $('kesitAyar').hidden = false;
    this.setAxis(axis);
    this.setSectionValue(value);
  }

  // --- Seçili parçanın etiketi ---
  setLabel(info) {
    this.labelInfo = info;
    $('etiket').hidden = true;
    if (!info) return;
    $('etiketAd').textContent = info.ad;
    $('etiketLatin').textContent = info.latince || '';
    this.labelAt = null;
  }

  // Her karede: p modeldeki noktanın ekrandaki yeri. Etiket sahnenin ortasından dışa doğru açılır.
  placeLabel(p, center, bounds = { left: 12, right: window.innerWidth - 12 }) {
    const el = $('etiket');
    if (!this.labelInfo || !p || (this.body.classList.contains('is-busy'))) { el.hidden = true; return; }
    const box = $('etiketKutu');
    if (el.hidden) { el.hidden = false; el.classList.remove('acil'); void el.offsetWidth; el.classList.add('acil'); }
    const right = p.x >= center.x;
    const w = box.offsetWidth, h = box.offsetHeight;
    const W = window.innerWidth, H = window.innerHeight;
    // dirsek: noktadan çapraz yukarı, sonra yatay
    let ex = p.x + (right ? 48 : -48), ey = p.y - 54;
    let ax = ex + (right ? 36 : -36);
    let bx = right ? ax + 6 : ax - 6 - w;
    const minX = bounds.left, maxX = bounds.right - w;
    if (bx < minX || bx > maxX) {
      // sığmıyorsa öbür yana aç
      ex = p.x + (right ? -48 : 48); ax = ex + (right ? -36 : 36);
      const flip = right ? ax - 6 - w : ax + 6;
      bx = Math.min(Math.max(flip, minX), Math.max(minX, maxX));
    }
    ey = Math.max(ey, 70 + h / 2);
    if (ey > H - 40) ey = H - 40;
    $('etiketCizgi').setAttribute('points', `${p.x},${p.y} ${ex},${ey} ${ax},${ey}`);
    $('etiketNokta').style.transform = `translate(${p.x}px, ${p.y}px)`;
    box.style.transform = `translate(${bx}px, ${ey - h / 2}px)`;
  }

  showPeel(on) {
    $('katman').hidden = !on;
    if (on) this.altAcik(true);
    if (on) this.setPeelValue(0);
  }

  setPeelValue(v) {
    $('katmanDeger').value = v;
    const max = parseFloat($('katmanDeger').max) || 2;
    $('katmanDeger').style.setProperty('--k', (v / max * 100).toFixed(2) + '%');
    const at = Math.round(v);
    for (const b of document.querySelectorAll('[data-katman]')) b.setAttribute('aria-current', String(+b.dataset.katman === at));
  }

  resetTools() {
    $('dPatlat').setAttribute('aria-pressed', 'false');
    $('dKesit').setAttribute('aria-pressed', 'false');
    $('kesitAyar').hidden = true;
    this.setAxis('z');
    this.setSectionValue(0);
  }

  araciKapat(id) { $(id).setAttribute('aria-pressed', 'false'); }

  setToolState({ live, liveAvailable, context, contextAvailable }) {
    $('dCanli').hidden = !liveAvailable;
    $('dCanli').setAttribute('aria-pressed', String(live));
    $('dCevre').hidden = !contextAvailable;
    $('dCevre').setAttribute('aria-pressed', String(context));
  }

  // --- Yazarken öneri listesi (combobox) ---
  showSuggestions(items) {
    const list = $('oneriler');
    this.sug = items; this.sugAt = -1;
    list.hidden = !items.length;
    this.body.classList.toggle('is-suggesting', !!items.length);
    this.input.setAttribute('aria-expanded', String(!!items.length));
    this.input.removeAttribute('aria-activedescendant');
    list.replaceChildren(...items.map((it, i) => {
      const li = document.createElement('li');
      li.id = 'oneri' + i; li.role = 'option'; li.setAttribute('aria-selected', 'false');
      const ad = document.createElement('span'); ad.className = 'oneri-ad'; ad.textContent = it.ad;
      li.append(ad);
      if (it.hint) { const h = document.createElement('span'); h.className = 'oneri-ipucu'; h.textContent = it.hint.toLocaleLowerCase('tr'); li.append(h); }
      const t = document.createElement('span'); t.className = 'oneri-tur'; t.textContent = it.tur;
      li.append(t);
      // blur'dan önce çalışsın diye pointerdown
      li.addEventListener('pointerdown', (e) => { e.preventDefault(); this.pick(i); });
      return li;
    }));
  }

  moveSuggestion(d) {
    if (!this.sug || !this.sug.length) return;
    const n = this.sug.length;
    this.sugAt += d;
    if (this.sugAt >= n) this.sugAt = -1;
    else if (this.sugAt < -1) this.sugAt = n - 1;
    [...$('oneriler').children].forEach((li, i) => li.setAttribute('aria-selected', String(i === this.sugAt)));
    if (this.sugAt >= 0) this.input.setAttribute('aria-activedescendant', 'oneri' + this.sugAt);
    else this.input.removeAttribute('aria-activedescendant');
  }

  suggestKey(e) {
    const open = this.sug && this.sug.length;
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); this.moveSuggestion(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.moveSuggestion(-1); }
    else if (e.key === 'Escape') { e.stopPropagation(); this.showSuggestions([]); }
    else if (e.key === 'Enter' && this.sugAt >= 0) { e.preventDefault(); this.pick(this.sugAt); }
  }

  pick(i) {
    const it = this.sug[i];
    this.showSuggestions([]);
    if (it) this.submit(it.ad);
  }

  submit(text) {
    this.showSuggestions([]);
    this.input.value = text;
    this.h.onSubmit(text);
  }

  // Uzun ad kutuya sığsın diye yazı küçülür
  yaziBoyu() { this.body.classList.toggle('uzun-yazi', this.input.value.length > (this.body.classList.contains('is-docked') ? 9 : 13)); }

  // Alt bölüm (anlatım, sınav, katman) var mı: yazının arkası kararır, yan sütunlar kısalır
  altAcik(on) {
    document.querySelector('.alt-golge').classList.toggle('var', on);
    this.body.classList.toggle('film-yok', !on);
  }

  dugmeler(adlar, onPick) {
    return adlar.map((t) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'yazi-d'; b.textContent = t;
      b.addEventListener('click', () => onPick(t));
      return b;
    });
  }

  secimMesaji(metin, dugmeler) {
    this.msg.dataset.tur = 'bilinmiyor';
    const p = document.createElement('p'); p.textContent = metin;
    const row = document.createElement('div'); row.className = 'mesaj-secim'; row.append(...dugmeler);
    this.msg.replaceChildren(p, row);
  }

  // --- Durum mesajları ---
  setBusy(on) {
    this.body.classList.toggle('is-busy', on);
    this.input.disabled = on;
    if (!on) this.bar.style.transform = 'scaleX(0)';
  }

  progress(k) {
    this.bar.style.transform = `scaleX(${Math.max(0.04, Math.min(1, k))})`;
    this.msg.dataset.tur = 'yukleniyor';
    this.msg.textContent = k < 1 ? `Yükleniyor, %${Math.round(k * 100)}` : '';
  }

  clearMessage() { this.msg.replaceChildren(); this.msg.dataset.tur = ''; }

  kucuk(organlar) { return organlar.map((o) => o.ad.toLocaleLowerCase('tr')); }

  showUnknown(text, suggestions) {
    this.secimMesaji(text ? `“${text}” için bir model yok. Şunlara bakabilirsin:` : 'Bunun için bir model yok. Şunlara bakabilirsin:', this.dugmeler(this.kucuk(suggestions), (t) => this.submit(t)));
  }

  // Veri setinde olmayan bir yapı arandı: nedenini söyle, yakın seçenekleri öner
  showMissing(eksik, organs) {
    this.secimMesaji(`${eksik.ad} kullandığımız açık veri setinde yok. Yakınındakilere bakabilirsin:`, this.dugmeler(this.kucuk(organs), (t) => this.submit(t)));
  }

  showEmpty() {
    this.msg.dataset.tur = 'bilinmiyor';
    this.msg.textContent = 'Önce bir organ, kemik ya da sistem adı yaz.';
  }

  showError(retry) {
    this.msg.dataset.tur = 'hata';
    const p = document.createElement('p');
    p.textContent = 'Model yüklenemedi. Bağlantını kontrol edip yeniden dene.';
    this.msg.replaceChildren(p, ...this.dugmeler(['Tekrar dene'], retry));
  }

  // Boş kutunun imleci, ortalı duran örnek kelimenin hemen soluna. Dönen: imlecin ekrandaki yeri ve boyu
  imlecKoy() {
    const c = (this.tuval ||= document.createElement('canvas').getContext('2d')), boy = parseFloat(getComputedStyle(this.input).fontSize);
    const ornek = this.input.placeholder, k = this.input.getBoundingClientRect(), f = this.form.getBoundingClientRect();
    c.font = `300 ${boy}px 'Host Grotesk', 'Segoe UI', Arial`;
    const en = Math.min(k.width, c.measureText(ornek).width - ornek.length * boy * 0.05);
    const yer = { x: k.left + (k.width - en) / 2 - boy * 0.05, y: k.top + (k.height - boy * 1.1) / 2, h: Math.round(boy * 1.1) };
    const s = $('imlec').style;
    s.left = `${yer.x - f.left}px`; s.top = `${yer.y - f.top}px`; s.height = `${yer.h}px`;
    return yer;
  }

  // Yazı kutusu sola (telefonda üste) çekilir; ortaya model gelir
  dock() {
    this.body.classList.remove('is-intro');
    this.body.classList.add('is-docked');
    $('girisUst').textContent = 'Başka bir şey ara.';
    this.yaziBoyu();
  }

  // Başlığın boyu en uzun kelimeye göre sütuna sığar
  baslik(el, ad) {
    el.textContent = ad;
    this.baslikBoyu(el, ad);
    // Yazı tipi sonradan gelirse ölçü değişir
    if (!document.fonts.check("300 100px 'Host Grotesk'", ad)) document.fonts.load("300 100px 'Host Grotesk'", ad).then(() => { if (el.textContent === ad) this.baslikBoyu(el, ad); }).catch(() => {});
  }

  baslikBoyu(el, ad) {
    const c = (this.tuval ||= document.createElement('canvas').getContext('2d'));
    c.font = "300 100px 'Host Grotesk', 'Segoe UI', Arial";
    const kelimeler = ad.split(/[\s-]+/), en = Math.max(...kelimeler.map((k) => c.measureText(k).width - k.length * 5));
    const ust = Math.min(kelimeler.length === 1 ? 112 : kelimeler.length === 2 ? 68 : 48, window.innerHeight * (kelimeler.length === 1 ? 0.135 : 0.08));
    const genis = telefon() ? window.innerWidth - 48 : (window.innerWidth <= 1120 ? 250 : 302);
    el.style.setProperty('--boy', Math.max(30, Math.min(ust, genis / en * 97)).toFixed(1) + 'px');
  }

  // --- Bilgi ---
  // view: { mode:'organ', organ } | { mode:'system', system, organs }
  showView(view, { byId, systems }) {
    this.view = view;
    const isSys = view.mode === 'system';
    const head = isSys ? view.system : view.organ;
    this.baslik($('organAd'), head.ad);
    $('organLatin').textContent = head.latince;
    $('organOzet').textContent = head.ozet;

    // Ölçü: yalnızca organ görünümünde
    const olcu = $('organOlcu');
    olcu.hidden = isSys || !view.organ.boyut;
    if (!olcu.hidden) olcu.textContent = boyutYaz(view.organ.boyut);

    const items = isSys ? view.organs : view.organ.parcalar;
    $('listeAd').textContent = `${items.length} ${isSys ? 'organ' : view.struct ? 'yapı' : 'parça'}`;
    $('parcalar').replaceChildren(...items.map((it) => {
      const key = isSys ? it.id : it.key;
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.key = key;
      const t = document.createElement('span'); t.className = 'ad'; t.textContent = it.ad; b.append(t);
      if (it.latince) { const l = document.createElement('i'); l.lang = 'la'; l.textContent = it.latince; b.append(l); }
      b.addEventListener('click', () => this.h.onSelect(b.getAttribute('aria-current') === 'true' ? null : key));
      b.addEventListener('mouseenter', () => this.h.onHoverKey && this.h.onHoverKey(key));
      b.addEventListener('mouseleave', () => this.h.onHoverKey && this.h.onHoverKey(null));
      li.append(b);
      return li;
    }));

    // Komşu organlar
    const near = isSys ? [] : (view.organ.komsular || []).map((id) => byId.get(id)).filter(Boolean);
    $('komsu').hidden = !near.length;
    $('komsuListe').replaceChildren(...this.dugmeler(near.map((o) => o.ad), (t) => this.submit(t.toLocaleLowerCase('tr'))));

    // Organın içinde olduğu sistemler
    const sis = isSys || view.struct ? [] : systems.filter((x) => !x.katman && x.organlar.length > 1 && x.organlar.includes(view.organ.id));
    $('sistem').hidden = !sis.length;
    $('sistemListe').replaceChildren(...this.dugmeler(sis.map((x) => x.ad), (t) => this.submit(t.toLocaleLowerCase('tr'))));

    const src = isSys ? [...new Set(view.organs.flatMap((o) => o.kaynaklar))] : head.kaynaklar;
    // Kadın organları ayrı bir veri setinden gelir
    const kadin = src.length > 0 && src.every((s) => s === 'Human Reference Atlas');
    $('organKaynak').textContent = `Model: ${src.join(' ve ')}. Ölçüler yetişkin bir ${kadin ? 'kadın' : 'erkek'} referans bedeninden alındı, kişiden kişiye değişir.`;

    this.showSelection([], null);
    this.panel.hidden = false; $('bilgiAc').hidden = false;
    this.panel.classList.remove('acik');
    $('yan').scrollTop = $('liste').scrollTop = 0;
    requestAnimationFrame(() => this.body.classList.add('is-viewing'));
  }

  hideView() {
    this.body.classList.remove('is-viewing');
    this.panel.hidden = true; $('bilgiAc').hidden = true;
    this.panel.classList.remove('acik');
    this.current = null;
  }

  // keys: vurgulanan anahtarlar; info: ayrıntısı gösterilecek öğe { ad, latince, aciklama, renk, boyut, yaklasik, ac, acYazi }
  showSelection(keys, info, label) {
    for (const b of document.querySelectorAll('#parcalar button')) b.setAttribute('aria-current', String(keys.includes(b.dataset.key)));
    const acik = !!(info || label);
    this.body.classList.toggle('secili', keys.length > 0);
    $('detay').hidden = !acik; $('genel').hidden = acik;
    if (!acik) { this.current = null; return; }
    this.current = { keys, ac: info && info.ac };
    this.baslik($('detayAd'), info ? info.ad : label);
    $('detayLatin').textContent = (info && info.latince) || '';
    $('detayAciklama').textContent = info ? info.aciklama : `${keys.length} parça seçildi. Birine dokunursan ayrıntısı açılır.`;
    $('detayNot').hidden = !(info && info.yaklasik);
    $('detayOlcu').hidden = !(info && info.boyut);
    if (info && info.boyut) $('detayOlcu').textContent = boyutYaz(info.boyut);
    $('detayAc').hidden = !(info && info.ac);
    if (info && info.ac) $('detayAc').textContent = info.acYazi || 'Organı aç';
    $('yan').scrollTop = 0;
    const cur = document.querySelector('#parcalar button[aria-current="true"]');
    if (cur && !telefon()) cur.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  tooltip(text, x, y) {
    if (!text) { this.balon.hidden = true; return; }
    this.balon.textContent = text;
    this.balon.hidden = false;
    this.balon.style.transform = `translate(${x + 14}px, ${y + 14}px)`;
  }

  renderCredits(data, organs) {
    const names = Object.fromEntries(organs.map((o) => [o.id, o.ad]));
    const baglanti = (url, ad) => { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = ad; return a; };
    $('kaynakListe').replaceChildren(...data.kaynaklar.map((k) => {
      const li = document.createElement('li');
      const h = document.createElement('h4'); h.append(baglanti(k.url, k.ad));
      const sol = document.createElement('div'), meta = document.createElement('p'); meta.className = 'kaynak-meta';
      meta.append(k.yazar, document.createElement('br'), baglanti(k.lisansUrl, k.lisans));
      sol.append(h, meta);
      const sag = document.createElement('div'), use = document.createElement('p'); use.textContent = k.kullanim; sag.append(use);
      if (k.organlar.length) {
        const o = document.createElement('p'); o.className = 'kaynak-meta';
        o.textContent = 'Kullanıldığı yer: ' + k.organlar.map((id) => names[id] || id).join(', ');
        sag.append(o);
      }
      li.append(sol, sag);
      return li;
    }));
    $('anlatimKaynak').replaceChildren(...(data.anlatimlar || []).map((a) => {
      const li = document.createElement('li');
      const p = document.createElement('p'); p.textContent = a.baslik;
      const d = document.createElement('div'); d.append(...a.kaynaklar.map((k) => baglanti(k.url, k.ad)));
      li.append(p, d);
      return li;
    }));
    $('kaynakDegisiklik').textContent = data.degisiklikler || '';
  }
}
