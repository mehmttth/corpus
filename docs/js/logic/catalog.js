// Katalog: organ, sistem ve çalışma anlatımı verisini ve kaynak listesini data/ klasöründeki JSON dosyalarından yükler. Arayüzden bağımsızdır.
import { buildIndex, buildStructIndex, buildSuggestIndex } from './matcher.js';

// Veri güncellenince eski kopya kalmasın: tarayıcı her açılışta sunucuya sorsun
const getJson = (url) => fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-cache' })
  .then((r) => { if (!r.ok) throw new Error(`${url} ${r.status}`); return r.json(); });

// Model adresine dosya boyutu eklenir: model değişince tarayıcı eski kopyayı kullanmaz
const surumlu = (x) => ({ ...x, model: `${x.model}?v=${x.dosya}` });

export async function loadCatalog() {
  const [kat, src, atlas, anl, vucut] = await Promise.all([
    getJson('data/organs.json'),
    getJson('data/kaynaklar.json').catch(() => ({ kaynaklar: [] })),
    // Yapı atlası yüklenemezse organ ve sistem araması yine çalışır
    getJson('data/yapilar.json').catch(() => ({ gruplar: [], yapilar: [] })),
    // Anlatımlar yüklenemezse site onlarsız çalışır
    getJson('data/anlatimlar.json').catch(() => ({ anlatimlar: [] })),
    // Vücut haritası yüklenemezse dizin yine çalışır, yalnız vücuda dokunulamaz
    getJson('data/vucut.json').catch(() => null),
  ]);
  atlas.gruplar = atlas.gruplar.map(surumlu);
  const organs = kat.organlar.map(surumlu);
  const systems = kat.sistemler || [];
  const sindex = buildStructIndex(atlas);
  return {
    organs, systems, byId: new Map(organs.map((o) => [o.id, o])), index: buildIndex(organs, systems), credits: { ...src, anlatimlar: anl.anlatimlar },
    anlatim: new Map(anl.anlatimlar.map((a) => [a.id, a])),
    missing: kat.eksikler || [], vucut,
    atlas, groupById: new Map(atlas.gruplar.map((g) => [g.id, g])), sindex,
    sugIndex: buildSuggestIndex(organs, systems, sindex),
  };
}
