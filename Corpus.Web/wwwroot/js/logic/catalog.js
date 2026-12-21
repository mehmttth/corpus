// Katalog: organ ve sistem verisini ve kaynak listesini sunucudaki API'den yükler. Arayüzden bağımsızdır.
import { buildIndex, buildStructIndex, buildSuggestIndex } from './matcher.js';

// Veri güncellenince eski kopya kalmasın: tarayıcı her açılışta sunucuya sorsun
const getJson = (url) => fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-cache' })
  .then((r) => { if (!r.ok) throw new Error(`${url} ${r.status}`); return r.json(); });

export async function loadCatalog() {
  const [kat, src, atlas] = await Promise.all([
    getJson('/api/katalog'),
    getJson('/api/kaynaklar').catch(() => ({ kaynaklar: [] })),
    // Yapı atlası yüklenemezse organ ve sistem araması yine çalışır
    getJson('/api/yapilar').catch(() => ({ gruplar: [], yapilar: [] })),
  ]);
  const organs = kat.organlar;
  const systems = kat.sistemler || [];
  const sindex = buildStructIndex(atlas);
  return {
    organs, systems, byId: new Map(organs.map((o) => [o.id, o])), index: buildIndex(organs, systems), credits: src,
    missing: kat.eksikler || [],
    atlas, groupById: new Map(atlas.gruplar.map((g) => [g.id, g])), sindex,
    sugIndex: buildSuggestIndex(organs, systems, sindex),
  };
}
