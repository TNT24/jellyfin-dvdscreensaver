using MediaBrowser.Model.Plugins;

namespace Jellyfin.Plugin.DvdScreensaver.Configuration;

/// <summary>
/// Settings for the DVD screensaver. Everything here can be read anonymously by the web client
/// (settings via DvdScreensaverController.GetConfig, logos via GetLogo), so never add anything secret.
/// </summary>
public class PluginConfiguration : BasePluginConfiguration
{
    /// <summary>Gets or sets a value indicating whether the screensaver runs at all.</summary>
    public bool Enabled { get; set; } = true;

    /// <summary>Gets or sets a value indicating whether the plugin adds its script tag to the web client's index.html.</summary>
    public bool InjectIntoWebClient { get; set; } = true;

    /// <summary>Gets or sets the minutes without input before the screensaver starts.</summary>
    public double IdleMinutes { get; set; } = 5;

    /// <summary>
    /// Gets or sets the logo: a built-in id (RetroDisc, RetroVhs, RetroTv, RetroReel, RetroClapper, Classic, Text)
    /// or "Custom:" followed by the id of one of <see cref="CustomLogos"/>.
    /// </summary>
    public string LogoStyle { get; set; } = "Classic";

    /// <summary>Gets or sets the text shown by the Classic and Text logos.</summary>
    public string CustomText { get; set; } = "DVD";

    /// <summary>Gets or sets a value indicating whether custom image logos are recoloured on every bounce (needs a transparent PNG).</summary>
    public bool TintImage { get; set; } = true;

    /// <summary>Gets or sets the logo width as a percentage of the screen width.</summary>
    public double LogoSize { get; set; } = 18;

    /// <summary>Gets or sets the speed in pixels per second, measured on a 1080p screen.</summary>
    public double Speed { get; set; } = 180;

    /// <summary>Gets or sets a value indicating whether the corner-hit counter is shown.</summary>
    public bool ShowCornerCounter { get; set; } = true;

    /// <summary>Gets or sets a value indicating whether the screensaver may start while music is playing.</summary>
    public bool RunDuringMusic { get; set; } = true;

    /// <summary>Gets or sets a value indicating whether the screensaver runs on computers.</summary>
    public bool RunOnDesktop { get; set; } = true;

    /// <summary>Gets or sets a value indicating whether the screensaver runs on TVs.</summary>
    public bool RunOnTv { get; set; } = true;

    /// <summary>Gets or sets a value indicating whether the screensaver runs on phones and tablets.</summary>
    public bool RunOnMobile { get; set; } = true;

    /// <summary>Gets or sets the logos added on the settings page.</summary>
    /// <remarks>Starts empty: the XML serializer appends to whatever list the constructor makes.</remarks>
    public List<CustomLogo> CustomLogos { get; set; } = [];
}
