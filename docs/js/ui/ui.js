// Arayüz: yalnızca DOM. Sahneyi ya da eşleştirmeyi bilmez; olayları main.js'e iletir.
import { Cark, aradan, ton } from './cark.js';
import { Panel } from './panel.js';

const $ = (id) => document.getElementById(id);
const sayi = (v) => v.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
const boyutYaz = ([en, boy, der]) => `${sayi(en)} cm en, ${sayi(boy)} cm boy, ${sayi(der)} cm derinlik`;
const telefon = () => window.matchMedia('(max-width: 760px)').matches;

// Parça çarkı: satırların ortaya uzaklığına göre yeri (satır boyunun katı) ve büyüklüğü
const CARK_YER = [0, 1.04, 1.87, 2.62, 3.29, 3.9, 4.45, 5, 5.55], CARK_BOY = [1, .69, .62, .58, .55, .53];

export class UI {
  constructor(h) {
    this.h = h;
    this.body = document.body;
    this.input = $('istek');
    this.form = $('form');
    this.msg = $('mesaj');
    this.panel = $('panel');
    this.arac = $('arac');
    this.balon = $('balon');
    this.view = null;
    this.axis = 'z';
    this.current = null; // ayrıntısı açık öğe

    this.form.addEventListener('submit', (e) => { e.preventDefault(); this.submit(this.input.value); });
    this.input.addEventListener('input', () => {
      if (this.msg.dataset.tur === 'bilinmiyor') this.clearMessage();
      this.showSuggestions(h.onSuggest ? h.onSuggest(this.input.value) : []);
    });
    this.input.addEventListener('keydown', (e) => this.suggestKey(e));
    this.input.addEventListener('blur', () => setTimeout(() => {
      this.showSuggestions([]);
      if (!this.input.value.trim() && !this.form.contains(document.activeElement)) this.araKapat();
    }, 120));
    // Kapalıyken düğme kutuyu açar; açık ve boşken yeniden basınca kapatır
    $('araAc').addEventListener('click', (e) => {
      if (!this.araAcik) { e.preventDefault(); this.araAc(); }
      else if (!this.input.value.trim() && e.detail > 0) { e.preventDefault(); this.araKapat(); }
    });

    // Parça çarkı
    this.cark = new Cark($('parcaKutu'), {
      gecerli: () => !telefon(),
      boya: (li, u) => {
        const a = Math.abs(u);
        // Satırın kendisi oynamaz, yoksa tarayıcının oturma noktaları kayar
        li.firstChild.style.transform = `translateY(${((aradan(CARK_YER, u) - Math.min(a, 8)) * 100 * Math.sign(u)).toFixed(1)}%) scale(${aradan(CARK_BOY, u).toFixed(3)})`;
        li.style.color = !this.parca && a < 0.5 ? 'var(--soluk)' : ton(u);
      },
      onOrta: (i) => this.parcaSec(i),
    });
    $('oncekiParca').addEventListener('click', () => this.parcaAdim(-1));
    $('sonrakiParca').addEventListener('click', () => this.parcaAdim(1));
    $('parcaKutu').addEventListener('keydown', (e) => {
      const y = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!y) return;
      e.preventDefault(); this.parcaAdim(y);
      this.parcaDugmesi(this.cark.n)?.focus({ preventScroll: true });
    });

    // Araçlar
    this.bind('dPatlat', (on) => h.onExplode(on));
    this.bind('dCanli', (on) => h.onLive(on));
    this.bind('dCevre', (on) => h.onContext(on));
    this.bind('dKesit', (on) => { $('kesitAyar').hidden = !on; this.sendSection(); if (on) $('kesitAyar').scrollIntoView({ block: telefon() ? 'nearest' : 'center', behavior: 'smooth' }); });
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
    this.bilgi = new Panel(this.panel, { ac: $('bilgiAc'), kapat: $('bilgiKapat'), onDegis: () => h.onPanel && h.onPanel() });

    // Sınav
    $('sinavAc').addEventListener('click', () => h.onQuiz());
    $('dizineDon').addEventListener('click', () => h.onDizin());

    // Kaynaklar penceresi
    const dlg = $('kaynaklar');
    $('kaynaklarAc').addEventListener('click', () => dlg.showModal());
    $('kaynaklarKapat').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

