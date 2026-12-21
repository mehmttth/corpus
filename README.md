# Corpus

Etkileşimli 3B anatomi atlası. Ortadaki kutuya bir organ ya da sistem adı yazılır. Kutu sola çekilir, istenen organ ortada taranarak oluşur, çevresindeki organlar yarı saydam gelir. Parçalara dokunulunca Türkçe adı, Latincesi, açıklaması ve boyutu çıkar; tek dokunuşla o parçanın kesiti alınır.

Web II (BİLP2135) final projesi. **Teknoloji:** ASP.NET Core MVC (.NET 10), Three.js r170.

## Neler yapılabiliyor

- **Organ (23):** `böbrek`, `pankreas`, `kalp`, `akciğer`, `mide`, `dalak`, `karaciğer`, `bağırsak`, `mesane`, `gırtlak`, `diyafram`, `aort`, `uyluk kemiği`, `kafatası`, `beyin`, `iskelet`, `göz`, `kulak`, `dil`, `kaslar`, `hipofiz`, `timus`, `üreme organları`. Organ, soluk komşularıyla gösterilir. **Çevresi** düğmesi komşuları açıp kapatır; komşu organlara paneldeki düğmelerden geçilir. Soluk görünen parçalar dokunuşa kapalıdır.
- **Yazarken öneri:** iki harften sonra organ, sistem ve yapı adları açılır bir listede çıkar; ok tuşları ve Enter'la seçilir. Halk adıyla bulunan yapıda eşleşen ad da yazılır (`pazı` → *Biceps brachii*).
- **Vücut katmanları:** `vücut` ya da `katmanlar` yazınca bütün beden açılır; alttaki kaydırıcıyla kaslar ve iskelet sırayla soyulur, organlara inilince kamera gövdeye yaklaşır.
- **Etiket:** seçilen parçaya modeldeki noktadan ince bir çizgiyle ad etiketi bağlanır; model dönerken etiket de izler.
- **Geçiş:** yeni bir şey istenince eski model söner ve uzaklaşır, yenisi bu arada yüklenir.
- **Sistem (12):** `solunum`, `dolaşım sistemi`, `sindirim sistemi`, `boşaltım sistemi`, `endokrin sistem`, `bağışıklık sistemi`, `duyu organları`, `kas sistemi`, `üreme sistemi`, `vücut katmanları`, `iskelet sistemi`, `sinir sistemi`. Yalnızca o sistemin organları kurulur; bir organa dokununca ayrıntısı ve **Organı aç** düğmesi çıkar. `iskelet sistemi` ve `sinir sistemi` tek organlı olduğu için doğrudan iskeleti ya da beyni açar.
- **Tek tek yapılar (1.669):** veri setindeki her kemik, kas, atardamar, toplardamar, sinir ve beyin bölgesi Türkçe adıyla, kaynaktaki İngilizce adıyla ya da halk arasındaki adıyla aranabilir: `deltoid`, `pazı kası`, `femoral arter`, `kürek kemiği`, `atlas omuru`, `talamus`, `azı dişi`. `sol`/`sağ` yazılırsa yalnızca o taraf gelir. Yapı parlak, aynı türden yakındaki yapılar soluk gösterilir; boyutu ve hangi organ modelinde de bulunduğu yazar.
- **Veri setinde olmayanlar:** `tiroid`, `omurilik`, `rahim`, `kulak zarı` gibi isteklerde bunun veri setinde olmadığı söylenir ve yakın organlar önerilir.
- **Latince:** organ, parça ve yapıların Latince adı Türkçesinin altında yazar (1.669 yapının 1.345'inde; yerleşik Latincesi olmayan damar segmentleri gibi bölümlerde boş kalır). Latince aranabilir de: `hepar`, `arteria femoralis`, `musculus deltoideus`, `os sacrum`, `arteria renalis sinistra`. `arteria`, `musculus`, `nervus`, `os` aramayı o türe daraltır.
- **Parça:** `safra kesesi`, `sağ böbrek`, `mitral kapak`, `yemek borusu`, `omurga` gibi isteklerde organ açılır ve parça seçili gelir.
- **Boyut:** her organ ve parça için en × boy × derinlik (cm), modelin dayandığı yetişkin erkek bedeninden ölçülür.
- **Kesit:** araç çubuğundan ya da seçili parçanın **Kesitini al** düğmesiyle; ön-arka, sağ-sol, üst-alt. Kesit açıkken sürüklemek modeli döndürür; kesit, yuvarlak tutamakla ya da kaydırıcıyla ilerletilir.
- **Canlı:** akciğer nefes alır, diyafram iner kalkar, kalp atar; böbrekte idrar üreterlerden iner ve kan böbrek atardamarlarından akar, aortta ve ana toplardamarlarda kan akışı görünür.
- **Patlat:** organ görünümünde parçalar, sistem görünümünde organlar birbirinden ayrılır.
- Yazım hatası, eş anlamlı ve Latince tolere edilir: `akcigr`, `pankreaz`, `lung`, `yürek`, `idrar kesesi`.
- Bilinmeyen istekte ("ejderha kalbi") en yakın üç öneri gösterilir; model yüklenemezse "Tekrar dene" çıkar.
- Adres paylaşılabilir: `/#pankreas`, `/#boşaltım sistemi`.
- Telefonda yazı kutusu üstte, bilgi paneli alttan açılan bir sayfa olur.
- Yapay zekâ API'si yok; veri sunucudaki API'den gelir, eşleştirme tarayıcıda çalışır.

## Deneme adımları

1. Sayfayı aç, kutuya `böbrek` yaz, Enter'a bas. İskelet belirir, böbrekler yerinde parlar, kamera yaklaşır.
2. Paneldeki **Sağ böbrek**'e dokun: boyutu (yaklaşık 5,7 × 10,4 × 4,7 cm) ve açıklaması çıkar. **Kesitini al**'a bas.
3. Kutuya `boşaltım sistemi` yaz: yalnızca böbrekler ve idrar kesesi kurulur. **İdrar kesesi**ne dokunup **Organı aç**'a bas.
4. Hata durumu için `ejderha kalbi` yaz.

## .NET SDK ile çalıştırma

Gereken: .NET 10 SDK. Veritabanı yok; katalog `Corpus.Web/Data/organs.json` dosyasından okunur.

```bash
cd Corpus.Web
dotnet run --launch-profile http
```

Site: http://localhost:5180

Railway gibi bir platformda Dockerfile gerekmez: platform .NET projesini kendisi derler, uygulama verilen `PORT` değişkenini dinler.

## API

| Uç | Ne döner |
|---|---|
| `GET /api/katalog` | tüm organlar (parçalar, vücuttaki yer, boyut, komşular, akış yolları) ve sistemler; sayfa açılırken bir kez çekilir |
| `GET /api/organlar` | organ listesi (kısa) |
| `GET /api/organlar/{id}` | tek organ, örn. `/api/organlar/pankreas`; yoksa `404` ve Türkçe hata |
| `GET /api/sistemler` | sistem listesi |
| `GET /api/sistemler/{id}` | sistem ve organları, örn. `/api/sistemler/bosaltim` |
| `GET /api/yapilar` | Yapı atlası: 1.669 yapı ve grup modelleri |
| `GET /api/yapilar/{id}` | Tek yapı |
| `GET /api/kaynaklar` | model kaynakları ve lisansları |
| `GET /health` | sağlık kontrolü |

## Proje yapısı

```
Corpus.Web/
  Controllers/
    HomeController.cs         tek sayfa (Index) ve hata sayfası
    AnatomiApiController.cs   /api uçları
  Services/AnatomiKatalogu.cs Data/organs.json'u açılışta okur, denetler, bellekte tutar
  Models/Anatomi.cs           Organ, Parca, Sistem, Yer, Akis kayıtları
  Infrastructure/             güvenlik başlıkları (CSP, nonce)
  Data/                       organs.json (katalog), kaynaklar.json (lisanslar)
  Views/                      Razor: _Layout, Home/Index, Shared/Error
  wwwroot/
    css/style.css             görünüm
    js/main.js                istek -> görünüm planı -> sahne + panel
    js/logic/                 eşleştirme (organ, parça, sistem) ve katalog yükleme; arayüzden bağımsız
    js/scene/                 Three.js sahnesi (viewer.js) ve akış parçacıkları (flows.js)
    js/ui/ui.js               yalnızca DOM: giriş satırı, panel, araç çubuğu
    models/*.glb              organ modelleri
    vendor/three/             Three.js r170 (MIT), yerel kopya
tools/                        modelleri BodyParts3D'den yeniden üreten Node betikleri (siteye girmez)
```

Sorumluluklar ayrıdır: sunucu veriyi ve sayfayı sunar; tarayıcıda `js/logic` isteği çözer, `js/scene` 3B sahneyi çizer, `js/ui` yalnızca DOM'a dokunur ve hepsi `main.js`'te birleşir.

## Vücut koordinatı nasıl çalışıyor

Her model kendi merkezine göre ortalanıp yaklaşık 2,2 birime ölçeklenmiş olarak saklanır. `organs.json`'daki `yer.merkez` (metre) ve `yer.olcek` bu dönüşümü geri almaya yeter: sahnede her organ `merkez` noktasına `1 / olcek` ölçeğiyle konur, böylece hepsi aynı bedende doğru yere oturur. Kamera sabit kalır; yaklaşma, tüm dünyanın ölçeği ve merkezi canlandırılarak yapılır. Tarama efekti, malzemelere eklenen küçük bir shader parçasıdır: belli bir yüksekliğin altındaki pikseller çizilmez, sınırda mercan renkli bir çizgi parlar.

## Modelleri yeniden üretmek

```bash
cd tools
npm install
npm pack @dagno/anatomy-model@0.1.2   # BodyParts3D 4.0, ~34 MB; sonra arşivi aç
node build_body.mjs <açılan_paket>/package/model
```

Çıktı `Corpus.Web/wwwroot/models/*.glb` ve `Corpus.Web/Data/organs.json`'a yazılır. `spec_body.mjs` yeni organları, iskelet bölgelerini, akış yollarını ve sistemleri tanımlar. İlk beş organ (`build.mjs`, `spec.mjs`) ayrı üretilir; `build_body.mjs` onların vücuttaki yerini bir referans parçadan hesaplar ve az üçgenli parçalarını inceltir.

`tr.mjs` yapıların Türkçe, `la.mjs` Latince adını üretir. `yuzey.mjs` yüzeyleri düzeltir: köşeli görünen az üçgenli parçalar eğriye oturan yeni üçgenlerle inceltilir, çok sık olanlar sadeleştirilir.

## Kaynaklar ve lisanslar

Modellerin hiçbiri yapay zekâyla üretilmedi.

- **BodyParts3D**, © The Database Center for Life Science (DBCLS), CC BY 4.0. https://dbarchive.biosciencedbc.jp/en/bodyparts3d/
  - Kalp, kafatası, beyin, akciğerin bronşları ve damarları: `@dagno/anatomy-model` npm paketindeki BodyParts3D 4.0 kopyası.
  - İskelet, böbrekler, idrar kesesi, mide, pankreas, dalak, bağırsaklar, karaciğerin damar ve safra ağacı, büyük damarlar, gırtlak, diyafram: aynı paket.
  - Uyluk kemiği ve diz kapağı: `@somakine/bodyparts3d-musculoskeletal` npm paketi.
- **Z-Anatomy**, Gauthier Kervyn ve Marcin Zielinski (BodyParts3D tabanlı), CC BY-SA 4.0. https://www.z-anatomy.com/
  - Akciğerin beş lob yüzeyi: `@authorod/svitylo-3d-anatomy-data` 1.2.0 paketi.
  - Bu yüzden `models/akciger.glb` CC BY-SA 4.0 ile paylaşılır.
- **Three.js** r170, MIT lisansı.

Yapılan değişiklikler: parçalar birleştirildi ve gruplandı, az üçgenli yüzeyler yumuşatılıp inceltildi, her organ ortalanıp ölçeklendi, Türkçe adlar ve açıklamalar eklendi. Uyluk kemiğinin bölgeleri (baş, boyun, trokanterler, cisim, kondiller) geometriden hesaplandı; sınırları yaklaşıktır.

Diğer kod bu projeye aittir.

## Sırada ne var

- Küçük bir sınav modu: "sol böbreği göster".
