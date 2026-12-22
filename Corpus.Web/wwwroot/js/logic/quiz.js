// Sınav: soru sırası, cevap ve puan. DOM'u ve sahneyi bilmez.

// Soru çıkarılabilecek öğeler: adı ve Latincesi olan, dokunulabilen parçalar ya da organlar
export function quizItems(plan) {
  if (!plan || plan.peel) return [];
  const list = plan.mode === 'system'
    ? plan.organs.map((o) => ({ key: o.id, ad: o.ad, latince: o.latince }))
    // Saydam kabuğun altındaki parça dokunuşu aldığı için kabuklar sorulmaz
    : plan.organ.parcalar.filter((p) => !p.kabuk).map((p) => ({ key: p.key, ad: p.ad, latince: p.latince }));
  return list.filter((x) => x.ad && x.latince);
}

export const MIN_SORU = 3;

export function shuffle(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export class Quiz {
  // items: bütün öğeler (yanlış dokunulanın adını söylemek için); sorular: sorulacaklar
  constructor(items, { sorular = items, adet = 10, rnd = Math.random } = {}) {
    this.items = items;
    this.sorular = shuffle(sorular, rnd).slice(0, adet);
    this.i = 0;
    this.hak = 2; // her soruda iki deneme
    this.cevaplandi = false;
    this.dogrular = 0;
    this.yanlislar = [];
  }

  get soru() { return this.sorular[this.i] || null; }
  get bitti() { return this.i >= this.sorular.length; }

  // Aynı adı taşıyan sol ve sağ parçalar Latince soruda ayırt edilemez: ikisi de doğru sayılır
  ayni(x, dil) { return x.key === this.soru.key || (dil === 'la' && x.latince === this.soru.latince); }

  // Dönen: { durum: 'dogru' | 'tekrar' | 'yanlis', dokunulan }
  cevapla(key, dil) {
    if (this.bitti || this.cevaplandi) return null;
    const x = this.items.find((y) => y.key === key);
    if (!x) return null;
    if (this.ayni(x, dil)) {
      this.cevaplandi = true;
      if (this.hak === 2) this.dogrular++; else this.yanlislar.push(this.soru);
      return { durum: 'dogru', ilk: this.hak === 2, dokunulan: x };
    }
    this.hak--;
    if (this.hak > 0) return { durum: 'tekrar', dokunulan: x };
    this.goster();
    return { durum: 'yanlis', dokunulan: x };
  }

  // Bilmiyorum: soru yanlış sayılır, cevabı gösterilir
  goster() {
    if (this.bitti || this.cevaplandi) return;
    this.cevaplandi = true;
    this.yanlislar.push(this.soru);
  }

  sonraki() { this.i++; this.hak = 2; this.cevaplandi = false; }
}
