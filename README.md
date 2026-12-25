# Corpus

**Canlı site:** https://mehmttth.github.io/corpus/

Etkileşimli 3B anatomi atlası. Ana ekranda baştan ayağa sıralı bir **dizin** var: 32 organ ve 12 sistem. Adlar kaydırıldıkça ortadakinin modeli ve vücuttaki yeri görünür. **İçine gir** ile parçalar açılır; her parçanın Türkçe adı, Latincesi, açıklaması ve boyutu yazar, tek dokunuşla kesiti alınır. **Nasıl çalışır** o organın ya da sistemin çalışmasını kısa bir film gibi adım adım anlatır; adımda geçen parça öne çıkar, kanın, havanın ya da idrarın yolu modelin içinde çizilir.

Web II (BİLP2135) final projesi. **Teknoloji:** HTML, CSS, JavaScript (ES modülleri) ve Three.js r170. Sunucu kodu, veritabanı ve derleme adımı yok.

## Neler yapılabiliyor

- **Dizin:** ana ekrandaki liste kaydırılarak, ok tuşlarıyla ya da adına dokunularak gezilir; **Sistemler** aynı listeyi sistemlere çevirir; **Üreme**'nin altındaki **Erkek** ve **Kadın** başlıkları ilgili organları açar. **Vücutta bul** bedeni büyütür, dokunulan organ seçilir. Tarayıcının geri tuşu ve **Dizine dön** ana ekrana getirir.
- **Organ (32):** `böbrek`, `pankreas`, `kalp`, `akciğer`, `mide`, `dalak`, `karaciğer`, `bağırsak`, `mesane`, `gırtlak`, `diyafram`, `aort`, `uyluk kemiği`, `kafatası`, `beyin`, `iskelet`, `göz`, `kulak`, `dil`, `kaslar`, `hipofiz`, `timus`, `üreme organları`, `tiroid`, `omurilik`, `sinirler`, `iç kulak`, `tükürük bezi`, `burun`, `lenf düğümü`, `rahim`, `meme`. Organ tek başına gelir; **Çevresi** satırı komşu organları soluk olarak ekler. Komşulara ve organın içinde olduğu sistemlere sağdaki bağlantılardan geçilir. Kadın üreme organları ve meme ayrı bir kadın bedeninden geldiği için komşusuz açılır. Soluk görünen parçalar dokunuşa kapalıdır.
- **Nasıl çalışır (22 anlatım, 136 adım):** 11 organın (kalp, akciğer, böbrek, mide, bağırsak, karaciğer, pankreas, beyin, göz, iç kulak, tiroid) ve 11 sistemin çalışması film gibi oynatılır: yanlar çekilir, model büyür, altta tek cümle ve ilerleme çizgisi kalır. Boşluk ya da ekrana dokunma duraklatır, sağ ve sol ok adım değiştirir. Her adımda cümle değişir, ilgili parçalar öne çıkar ve kamera onlara yaklaşır; adım başka bir organda geçiyorsa (görme kabuğu gibi) o organ da sahneye gelir. Metinler tıp ve ders kitabı kaynaklarından özetlendi, hepsinin bağlantısı **Kaynaklar** ekranında.
- **Yazarken öneri:** iki harften sonra organ, sistem ve yapı adları açılır bir listede çıkar; ok tuşları ve Enter'la seçilir. Halk adıyla bulunan yapıda eşleşen ad da yazılır (`pazı` → *Biceps brachii*).
- **Vücut katmanları:** `vücut` ya da `katmanlar` yazınca bütün beden açılır; alttaki kaydırıcıyla kaslar ve iskelet sırayla soyulur, organlara inilince kamera gövdeye yaklaşır.
- **Parça çarkı:** soldaki listede ortaya gelen parça seçilir, adından modeldeki yerine ince bir çizgi gider; model dönerken çizgi de izler. Telefonda ad, parçanın yanında yazar.
- **Geçiş:** yeni bir şey istenince eski model söner ve uzaklaşır, yenisi bu arada yüklenir. Model gelirken yapılan arama sıraya girer.
- **Sistem (12):** `solunum`, `dolaşım sistemi`, `sindirim sistemi`, `boşaltım sistemi`, `endokrin sistem`, `bağışıklık sistemi`, `duyu organları`, `kas sistemi`, `üreme sistemi`, `vücut katmanları`, `iskelet sistemi`, `sinir sistemi`. Yalnızca o sistemin organları kurulur; bir organa dokununca ayrıntısı ve organın kendi modelini açan düğme çıkar. `iskelet sistemi` tek organlı olduğu için doğrudan iskeleti açar.
- **Tek tek yapılar (2.205):** veri setindeki her kemik, kas, atardamar, toplardamar, sinir, lenf düğümü grubu ve beyin bölgesi Türkçe adıyla, kaynaktaki İngilizce adıyla ya da halk arasındaki adıyla aranabilir: `deltoid`, `pazı kası`, `femoral arter`, `kürek kemiği`, `atlas omuru`, `talamus`, `azı dişi`, `siyatik sinir`, `vagus`. `sol`/`sağ` yazılırsa yalnızca o taraf gelir. Yapı parlak, aynı türden yakındaki yapılar soluk gösterilir; boyutu ve hangi organ modelinde de bulunduğu yazar.
- **Veri setinde olmayanlar:** `vajina`, `sinüs`, `lenf damarı` gibi isteklerde bunun veri setinde olmadığı söylenir ve yakın organlar önerilir.
- **Latince:** organ, parça ve yapıların Latince adı Türkçesinin altında yazar (2.205 yapının 1.886'sında; yerleşik Latincesi olmayan damar segmentleri gibi bölümlerde boş kalır). Latince aranabilir de: `hepar`, `arteria femoralis`, `musculus deltoideus`, `os sacrum`, `arteria renalis sinistra`. `arteria`, `musculus`, `nervus`, `os` aramayı o türe daraltır.
- **Parça:** `safra kesesi`, `sağ böbrek`, `mitral kapak`, `yemek borusu`, `omurga` gibi isteklerde organ açılır ve parça seçili gelir.
- **Boyut:** her organ ve parça için en × boy × derinlik (cm), modelin dayandığı yetişkin bedenden ölçülür (kadın üreme organları ve meme kadın, ötekiler erkek).
- **Kesit:** sağdaki **Kesit** satırından ya da seçili parçanın **Kesitini al** düğmesiyle; ön-arka, sağ-sol, üst-alt. Kesit açıkken sürüklemek modeli döndürür; kesit, yuvarlak tutamakla ya da kaydırıcıyla ilerletilir.
- **Canlı:** akciğer nefes alır, diyafram iner kalkar, kalp atar; böbrekte idrar üreterlerden iner ve kan böbrek atardamarlarından akar, aortta ve ana toplardamarlarda kan akışı görünür.
- **Sınav modu:** üstteki **Sınav modu** düğmesi kurulum ekranını açar: konu (karışık ya da bir veya birkaç sistem; ekranda organ varsa o seçili gelir), soru sayısı, dil (Türkçe, Latince, karışık) ve zorluk. **Kolay**da parça parlar, dört şıktan adı seçilir. **Orta**da adı yazar, parça modelde bulunup dokunulur; ikisinde de iki hak vardır. **Zor**da parça parlar, adı 20 saniyede elle yazılır; küçük yazım hataları ve eş anlamlılar (`mesane` / `idrar kesesi`) kabul edilir, sağ ya da sol yazılmamışsa hak yemeden sorulur. Sonunda ilk denemede bilinenler sayılır, bilinemeyenler yeniden sorulabilir.
- **Patlat:** organ görünümünde parçalar, sistem görünümünde organlar birbirinden ayrılır.
- Yazım hatası, eş anlamlı ve Latince tolere edilir: `akcigr`, `pankreaz`, `lung`, `yürek`, `idrar kesesi`.
- Bilinmeyen istekte ("ejderha kalbi") en yakın üç öneri gösterilir; model yüklenemezse "Tekrar dene" çıkar.
- Adres paylaşılabilir: `#pankreas`, `#boşaltım sistemi`.
- Telefonda dizin modelin altında durur; bilgi, parçalar ve araçlar ayrı bir sayfada açılır.
- Yapay zekâ API'si yok; veri `data/` klasöründeki JSON dosyalarından okunur, eşleştirme tarayıcıda çalışır.

## Deneme adımları

1. Sayfayı aç, dizinde **Böbrekler**'e in ve **İçine gir**'e bas. **Nasıl çalışır**'a bas: kanın böbreğe girişinden idrarın çıkışına altı adım izlenir. **Filmi kapat** ile geri dön.
2. Listedeki **Sağ böbrek**'e dokun: boyutu ve açıklaması çıkar. **Kesitini al**'a bas.
3. **Dizine dön**, üstten **Sistemler**'i seç ve **Boşaltım**'a gir: yalnızca böbrekler ve idrar kesesi kurulur. **İdrar kesesi**ne dokunup **İdrar kesesi modelini aç**'a bas.
4. **Ara**'ya basıp `kalp` yaz, sonra **Sınav modu**'na bas: konu **Kalp** seçili gelir. Zorluğu **Kolay** yap, **Başla**'ya bas ve parlayan parçanın adını seç.
5. Hata durumu için **Ara**'ya `ejderha kalbi` yaz.

## Bilgisayarda çalıştırma

Site `docs/` klasöründeki dosyalardan oluşur. JavaScript modülleri dosyaya çift tıklayınca açılmaz, küçük bir yerel sunucu gerekir:

```bash
python -m http.server 5180 --directory docs
```

Site: http://localhost:5180

## Proje yapısı

```
docs/                         site (yayınlanan klasör)
  index.html                  tek sayfa
  404.html                    bulunamayan adresler
  css/style.css               görünüm
  data/                       organs.json (katalog), vucut.json (dizindeki bedenin dokunma haritası), yapilar.json (2.205 yapı), anlatimlar.json (nasıl çalışır), kaynaklar.json (lisanslar)
  js/main.js                  istek -> görünüm planı -> sahne + panel
  js/logic/                   eşleştirme (organ, parça, sistem), dizin sırası, sınav ve katalog yükleme; arayüzden bağımsız
  js/scene/                   Three.js sahnesi (viewer.js), gölge (golge.js), yüzey dokusu (doku.js), anlatım yolları (yol.js), akış parçacıkları (flows.js)
  js/ui/                      yalnızca DOM: ana ekran (dizin-ui.js), kaydırılan ad listesi (cark.js), arama ve bilgi (ui.js), anlatım filmi (film-ui.js), sınav kurulumu (sinav-kur.js) ve soruları (quiz-ui.js)
  img/                        site simgesi (favicon), dizindeki model (dizin/) ve beden (vucut/) görselleri
  models/*.glb                organ modelleri
  vendor/three/               Three.js r170 (MIT), yerel kopya
tools/                        modelleri açık anatomi verisinden yeniden üreten Node betikleri ve testler (siteye girmez)
```

Sorumluluklar ayrıdır: `js/logic` isteği çözer, `js/scene` 3B sahneyi çizer, `js/ui` yalnızca DOM'a dokunur ve hepsi `main.js`'te birleşir.

Testler: `cd tools` ve ardından `node test_match.mjs`, `node test_struct.mjs`, `node test_quiz.mjs`, `node test_veri.mjs`, `node test_anlatim.mjs`. Anlatım metinleri `anlatim_kaynak.json`'dan `node anlatim.mjs anlatim_kaynak.json` ile üretilir.

## Vücut koordinatı nasıl çalışıyor

Her model kendi merkezine göre ortalanıp yaklaşık 2,2 birime ölçeklenmiş olarak saklanır. `organs.json`'daki `yer.merkez` (metre) ve `yer.olcek` bu dönüşümü geri almaya yeter: sahnede her organ `merkez` noktasına `1 / olcek` ölçeğiyle konur, böylece hepsi aynı bedende doğru yere oturur. `siluet` işaretli parça düz gölge olarak çizilir; `gizli` işaretli parça yalnızca seçilince, anlatımda ve sınavda görünür, `gorunen` kadrajı kalan parçalara göre kurar. Kamera sabit kalır; yaklaşma, tüm dünyanın ölçeği ve merkezi canlandırılarak yapılır.

## Işık ve gölge

Her köşe noktasının gökyüzünü, ana ışığı ve kenar ışığını ne kadar gördüğü ekran kartında bir kez hesaplanıp küçük bir dokuda saklanır (`golge.js`). Model dururken her karede gölge çizilmez; kesit, seçim, patlatma ya da ışığın yönü değişince birkaç kare içinde yenilenir. Yüzeydeki ince pürüz ve renk değişimi hazır resim değildir, shader içinde hesaplanır (`doku.js`). Ekran kartı yetişemezse çözünürlük kendiliğinden düşer.

## Modelleri yeniden üretmek

```bash
cd tools
npm install
npm pack @dagno/anatomy-model@0.1.2   # BodyParts3D 4.0, ~34 MB; sonra arşivi aç
node build_body.mjs <açılan_paket>/package/model <z_anatomy> <hra>
```

- `<z_anatomy>`: `@authorod/svitylo-3d-anatomy-data` 1.2.0 paketinin `manifest.json`, `names/` ve `standard/` içeriği.
- `<hra>`: Human Reference Atlas'ın kadın modellerinden rahim, sol ve sağ yumurtalık, sol ve sağ fallop tüpü, sol meme bezi (`.glb`).

Çıktı `docs/models/*.glb` ve `docs/data/organs.json`'a yazılır. `spec_body.mjs` yeni organları, iskelet bölgelerini, akış yollarını ve sistemleri tanımlar. İlk beş organ (`build.mjs`, `spec.mjs`) ayrı üretilir; `build_body.mjs` onların vücuttaki yerini bir referans parçadan hesaplar ve az üçgenli parçalarını inceltir.

`tr.mjs` yapıların Türkçe, `la.mjs` Latince adını üretir. `ek_kaynak.mjs` ek iki kaynağı okur ve Z-Anatomy parçalarını, iki sette de bulunan yapılara bakarak BodyParts3D bedenine oturtur; bu yüzden sinir ve lenf düğümlerinin yeri yaklaşıktır. `ek_ad.mjs` bu parçaların Türkçe ve Latince adlarını verir. `yuzey.mjs` yüzeyleri düzeltir: köşeli görünen az üçgenli parçalar eğriye oturan yeni üçgenlerle inceltilir, çok sık olanlar sadeleştirilir.

## Kaynaklar ve lisanslar

Modellerin hiçbiri yapay zekâyla üretilmedi.

- **BodyParts3D**, © The Database Center for Life Science (DBCLS), CC BY 4.0. https://dbarchive.biosciencedbc.jp/en/bodyparts3d/
  - Kalp, kafatası, beyin, akciğerin bronşları ve damarları: `@dagno/anatomy-model` npm paketindeki BodyParts3D 4.0 kopyası.
  - İskelet, böbrekler, idrar kesesi, mide, pankreas, dalak, bağırsaklar, karaciğerin damar ve safra ağacı, büyük damarlar, gırtlak, diyafram: aynı paket.
  - Uyluk kemiği ve diz kapağı: `@somakine/bodyparts3d-musculoskeletal` npm paketi.
- **Z-Anatomy**, Gauthier Kervyn ve Marcin Zielinski (BodyParts3D tabanlı), CC BY-SA 4.0. https://www.z-anatomy.com/
  - Akciğerin beş lob yüzeyi, yüz kasları, tiroid, omurilik, sinirler, orta ve iç kulak, tükürük bezleri, burun boşluğu ve yutak, lenf düğümleri: `@authorod/svitylo-3d-anatomy-data` 1.2.0 paketi.
  - Bu yüzden `models/` içindeki `akciger`, `kaslar`, `tiroid`, `omurilik`, `sinirler`, `ickulak`, `tukuruk`, `burun`, `lenfdugum` ve `models/atlas/` içindeki `kas`, `sinir`, `duyu`, `solunum`, `sindirim`, `diger` dosyaları CC BY-SA 4.0 ile paylaşılır.
  - Aynı paketteki bazı kulak parçaları **OpenEar** veri setinden, bazı kafa sinirleri Dundee Üniversitesi CAHID'den gelir (ikisi de CC BY 4.0).
- **Human Reference Atlas** (HuBMAP), CC BY 4.0. https://humanatlas.io/
  - Rahim, yumurtalıklar, fallop tüpleri ve sol meme.
- **Three.js** r170, MIT lisansı.

Yapılan değişiklikler: parçalar birleştirildi ve gruplandı, az üçgenli yüzeyler yumuşatılıp inceltildi, her organ ortalanıp ölçeklendi, Türkçe adlar ve açıklamalar eklendi. Uyluk kemiğinin bölgeleri (baş, boyun, trokanterler, cisim, kondiller) geometriden hesaplandı; sınırları yaklaşıktır.

Diğer kod bu projeye aittir.
