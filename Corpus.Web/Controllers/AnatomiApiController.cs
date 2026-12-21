using Corpus.Web.Models;
using Corpus.Web.Services;
using Microsoft.AspNetCore.Mvc;

namespace Corpus.Web.Controllers;

/// <summary>
/// Anatomi verisi için JSON uçları. Sayfa açılırken /api/katalog'u bir kez çeker; eşleştirme ve 3B sahne
/// tarayıcıda çalışır. Diğer uçlar tek organ ya da sistemi ayrıca sorgulamak içindir.
/// </summary>
[ApiController]
[Route("api")]
[Produces("application/json")]
public sealed class AnatomiApiController(AnatomiKatalogu katalog) : ControllerBase
{
    /// <summary>Tüm organlar (parçalar, vücuttaki yer, boyut, komşular, akış yolları) ve sistemler.</summary>
    [HttpGet("katalog")]
    [ResponseCache(Duration = 300)]
    public ActionResult<Katalog> Katalog() => katalog.Katalog;

    /// <summary>Organ listesi (kısa).</summary>
    [HttpGet("organlar")]
    public IEnumerable<object> Organlar() =>
        katalog.Organlar.Select(o => new { o.Id, o.Ad, o.Latince, ParcaSayisi = o.Parcalar.Count, o.Boyut });

    /// <summary>Tek organ, bütün ayrıntılarıyla.</summary>
    [HttpGet("organlar/{id}")]
    public ActionResult<Organ> Organ(string id) =>
        katalog.Organ(id) is { } o ? o : NotFound(new { hata = $"\"{id}\" adında bir organ yok." });

    [HttpGet("sistemler")]
    public IReadOnlyList<Sistem> Sistemler() => katalog.Sistemler;

    /// <summary>Tek sistem ve organları.</summary>
    [HttpGet("sistemler/{id}")]
    public ActionResult<object> Sistem(string id)
    {
        if (katalog.Sistem(id) is not { } s) return NotFound(new { hata = $"\"{id}\" adında bir sistem yok." });
        return new { sistem = s, organlar = katalog.SistemOrganlari(s) };
    }

    /// <summary>Yapı atlası: veri setindeki her kemik, kas, damar ve sinir (Türkçe ve kaynak adıyla), grup modelleri.</summary>
    [HttpGet("yapilar")]
    [ResponseCache(Duration = 300)]
    public ActionResult<YapiAtlasi> Yapilar() => katalog.Yapilar;

    /// <summary>Tek yapı.</summary>
    [HttpGet("yapilar/{id}")]
    public ActionResult<Yapi> Yapi(string id) =>
        katalog.Yapilar.Yapilar.FirstOrDefault(y => y.Id == id) is { } y ? y : NotFound(new { hata = $"\"{id}\" adında bir yapı yok." });

    /// <summary>Model kaynakları ve lisansları.</summary>
    [HttpGet("kaynaklar")]
    [ResponseCache(Duration = 3600)]
    public ActionResult<KaynakListesi> Kaynaklar() => katalog.Kaynaklar;
}
