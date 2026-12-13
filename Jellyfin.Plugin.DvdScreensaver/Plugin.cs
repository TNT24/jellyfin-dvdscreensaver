using System.Globalization;
using Jellyfin.Plugin.DvdScreensaver.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Controller;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.DvdScreensaver;

/// <summary>
/// The DVD Screensaver plugin.
/// </summary>
public class Plugin : BasePlugin<PluginConfiguration>, IHasWebPages
{
    private readonly WebClientInjector _injector;

    /// <summary>
    /// Initializes a new instance of the <see cref="Plugin"/> class.
    /// </summary>
    /// <param name="applicationPaths">Server paths.</param>
    /// <param name="xmlSerializer">XML serializer.</param>
    /// <param name="logger">Logger.</param>
    public Plugin(IServerApplicationPaths applicationPaths, IXmlSerializer xmlSerializer, ILogger<Plugin> logger)
        : base(applicationPaths, xmlSerializer)
    {
        Instance = this;
        _injector = new WebClientInjector(applicationPaths.WebPath, Version.ToString(), logger);
        _injector.Apply(Configuration.InjectIntoWebClient);
    }

    /// <summary>Gets the running plugin instance.</summary>
    public static Plugin? Instance { get; private set; }

    /// <inheritdoc />
    public override string Name => "DVD Screensaver";

    /// <inheritdoc />
    public override Guid Id => Guid.Parse("94fc3871-478c-4fa7-8f46-7d100acef9e1");

    /// <inheritdoc />
    public override string Description => "The old-school bouncing DVD logo as a screensaver for the Jellyfin web client.";

    /// <inheritdoc />
    public IEnumerable<PluginPageInfo> GetPages()
    {
        return
        [
            new PluginPageInfo
            {
                Name = "DvdScreensaver",
                EmbeddedResourcePath = string.Format(CultureInfo.InvariantCulture, "{0}.Configuration.configPage.html", GetType().Namespace)
            }
        ];
    }

    /// <inheritdoc />
    public override void UpdateConfiguration(BasePluginConfiguration configuration)
    {
        base.UpdateConfiguration(configuration);
        _injector.Apply(Configuration.InjectIntoWebClient);
    }

    /// <inheritdoc />
    public override void OnUninstalling()
    {
        _injector.Apply(false);
        base.OnUninstalling();
    }
}
