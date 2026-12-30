using System.Net.Mime;
using System.Security.Cryptography;
using System.Text;
using Jellyfin.Plugin.DvdScreensaver.Configuration;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.DvdScreensaver.Api;

/// <summary>
/// Serves the screensaver script, its settings and the selected custom logo to the web client.
/// All anonymous because index.html loads them before anyone signs in. The settings page reads
/// and saves the full configuration through Jellyfin's (authenticated) plugin configuration API.
/// </summary>
[ApiController]
[Route("DvdScreensaver")]
public class DvdScreensaverController : ControllerBase
{
    private const string CustomPrefix = "Custom:";

    // Types an uploaded image logo may be served as; anything else is sent as a download.
    private static readonly HashSet<string> ImageTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml"
    };

    /// <summary>Gets the screensaver script.</summary>
    /// <returns>The JavaScript file.</returns>
    [HttpGet("script.js")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public ActionResult GetScript()
    {
        var stream = typeof(Plugin).Assembly.GetManifestResourceStream("Jellyfin.Plugin.DvdScreensaver.Web.dvdscreensaver.js");
        if (stream is null)
        {
            return NotFound();
        }

        Response.Headers.CacheControl = "public, max-age=3600";
        return File(stream, "application/javascript; charset=utf-8");
    }

    /// <summary>
    /// Gets the screensaver settings: everything a client needs except the custom logos' content.
    /// The selected custom logo, if any, is described by <see cref="PublicConfig.Logo"/> and fetched from <see cref="GetLogo"/>.
    /// </summary>
    /// <returns>The settings.</returns>
    [HttpGet("Config")]
    [AllowAnonymous]
    [Produces(MediaTypeNames.Application.Json)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public ActionResult<PublicConfig> GetConfig()
    {
        var config = Plugin.Instance?.Configuration ?? new PluginConfiguration();
        Response.Headers.CacheControl = "no-store";
        return new PublicConfig
        {
            Enabled = config.Enabled,
            IdleMinutes = config.IdleMinutes,
            LogoStyle = config.LogoStyle,
            CustomText = config.CustomText,
            TintImage = config.TintImage,
            LogoSize = config.LogoSize,
            Speed = config.Speed,
            ShowCornerCounter = config.ShowCornerCounter,
            RunDuringMusic = config.RunDuringMusic,
            RunOnDesktop = config.RunOnDesktop,
            RunOnTv = config.RunOnTv,
            RunOnMobile = config.RunOnMobile,
            Logo = DescribeSelectedLogo(config)
        };
    }

    /// <summary>
    /// Gets a custom logo's content: SVG markup as text (the script sanitizes it before use), or an uploaded image.
    /// Versioned by its content hash, so clients cache it and revalidate with If-None-Match.
    /// </summary>
    /// <param name="id">The logo id.</param>
    /// <returns>The logo.</returns>
    [HttpGet("Logo/{id}")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status304NotModified)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public ActionResult GetLogo([FromRoute] string id)
    {
        var config = Plugin.Instance?.Configuration ?? new PluginConfiguration();
        var logo = config.CustomLogos.FirstOrDefault(l => l.Id == id);
        if (logo is null || string.IsNullOrEmpty(logo.Content) || IsRemoteUrl(logo))
        {
            return NotFound();
        }

        string etag = "\"" + Hash(logo.Content) + "\"";
        // Never rendered as a page from this origin: an SVG opened directly can't run script.
        Response.Headers["X-Content-Type-Options"] = "nosniff";
        Response.Headers["Content-Security-Policy"] = "default-src 'none'; sandbox";
        Response.Headers.CacheControl = "public, max-age=86400, must-revalidate";
        Response.Headers.ETag = etag;
        if (Request.Headers.IfNoneMatch.Any(v => v is not null && v.Split(',').Select(s => s.Trim()).Contains(etag)))
        {
            return StatusCode(StatusCodes.Status304NotModified);
        }

        if (logo.Kind == "svg")
        {
            return File(Encoding.UTF8.GetBytes(logo.Content), "text/plain; charset=utf-8");
        }

        if (!TryDecodeDataUrl(logo.Content, out string contentType, out byte[] bytes))
        {
            return NotFound();
        }

        return File(bytes, ImageTypes.Contains(contentType) ? contentType : "application/octet-stream");
    }

    private static LogoRef? DescribeSelectedLogo(PluginConfiguration config)
    {
        string style = config.LogoStyle ?? string.Empty;
        if (!style.StartsWith(CustomPrefix, StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        string id = style[CustomPrefix.Length..];
        var logo = config.CustomLogos.FirstOrDefault(l => l.Id == id);
        if (logo is null || string.IsNullOrEmpty(logo.Content))
        {
            return null;
        }

        return new LogoRef
        {
            Id = logo.Id,
            Kind = logo.Kind == "svg" ? "svg" : "image",
            // Image URLs from other sites are loaded from there; the rest is served by GetLogo.
            Src = IsRemoteUrl(logo)
                ? logo.Content
                : "Logo/" + Uri.EscapeDataString(logo.Id) + "?v=" + Hash(logo.Content)
        };
    }

    private static bool IsRemoteUrl(CustomLogo logo)
        => logo.Kind != "svg"
            && (logo.Content.StartsWith("http://", StringComparison.OrdinalIgnoreCase)
                || logo.Content.StartsWith("https://", StringComparison.OrdinalIgnoreCase));

    private static string Hash(string content)
        => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(content)), 0, 8).ToLowerInvariant();

    // data:[<type>][;base64],<data>
    private static bool TryDecodeDataUrl(string url, out string contentType, out byte[] bytes)
    {
        contentType = string.Empty;
        bytes = [];
        if (!url.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        int comma = url.IndexOf(',', StringComparison.Ordinal);
        if (comma < 0)
        {
            return false;
        }

        string[] meta = url[5..comma].Split(';');
        contentType = meta[0].Trim();
        string data = url[(comma + 1)..];
        try
        {
            bytes = meta.Skip(1).Any(m => m.Trim().Equals("base64", StringComparison.OrdinalIgnoreCase))
                ? Convert.FromBase64String(data)
                : Encoding.UTF8.GetBytes(Uri.UnescapeDataString(data));
            return true;
        }
        catch (FormatException)
        {
            return false;
        }
    }

    /// <summary>The settings the web client needs. Never add anything secret: this is served anonymously.</summary>
    public class PublicConfig
    {
        /// <summary>Gets or sets a value indicating whether the screensaver runs at all.</summary>
        public bool Enabled { get; set; }

        /// <summary>Gets or sets the minutes without input before the screensaver starts.</summary>
        public double IdleMinutes { get; set; }

        /// <summary>Gets or sets the logo style (a built-in id or "Custom:" plus a logo id).</summary>
        public string LogoStyle { get; set; } = string.Empty;

        /// <summary>Gets or sets the text shown by the Classic and Text logos.</summary>
        public string CustomText { get; set; } = string.Empty;

        /// <summary>Gets or sets a value indicating whether image logos are recoloured on every bounce.</summary>
        public bool TintImage { get; set; }

        /// <summary>Gets or sets the logo width as a percentage of the screen width.</summary>
        public double LogoSize { get; set; }

        /// <summary>Gets or sets the speed in pixels per second on a 1080p screen.</summary>
        public double Speed { get; set; }

        /// <summary>Gets or sets a value indicating whether the corner-hit counter is shown.</summary>
        public bool ShowCornerCounter { get; set; }

        /// <summary>Gets or sets a value indicating whether the screensaver may start while music is playing.</summary>
        public bool RunDuringMusic { get; set; }

        /// <summary>Gets or sets a value indicating whether the screensaver runs on computers.</summary>
        public bool RunOnDesktop { get; set; }

        /// <summary>Gets or sets a value indicating whether the screensaver runs on TVs.</summary>
        public bool RunOnTv { get; set; }

        /// <summary>Gets or sets a value indicating whether the screensaver runs on phones and tablets.</summary>
        public bool RunOnMobile { get; set; }

        /// <summary>Gets or sets the selected custom logo, or null when a built-in logo is selected.</summary>
        public LogoRef? Logo { get; set; }
    }

    /// <summary>Where to get the selected custom logo.</summary>
    public class LogoRef
    {
        /// <summary>Gets or sets the logo id.</summary>
        public string Id { get; set; } = string.Empty;

        /// <summary>Gets or sets the kind: "svg" or "image".</summary>
        public string Kind { get; set; } = "svg";

        /// <summary>Gets or sets the URL: absolute for images on other sites, otherwise relative to /DvdScreensaver/.</summary>
        public string Src { get; set; } = string.Empty;
    }
}
