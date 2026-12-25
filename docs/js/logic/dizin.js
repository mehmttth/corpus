// Dizin: ana ekrandaki organ ve sistem listelerinin sırası ve kısa adları. DOM'u ve sahneyi bilmez.
import { konular } from './quiz.js';

// Organlar baştan ayağa, bütün bedene yayılanlar sonda
const ORGANLAR = ['beyin', 'kafatasi', 'hipofiz', 'goz', 'kulak', 'ickulak', 'burun', 'dil', 'tukuruk', 'girtlak', 'tiroid', 'timus', 'akciger', 'kalp', 'damarlar', 'meme',
  'diyafram', 'karaciger', 'mide', 'dalak', 'pankreas', 'bobrek', 'bagirsak', 'mesane', 'ureme', 'kadin', 'uyluk', 'omurilik', 'sinirler', 'kaslar', 'iskelet', 'lenfdugum'];
const SISTEMLER = ['katmanlar', 'iskelet_sistemi', 'kas_sistemi', 'sinir', 'duyu', 'dolasim', 'solunum', 'sindirim', 'bosaltim', 'endokrin', 'lenf', 'ureme_sistemi'];
// Büyük yazıyla tek satıra sığsın diye kısaltılanlar; tam adı modelin altında yazar
const KISA = {
  hipofiz: 'Hipofiz', ickulak: 'İç kulak', burun: 'Burun boşluğu', ureme: 'Erkek üreme', kadin: 'Kadın üreme', lenfdugum: 'Lenf düğümleri',
  katmanlar: 'Bütün vücut', duyu: 'Duyu', lenf: 'Lenf',
};
export const ILK = 'akciger';

// Sırada olmayan yeni bir kayıt listenin sonuna eklenir
const sirala = (list, sira) => [...list].sort((a, b) => (sira.indexOf(a.id) + 1 || 999) - (sira.indexOf(b.id) + 1 || 999));

export function organDizini(organs) {
  return sirala(organs, ORGANLAR).map((o) => ({ id: o.id, ad: KISA[o.id] || o.ad, tam: KISA[o.id] ? o.ad : '', latince: o.latince, organ: o }));
}
export function sistemDizini(systems) {
  return sirala(systems, SISTEMLER).map((s) => ({ id: s.id, ad: KISA[s.id] || s.ad.replace(/ sistemi?$/, ''), tam: '', latince: s.latince, sistem: s,
    // Alt başlıklar: { ad, organ, ara }. alt: açık olan
    ...(s.altlar ? { altlar: s.altlar, alt: 0 } : {}) }));
}

// Organın içinde olduğu ilk sistem. Bağlı olduğu sistem yazılmamış modellerde sınavdaki eşleme geçerli
export const sistemi = (organId, systems) => (konular(systems).find((k) => k.organlar.includes(organId)) || {}).id;
