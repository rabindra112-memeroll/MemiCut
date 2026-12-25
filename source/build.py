#!/usr/bin/env python3
"""Assemble MemiCut.html from the extracted Crea engine + MemiCut source."""
import base64, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent   # source/
SRC = ROOT / 'src'
REPO = ROOT.parent
OUT = REPO / 'index.html'
ORIGIN = SRC / 'origin.html'
ASSETS = ROOT / 'assets'

def read(p):
    return pathlib.Path(p).read_text(encoding='utf-8')

def main():
    origin = read(ORIGIN)
    a_style = origin.find('<style>')
    b_style = origin.find('</style>', a_style)
    head_prefix = origin[:a_style]
    body_to_assets = origin[b_style + len('</style>'):]
    asset_start = body_to_assets.find('<script type="text/plain" id="asset-font-anton-latin-400">')
    assert asset_start >= 0
    asset_region = body_to_assets[asset_start:]
    m = re.search(r'<script>\s*\n"use strict";', asset_region)
    assert m, 'app script start not found'
    assets = asset_region[:m.start()]

    icon_b64 = base64.b64encode((ASSETS / 'icon-512.png').read_bytes()).decode('ascii')
    icon_uri = 'data:image/png;base64,' + icon_b64

    def make_head(edition):
        app = 'MemiCut Lite' if edition == 'lite' else 'Memi Motion'
        desc = ('MemiCut Lite — fast, light offline video & photo editor for every phone (Simple + Pro-lite).' if edition == 'lite'
                else 'Memi Motion — full Alight Motion-style video editor with XML/CC, Motion Lab, CapCut-style effects, Photo Editor, AI Thumbnail Maker and downloadable packs.')
        head = head_prefix
        head = head.replace('<html lang="hi-Latn"', '<html lang="en"')
        head = re.sub(r'<meta name="theme-color" content="[^"]*">', '<meta name="theme-color" content="#05070C">', head, count=1)
        head = head.replace('content="Crea Motion"', f'content="{app}"')
        head = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{desc}">', head, count=1)
        head = re.sub(r'<title>.*?</title>', f'<title>{app}</title>', head, count=1, flags=re.S)
        head = re.sub(r'<meta name="claude:search" content="[^"]*">',
                      f'<meta name="claude:search" content="{app} is a mobile video and photo editor with a blue, cyan, black and white theme. Modes Simple/Pro/Motion (Motion in full app only), templates, layers, keyframes, Alight Motion and CapCut style downloadable effect packs, XML/CC library + Alight Motion XML importer, masks, animations, AI Thumbnail Maker, Photo Editor, Smart Scene Cut, fast export and community library.">', head, count=1)
        head = re.sub(r'<link rel="icon"[^>]*>', f'<link rel="icon" type="image/png" href="{icon_uri}">', head, count=1)
        head = re.sub(r'<link rel="apple-touch-icon"[^>]*>', f'<link rel="apple-touch-icon" href="{icon_uri}">', head, count=1)
        head = head.replace('<meta name="apple-mobile-web-app-title" content="Crea Motion">', f'<meta name="apple-mobile-web-app-title" content="{app}">')
        head = head.replace('content="Crea Motion"', f'content="{app}"')
        if '<meta name="application-name"' in head:
            head = re.sub(r'<meta name="application-name" content="[^"]*">', f'<meta name="application-name" content="{app}">', head, count=1)
        return head

    head = make_head('motion')

    base_css = read(SRC / 'base.css')
    theme_css = read(SRC / 'theme.css')
    font_b64 = read(ASSETS / 'font.b64').strip()
    theme_css = theme_css.replace('__JAKARTA_B64__', font_b64)

    css = base_css + '\n\n' + theme_css

    def make_body_head(edition):
        app = 'MemiCut Lite' if edition == 'lite' else 'Memi Motion'
        if edition == 'lite':
            wordmark = 'Memi<b>Cut</b> <span class="splash-lite">Lite</span>'
            tagline = 'Basic editor · Manhwa recap &amp; explanation'
        else:
            wordmark = 'Memi <b>Motion</b>'
            tagline = 'Offline video &amp; photo studio'
        splash_svg = f'<div class="splash-inner"><img src="{icon_uri}" alt="{app}" width="112" height="112"><div class="splash-name">{wordmark}</div><div class="splash-tag">{tagline}</div></div>'
        return f'''</head>
<body>
<div id="app"></div>
<div class="splash" id="splash" role="img" aria-label="{app}">{splash_svg}</div>
<noscript><div style="padding:32px;color:#F8FAFC;font-family:sans-serif">Turn on JavaScript to run {app}.</div></noscript>
'''

    # Reverse dictionary for the runtime Hinglish switch (English -> Hinglish).
    import json
    rev = {}
    tdir = SRC / 'i18n'
    files = sorted(tdir.glob('tr*.tsv')) + sorted(tdir.glob('extra*.tsv'))
    for tf in files:
        for line in tf.read_text(encoding='utf-8').splitlines():
            if not line.strip() or '\t' not in line:
                continue
            a, b = line.split('\t', 1)
            # tr*.tsv are Hinglish → English; extra*.tsv are hand-written English → Hinglish overrides.
            hi, en = (a, b) if tf.name.startswith('tr') else (b, a)
            if not en or not hi:
                continue
            # The TSV stores literal backslash-n sequences; DOM text carries real newlines.
            en_s = en.replace('\\n', '\n')
            hi_s = hi.replace('\\n', '\n')
            rev[en_s] = hi_s
    # Keep English UI language names stable so the selector is always understandable.
    for keep in ('English', 'Hinglish', 'MemiCut', 'Motion Lab', 'Simple', 'Pro', 'Motion', 'Video', 'Audio', 'Text', 'Effects', 'Captions', 'Templates', 'Projects', 'Home', 'AI', 'Settings', 'Export', 'Share', 'Delete', 'Cancel', 'Save', 'Apply', 'Done', 'Name', 'Size', 'Format', 'Language', 'Style', 'Position', 'Volume', 'Speed', 'Opacity', 'Font', 'Filters', 'Adjust', 'Motion'):
        rev.pop(keep, None)
    # explicit values for labels we want translated even though they are short
    rev.update({'Done': 'Ho gaya', 'Remove': 'Hatao', 'All': 'Saare', 'Top': 'Upar', 'Bottom': 'Neeche', 'Middle': 'Beech', 'Name': 'Naam', 'Next': 'Aage'})
    # do not translate the language-choice names / brand
    for keep in ('English', 'Hinglish', 'MemiCut', 'Motion Lab'):
        rev.pop(keep, None)
    i18n_data = 'window.__MC_REV = ' + json.dumps(rev, ensure_ascii=False) + ';\nwindow.__MC_ICON_URI = ' + json.dumps(icon_uri) + ';\n'
    i18n_js = read(SRC / 'i18n.js')

    app_js = read(SRC / 'app.js')
    luts_js = read(SRC / 'luts.js')
    comm_js = read(SRC / 'community.js')
    next_js = read(SRC / 'next.js')
    v3_js = read(SRC / 'v3.js')
    marker_lut = '/* ---- 30_render.js ---- */'
    marker_comm = '/* ---- 60_projects.js ---- */'
    marker_boot = '/* ---- 99_boot.js ---- */'
    assert marker_lut in app_js and marker_comm in app_js and marker_boot in app_js
    app_js = app_js.replace(marker_lut, luts_js + '\n' + marker_lut, 1)
    app_js = app_js.replace(marker_comm, comm_js + '\n' + marker_comm, 1)
    app_js = app_js.replace(marker_boot, next_js + '\n' + v3_js + '\n' + marker_boot, 1)

    # Lite edition: strip the local TensorFlow.js AI stack (TF.js, U2-Net background remover, ESRGAN upscalers).
    # Those offline models are ~7.3 MB base64 and are only used by Memi Motion's advanced BG remover / upscaler.
    LITE_SKIP_ASSETS = {
        'asset-tfjs', 'asset-u2net-graph', 'asset-u2net-weights',
        'asset-esrgan-x2-model', 'asset-esrgan-x2-weights', 'asset-esrgan-x4-model', 'asset-esrgan-x4-weights',
    }
    def assets_for(edition):
        if edition != 'lite':
            return assets
        out = assets
        for aid in LITE_SKIP_ASSETS:
            out = re.sub(r'\n?<script type="text/plain" id="' + re.escape(aid) + r'">.*?</script>', '', out, flags=re.S)
        return out

    def build_html(edition):
        hd = make_head(edition)
        bh = make_body_head(edition)
        ed = 'lite' if edition == 'lite' else 'motion'
        inject = '<script>window.__MC_EDITION=' + json.dumps(ed) + ';</script>\n'
        return hd + '<style>\n' + css + '\n</style>' + bh + assets_for(edition) + inject + '<script>\n' + i18n_data + i18n_js + '\n</script>\n<script>\n' + app_js + '</script>\n</body>\n</html>\n'

    html_full = build_html('motion')
    html_lite = build_html('lite')

    # Full app = Memi Motion (root index.html keeps existing link working); Lite = memicut-lite.html
    outputs = {
        OUT: html_full,
        REPO / 'lite.html': html_lite,
    }
    for path, html in outputs.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(html, encoding='utf-8')
        print(f'built {path} ({len(html):,} chars)')

    # Publish pack JSON files (fetched by the Store with embedded fallback when offline)
    packs = {
        'am_grade': ['am_lift', 'am_exposure', 'am_brightcont2', 'am_satvib', 'am_channelmap', 'am_highlightshadow', 'am_colortemperature', 'am_threshold', 'am_spectralmap', 'am_gradientoverlay2', 'am_edgeglow', 'am_longshadow2', 'am_fade', 'am_softglow', 'am_glow', 'am_rays'],
        'am_blur': ['am_gaussianblur', 'am_innerblur', 'am_zoomblur3', 'am_motionblur3', 'am_motionblur', 'am_motionblur2', 'am_motionblur4', 'am_dblur', 'am_sharpen', 'am_streaks'],
        'am_warp': ['am_tile', 'am_randomdisplace', 'am_fractalwarp4', 'am_wavewarp2', 'am_turbulentdisplace3', 'am_circularripple', 'am_displacemaprad', 'am_pinchbulge2', 'am_pinchbulge', 'am_stretchsegment', 'am_wipe2'],
        'am_motion': ['am_flicker2', 'am_blink2', 'am_oscillate3', 'am_magnifybg', 'am_rgbsep', 'am_textspacing', 'am_texttransform'],
        'capcut_fx': ['fx_cap_anime', 'fx_cap_fire', 'fx_cap_cyber', 'fx_cap_vintage', 'fx_cap_dream', 'fx_cap_hdr', 'fx_cap_noir', 'fx_cap_soft'],
        'capcut_filters': [],
        'fonts_extra': [], 'stickers_extra': [], 'cc_pack': [],
    }
    pack_names = {'am_grade': 'AM Colour & Grade', 'am_blur': 'AM Blur & Focus', 'am_warp': 'AM Distort & Warp', 'am_motion': 'AM Motion & Animated FX', 'capcut_fx': 'CapCut-style Effects', 'capcut_filters': 'CapCut-style Filters', 'fonts_extra': 'Creator Font Pack', 'stickers_extra': 'Anime Sticker Pack', 'cc_pack': 'Pre-made CC Library Pack'}
    pack_dir = REPO / 'packs'; pack_dir.mkdir(parents=True, exist_ok=True)
    for pid, effs in packs.items():
        payload = {'id': pid, 'name': pack_names[pid], 'version': 1, 'effects': effs, 'filters': [], 'fonts': [], 'stickers': 0, 'cc': False}
        txt = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
        (pack_dir / (pid + '.json')).write_text(txt, encoding='utf-8')

    # PWA assets for GitHub Pages / static host (repo root)
    import shutil
    for name in ['manifest.webmanifest', 'sw.js']:
        try: shutil.copy2(ROOT / name, REPO / name)
        except Exception: pass
    for name in ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png']:
        try: shutil.copy2(ASSETS / name, REPO / name)
        except Exception: pass
    try: shutil.copy2(ASSETS / 'icon-512.png', REPO / 'MemiCut-icon-512.png')
    except Exception: pass

if __name__ == '__main__':
    main()
