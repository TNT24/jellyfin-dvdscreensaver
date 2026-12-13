using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.DvdScreensaver;

/// <summary>
/// Adds (or removes) the screensaver's script tag in the web client's index.html.
/// Jellyfin updates replace index.html, so this runs on every server start.
/// </summary>
internal sealed partial class WebClientInjector
{
    private readonly string _webPath;
    private readonly string _version;
    private readonly ILogger _logger;

    public WebClientInjector(string webPath, string version, ILogger logger)
    {
        _webPath = webPath;
        _version = version;
        _logger = logger;
    }

    private string ScriptTag => $"<script data-plugin=\"DvdScreensaver\" defer src=\"../DvdScreensaver/script.js?v={_version}\"></script>";

    public void Apply(bool inject)
    {
        if (string.IsNullOrEmpty(_webPath))
        {
            _logger.LogWarning("DVD Screensaver: the server has no web client folder, so the script cannot be added automatically");
            return;
        }

        var indexPath = Path.Combine(_webPath, "index.html");
        if (!File.Exists(indexPath))
        {
            _logger.LogWarning("DVD Screensaver: {Path} not found, so the script cannot be added automatically", indexPath);
            return;
        }

        try
        {
            var original = File.ReadAllText(indexPath);
            var html = ExistingTag().Replace(original, string.Empty);

            if (inject)
            {
                var bodyEnd = html.LastIndexOf("</body>", StringComparison.OrdinalIgnoreCase);
                if (bodyEnd < 0)
                {
                    _logger.LogWarning("DVD Screensaver: no </body> in {Path}; script not added", indexPath);
                    return;
                }

                html = html.Insert(bodyEnd, ScriptTag);
            }

            if (html == original)
            {
                return;
            }

            File.WriteAllText(indexPath, html);
            _logger.LogInformation("DVD Screensaver: {Action} {Path}", inject ? "added script to" : "removed script from", indexPath);
        }
        catch (Exception ex) when (ex is UnauthorizedAccessException or IOException)
        {
            _logger.LogWarning(
                ex,
                "DVD Screensaver: cannot write {Path}. Give the Jellyfin user write access to it, or add this tag yourself (for example with a JavaScript injector plugin): {Tag}",
                indexPath,
                ScriptTag);
        }
    }

    [GeneratedRegex("<script data-plugin=\"DvdScreensaver\"[^>]*></script>")]
    private static partial Regex ExistingTag();
}
