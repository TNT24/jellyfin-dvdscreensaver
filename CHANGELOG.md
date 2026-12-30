# Changelog

The newest version goes first.

## 1.3.0 - 2026-12-30
- Choose which devices the screensaver runs on: desktop, TV and mobile (phones and tablets) can each be turned on or off on the settings page. All are on by default. Anything using Jellyfin's TV layout counts as a TV.

## 1.2.1 - 2026-12-30
- Custom SVG logos are checked more strictly: a file that is really an HTML page dressed up as an SVG is refused.

## 1.2.0 - 2026-12-20
- The Classic logo is now the proper DVD logo, as the old screensavers showed it: slanted DVD letters over a flat disc with a hole. It is drawn rather than typed, so it looks the same on every device. Your own text still shows as slanted lettering over a disc.
- Custom SVG logos are cleaned more strictly: style blocks, animations, links to other files and outside URLs are removed, so a logo can no longer restyle Jellyfin pages or load anything from other sites. SVGs that set their colours in a style block lose those colours.
- Clients no longer download every custom logo on each page load: the settings come without them, and only the selected logo is fetched, once, and cached.
- The settings page allows up to 20 custom logos.

## 1.1.0 - 2026-12-13
- First public release: the old-school bouncing logo as a screensaver for the Jellyfin web client. It changes colour on every bounce, flashes when it lands exactly in a corner, and keeps a corner-hit counter.
- Starts after a set idle time and never over a playing video. Any key, click, touch or real mouse move ends it, without also acting on the page behind.
- Logos: the classic DVD look with your own text, text only, and five retro logos with no text (disc, VHS tape, CRT TV, film reel, clapperboard).
- Add your own logos on the settings page: upload an SVG, PNG, JPG, GIF or WebP, give an image URL, or paste SVG code. Parts of an SVG filled with currentColor change colour on each bounce.
- Settings page with a thumbnail logo picker, idle time, size, speed, corner counter, music option and a Preview button.
- Builds for Jellyfin 12.x and 10.11.x, installed and updated from the plugin repository.
