using System.Net.Mime;
using Jellyfin.Plugin.DvdScreensaver.Configuration;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.DvdScreensaver.Api;

/// <summary>
/// Serves the screensaver script and its settings to the web client.
/// Both are anonymous because index.html loads them before anyone signs in.
/// </summary>
[ApiController]
[Route("DvdScreensaver")]
public class DvdScreensaverController : ControllerBase
{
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

    /// <summary>Gets the screensaver settings.</summary>
    /// <returns>The settings.</returns>
    [HttpGet("Config")]
    [AllowAnonymous]
    [Produces(MediaTypeNames.Application.Json)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public ActionResult<PluginConfiguration> GetConfig()
    {
        return Plugin.Instance?.Configuration ?? new PluginConfiguration();
    }
}