    document.addEventListener('keydown', (e) => {
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') {
        if (this.bilgi.acik) this.bilgi.degis(false);
        else if (this.araAcik) this.araKapat();
        else h.onSelect(null);
      }
      if (e.key === '/' && document.activeElement !== this.input && !this.body.classList.contains('is-sinav') && !this.body.classList.contains('is-film')) { e.preventDefault(); this.araAc(); }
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

  // Çarktaki seçili adın bittiği yer (telefonda ve sınavda çark yok)
  carkAdi() {
    const b = !telefon() && !this.body.classList.contains('is-sinav') && document.querySelector('#parcalar button[aria-current="true"]');
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return r.width ? { x: r.right, y: r.top + r.height / 2 } : null;
  }

  // Her karede: p modeldeki noktanın ekrandaki yeri. Çark varsa çizgi seçili adın yanından başlar;
  // yoksa ad etikette yazar ve sahnenin ortasından dışa doğru açılır.
  placeLabel(p, center, bounds = { left: 12, right: window.innerWidth - 12 }) {
    const el = $('etiket');
    if (!this.labelInfo || !p || (this.body.classList.contains('is-busy'))) { el.hidden = true; return; }
    const box = $('etiketKutu');
    if (el.hidden) { el.hidden = false; el.classList.remove('acil'); void el.offsetWidth; el.classList.add('acil'); }
    const ad = this.carkAdi();
    el.classList.toggle('carktan', !!ad);
    if (ad) {
      const x = Math.min(ad.x + 10, p.x), k = Math.min(p.x, Math.max(x + 14, bounds.left));
      $('etiketCizgi').setAttribute('points', `${x},${ad.y} ${k},${ad.y} ${p.x},${p.y}`);
      $('etiketNokta').style.transform = `translate(${p.x}px, ${p.y}px)`;
      return;
    }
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

  // --- Arama kutusu ---
  get araAcik() { return this.body.classList.contains('ara-acik'); }
  araAc({ metin, odak = true } = {}) {
    this.bilgi.degis(false); // öneriler panelin altında kalmasın
    this.body.classList.add('ara-acik');
    if (metin !== undefined) this.input.value = metin;
    if (odak) this.input.focus({ preventScroll: true });
  }
  araKapat() {
    this.showSuggestions([]); this.clearMessage();
    this.input.value = '';
    if (this.form.contains(document.activeElement)) document.activeElement.blur();
    this.body.classList.remove('ara-acik');
  }

  // Hangi ekran: 'dizin' ya da 'ic' (modelin içi)
  ekran(ad) { this.body.classList.toggle('is-dizin', ad === 'dizin'); }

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
    if (!on) $('yukleme').textContent = '';
  }

  progress(k) { $('yukleme').textContent = k < 1 ? `Yükleniyor, %${Math.round(k * 100)}` : ''; }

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
    // Alt başlıklı sistemde (Üreme: Erkek, Kadın) başlık sistemindir, altındaki adlar organları açar
    const ust = view.ust, altlar = $('organAltlar');
    this.baslik($('organAd'), (ust || head).ad);
    altlar.hidden = !ust;
    altlar.replaceChildren(...(ust ? ust.altlar : []).map((a, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = a.ad; b.setAttribute('aria-pressed', String(k === view.alt));
      b.addEventListener('click', () => this.h.onAlt(k));
      return b;
    }));
    $('organLatin').textContent = head.latince;
    $('organOzet').textContent = head.ozet;

    // Ölçü: yalnızca organ görünümünde
    const olcu = $('organOlcu');
    olcu.hidden = isSys || !view.organ.boyut;
    if (!olcu.hidden) olcu.textContent = boyutYaz((view.organ.gorunen || view.organ).boyut);

    const items = isSys ? view.organs : view.organ.parcalar;
    this.birim = isSys ? 'organ' : view.struct ? 'yapı' : 'parça';
    $('listeAd').textContent = `${items.length} ${this.birim}`;
    clearTimeout(this.gizleSaat);
    this.panel.hidden = false; $('bilgiAc').hidden = false;
    const c = (this.tuval ||= document.createElement('canvas').getContext('2d'));
    c.font = "400 100px 'Host Grotesk', 'Segoe UI', Arial";
    this.parca = null;
    this.cark.kur(items.map((it) => {
      const key = isSys ? it.id : it.key;
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.key = key;
      const t = document.createElement('span'); t.className = 'ad'; t.textContent = it.ad; b.append(t);
      if (it.latince) { const l = document.createElement('i'); l.lang = 'la'; l.textContent = it.latince; b.append(l); }
      // Sütundan uzun ad (9 birimden geniş) küçülür
      li.style.setProperty('--k', Math.min(1, 9 / ((c.measureText(it.ad).width - it.ad.length * 3) / 100)).toFixed(3));
      b.addEventListener('click', () => this.h.onSelect(b.getAttribute('aria-current') === 'true' ? null : key));
      b.addEventListener('mouseenter', () => this.h.onHoverKey && this.h.onHoverKey(key));
      b.addEventListener('mouseleave', () => this.h.onHoverKey && this.h.onHoverKey(null));
      li.append(b);
      return li;
    }));
    document.querySelector('.cark-alt').style.visibility = items.length > 1 ? '' : 'hidden';

    // Organın içinde olduğu sistemler ve komşuları: cümle içinde bağlantı
    const baglar = (el, on, adlar) => {
      el.hidden = !adlar.length;
      el.replaceChildren(on, ...adlar.flatMap((ad, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'bag'; b.textContent = ad;
        b.addEventListener('click', () => this.submit(ad.toLocaleLowerCase('tr')));
        return i ? [' ', b] : [b];
      }));
    };
    baglar($('sistem'), 'Sistemi: ', isSys || view.struct || ust ? [] : systems.filter((x) => !x.katman && x.organlar.length > 1 && x.organlar.includes(view.organ.id)).map((x) => x.ad));
    baglar($('komsu'), view.struct ? 'Bulunduğu model: ' : 'Komşuları: ', isSys ? [] : (view.organ.komsular || []).map((id) => byId.get(id)).filter(Boolean).map((o) => o.ad));

    const src = isSys ? [...new Set(view.organs.flatMap((o) => o.kaynaklar))] : head.kaynaklar;
    // Kadın organları ayrı bir veri setinden gelir
    const kadin = src.length > 0 && src.every((s) => s === 'Human Reference Atlas');
    $('organKaynak').textContent = `Model: ${src.join(' ve ')}. Ölçüler yetişkin bir ${kadin ? 'kadın' : 'erkek'} referans bedeninden alındı, kişiden kişiye değişir.`;

    this.showSelection([], null);
    this.bilgi.degis(false, true);
    $('yan').scrollTop = 0;
    requestAnimationFrame(() => this.body.classList.add('is-viewing'));
  }

