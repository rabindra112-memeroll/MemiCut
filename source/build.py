#!/usr/bin/env python3
"""Assemble index.html from the MemiCut engine source (repo-root static app)."""
import base64, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent   # source/
REPO = ROOT.parent                               # repository root
SRC = ROOT / 'src'
ASSETS = ROOT / 'assets'
OUT = REPO / 'index.html'
ORIGIN = SRC / 'origin.html'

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

    head = head_prefix
    head = head.replace('<html lang="hi-Latn"', '<html lang="en"')
    head = re.sub(r'<meta name="theme-color" content="[^"]*">', '<meta name="theme-color" content="#05070C">', head, count=1)
    head = head.replace('content="Crea Motion"', 'content="MemiCut"')
    head = re.sub(r'<meta name="description" content="[^"]*">',
                  '<meta name="description" content="MemiCut — offline, lag-free video editor for creators: templates, effects, keyframes, AI tools, community presets.">', head, count=1)
    head = re.sub(r'<title>.*?</title>', '<title>MemiCut</title>', head, count=1, flags=re.S)
    head = re.sub(r'<meta name="claude:search" content="[^"]*">',
                  '<meta name="claude:search" content="MemiCut is a mobile video editor with a blue, cyan, black and white theme. It has Simple, Pro and Motion modes, templates, layered timeline, keyframes, effects, filters, LUTs, transitions, text animations, beat sync, on-device AI tools and MP4 export, plus a community library synced from Supabase.">', head, count=1)
    head = re.sub(r'<link rel="icon"[^>]*>', f'<link rel="icon" type="image/png" href="{icon_uri}">', head, count=1)
    head = re.sub(r'<link rel="apple-touch-icon"[^>]*>', f'<link rel="apple-touch-icon" href="{icon_uri}">', head, count=1)
    head = head.replace('<meta name="apple-mobile-web-app-title" content="Crea Motion">', '<meta name="apple-mobile-web-app-title" content="MemiCut">')
    head = head.replace('content="Crea Motion"', 'content="MemiCut"')
    if '<meta name="application-name"' in head:
        head = re.sub(r'<meta name="application-name" content="[^"]*">', '<meta name="application-name" content="MemiCut">', head, count=1)

    base_css = read(SRC / 'base.css')
    theme_css = read(SRC / 'theme.css')
    font_b64 = read(ASSETS / 'font.b64').strip()
    theme_css = theme_css.replace('__JAKARTA_B64__', font_b64)

    css = base_css + '\n\n' + theme_css

    splash_svg = f'<img src="{icon_uri}" alt="MemiCut" width="132" height="132">'
    body_head = f'''</head>
<body>
<div id="app"></div>
<div class="splash" id="splash" role="img" aria-label="MemiCut">{splash_svg}</div>
<noscript><div style="padding:32px;color:#F8FAFC;font-family:sans-serif">Turn on JavaScript to run MemiCut.</div></noscript>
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
    marker_lut = '/* ---- 30_render.js ---- */'
    marker_comm = '/* ---- 60_projects.js ---- */'
    marker_boot = '/* ---- 99_boot.js ---- */'
    assert marker_lut in app_js and marker_comm in app_js and marker_boot in app_js
    app_js = app_js.replace(marker_lut, luts_js + '\n' + marker_lut, 1)
    app_js = app_js.replace(marker_comm, comm_js + '\n' + marker_comm, 1)
    app_js = app_js.replace(marker_boot, next_js + '\n' + marker_boot, 1)
    html = head + '<style>\n' + css + '\n</style>' + body_head + assets + '<script>\n' + i18n_data + i18n_js + '\n</script>\n<script>\n' + app_js + '</script>\n</body>\n</html>\n'
    OUT.write_text(html, encoding='utf-8')
    print(f'built {OUT} ({len(html):,} chars)')

    # PWA assets for GitHub Pages / any static host (repo root)
    import shutil
    for name in ['manifest.webmanifest', 'sw.js']:
        shutil.copy2(ROOT / name, REPO / name)
    for name in ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png']:
        shutil.copy2(ASSETS / name, REPO / name)
    shutil.copy2(ASSETS / 'icon-512.png', REPO / 'MemiCut-icon-512.png')

if __name__ == '__main__':
    main()
