// Araştırılmış çalışma anlatımlarını (kaynak.json) sitenin okuduğu data/anlatimlar.json dosyasına çevirir
// ve modelin içinde çizilecek yolları ekler. Kullanım: node tools/anlatim.mjs <kaynak.json>
import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const MAVI = '#8ea6ff', KIRMIZI = '#ff4b3a', SARI = '#ffd166', HAVA = '#cfeaff', BESIN = '#f0c58a';
const akis = (organ, renk, ...n) => n.map((akis) => ({ organ, renk, akis }));
const kalp = (renk, ...yollar) => yollar.map((noktalar) => ({ organ: 'kalp', renk, noktalar }));
// anlatım -> adım sırası -> yollar. noktalar kalp modelinin kendi koordinatında
const YOL = {
  kalp: {
    0: kalp(MAVI, [[-.39, 1.04, .02], [-.39, .8, .02], [-.39, .5, .08], [-.38, .16, .14]], [[-.39, -.92, .02], [-.39, -.6, .02], [-.39, -.25, .06], [-.38, .1, .13]]),
    1: kalp(SARI, [[-.33, .62, .12], [-.28, .42, .12], [-.14, .22, .1], [.02, .08, .12], [.2, -.12, .2], [.42, -.34, .32]]).map((y) => ({ ...y, gecici: true })),
    2: kalp(MAVI, [[-.38, .16, .14], [-.36, .03, .2], [-.2, -.06, .28], [0, -.16, .36], [.14, -.2, .42]]),
    3: kalp(MAVI, [[.14, -.2, .42], [.16, 0, .46], [.1, .24, .42], [.05, .44, .32], [.05, .62, .3], [.1, .78, .16], [.32, .9, .0], [.58, .94, -.08]]),
    4: kalp(KIRMIZI, [[.78, .5, -.25], [.5, .42, -.25], [.25, .34, -.2], [.08, .28, -.1]], [[-.72, .42, -.3], [-.4, .36, -.3], [-.15, .3, -.2], [.08, .28, -.1]]),
    5: kalp(KIRMIZI, [[.08, .28, -.1], [.14, .14, -.04], [.22, 0, .03], [.34, -.16, .1], [.4, -.28, .16]]),
    6: kalp(KIRMIZI, [[.4, -.28, .16], [.3, -.06, .14], [.12, .14, .1], [-.03, .32, .06], [-.1, .5, .08], [-.12, .7, .06], [-.1, .9, -.02], [-.04, 1.02, -.2], [.02, .98, -.42], [.04, .7, -.56]]),
  },
  bobrek: { 0: akis('bobrek', KIRMIZI, 2, 3), 5: akis('bobrek', SARI, 0, 1) },
  bosaltim: { 0: akis('bobrek', KIRMIZI, 2, 3), 3: akis('bobrek', SARI, 0, 1), 5: akis('mesane', SARI, 0) },
  mide: { 0: akis('mide', BESIN, 0) },
  sindirim: { 1: akis('mide', BESIN, 0) },
  akciger: { 0: akis('akciger', HAVA, 0), 1: akis('akciger', HAVA, 1, 2) },
  solunum: { 3: akis('akciger', HAVA, 0, 1, 2) },
  dolasim: { 3: akis('damarlar', KIRMIZI, 0, 1, 2, 3, 4), 5: akis('damarlar', MAVI, 5, 6, 7, 8) },
};
// Kalp, önden açılmış kesitiyle anlatılır; kapaklar ve papiller kaslar kesilmeden kalır
const GORUNUM = {
  kalp: {
    kadraj: { yon: [-6, 4], tasma: 1.3 }, soldurma: false,
    kesit: { axis: 'z', value: 0.12, haric: ['mitral_kapak', 'trikuspit_kapak', 'aort_kapagi', 'pulmoner_kapak', 'papiller_kaslar'] },
  },
};
const out = src.anlatimlar.map((a) => ({
  id: a.id, tur: a.tur, baslik: a.baslik, ozet: a.ozet, ...GORUNUM[a.id],
  adimlar: a.adimlar.map((s, i) => ({ baslik: s.baslik, metin: s.metin, organ: s.organ, parcalar: s.parcalar, ...(YOL[a.id]?.[i] && { yollar: YOL[a.id][i] }) })),
  kaynaklar: a.kaynaklar.map(({ ad, url }) => ({ ad, url })),
}));
fs.writeFileSync(new URL('../docs/data/anlatimlar.json', import.meta.url), JSON.stringify({ anlatimlar: out }));
console.log(out.length, 'anlatım,', out.reduce((n, a) => n + a.adimlar.length, 0), 'adım');
