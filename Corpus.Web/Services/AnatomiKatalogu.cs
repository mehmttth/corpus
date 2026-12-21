using System.Text.Json;
using System.Text.Json.Serialization;
using Corpus.Web.Models;

namespace Corpus.Web.Services;

/// <summary>
/// Anatomi kataloğu: organlar, parçalar ve sistemler. Uygulama açılırken Data/organs.json bir kez okunur,
/// tutarlılığı denetlenir ve bellekte tutulur. Model adreslerine dosya boyutundan bir sürüm eklenir; model
/// değişince tarayıcı eski kopyayı kullanmaz.
/// </summary>
public sealed class AnatomiKatalogu
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    private readonly Dictionary<string, Organ> _organlar;
    private readonly Dictionary<string, Sistem> _sistemler;

    public Katalog Katalog { get; }
    public KaynakListesi Kaynaklar { get; }
    public YapiAtlasi Yapilar { get; }

    public AnatomiKatalogu(IWebHostEnvironment env, ILogger<AnatomiKatalogu> log)
    {
        var data = Path.Combine(env.ContentRootPath, "Data");
        var ham = Oku<Katalog>(Path.Combine(data, "organs.json"));
        Kaynaklar = Oku<KaynakListesi>(Path.Combine(data, "kaynaklar.json"));
        var atlas = Oku<YapiAtlasi>(Path.Combine(data, "yapilar.json"));
        Yapilar = atlas with { Gruplar = atlas.Gruplar.Select(g => g with { Model = $"/{g.Model}?v={g.Dosya}" }).ToList() };

        var organlar = ham.Organlar.Select(o => o with { Model = $"/{o.Model}?v={o.Dosya}" }).ToList();
        Katalog = ham with { Organlar = organlar };
        _organlar = organlar.ToDictionary(o => o.Id);
        _sistemler = ham.Sistemler.ToDictionary(s => s.Id);

        foreach (var hata in Denetle(env.WebRootPath)) log.LogWarning("Katalog: {Hata}", hata);
        log.LogInformation("Katalog yüklendi: {Organ} organ, {Sistem} sistem, {Yapi} yapı", _organlar.Count, _sistemler.Count, Yapilar.Yapilar.Count);
    }

    public IReadOnlyList<Organ> Organlar => Katalog.Organlar;
    public IReadOnlyList<Sistem> Sistemler => Katalog.Sistemler;
    public Organ? Organ(string id) => _organlar.GetValueOrDefault(id);
    public Sistem? Sistem(string id) => _sistemler.GetValueOrDefault(id);

    /// <summary>Sistemin organları, sistemdeki sırayla.</summary>
    public IReadOnlyList<Organ> SistemOrganlari(Sistem s) => s.Organlar.Select(Organ).OfType<Organ>().ToList();

    // Veri dosyasıyla modeller arasında kopukluk varsa açılışta günlüğe yaz
    private IEnumerable<string> Denetle(string webRoot)
    {
        foreach (var s in Sistemler)
            foreach (var id in s.Organlar)
                if (!_organlar.ContainsKey(id)) yield return $"{s.Id} sisteminde bilinmeyen organ: {id}";
        foreach (var o in Organlar)
        {
            foreach (var k in o.Komsular)
                if (!_organlar.ContainsKey(k)) yield return $"{o.Id} organının bilinmeyen komşusu: {k}";
            var dosya = Path.Combine(webRoot, "models", o.Id + ".glb");
            if (!File.Exists(dosya)) yield return $"{o.Id} modeli yok: {dosya}";
            if (o.Parcalar.Count == 0) yield return $"{o.Id} organının parçası yok";
        }
        var gruplar = Yapilar.Gruplar.Select(g => g.Id).ToHashSet();
        foreach (var g in Yapilar.Gruplar)
            if (!File.Exists(Path.Combine(webRoot, "models", "atlas", g.Id + ".glb"))) yield return $"{g.Id} yapı grubu modeli yok";
        foreach (var y in Yapilar.Yapilar)
        {
            if (!gruplar.Contains(y.Grup)) yield return $"{y.Id} yapısının grubu yok: {y.Grup}";
            if (y.Organ is not null && !_organlar.ContainsKey(y.Organ)) yield return $"{y.Id} yapısının organı yok: {y.Organ}";
        }
    }

    private static T Oku<T>(string yol) =>
        JsonSerializer.Deserialize<T>(File.ReadAllText(yol), Json) ?? throw new InvalidDataException("Okunamadı: " + yol);
}
