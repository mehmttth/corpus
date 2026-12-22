// Arayüz: yalnızca DOM. Sahneyi ya da eşleştirmeyi bilmez; olayları main.js'e iletir.

const $ = (id) => document.getElementById(id);
const fmt = (v) => v.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' cm';

export const ORNEKLER = ['akciğer', 'böbrek', 'kalp', 'pankreas', 'dolaşım sistemi', 'boşaltım sistemi', 'iskelet'];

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

    // Örnekler sunucuda çizilir (Views/Home/Index.cshtml); yoksa buradaki listeyle oluşturulur
    const chips = $('ipuclari');
    if (chips.children.length) for (const b of chips.children) b.addEventListener('click', () => this.submit(b.textContent.trim()));
    else this.renderChips(chips, ORNEKLER, (t) => this.submit(t));

    this.form.addEventListener('submit', (e) => { e.preventDefault(); this.submit(this.input.value); });
    this.input.addEventListener('input', () => {
      if (this.msg.dataset.tur === 'bilinmiyor') this.clearMessage();
      this.showSuggestions(h.onSuggest ? h.onSuggest(this.input.value) : []);
    });
    this.input.addEventListener('keydown', (e) => this.suggestKey(e));
    this.input.addEventListener('blur', () => setTimeout(() => this.showSuggestions([]), 120));
    this.input.addEventListener('focus', () => { if (this.input.value && h.onSuggest) this.showSuggestions(h.onSuggest(this.input.value)); });

    // Placeholder yavaşça örnekler arasında döner
    let pi = 0;
    this.phTimer = setInterval(() => {
      if (document.activeElement === this.input || this.input.value) return;
      pi = (pi + 1) % ORNEKLER.length;
      this.input.placeholder = ORNEKLER[pi];
    }, 2600);

    // Araçlar
    this.bind('dPatlat', (on) => h.onExplode(on));
    this.bind('dCanli', (on) => h.onLive(on));
    this.bind('dCevre', (on) => h.onContext(on));
    this.bind('dKesit', (on) => { $('kesitAyar').hidden = !on; this.sendSection(); this.yardimGoster(on); });
    $('dSifirla').addEventListener('click', () => { this.resetTools(); h.onReset(); });
    $('kesitDeger').addEventListener('input', () => this.sendSection());
    for (const b of document.querySelectorAll('[data-eksen]')) {
      b.addEventListener('click', () => {
        this.setAxis(b.dataset.eksen);
        $('kesitDeger').value = 0;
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
    $('panelTutamak').addEventListener('click', () => this.panel.classList.toggle('acik'));

    // Sınav
    $('sinavAc').addEventListener('click', () => h.onQuiz());
    $('panelSinav').addEventListener('click', () => h.onQuiz());

    // Kaynaklar penceresi
    const dlg = $('kaynaklar');
    $('kaynaklarAc').addEventListener('click', () => dlg.showModal());
    $('kaynaklarKapat').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !dlg.open) h.onSelect(null);
      if (e.key === '/' && document.activeElement !== this.input && !dlg.open) { e.preventDefault(); this.input.focus(); this.input.select(); }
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

  setSectionValue(v) { $('kesitDeger').value = v.toFixed(2); }

  // Kesit kodla açıldığında araç çubuğunu eşitle
  showSection(axis, value) {
    $('dKesit').setAttribute('aria-pressed', 'true');
    $('kesitAyar').hidden = false;
    this.setAxis(axis);
    this.setSectionValue(value);
    this.yardimGoster(true);
  }

  // --- Seçili parçanın etiketi ---
  setLabel(info) {
    this.labelInfo = info;
    $('etiket').hidden = true;
    if (!info) return;
    $('etiketAd').textContent = info.ad;
    $('etiketLatin').textContent = info.latince || '';
    $('etiketKutu').style.setProperty('--renk', info.renk || 'var(--vurgu)');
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
    if (on) this.setPeelValue(0);
  }

  setPeelValue(v) {
    $('katmanDeger').value = v;
    const max = parseFloat($('katmanDeger').max) || 2;
    $('katman').style.setProperty('--k', (v / max * 100).toFixed(2) + '%');
    const at = Math.round(v);
    for (const b of document.querySelectorAll('[data-katman]')) b.setAttribute('aria-current', String(+b.dataset.katman === at));
  }

  resetTools() {
    $('dPatlat').setAttribute('aria-pressed', 'false');
    $('dKesit').setAttribute('aria-pressed', 'false');
    $('kesitAyar').hidden = true;
    $('kesitDeger').value = 0;
  }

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

  renderChips(el, items, onPick) {
    el.replaceChildren(...items.map((t) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cip'; b.textContent = t;
      b.addEventListener('click', () => onPick(t));
      return b;
    }));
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
    this.msg.textContent = `Model yükleniyor %${Math.round(Math.min(1, k) * 100)}`;
  }

  forming(text) {
    this.msg.dataset.tur = 'yukleniyor';
    this.msg.textContent = text;
  }

  clearMessage() { this.msg.replaceChildren(); this.msg.dataset.tur = ''; }

  showUnknown(text, suggestions) {
    this.msg.dataset.tur = 'bilinmiyor';
    const p = document.createElement('p');
    p.textContent = text ? `“${text}” için bir modelim yok. Bunu henüz bilmiyorum. Şunlara bakabilirsin:` : 'Bunu henüz bilmiyorum. Şunlara bakabilirsin:';
    const row = document.createElement('div'); row.className = 'oneriler';
    this.renderChips(row, suggestions.map((o) => o.ad.toLocaleLowerCase('tr')), (t) => this.submit(t));
    this.msg.replaceChildren(p, row);
  }

  // Veri setinde olmayan bir yapı arandı: nedenini söyle, yakın seçenekleri öner
  showMissing(eksik, organs) {
    this.msg.dataset.tur = 'bilinmiyor';
    const p = document.createElement('p');
    p.textContent = `${eksik.ad} kullandığımız açık veri setinde yok, bu yüzden gösteremiyorum. Yakınındakilere bakabilirsin:`;
    const row = document.createElement('div'); row.className = 'oneriler';
    this.renderChips(row, organs.map((o) => o.ad.toLocaleLowerCase('tr')), (t) => this.submit(t));
    this.msg.replaceChildren(p, row);
  }

  // Sınav konusu seçimi. acik: ekranda soru çıkmayan bir görünüm var
  showQuizTopics(organs, acik, onPick) {
    this.msg.dataset.tur = 'bilinmiyor';
    const p = document.createElement('p');
    p.textContent = acik ? 'Bu görünümde sınav için yeterli parça yok. Şunlardan birini seç:' : 'Neyi çalışalım?';
    const row = document.createElement('div'); row.className = 'oneriler';
    row.append(...organs.map((o) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cip'; b.textContent = o.ad;
      b.addEventListener('click', () => onPick(o));
      return b;
    }));
    this.msg.replaceChildren(p, row);
  }

  showEmpty() {
    this.msg.dataset.tur = 'bilinmiyor';
    this.msg.textContent = 'Önce bir organ, kemik ya da sistem adı yaz.';
  }

  showError(retry) {
    this.msg.dataset.tur = 'hata';
    const p = document.createElement('p');
    p.textContent = 'Model yüklenemedi. Bağlantını kontrol edip yeniden dene.';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cip'; b.textContent = 'Tekrar dene';
    b.addEventListener('click', retry);
    this.msg.replaceChildren(p, b);
  }

  // Yazı kutusu sola (telefonda üste) çekilir; ortada model oluşur
  dock() {
    this.body.classList.remove('is-intro');
    this.body.classList.add('is-docked');
    $('girisUst').textContent = 'Başka bir organ, kemik, kas ya da sistem';
  }

  // --- Bilgi paneli ---
  // view: { mode:'organ', organ } | { mode:'system', system, organs }
  showView(view, byId) {
    this.view = view;
    const isSys = view.mode === 'system';
    const head = isSys ? view.system : view.organ;
    $('organAd').textContent = head.ad;
    $('organLatin').textContent = head.latince;
    $('organOzet').textContent = head.ozet;

    $('panelSinav').hidden = !view.sinav;

    // Ölçü: yalnızca organ görünümünde
    const olcu = $('organOlcu');
    olcu.hidden = isSys || !view.organ.boyut;
    if (!olcu.hidden) {
      const [en, boy, der] = view.organ.boyut;
      $('olcuEn').textContent = fmt(en); $('olcuBoy').textContent = fmt(boy); $('olcuDer').textContent = fmt(der);
    }

    const items = isSys
      ? view.organs.map((o) => ({ key: o.id, ad: o.ad, latince: o.latince, renk: o.parcalar[0].renk }))
      : view.organ.parcalar.map((p) => ({ key: p.key, ad: p.ad, latince: p.latince, renk: p.renk }));
    $('listeAd').textContent = isSys ? 'Organlar' : view.struct ? 'Yapılar' : 'Parçalar';
    $('parcaSayi').textContent = items.length;
    $('parcalar').replaceChildren(...items.map((it) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.key = it.key;
      const dot = document.createElement('span'); dot.className = 'nokta'; dot.style.background = it.renk;
      const t = document.createElement('span'); t.className = 'parca-ad'; t.textContent = it.ad;
      if (it.latince) { const l = document.createElement('i'); l.lang = 'la'; l.textContent = it.latince; t.append(l); }
      b.append(dot, t);
      b.addEventListener('click', () => this.h.onSelect(b.getAttribute('aria-current') === 'true' ? null : it.key));
      b.addEventListener('mouseenter', () => this.h.onHoverKey && this.h.onHoverKey(it.key));
      b.addEventListener('mouseleave', () => this.h.onHoverKey && this.h.onHoverKey(null));
      li.append(b);
      return li;
    }));

    // Komşu organlar
    const near = isSys ? [] : (view.organ.komsular || []).map((id) => byId.get(id)).filter(Boolean);
    $('komsu').hidden = !near.length;
    this.renderChips($('komsuCip'), near.map((o) => o.ad.toLocaleLowerCase('tr')), (t) => this.submit(t));

    const src = isSys ? [...new Set(view.organs.flatMap((o) => o.kaynaklar))] : head.kaynaklar;
    $('organKaynak').textContent = `Model: ${src.join(' ve ')}`;
    // Kadın organları ayrı bir veri setinden gelir
    const kadin = src.length > 0 && src.every((s) => s === 'Human Reference Atlas');
    $('olcuNotu').textContent = `Ölçüler modelin dayandığı yetişkin ${kadin ? 'kadın' : 'erkek'} referans bedeninden alındı; kişiden kişiye değişir.`;

    $('detay').hidden = true;
    this.current = null;
    this.panel.hidden = false;
    this.arac.hidden = false;
    $('dCevre').querySelector('span').textContent = 'Çevresi';
    $('yardim').hidden = false;
    this.panel.classList.remove('acik');
    this.panel.querySelector('.panel-ic').scrollTop = 0;
    requestAnimationFrame(() => this.body.classList.add('is-viewing'));
    this.yardimGoster(false);
  }

  // Alttaki kısa kullanım satırı; kesit açılınca kesite özel hâli gelir
  yardimGoster(kesit) {
    $('yardim').textContent = kesit
      ? 'Sürükle: döndür · Yuvarlak tutamağı ya da kaydırıcıyı çek: kesiti kaydır'
      : 'Sürükle: döndür · Kaydır ya da iki parmak: yakınlaş · Dokun: seç';
    clearTimeout(this.helpTimer);
    this.helpTimer = setTimeout(() => $('yardim').classList.add('sonuk'), 6000);
    $('yardim').classList.remove('sonuk');
  }

  hideView() {
    this.body.classList.remove('is-viewing');
    this.panel.hidden = true; this.arac.hidden = true;
    this.current = null;
  }

  // keys: vurgulanan anahtarlar; info: ayrıntısı gösterilecek öğe { ad, latince, aciklama, renk, boyut, yaklasik, ac, acYazi }
  showSelection(keys, info, label) {
    for (const b of document.querySelectorAll('#parcalar button')) b.setAttribute('aria-current', String(keys.includes(b.dataset.key)));
    const d = $('detay');
    if (!info && !label) { d.hidden = true; this.current = null; return; }
    d.hidden = false;
    this.current = { keys, ac: info && info.ac };
    if (info) {
      $('detayNokta').style.background = info.renk;
      $('detayAd').textContent = info.ad;
      $('detayLatin').textContent = info.latince || '';
      $('detayAciklama').textContent = info.aciklama;
      $('detayNot').hidden = !info.yaklasik;
      const o = $('detayOlcu');
      o.hidden = !info.boyut;
      if (info.boyut) o.textContent = `Boyut: ${info.boyut.map((v) => v.toLocaleString('tr-TR', { maximumFractionDigits: 1 })).join(' × ')} cm (en × boy × derinlik)`;
      $('detayAc').hidden = !info.ac;
      $('detayAcYazi').textContent = info.acYazi || 'Organı aç';
    } else {
      $('detayNokta').style.background = 'var(--vurgu)';
      $('detayAd').textContent = label;
      $('detayLatin').textContent = '';
      $('detayAciklama').textContent = `${keys.length} parça vurgulandı. Birine dokunarak ayrıntısını gör.`;
      $('detayNot').hidden = true;
      $('detayOlcu').hidden = true;
      $('detayAc').hidden = true;
    }
    if (window.matchMedia('(max-width: 760px)').matches) this.panel.classList.add('acik');
    const cur = document.querySelector('#parcalar button[aria-current="true"]');
    if (cur && info) cur.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    else d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  tooltip(text, x, y) {
    if (!text) { this.balon.hidden = true; return; }
    this.balon.textContent = text;
    this.balon.hidden = false;
    this.balon.style.transform = `translate(${x + 14}px, ${y + 14}px)`;
  }

  renderCredits(data, organs) {
    const names = Object.fromEntries(organs.map((o) => [o.id, o.ad]));
    $('kaynakListe').replaceChildren(...data.kaynaklar.map((k) => {
      const li = document.createElement('li');
      const h = document.createElement('h3');
      const a = document.createElement('a'); a.href = k.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = k.ad;
      h.append(a);
      const meta = document.createElement('p'); meta.className = 'kaynak-meta';
      const lic = document.createElement('a'); lic.href = k.lisansUrl; lic.target = '_blank'; lic.rel = 'noopener'; lic.textContent = k.lisans;
      meta.append(`${k.yazar} · `, lic);
      const use = document.createElement('p'); use.textContent = k.kullanim;
      li.append(h, meta, use);
      if (k.organlar.length) {
        const o = document.createElement('p'); o.className = 'kaynak-organ';
        o.textContent = 'Kullanıldığı yer: ' + k.organlar.map((id) => names[id] || id).join(', ');
        li.append(o);
      }
      return li;
    }));
    $('kaynakDegisiklik').textContent = data.degisiklikler || '';
  }
}
