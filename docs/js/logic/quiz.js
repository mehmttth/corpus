// Sınav: konu, soru havuzu, soru seçimi, şıklar, cevap ve puan. DOM'u ve sahneyi bilmez.
import { normalize } from './matcher.js';
import { yaziliCevap } from './yazili.js';

// Aramada hiçbir sisteme bağlı olmayan modeller sınavda bu sistemlerle birlikte sorulur
const EK = { iskelet_sistemi: ['uyluk', 'kafatasi'], ureme_sistemi: ['kadin', 'meme'] };

// kolay: parça parlar, dört şık. orta: adı yazar, modelde bulunur. zor: parça parlar, adı yazılır (süreli)
export const ZORLUK = {
  kolay: { ad: 'Kolay', hak: 2, aciklama: 'Parça parlar, dört şıktan adını seçersin. İki hak, süre yok.' },
  orta: { ad: 'Orta', hak: 2, aciklama: 'Adı yazar, modelde bulup dokunursun. İki hak, süre yok.' },
  zor: { ad: 'Zor', hak: 1, sure: 20, aciklama: 'Parça parlar, adını kendin yazarsın. Tek hak, 20 saniye.' },
};
export const DIL = { tr: 'Türkçe', la: 'Latince', karisik: 'Karışık' };

export function shuffle(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Konu listesi: katman görünümü dışındaki sistemler
export function konular(systems) {
  return systems.filter((s) => !s.katman).map((s) => ({ id: s.id, ad: s.ad.replace(/ sistemi?$/, ''), organlar: [...s.organlar, ...(EK[s.id] || [])] }));
}

// secim: sistem kimlikleri ya da 'organ:kalp'. Boşsa karışık, yani bütün organlar
export function secilenOrganlar(secim, organs, systems) {
  if (!secim.length) return organs;
  const ids = new Set(secim.flatMap((x) => (x.startsWith('organ:') ? [x.slice(6)] : (konular(systems).find((k) => k.id === x) || { organlar: [] }).organlar)));
  return organs.filter((o) => ids.has(o.id));
}

// Sorulabilecek parçalar. Aynı adlı parça (soluk borusu hem akciğerde hem tiroidde) bir kez alınır.
// Dış kabuğa dokunulamadığı için modelde bulma sorusunda kabuk sorulmaz
export function havuz(organs, zorluk) {
  const gor = new Set(), list = [];
  for (const o of organs) for (const p of o.parcalar) {
    if (!p.ad || !p.latince || (zorluk === 'orta' && p.kabuk) || gor.has(normalize(p.ad))) continue;
    gor.add(normalize(p.ad));
    list.push({ organ: o.id, key: p.key, ad: p.ad, latince: p.latince });
  }
  return list;
}

// Model her soruda değişmesin: her organdan art arda 2-3 soru. Sayı yetmezse aynı organların kalanı eklenir.
// ilk: ekranda açık olan organ sorulacaksa onunla başlanır
export function soruSec(list, adet, { ilk = null, rnd = Math.random } = {}) {
  const grup = new Map();
  for (const x of shuffle(list, rnd)) { if (!grup.has(x.organ)) grup.set(x.organ, []); grup.get(x.organ).push(x); }
  const sira = shuffle([...grup.keys()], rnd).sort((a, b) => (b === ilk) - (a === ilk)), pay = new Map();
  let kalan = Math.min(adet, list.length);
  while (kalan > 0) for (const o of sira) {
    const n = Math.min(kalan, grup.get(o).length - (pay.get(o) || 0), rnd() < 0.5 ? 2 : 3);
    pay.set(o, (pay.get(o) || 0) + n); kalan -= n;
  }
  return sira.flatMap((o) => grup.get(o).slice(0, pay.get(o)));
}

export const soruAdi = (s) => (s.dil === 'la' ? s.latince : s.ad);

// Doğru ad ve üç yanlış: önce aynı organdan, yetmezse komşularından, sonra ötekilerden
export function siklar(soru, byId, rnd = Math.random) {
  const o = byId.get(soru.organ), ad = (p) => soruAdi({ ...p, dil: soru.dil });
  const sozcuk = new Set(normalize(soru.ad).split(' ').filter((w) => w.length > 3));
  const secilen = [soruAdi(soru)], gor = new Set(secilen.map(normalize));
  const havuzlar = [o.parcalar, (o.komsular || []).flatMap((id) => byId.get(id)?.parcalar || []), [...byId.values()].flatMap((x) => x.parcalar)];
  havuzlar.forEach((h, i) => {
    for (const p of shuffle(h, rnd)) {
      if (secilen.length === 4) return;
      if (!p.latince || gor.has(normalize(ad(p)))) continue;
      // Başka organın parçası aynı şeyin öteki adı olmasın (aort / çıkan aort)
      if (i && normalize(p.ad).split(' ').some((w) => sozcuk.has(w))) continue;
      gor.add(normalize(ad(p))); secilen.push(ad(p));
    }
  });
  return shuffle(secilen, rnd);
}

export class Quiz {
  // sorular: { organ, key, ad, latince }; dil: tr | la | karisik
  constructor(sorular, { zorluk = 'orta', dil = 'tr', byId, rnd = Math.random }) {
    this.zorluk = zorluk; this.dil = dil; this.byId = byId;
    this.sorular = sorular.map((x) => {
      const s = { organ: x.organ, key: x.key, ad: x.ad, latince: x.latince, dil: dil === 'karisik' ? (rnd() < 0.5 ? 'tr' : 'la') : dil };
      if (zorluk === 'kolay') s.siklar = siklar(s, byId, rnd);
      return s;
    });
    this.dogrular = 0;
    this.yanlislar = [];
    this.i = -1;
    this.sonraki();
  }

  get soru() { return this.sorular[this.i] || null; }
  get bitti() { return this.i >= this.sorular.length; }
  get sure() { return ZORLUK[this.zorluk].sure || 0; }

  // girdi: orta'da dokunulan parçanın anahtarı, kolay'da seçilen şık, zor'da yazılan metin.
  // Dönen durum: dogru | tekrar | yanlis; yazılan cevapta hak yemeyen uyarılar: bos | yon | dil
  cevapla(girdi) {
    if (this.bitti || this.cevaplandi) return null;
    const s = this.soru, o = this.byId.get(s.organ);
    let dogru, verilen = girdi;
    if (this.zorluk === 'zor') {
      const r = yaziliCevap(girdi, s, o, this.byId);
      if (r !== 'dogru' && r !== 'yanlis') return { durum: r };
      dogru = r === 'dogru';
    } else if (this.zorluk === 'kolay') {
      if (this.elenen.has(girdi)) return null;
      dogru = girdi === soruAdi(s);
    } else {
      const p = o.parcalar.find((x) => x.key === girdi);
      if (!p) return null;
      // Aynı Latince adı taşıyan sol ve sağ parçalar Latince soruda ayırt edilemez: ikisi de doğru sayılır
      dogru = girdi === s.key || (s.dil === 'la' && p.latince === s.latince);
      verilen = soruAdi({ ...p, dil: s.dil });
    }
    if (dogru) {
      this.cevaplandi = true;
      const ilk = this.hak === ZORLUK[this.zorluk].hak;
      if (ilk) this.dogrular++; else this.yanlislar.push(s);
      return { durum: 'dogru', ilk, verilen };
    }
    this.elenen.add(girdi);
    if (--this.hak > 0) return { durum: 'tekrar', verilen };
    this.goster();
    return { durum: 'yanlis', verilen };
  }

  // Bilmiyorum ya da süre bitti: soru yanlış sayılır, cevabı gösterilir
  goster() {
    if (this.bitti || this.cevaplandi) return;
    this.cevaplandi = true;
    this.yanlislar.push(this.soru);
  }

  sonraki() { this.i++; this.hak = ZORLUK[this.zorluk].hak; this.cevaplandi = false; this.elenen = new Set(); }
}