  hideView() {
    this.body.classList.remove('is-viewing');
    // Yan sütunlar çekilsin diye biraz sonra kalkar
    clearTimeout(this.gizleSaat);
    this.gizleSaat = setTimeout(() => { this.panel.hidden = true; }, 320);
    $('bilgiAc').hidden = true;
    this.bilgi.degis(false, true);
    this.current = null;
  }

  // keys: vurgulanan anahtarlar; info: ayrıntısı gösterilecek öğe { ad, latince, aciklama, renk, boyut, yaklasik, ac, acYazi }
  showSelection(keys, info, label) {
    const dugmeler = [...document.querySelectorAll('#parcalar button')];
    for (const b of dugmeler) b.setAttribute('aria-current', String(keys.includes(b.dataset.key)));
    const acik = !!(info || label), i = dugmeler.findIndex((b) => keys.includes(b.dataset.key));
    this.parca = keys[0] || null;
    $('parcaSira').textContent = keys.length === 1 && i >= 0 ? `${i + 1} / ${dugmeler.length}` : `${dugmeler.length} ${this.birim}`;
    if (i >= 0 && (i !== this.cark.n || !this.cark.elle)) this.cark.git(i); else this.cark.boyat();
    $('detay').hidden = !acik; $('genelMetin').hidden = acik;
    if (!acik) { this.current = null; return; }
    this.current = { keys, ac: info && info.ac };
    // Tek parçanın adı çarkta yazar; burada yalnız ekran okuyucuya ve telefonda görünür
    $('detayAd').textContent = info ? info.ad : label;
    $('detayAd').classList.toggle('gizli', !!info && !telefon());
    $('detayLatin').textContent = (info && info.latince) || '';
    $('detayAciklama').textContent = info ? info.aciklama : `${keys.length} parça seçildi. Birine dokunursan ayrıntısı açılır.`;
    $('detayNot').hidden = !(info && info.yaklasik);
    $('detayOlcu').hidden = !(info && info.boyut);
    if (info && info.boyut) $('detayOlcu').textContent = boyutYaz(info.boyut);
    $('detayAc').hidden = !(info && info.ac);
    if (info && info.ac) $('detayAcYazi').textContent = info.acYazi || 'Organı aç';
    $('yan').scrollTop = this.panel.scrollTop = 0;
    // Kısa telefonda ayrıntı araçların altında, görünmeyen yerde kalmasın
    if (this.bilgi.acik && $('detay').offsetTop > this.panel.clientHeight * 0.65) this.panel.scrollTop = $('detay').offsetTop - 4;
  }

  parcaDugmesi(i) { return document.querySelectorAll('#parcalar button')[i]; }
  parcaSec(i) { const b = this.parcaDugmesi(i); if (b && b.getAttribute('aria-current') !== 'true') this.h.onSelect(b.dataset.key); }

  // Oklar: seçim yoksa ilk parçadan başlar, sonda başa döner
  parcaAdim(d) {
    const n = document.querySelectorAll('#parcalar button').length;
    const i = this.parca ? (this.cark.n + d + n) % n : this.cark.n;
    this.cark.elle = false;
    this.parcaSec(i);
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
