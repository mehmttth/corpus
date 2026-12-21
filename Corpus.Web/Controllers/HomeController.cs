using System.Diagnostics;
using Corpus.Web.Models;
using Corpus.Web.Services;
using Microsoft.AspNetCore.Mvc;

namespace Corpus.Web.Controllers;

public sealed class HomeController(AnatomiKatalogu katalog) : Controller
{
    // Ana sayfadaki örnek istekler: organ, parça ve sistem karışık
    private static readonly string[] Ornekler = ["vücut katmanları", "akciğer", "kalp", "böbrek", "göz", "dolaşım sistemi", "pazı kası", "iskelet"];

    /// <summary>Tek sayfa: yazı kutusu, 3B sahne ve bilgi paneli. Hangi organın açılacağı adresin #'ten sonrasıyla seçilir.</summary>
    public IActionResult Index() =>
        View(new AnaSayfaModel(Ornekler, katalog.Organlar.Count, katalog.Sistemler.Count, katalog.Yapilar.Yapilar.Count));

    [Route("/Home/Error")]
    [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
    public IActionResult Error()
    {
        var code = Response.StatusCode >= 400 ? Response.StatusCode : 500;
        return View(new ErrorViewModel(Activity.Current?.Id ?? HttpContext.TraceIdentifier, code));
    }
}
