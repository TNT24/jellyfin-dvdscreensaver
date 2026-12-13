namespace Jellyfin.Plugin.DvdScreensaver.Configuration;

/// <summary>
/// A logo added on the settings page.
/// </summary>
public class CustomLogo
{
    /// <summary>Gets or sets the id, unique within the list.</summary>
    public string Id { get; set; } = string.Empty;

    /// <summary>Gets or sets the name shown in the logo list.</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>Gets or sets the kind: "svg" (Content is SVG markup) or "image" (Content is a data: or http(s) URL).</summary>
    public string Kind { get; set; } = "svg";

    /// <summary>Gets or sets the SVG markup or image URL.</summary>
    public string Content { get; set; } = string.Empty;
}
