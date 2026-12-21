using System.Security.Cryptography;

namespace Corpus.Web.Infrastructure;

/// <summary>
/// Her yanıtta güvenlik başlıkları. Content-Security-Policy yalnızca bu sitenin betiklerine ve bu isteğin
/// nonce'unu taşıyan satır içi bloğa (Three.js import map) izin verir. Yazı tipleri Google Fonts'tan gelir.
/// </summary>
public static class SecurityHeaders
{
    private const string NonceKey = "csp-nonce";

    public static string CspNonce(this HttpContext ctx)
    {
        if (ctx.Items[NonceKey] is string n) return n;
        n = Convert.ToBase64String(RandomNumberGenerator.GetBytes(16));
        ctx.Items[NonceKey] = n;
        return n;
    }

    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app) => app.Use(async (ctx, next) =>
    {
        var nonce = ctx.CspNonce();
        ctx.Response.OnStarting(() =>
        {
            var h = ctx.Response.Headers;
            h.XContentTypeOptions = "nosniff";
            h.XFrameOptions = "DENY";
            h["Referrer-Policy"] = "strict-origin-when-cross-origin";
            h["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=(), usb=()";
            h["Cross-Origin-Opener-Policy"] = "same-origin";
            h.ContentSecurityPolicy = string.Join("; ",
                "default-src 'self'",
                $"script-src 'self' 'nonce-{nonce}'",
                "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
                "font-src 'self' https://fonts.gstatic.com",
                // Three.js dokuları ve GLB içindeki görüntüler blob:/data: adresleriyle açılır
                "img-src 'self' data: blob:",
                "connect-src 'self' blob: data:",
                "worker-src 'self' blob:",
                "object-src 'none'",
                "base-uri 'self'",
                "form-action 'self'",
                "frame-ancestors 'none'")
                + (ctx.Request.IsHttps ? "; upgrade-insecure-requests" : "");
            return Task.CompletedTask;
        });
        await next();
    });
}
