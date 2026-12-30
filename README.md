<p align="center"><img src="assets/logo.png" width="560" alt="DVD Screensaver"></p>

<p align="center">
  The old-school bouncing logo, as a screensaver for the Jellyfin web client.<br>
  It changes colour on every bounce, flashes when it lands exactly in a corner, and counts the corner hits.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Jellyfin-12.x%20%7C%2010.11.x-00a4dc" alt="Jellyfin 12.x and 10.11.x">
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license">
</p>

---

## Install

The plugin is in the [TNT24 plugin repository](https://github.com/TNT24/tnt24-jellyfin), which installs the right build for your server and keeps it up to date.

1. In Jellyfin, go to **Dashboard → Plugins → Repositories** (on 10.11: **Dashboard → Plugins → Catalog → ⚙**) and click **+**.
2. Name it `TNT24` and paste this URL:
   ```
   https://raw.githubusercontent.com/TNT24/tnt24-jellyfin/main/manifest.json
   ```
3. Open the **Catalog**, install **DVD Screensaver**, and restart Jellyfin.
4. Reload the web client (Ctrl+F5 in a browser; restart the app on a TV).
5. In the web client, set **Settings → Display → Screensaver** to **None**, so Jellyfin's own screensaver doesn't run as well.

Jellyfin's **Update Plugins** task installs new releases by itself.

## Screenshots

The default logo bouncing across a 720p screen. It takes a new colour every time it hits an edge.

![Classic DVD logo in yellow on a black screen](docs/screenshots/screensaver-yellow.png)

| | |
|---|---|
| ![Classic DVD logo in red](docs/screenshots/screensaver-red.png) | ![Classic DVD logo in blue](docs/screenshots/screensaver-blue.png) |

The settings page, where you pick a logo or add your own:

![Settings page with the logo picker](docs/screenshots/settings.png)

## Features

- **Starts after a set idle time** (5 minutes by default) and never over a playing video. A paused video is fair game.
- **Any key, click, touch or real mouse move ends it.** The key or click that wakes the screen doesn't also act on the page behind it, and a nudge of the desk doesn't count.
- **Corner hits** flash the screen and add to a counter in the corner (can be hidden).
- **Size and speed** are set as a share of the screen, so it looks the same on a phone and a 4K TV.
- **Choose the devices** it runs on: desktop, TV, mobile. All are on by default.
- **Preview** button on the settings page.

## Logos

Click a logo on the settings page to use it.

- **Classic:** the bouncing DVD logo. Change the text to put your own slanted lettering over a disc instead.
- **Text only:** just your text.
- **Retro, no text:** disc, VHS tape, CRT TV, film reel and clapperboard.

![The retro logos in a few colours](assets/retro-logos.png)

### Your own logos

Under **Add a logo**, upload an SVG, PNG, JPG, GIF or WebP (up to 1 MB), give an image URL, or paste SVG code. Custom logos can be deleted with ×.

- In an SVG, parts filled with `currentColor` change colour on every bounce; other colours stay as they are.
- Image logos are recoloured as a silhouette when **Recolour image logos** is on, which works best with a transparent PNG. Turn it off to show the image in its own colours.
- Scripts, event handlers and outside links are removed from custom SVGs before they're shown.

## Where it runs

Anything that uses the Jellyfin web client: browsers, Jellyfin Media Player / Jellyfin Desktop, and the Android and Android TV apps. Fully native clients (Swiftfin, Roku, Kodi, Infuse and so on) don't run the web client, so they won't show it.

Under **Devices** on the settings page you can turn it off for desktop, TV or mobile (phones and tablets). The kind of device is worked out from the browser, and anything using Jellyfin's TV layout counts as a TV. The page also says what the device you're on counts as. A phone or tablet browser set to request desktop sites may count as desktop.

## How it works

A server plugin can't add a screensaver to the web client directly. So, on every start, the plugin adds one tag to the web client's `index.html` (Jellyfin updates replace that file, which is why it repeats):

```html
<script data-plugin="DvdScreensaver" defer src="../DvdScreensaver/script.js?v=1.1.0.12"></script>
```

The script and its settings are served by the plugin at `/DvdScreensaver/script.js` and `/DvdScreensaver/Config`, and the selected custom logo at `/DvdScreensaver/Logo/{id}`. Uninstalling the plugin removes the tag.

**If the server log says it can't write `index.html`** (common in Docker images, where the web folder is read-only), either give the Jellyfin user write access to the web folder, or turn off **Add the screensaver to the web client automatically** and add the tag above with a JavaScript-injection plugin.

## Build

Needs the .NET 10 SDK (it builds the 10.11 version too).

```powershell
.\build.ps1
```

This builds both versions into `dist\` (`DvdScreensaver_<version>.12.zip` for Jellyfin 12, `.11.zip` for 10.11) and adds them to `manifest.json`. The newest entry in `CHANGELOG.md` must match the project version.

To try the settings page without a server, serve this folder on localhost (for example `npx http-server -p 8765`) and open `preview.html`. `tests/settings-test.html` drives it automatically and prints PASS/FAIL lines.

## License

[MIT](LICENSE)
