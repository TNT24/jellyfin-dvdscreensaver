/* DVD Screensaver for Jellyfin: the old-school bouncing logo.
   Plain ES5 so it also runs in older TV web views. */
(function () {
    'use strict';
    if (window.DvdScreensaver) { return; }

    var script = document.currentScript;
    var base = script && script.src ? script.src.replace(/script\.js(\?.*)?$/, '') : '../DvdScreensaver/';

    var DEFAULTS = {
        enabled: true,
        idleMinutes: 5,
        logoStyle: 'Classic',
        customText: 'DVD',
        tintImage: true,
        logoSize: 18,
        speed: 180,
        showCornerCounter: true,
        runDuringMusic: true,
        runOnDesktop: true,
        runOnTv: true,
        runOnMobile: true,
        customLogos: [], // only the settings page passes these (preview and thumbnails)
        logo: null // the selected custom logo, as the server describes it: { id, kind, src }
    };
    var BUILT_IN = [
        { id: 'RetroDisc', name: 'Retro: Disc' },
        { id: 'RetroVhs', name: 'Retro: VHS tape' },
        { id: 'RetroTv', name: 'Retro: CRT TV' },
        { id: 'RetroReel', name: 'Retro: Film reel' },
        { id: 'RetroClapper', name: 'Retro: Clapperboard' },
        { id: 'Classic', name: 'Classic (your text over a disc)' },
        { id: 'Text', name: 'Text only (your text)' }
    ];
    var COLORS = ['#ff2d55', '#ff9500', '#ffcc00', '#4cd964', '#5ac8fa', '#2f6bff', '#af52de', '#ff3b30', '#ffffff', '#00e5c7'];
    var STORAGE_KEY = 'dvdScreensaverCornerHits';

    var cfg = extend({}, DEFAULTS);
    var lastActivity = Date.now();
    var active = null; // state of the running screensaver, or null

    function extend(target) {
        for (var i = 1; i < arguments.length; i++) {
            var src = arguments[i];
            if (!src) { continue; }
            for (var k in src) {
                if (Object.prototype.hasOwnProperty.call(src, k) && src[k] !== null && src[k] !== undefined) {
                    target[k] = src[k];
                }
            }
        }
        return target;
    }

    // The server answers in PascalCase; the script uses camelCase (also inside the logo list).
    function normalize(obj) {
        if (Array.isArray(obj)) { return obj.map(normalize); }
        if (!obj || typeof obj !== 'object') { return obj; }
        var out = {};
        for (var k in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, k)) {
                out[k.charAt(0).toLowerCase() + k.slice(1)] = normalize(obj[k]);
            }
        }
        return out;
    }

    function loadConfig() {
        if (!window.fetch) { return Promise.resolve(); }
        return fetch(base + 'Config', { cache: 'no-store' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (json) { if (json) { cfg = extend({}, DEFAULTS, normalize(json)); } })
            .catch(function () { /* keep the last settings */ });
    }

    // What kind of device this is: 'Desktop', 'Tv' or 'Mobile' (as in the runOn... settings).
    function deviceType() {
        var ua = navigator.userAgent || '';
        // Jellyfin's TV layout counts as a TV, so a PC set up for the living room does too.
        if (/(^|\s)layout-tv(\s|$)/.test(document.documentElement.className) ||
            /\bTV\b|SmartTV|GoogleTV|AppleTV|HbbTV|Tizen|Web0S|webOS|NetCast|BRAVIA|VIDAA|CrKey|\bAFT[A-Z0-9]+|Xbox|PlayStation/i.test(ua)) {
            return 'Tv';
        }
        if (/Windows NT/.test(ua)) { return 'Desktop'; }
        // An iPad says it is a Mac, but no Mac has a touch screen.
        if (/Android|iPhone|iPad|iPod|Mobile|Tablet|Silk/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
            return 'Mobile';
        }
        return 'Desktop';
    }

    function allowedHere() {
        return !!cfg.enabled && cfg['runOn' + deviceType()] !== false;
    }

    function mediaPlaying(selector) {
        var els = document.querySelectorAll(selector);
        for (var i = 0; i < els.length; i++) {
            if (!els[i].paused && !els[i].ended) { return true; }
        }
        return false;
    }

    function cornerHits() {
        try { return parseInt(localStorage.getItem(STORAGE_KEY), 10) || 0; } catch (e) { return 0; }
    }

    function saveCornerHits(n) {
        try { localStorage.setItem(STORAGE_KEY, String(n)); } catch (e) { /* private mode */ }
    }

    function escapeXml(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function pickColor(current) {
        var c;
        do { c = COLORS[Math.floor(Math.random() * COLORS.length)]; } while (c === current);
        return c;
    }

    // ---- logo -------------------------------------------------------------

    // Blank retro logos: no wording. Drawn in currentColor (recoloured on each bounce),
    // lighter shades of it via opacity, and black cut-outs.
    var RETRO_LOGOS = (function () {
        var uid = 0;

        function svg(w, h, body) {
            return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="100%" style="display:block;overflow:visible">' + body + '</svg>';
        }

        function spokes(cx, cy, r, n, w) {
            var out = '';
            for (var i = 0; i < n; i++) {
                out += '<rect x="' + (cx - w / 2) + '" y="' + (cy - r) + '" width="' + w + '" height="' + r + '" fill="#000" transform="rotate(' + (i * 360 / n) + ' ' + cx + ' ' + cy + ')"/>';
            }
            return out;
        }

        // A shiny disc with grooves and a rainbow-ish sheen made of opacity bands.
        function disc() {
            var rings = '';
            for (var r = 40; r <= 94; r += 6) {
                rings += '<circle cx="100" cy="100" r="' + r + '" fill="none" stroke="#000" stroke-opacity="' + (r % 12 ? 0.14 : 0.28) + '" stroke-width="1.2"/>';
            }
            return svg(200, 200,
                '<circle cx="100" cy="100" r="98" fill="currentColor"/>' +
                '<circle cx="100" cy="100" r="70" fill="#000" fill-opacity=".08"/>' +
                rings +
                '<path d="M100 100 L31 31 A98 98 0 0 1 72 6 Z" fill="#fff" fill-opacity=".32"/>' +
                '<path d="M100 100 L52 14 A98 98 0 0 1 61 10 Z" fill="#fff" fill-opacity=".25"/>' +
                '<path d="M100 100 L169 169 A98 98 0 0 1 128 194 Z" fill="#fff" fill-opacity=".2"/>' +
                '<circle cx="100" cy="100" r="30" fill="#000" fill-opacity=".45"/>' +
                '<circle cx="100" cy="100" r="22" fill="currentColor"/>' +
                '<circle cx="100" cy="100" r="22" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="2"/>' +
                '<circle cx="100" cy="100" r="9" fill="#000"/>');
        }

        // A VHS tape seen from above: ridged lid, two clear windows with reels, centre label, tab.
        function vhs() {
            var id = 'rvh' + (++uid);
            function teeth(cx, cy) {
                var out = '';
                for (var i = 0; i < 6; i++) {
                    out += '<rect x="' + (cx - 1.6) + '" y="' + (cy - 12) + '" width="3.2" height="5" fill="#000" transform="rotate(' + (i * 60) + ' ' + cx + ' ' + cy + ')"/>';
                }
                return out;
            }
            function reelWindow(x, reelX, tapeR, n) {
                return '<clipPath id="' + id + n + '"><rect x="' + x + '" y="52" width="72" height="80" rx="9"/></clipPath>' +
                    '<rect x="' + x + '" y="52" width="72" height="80" rx="9" fill="#000"/>' +
                    '<g clip-path="url(#' + id + n + ')">' +
                    // wound tape, a ring for the spool flange, then the hub
                    '<circle cx="' + reelX + '" cy="92" r="' + tapeR + '" fill="currentColor" fill-opacity=".38"/>' +
                    '<circle cx="' + reelX + '" cy="92" r="46" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="2"/>' +
                    '<circle cx="' + reelX + '" cy="92" r="12" fill="currentColor"/>' + teeth(reelX, 92) +
                    '<circle cx="' + reelX + '" cy="92" r="4" fill="#000"/>' +
                    // glare on the plastic
                    '<path d="M' + (x + 8) + ' 132 L' + (x + 44) + ' 52 H' + (x + 58) + ' L' + (x + 22) + ' 132 Z" fill="#fff" fill-opacity=".12"/>' +
                    '</g>' +
                    '<rect x="' + x + '" y="52" width="72" height="80" rx="9" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="3"/>';
            }
            var ridges = '';
            for (var x = 12; x < 290; x += 6) {
                ridges += '<rect x="' + x + '" y="12" width="2.5" height="16" fill="#000" fill-opacity=".18"/>';
            }
            var lines = '';
            for (var y = 82; y <= 118; y += 12) {
                lines += '<rect x="114" y="' + y + '" width="72" height="1.6" fill="currentColor" fill-opacity=".35"/>';
            }
            return svg(300, 168,
                '<defs></defs>' +
                '<rect x="4" y="4" width="292" height="160" rx="8" fill="currentColor"/>' +
                // lid: ridged band along the top with stepped ends
                '<path d="M4 34 H18 V30 H282 V34 H296" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="3"/>' +
                ridges +
                reelWindow(22, 70, 40, 'a') + reelWindow(206, 246, 22, 'b') +
                // centre label
                '<rect x="104" y="48" width="92" height="88" rx="5" fill="#000"/>' +
                '<rect x="110" y="54" width="80" height="18" rx="2" fill="currentColor" fill-opacity=".85"/>' +
                '<path d="M110 72 H190 L190 66 Z" fill="#000" fill-opacity=".25"/>' +
                lines +
                // tab under the label
                '<rect x="134" y="142" width="32" height="12" rx="6" fill="#000" fill-opacity=".55"/>' +
                // bottom edge
                '<rect x="4" y="156" width="292" height="8" rx="4" fill="#000" fill-opacity=".2"/>');
        }

        // A CRT television with rabbit-ear antennas.
        function tv() {
            var id = 'rtv' + (++uid);
            var scan = '';
            for (var y = 70; y <= 180; y += 6) {
                scan += '<rect x="24" y="' + y + '" width="164" height="2" fill="currentColor" fill-opacity=".09"/>';
            }
            var grill = '';
            for (var g = 136; g <= 180; g += 8) {
                grill += '<rect x="206" y="' + g + '" width="32" height="3.5" rx="1.5" fill="#000"/>';
            }
            return svg(260, 232,
                '<defs><clipPath id="' + id + '"><rect x="24" y="66" width="164" height="122" rx="24"/></clipPath></defs>' +
                '<path d="M130 52 L78 8 M130 52 L186 12" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>' +
                '<circle cx="78" cy="8" r="6" fill="currentColor"/><circle cx="186" cy="12" r="6" fill="currentColor"/>' +
                '<path d="M106 52 A24 16 0 0 1 154 52 Z" fill="currentColor"/>' +
                '<rect x="6" y="50" width="248" height="166" rx="20" fill="currentColor"/>' +
                '<rect x="24" y="66" width="164" height="122" rx="24" fill="#000"/>' +
                '<g clip-path="url(#' + id + ')">' + scan +
                '<path d="M38 80 Q90 70 150 76 Q100 86 44 116 Z" fill="#fff" fill-opacity=".16"/></g>' +
                '<rect x="24" y="66" width="164" height="122" rx="24" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="6" transform="translate(0 0)"/>' +
                // knobs and speaker
                '<circle cx="222" cy="86" r="14" fill="#000"/><circle cx="222" cy="86" r="8" fill="currentColor"/><rect x="220.5" y="76" width="3" height="8" fill="#000"/>' +
                '<circle cx="222" cy="118" r="9" fill="#000"/><circle cx="222" cy="118" r="4.5" fill="currentColor"/>' +
                grill +
                '<rect x="30" y="216" width="26" height="12" rx="3" fill="currentColor"/><rect x="204" y="216" width="26" height="12" rx="3" fill="currentColor"/>');
        }

        // A film reel with a strip of film curling away from it.
        function reel() {
            var holes = '';
            for (var i = 0; i < 6; i++) {
                var a = (i * 60 - 90) * Math.PI / 180;
                holes += '<circle cx="' + (80 + 42 * Math.cos(a)).toFixed(1) + '" cy="' + (80 + 42 * Math.sin(a)).toFixed(1) + '" r="16" fill="#000"/>';
            }
            var sprockets = '';
            var frames = '';
            for (var x = 120; x <= 290; x += 13) {
                sprockets += '<rect x="' + x + '" y="130" width="6.5" height="5" rx="1.2" fill="#000"/><rect x="' + x + '" y="156" width="6.5" height="5" rx="1.2" fill="#000"/>';
            }
            for (var f = 128; f <= 270; f += 36) {
                frames += '<rect x="' + f + '" y="138" width="30" height="15" rx="1.5" fill="#000" fill-opacity=".5"/>';
            }
            return svg(312, 170,
                '<path d="M70 124 H296 Q306 124 306 134 V158 Q306 166 296 166 H70 Z" fill="currentColor"/>' + sprockets + frames +
                '<circle cx="80" cy="80" r="76" fill="currentColor"/>' +
                '<circle cx="80" cy="80" r="69" fill="none" stroke="#000" stroke-width="3"/>' +
                '<circle cx="80" cy="80" r="62" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.5"/>' +
                holes +
                '<circle cx="80" cy="80" r="11" fill="#000"/><circle cx="80" cy="80" r="4" fill="currentColor"/>');
        }

        // A clapperboard with a blank slate.
        function clapper() {
            var stripes = function (y, h) {
                var out = '';
                for (var x = 18; x < 232; x += 44) {
                    out += '<path d="M' + x + ' ' + (y + h) + ' L' + (x + 20) + ' ' + y + ' H' + (x + 42) + ' L' + (x + 22) + ' ' + (y + h) + ' Z" fill="#000"/>';
                }
                return out;
            };
            return svg(250, 250, '<g transform="translate(0 22)">' +
                // open clapper arm, hinged at the bar's top-left corner
                '<g transform="rotate(-14 10 66)"><rect x="10" y="38" width="228" height="28" rx="4" fill="currentColor"/>' + stripes(38, 28) + '</g>' +
                // fixed bar and slate
                '<rect x="10" y="66" width="228" height="28" rx="4" fill="currentColor"/>' + stripes(66, 28) +
                '<rect x="10" y="98" width="228" height="126" rx="8" fill="currentColor"/>' +
                '<rect x="22" y="110" width="204" height="102" rx="4" fill="#000"/>' +
                '<path d="M22 144 H226 M22 178 H226 M124 144 V212" stroke="currentColor" stroke-opacity=".55" stroke-width="2"/>' +
                '<rect x="34" y="122" width="70" height="8" rx="2" fill="currentColor" fill-opacity=".35"/>' +
                '<rect x="34" y="156" width="54" height="8" rx="2" fill="currentColor" fill-opacity=".35"/>' +
                '<rect x="136" y="156" width="54" height="8" rx="2" fill="currentColor" fill-opacity=".35"/>' +
                '<rect x="34" y="190" width="54" height="8" rx="2" fill="currentColor" fill-opacity=".35"/>' +
                '<rect x="136" y="190" width="54" height="8" rx="2" fill="currentColor" fill-opacity=".35"/>' +
                '<circle cx="20" cy="70" r="6" fill="#000"/><circle cx="20" cy="70" r="3" fill="currentColor"/></g>');
        }

        return { disc: disc, vhs: vhs, tv: tv, reel: reel, clapper: clapper };
    })();

    // Elements dropped from custom SVGs: ones that run code or embed documents, <style> (its rules
    // would apply to the whole page and can fetch URLs), and animations (<set>/<animate> can rewrite
    // an href to javascript: after sanitizing).
    var SVG_NS = 'http://www.w3.org/2000/svg';
    var SVG_BLOCKED = ['script', 'foreignobject', 'iframe', 'embed', 'object', 'style',
        'animate', 'animatemotion', 'animatetransform', 'animatecolor', 'set', 'discard'];

    // A CSS value is unsafe if it loads anything but a #fragment in this SVG: url(...) to elsewhere,
    // image-set(...), or CSS escapes (which could spell url( so the checks miss it).
    function unsafeCss(value) {
        var v = String(value).replace(/\s+/g, '').toLowerCase();
        if (v.indexOf('\\') !== -1 || v.indexOf('image-set(') !== -1) { return true; }
        var re = /url\(/g;
        while (re.exec(v)) {
            var rest = v.slice(re.lastIndex);
            if (!/^['"]?#/.test(rest)) { return true; }
        }
        return false;
    }

    // Keeps the safe declarations of a style attribute (editors such as Inkscape put all colours there).
    function cleanStyle(style) {
        return String(style).split(';').filter(function (decl) {
            return /\S/.test(decl) && !unsafeCss(decl);
        }).join(';');
    }

    // Custom SVGs come from the server's settings. Only admins can set them, but strip anything
    // that could run code or load other URLs anyway, since every client renders them.
    function sanitizeSvg(markup) {
        if (!window.DOMParser) { return null; }
        var doc = new DOMParser().parseFromString(String(markup), 'image/svg+xml');
        var root = doc.documentElement;
        // The namespace too: <svg xmlns="http://www.w3.org/1999/xhtml"> is really HTML. Having none at all is fine.
        var ns = root && root.namespaceURI;
        if (!root || root.nodeName.toLowerCase() !== 'svg' || (ns && ns !== SVG_NS) || doc.getElementsByTagName('parsererror').length) { return null; }

        var all = [root].concat(Array.prototype.slice.call(root.getElementsByTagName('*')));
        for (var i = 0; i < all.length; i++) {
            var el = all[i];
            // localName, so a prefixed element (<html:style>) can't slip past.
            var tag = String(el.localName || el.nodeName).toLowerCase();
            var foreign = el.namespaceURI !== SVG_NS && (ns || el.namespaceURI);
            var href = el.getAttribute('href') || el.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || '';
            if (foreign || SVG_BLOCKED.indexOf(tag) !== -1 ||
                (tag === 'use' && String(href).replace(/\s+/g, '').indexOf('#') !== 0)) {
                if (el.parentNode) { el.parentNode.removeChild(el); }
                continue;
            }
            for (var j = el.attributes.length - 1; j >= 0; j--) {
                var attr = el.attributes[j];
                var name = String(attr.localName || attr.name).toLowerCase();
                var value = String(attr.value).replace(/\s+/g, '').toLowerCase();
                if (name.indexOf('on') === 0 ||
                    (name === 'href' && value.indexOf('#') !== 0 && value.indexOf('data:image/') !== 0)) {
                    el.removeAttribute(attr.name);
                } else if (name === 'style') {
                    var style = cleanStyle(attr.value);
                    if (style) { el.setAttribute(attr.name, style); } else { el.removeAttribute(attr.name); }
                } else if (unsafeCss(attr.value)) {
                    // Presentation attributes such as fill="url(https://...)" load URLs too.
                    el.removeAttribute(attr.name);
                }
            }
        }

        if (!root.getAttribute('viewBox')) {
            var w = parseFloat(root.getAttribute('width'));
            var h = parseFloat(root.getAttribute('height'));
            if (w > 0 && h > 0) { root.setAttribute('viewBox', '0 0 ' + w + ' ' + h); }
        }
        root.removeAttribute('width');
        root.removeAttribute('height');
        root.setAttribute('width', '100%');
        root.setAttribute('style', 'display:block;overflow:visible');
        return document.importNode(root, true);
    }

    function findCustom(options, id) {
        var list = options.customLogos || [];
        for (var i = 0; i < list.length; i++) {
            if (list[i] && list[i].id === id) { return list[i]; }
        }
        return null;
    }

    function imageLogo(el, url, tint, width, fallback, done) {
        var img = new Image();
        img.onload = function () {
            var h = Math.round(width * img.naturalHeight / Math.max(1, img.naturalWidth));
            if (tint) {
                var css = 'url("' + String(url).replace(/"/g, '%22') + '")';
                var div = document.createElement('div');
                div.style.cssText = 'width:100%;height:' + h + 'px;background-color:currentColor;' +
                    '-webkit-mask-image:' + css + ';mask-image:' + css + ';' +
                    '-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;';
                el.appendChild(div);
            } else {
                img.style.cssText = 'width:100%;height:auto;display:block;';
                el.appendChild(img);
            }
            done(el);
        };
        img.onerror = fallback;
        img.src = url;
    }

    // Builds the logo element for options.logoStyle and passes it to done (sometimes after an image loads).
    function buildLogo(options, width, done) {
        var el = document.createElement('div');
        el.style.cssText = 'position:absolute;left:0;top:0;will-change:transform;color:#fff;line-height:0;';
        el.style.width = width + 'px';
        var styleId = String(options.logoStyle || 'Classic');
        var style = styleId.toLowerCase();
        var fallback = function () { buildLogo(extend({}, options, { logoStyle: 'Classic' }), width, done); };

        if (style.indexOf('custom:') === 0) {
            var logo = findCustom(options, styleId.slice(7));
            // The server's settings name only the selected logo; its content is fetched (and cached) separately.
            var ref = options.logo;
            if ((!logo || !logo.content) && ref && ref.id === styleId.slice(7) && ref.src) {
                var src = /^https?:\/\//i.test(ref.src) ? ref.src : base + ref.src;
                if (ref.kind === 'svg') {
                    if (!window.fetch) { fallback(); return; }
                    fetch(src)
                        .then(function (r) { if (!r.ok) { throw new Error(r.status); } return r.text(); })
                        .then(function (markup) {
                            var fetched = sanitizeSvg(markup);
                            if (!fetched) { fallback(); return; }
                            el.appendChild(fetched);
                            done(el);
                        })
                        .catch(fallback);
                } else {
                    imageLogo(el, src, !!options.tintImage, width, fallback, done);
                }
                return;
            }
            if (!logo || !logo.content) { fallback(); return; }
            if (logo.kind === 'svg') {
                var node = sanitizeSvg(logo.content);
                if (!node) { fallback(); return; }
                el.appendChild(node);
                done(el);
            } else {
                imageLogo(el, logo.content, !!options.tintImage, width, fallback, done);
            }
            return;
        }

        var text = options.customText || 'DVD';
        var fontSize = Math.max(20, Math.min(78, 230 / Math.max(1, text.length)));
        var svg;
        var retro = style.indexOf('retro') === 0 ? RETRO_LOGOS[style.slice(5)] : null;
        if (retro) {
            svg = retro();
        } else if (style === 'text') {
            svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 80" width="100%" style="display:block">' +
                '<text x="120" y="54" text-anchor="middle" textLength="' + Math.min(228, text.length * fontSize * 0.75) + '" lengthAdjust="spacingAndGlyphs" ' +
                'font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="' + fontSize + '" fill="currentColor">' +
                escapeXml(text) + '</text></svg>';
        } else if (text.replace(/\s+/g, '').toUpperCase() === 'DVD') {
            // Classic with the default text: the DVD logo as the old screensavers showed it, slanted
            // letters over a flat disc with a hole, drawn as paths so it looks the same on every device.
            svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="50 133 400 184" width="100%" style="display:block">' +
                '<path fill="currentColor" d="M89 138H200C206 150 207 172 206 185C205 205 185 232 140 232H66L81 167H120L111 212H135C158' +
                ' 206 167 192 166 182C165 172 160 166 150 163C130 159 100 157 85 157Z"/>' +
                '<path fill="currentColor" d="M196 138H233L252 203L301 138H335L328 157L239 258Z"/>' +
                '<path fill="currentColor" d="M301 138H400C428 138 446 160 445 182C444 205 420 232 380 232H306L322 167H360L350 212H375' +
                'C395 206 408 193 406 180C404 170 398 162 385 159C365 157 340 157 328 157Z"/>' +
                '<path fill="currentColor" fill-rule="evenodd" d="M55 285A185 27 0 1 0 425 285A185 27 0 1 0 55 285ZM184 281A53 11 0 1 0' +
                ' 290 281A53 11 0 1 0 184 281Z"/>' +
                '</svg>';
        } else {
            // Classic with your own text: heavy slanted lettering over a flat disc, the late-90s look.
            svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 130" width="100%" style="display:block">' +
                '<g transform="skewX(-12) translate(14 0)">' +
                '<text x="120" y="72" text-anchor="middle" textLength="' + Math.min(220, text.length * 70) + '" lengthAdjust="spacingAndGlyphs" ' +
                'font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="80" fill="currentColor">' +
                escapeXml(text) + '</text></g>' +
                '<ellipse cx="120" cy="104" rx="104" ry="19" fill="currentColor"/>' +
                '<ellipse cx="120" cy="104" rx="22" ry="5" fill="#000"/>' +
                '</svg>';
        }
        el.innerHTML = svg;
        done(el);
    }

    // A small static copy of a logo, for the settings page.
    function renderThumbnail(options, width, color) {
        var holder = document.createElement('div');
        holder.style.cssText = 'position:relative;width:' + width + 'px;';
        buildLogo(options, width, function (el) {
            el.style.position = 'static';
            el.style.color = color || '#fff';
            holder.innerHTML = '';
            holder.appendChild(el);
        });
        return holder;
    }

    // ---- screensaver ------------------------------------------------------

    function start(overrides) {
        if (active) { return; }
        var options = extend({}, cfg, overrides ? normalize(overrides) : null);

        var overlay = document.createElement('div');
        overlay.className = 'dvdScreensaver';
        overlay.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;background:#000;z-index:2147483000;' +
            'overflow:hidden;cursor:none;opacity:0;transition:opacity .6s ease;';

        var counter = document.createElement('div');
        counter.style.cssText = 'position:absolute;right:2vw;bottom:2vh;font:600 clamp(12px,1.6vw,22px)/1 Arial,Helvetica,sans-serif;' +
            'color:rgba(255,255,255,.35);letter-spacing:.05em;pointer-events:none;';
        counter.style.display = options.showCornerCounter ? 'block' : 'none';
        overlay.appendChild(counter);

        var state = {
            overlay: overlay,
            counter: counter,
            options: options,
            logo: null,
            x: 0, y: 0, vx: 0, vy: 0,
            color: null,
            last: 0,
            raf: 0,
            startedAt: Date.now(),
            pointerStart: null
        };
        active = state;
        updateCounter(state);

        document.body.appendChild(overlay);
        // Force a style flush so the fade-in runs.
        void overlay.offsetWidth;
        overlay.style.opacity = '1';

        var width = Math.max(90, window.innerWidth * Math.max(3, Math.min(60, Number(options.logoSize) || 18)) / 100);
        buildLogo(options, Math.round(width), function (logo) {
            if (active !== state) { return; }
            state.logo = logo;
            overlay.appendChild(logo);
            state.color = pickColor(null);
            logo.style.color = state.color;

            var maxX = Math.max(0, overlay.clientWidth - logo.offsetWidth);
            var maxY = Math.max(0, overlay.clientHeight - logo.offsetHeight);
            state.x = Math.random() * maxX;
            state.y = Math.random() * maxY;
            state.vx = Math.random() < 0.5 ? -1 : 1;
            state.vy = Math.random() < 0.5 ? -1 : 1;
            state.last = 0;
            state.raf = requestAnimationFrame(function (t) { frame(state, t); });
        });
    }

    function updateCounter(state) {
        var n = cornerHits();
        state.counter.textContent = n === 1 ? '1 corner hit' : n + ' corner hits';
    }

    function frame(state, t) {
        if (active !== state) { return; }
        var dt = state.last ? Math.min(0.1, (t - state.last) / 1000) : 0;
        state.last = t;

        var logo = state.logo;
        var maxX = Math.max(0, state.overlay.clientWidth - logo.offsetWidth);
        var maxY = Math.max(0, state.overlay.clientHeight - logo.offsetHeight);
        // Speed is set for a 1080p screen; scale so it looks the same on any screen.
        var speed = (Number(state.options.speed) || 180) * (state.overlay.clientHeight / 1080);
        var step = speed * dt;

        state.x += state.vx * step;
        state.y += state.vy * step;

        var hitX = false;
        var hitY = false;
        if (state.x <= 0) { state.x = 0; state.vx = 1; hitX = true; } else if (state.x >= maxX) { state.x = maxX; state.vx = -1; hitX = true; }
        if (state.y <= 0) { state.y = 0; state.vy = 1; hitY = true; } else if (state.y >= maxY) { state.y = maxY; state.vy = -1; hitY = true; }

        // Count it as a corner if the other wall is within a couple of frames of travel.
        var tolerance = Math.max(2, step * 2);
        if (hitX && !hitY && (state.y <= tolerance || state.y >= maxY - tolerance)) { hitY = true; }
        if (hitY && !hitX && (state.x <= tolerance || state.x >= maxX - tolerance)) { hitX = true; }

        if (hitX || hitY) {
            state.color = pickColor(state.color);
            logo.style.color = state.color;
        }
        if (hitX && hitY) { corner(state); }

        logo.style.transform = 'translate3d(' + state.x.toFixed(1) + 'px,' + state.y.toFixed(1) + 'px,0)';
        state.raf = requestAnimationFrame(function (next) { frame(state, next); });
    }

    function corner(state) {
        saveCornerHits(cornerHits() + 1);
        updateCounter(state);
        var flash = document.createElement('div');
        flash.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;background:' + state.color +
            ';opacity:.35;transition:opacity 1.2s ease;pointer-events:none;';
        state.overlay.appendChild(flash);
        void flash.offsetWidth;
        flash.style.opacity = '0';
        setTimeout(function () { if (flash.parentNode) { flash.parentNode.removeChild(flash); } }, 1300);
    }

    function stop() {
        var state = active;
        if (!state) { return; }
        active = null;
        cancelAnimationFrame(state.raf);
        state.overlay.style.opacity = '0';
        setTimeout(function () {
            if (state.overlay.parentNode) { state.overlay.parentNode.removeChild(state.overlay); }
        }, 400);
        lastActivity = Date.now();
    }

    // ---- input ------------------------------------------------------------

    function onInput(e) {
        if (!active) {
            lastActivity = Date.now();
            return;
        }

        // The overlay just appeared: ignore the stray events that come with it.
        if (Date.now() - active.startedAt < 800) {
            if (e.type === 'mousemove' || e.type === 'pointermove') { return; }
        }

        if (e.type === 'mousemove' || e.type === 'pointermove') {
            // Only a real move ends it, not a nudge of the desk.
            if (!active.pointerStart) {
                active.pointerStart = { x: e.clientX, y: e.clientY };
                return;
            }
            var dx = e.clientX - active.pointerStart.x;
            var dy = e.clientY - active.pointerStart.y;
            if (dx * dx + dy * dy < 30 * 30) { return; }
        }

        // Swallow the key or click that wakes the screen, so it doesn't also act on the page behind.
        if (e.type !== 'mousemove' && e.type !== 'pointermove' && e.type !== 'wheel' && e.cancelable) {
            e.preventDefault();
            e.stopPropagation();
            if (e.stopImmediatePropagation) { e.stopImmediatePropagation(); }
        }
        stop();
    }

    ['mousemove', 'pointermove', 'mousedown', 'pointerdown', 'click', 'keydown', 'touchstart', 'wheel'].forEach(function (type) {
        window.addEventListener(type, onInput, { capture: true, passive: false });
    });

    function tick() {
        if (active || !allowedHere()) { return; }
        if (document.visibilityState && document.visibilityState !== 'visible') { lastActivity = Date.now(); return; }
        if (mediaPlaying('video') || (!cfg.runDuringMusic && mediaPlaying('audio'))) { lastActivity = Date.now(); return; }

        var idleMs = Math.max(0.1, Number(cfg.idleMinutes) || 5) * 60000;
        if (Date.now() - lastActivity >= idleMs) {
            // Pick up settings changed since the page loaded, then start.
            loadConfig().then(function () { if (allowedHere() && !active) { start(); } });
            lastActivity = Date.now(); // avoid starting twice while the fetch runs
        }
    }

    window.DvdScreensaver = {
        start: start,
        stop: stop,
        reloadConfig: loadConfig,
        deviceType: deviceType,
        builtInLogos: BUILT_IN,
        renderThumbnail: function (options, width, color) { return renderThumbnail(normalize(options), width, color); },
        resetCornerHits: function () { saveCornerHits(0); }
    };

    loadConfig();
    setInterval(tick, 1000);
})();
