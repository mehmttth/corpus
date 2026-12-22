namespace Corpus.Web.Models;

// Anatomi kataloğu (Data/organs.json). Alan adları JSON'daki Türkçe anahtarlarla aynıdır;
// System.Text.Json "Web" ayarıyla camelCase'e çevrilir (Ad -> ad, YerTutucu -> yerTutucu).

/// <summary>Organın vücuttaki yeri: model (ortalanmış, ~2,2 birim) = (beden - Merkez) * Olcek. Metre.</summary>
public sealed record Yer(double[] Merkez, double Olcek);

/// <summary>Akış yolu: organın model koordinatında nokta listesi (idrar, kan, hava).</summary>
public sealed record Akis(string Renk, double[][] Yol);

public sealed record Parca(
    string Key,
    string Ad,
    string? Latince,
    string Aciklama,
    string Renk,
    string Tur,
    bool Kabuk,
    bool Yaklasik,
    double[]? Boyut,
    string[]? Esanlamlilar = null,
    string? Ac = null);

public sealed record Organ(
    string Id,
    string Ad,
    string Latince,
    string[] Esanlamlilar,
    string Canli,
    string Ozet,
    string Model,
    bool YerTutucu,
    string[] Kaynaklar,
    int KaynakParcalar,
    Yer Yer,
    double[] Boyut,
    string[] Komsular,
    IReadOnlyList<Parca> Parcalar,
    long Dosya,
    IReadOnlyList<Akis>? Akislar = null,
    bool? Iskelet = null);

public sealed record Sistem(
    string Id,
    string Ad,
    string Latince,
    string[] Organlar,
    string[] Esanlamlilar,
    string Ozet,
    bool? Katman = null);

/// <summary>Veri setinde olmayan ama sık aranan yapı: arandığında nedeni ve yakın seçenekler söylenir.</summary>
public sealed record Eksik(string Ad, string[] Esanlamlilar, string[] Oneriler);

public sealed record Katalog(int Surum, IReadOnlyList<Organ> Organlar, IReadOnlyList<Sistem> Sistemler, IReadOnlyList<Eksik>? Eksikler = null);

// Yapı atlası (Data/yapilar.json): veri setindeki her yapı (kemik, kas, damar, sinir...) ayrı aranabilir.
// Yapılar gruplara ayrılır; her grup tek bir GLB'dir ve vücut koordinatındadır (metre, ortalanmamış).

public sealed record YapiGrubu(string Id, string Ad, string Tur, string Renk, string Model, long Dosya);

public sealed record Yapi(
    string Id,
    string Ad,
    string En,
    string Grup,
    double[] Merkez,
    double[] Boyut,
    string? Taban = null,
    string? TabanEn = null,
    string? Latince = null,
    string[]? Halk = null,
    string? Organ = null,
    string? Kaynak = null);

public sealed record YapiAtlasi(IReadOnlyList<YapiGrubu> Gruplar, IReadOnlyList<Yapi> Yapilar);

public sealed record Kaynak(string Ad, string Yazar, string Lisans, string LisansUrl, string Url, string Kullanim, string[] Organlar);

public sealed record KaynakListesi(IReadOnlyList<Kaynak> Kaynaklar, string? Degisiklikler);

/// <summary>Ana sayfadaki örnek istekler ve sayılar.</summary>
public sealed record AnaSayfaModel(IReadOnlyList<string> Ornekler, int OrganSayisi, int SistemSayisi, int YapiSayisi);

public sealed record ErrorViewModel(string? RequestId, int StatusCode);
