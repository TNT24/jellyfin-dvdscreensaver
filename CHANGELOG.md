# Changelog

The newest version goes first.

## Unreleased
- The Classic logo is now the proper DVD Video logo: wide slanted DVD letters, with the V running into the second D, over a disc with VIDEO cut out. All of it is drawn, so it looks the same on every device. Your own text still shows as slanted lettering over a disc.

## 1.1.0 - 2026-12-13
- First public release: the old-school bouncing logo as a screensaver for the Jellyfin web client. It changes colour on every bounce, flashes when it lands exactly in a corner, and keeps a corner-hit counter.
- Starts after a set idle time and never over a playing video. Any key, click, touch or real mouse move ends it, without also acting on the page behind.
- Logos: the classic DVD look with your own text, text only, and five retro logos with no text (disc, VHS tape, CRT TV, film reel, clapperboard).
- Add your own logos on the settings page: upload an SVG, PNG, JPG, GIF or WebP, give an image URL, or paste SVG code. Parts of an SVG filled with currentColor change colour on each bounce.
- Settings page with a thumbnail logo picker, idle time, size, speed, corner counter, music option and a Preview button.
- Builds for Jellyfin 12.x and 10.11.x, installed and updated from the plugin repository.
