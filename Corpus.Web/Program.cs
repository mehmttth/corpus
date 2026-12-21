using Corpus.Web.Infrastructure;
using Corpus.Web.Services;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.AspNetCore.StaticFiles;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(o => o.AddServerHeader = false);
// Railway gibi platformlar dinlenecek portu PORT değişkeniyle verir
if (Environment.GetEnvironmentVariable("PORT") is { Length: > 0 } port)
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services.AddControllersWithViews()
    .AddJsonOptions(o =>
    {
        // API yanıtları organs.json ile aynı biçimde: camelCase, boş alanlar yazılmaz
        o.JsonSerializerOptions.PropertyNamingPolicy = AnatomiKatalogu.Json.PropertyNamingPolicy;
        o.JsonSerializerOptions.DefaultIgnoreCondition = AnatomiKatalogu.Json.DefaultIgnoreCondition;
    });
// Katalog açılışta bir kez okunur ve bellekte kalır
builder.Services.AddSingleton<AnatomiKatalogu>();
builder.Services.AddHealthChecks();
// GLB modelleri ve katalog JSON'u sıkıştırılarak gönderilir
builder.Services.AddResponseCompression(o =>
{
    o.EnableForHttps = true;
    o.Providers.Add<BrotliCompressionProvider>();
    o.Providers.Add<GzipCompressionProvider>();
    o.MimeTypes = ResponseCompressionDefaults.MimeTypes.Concat(["model/gltf-binary"]);
});
builder.Services.AddRouting(o => o.LowercaseUrls = true);
// Railway gibi bir ters vekil arkasında gerçek şema (https) X-Forwarded-Proto'dan alınır
// PORT verildiyse bir platformun vekil sunucusunun arkasındayız (HTTPS orada sonlanır)
var behindProxy = builder.Configuration.GetValue<bool>("ForwardedHeaders:Enabled") || Environment.GetEnvironmentVariable("PORT") is { Length: > 0 };
if (behindProxy)
    builder.Services.Configure<ForwardedHeadersOptions>(o =>
    {
        o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
        o.KnownIPNetworks.Clear();
        o.KnownProxies.Clear();
    });

var app = builder.Build();
// Katalogu hemen yükle: veri dosyasında sorun varsa uygulama açılırken görünsün
app.Services.GetRequiredService<AnatomiKatalogu>();

if (behindProxy) app.UseForwardedHeaders();
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
    app.UseHsts();
}
app.UseStatusCodePagesWithReExecute("/Home/Error");
app.UseSecurityHeaders();
app.UseResponseCompression();
if (!behindProxy && !app.Configuration.GetValue<bool>("DisableHttpsRedirection")) app.UseHttpsRedirection();

// 3B modeller (.glb): varsayılan içerik türü listesinde yok, burada eklenir. Adreste ?v= sürümü olduğu için uzun önbellek.
var types = new FileExtensionContentTypeProvider();
types.Mappings[".glb"] = "model/gltf-binary";
app.UseStaticFiles(new StaticFileOptions
{
    ContentTypeProvider = types,
    OnPrepareResponse = ctx =>
    {
        if (ctx.File.Name.EndsWith(".glb", StringComparison.OrdinalIgnoreCase))
            ctx.Context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        // JS modülleri birbirini sürümsüz adresle içe aktarır: tarayıcı her açılışta değişip değişmediğini sorsun
        else if (ctx.File.Name.EndsWith(".js", StringComparison.OrdinalIgnoreCase))
            ctx.Context.Response.Headers.CacheControl = "no-cache";
    },
});
app.UseRouting();

app.MapStaticAssets();
app.MapHealthChecks("/health");
app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}")
    .WithStaticAssets();

app.Run();
