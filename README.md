# MemiCut — MemiCut Lite + Memi Motion

**Two apps, one repo, one shared offline engine.**

| Edition | Live web app | What it is |
|---|---|---|
| **MemiCut Lite** | [`lite.html`](https://rabindra112-memeroll.github.io/MemiCut/lite.html) | Light editor for older / low-RAM phones: **Simple + Pro-lite** only (no Motion mode), bundled light effects, basic Photo Editor, light packs only. |
| **Memi Motion** | [`index.html`](https://rabindra112-memeroll.github.io/MemiCut/) | Full Alight Motion-style editor: **Simple + Pro + Motion**, Motion Lab, up to 16 effects per layer, XML/CC library + Alight Motion XML importer, all downloadable Alight Motion & CapCut-style packs, advanced Photo Editor and AI Thumbnail Maker. |

Android floor: **Android 10 (API 29)+**. No Google Play required — APKs are published on **GitHub Releases** (built automatically by GitHub Actions) and are compatible with Obtainium / direct download.

## ✨ What's new in v3.0.0

### Video editor
- **Three modes** (Motion only in Memi Motion): Simple, Pro, Motion + Motion Lab combos.
- **Alight Motion-style downloadable packs** — 47 AM effect IDs mapped + CapCut-style effects & 12 filters:
  - AM Colour & Grade (Lift, Exposure, Brightness/Contrast, Saturation/Vibrance, Channel Mixer, Highlight/Shadow, Colour Temperature, Threshold, Spectral Map, Gradient Overlay, Edge Glow, Long Shadow, Soft Glow, Glow, Fade, Rays)
  - AM Blur & Focus (Gaussian Blur, Inner Blur, Zoom Blur 3, Motion Blur 1–4, Double Blur, Sharpen, Streaks)
  - AM Distort & Warp (Tile, Random Displace, Fractal Warp 4, Wave Warp 2, Turbulent Displace, Pinch/Bulge 1–2, Circular Ripple, Displace Map Radial, Stretch Segment, Wipe)
  - AM Motion FX (Flicker 2, Blink 2, Oscillate 3, Magnify Background, RGB Sep, Text Spacing/Transform)
  - CapCut-style Effects (Anime Glow, Warm Fire, Cyber Neon, Vintage Film, Dream Blur, Crisp HDR, Noir B&W, Soft Skin)
  - CapCut-style Filters — 12 presets
  - Creator Font Pack, Anime Sticker Pack, Pre-made CC Library Pack
- **Effect & Filter Store** — download once, use offline, delete anytime to save storage; packs are verified and stored in IndexedDB. Downloads fetch published files from `/packs/` with embedded offline fallback.
- **CC / XML feature**
  - Built-in CC library (White HDR, After Hours CR7, Tere Vaste, 8bit Thug, Aesthetic Spiritual, Anand Edit, Anime Neon Night) + save your own CC + delete/export.
  - **Own MemiCut XML format** (`<memixml>`) for CC presets and full project XML export/import (in addition to `.crea`).
  - **Alight Motion XML importer** — parses real AM project XML (tested with 6 real CC files, 47 unique effect IDs), maps effects, properties and keyframes, converts text overlays, and shows an **Import Report** for missing media/fonts/unsupported items. 100% AM fidelity is not guaranteed (internal media, custom fonts and paid plugins are not in XML).
  - CC declares required packs → one-tap “Download required packs”.
- **CapCut-style overlay tools**
  - **Animations** for video/photo/overlay/text/shape: 21 In/Out presets, 7 loop, 4 combos.
  - **Mask** tool: linear, mirror, rect, round, ellipse, triangle, star, heart, split; position/size/rotation, feather, expand, roundness, invert, keyframes.
  - **Change BG** (colour / blur original / photo) behind cutout layers; Chroma Key + BG Remove supported.
  - **Enhance & Quality** (offline Retouch / Video quality / AI UHD-style): Auto Enhance, Crisp HD, Soft Portrait, Anime Clear, HDR Punch, Night Bright, B&W + sliders; Upscale ×2/×4 for photos.
  - **Unlink audio** from video to a separate track.
  - **Text behind subject** helper (creates cutout subject above text, or guides green-screen flow).
  - **Object tool** (InShot-style): All / Main tabs, multi-select rows or pick on preview, Front, Move Here, Edit Tracks, Copy, Duplicate, Split, Link element/Unlink, Group/Ungroup, Copy style/Paste style, Delete.
  - **Paste Attributes / Copy Style** across clips.
  - **Multi-select + Group/Ungroup + Link element** transforms apply together.
- **Effect quality recalibrated**: Shake / Cam Shake / Tremble now use natural CapCut/AM-style amplitude + **Subtle / Medium / Strong** presets instead of over-strong default.
- **Quick Styles** (Lite-friendly, also in Full): Anime Edit, Manhwa Recap, Hook Intro, Suspense.
- **Smart Scene Cut** — offline scene detection → creates a project with one clip per scene, or splits the selected clip at cuts.
- **Project Cover / Thumbnail picker** — capture current frame, choose image, or use AI Thumbnail Maker; custom cover survives later edits.
- **AI Thumbnail Maker** (both editions) — Prompt Builder (offline): title/kicker, 5 layouts, 6 expressions, 6 palettes + custom colours, character image (mandatory), auto brand detection + logo refs, style ref, live 16:9 SVG preview, detailed prompt + numbered attachment checklist, fix-prompt chips, history, draft autosave, copy / open ChatGPT / open Gemini. **Direct Gemini image generation** with your own free key, download PNG, set as project cover, edit in Photo Editor; falls back cleanly to Prompt Builder.
- **Audio Cleanup**: noise reduction, auto volume level, 80 Hz low cut, silence detection + trim start/end + markers.
- **Favorites / Recents / Search** in Effects, CC/XML and Store.
- **Export performance**
  - **Smart passthrough** for untouched single clips (copies original H.264/AAC without re-encoding — 1m30s clip in seconds instead of minutes).
  - Hardware-first encoder probing (`prefer-hardware`) with profile fallbacks, Fast (realtime/constant) vs Quality mode.
  - **Export Queue** — queue multiple projects, live progress + ETA, retry/cancel, save completed files.
  - APK phase adds Android foreground service so export survives minimizing the app/screen off.
- **Low-RAM auto profile** — auto enables lighter preview and disables proxies on low-RAM devices, with a banner.
- **About / Legal** — Privacy Policy, Copyright & Content Policy, Community Guidelines; report content/copyright queue; voucher-free links (YouTube ×2, Instagram, GitHub, Discord).

### Photo Editor (both editions; advanced tools in Memi Motion)
- Standalone photo studio: free crop sliders + ratios (Original/1:1/4:3/3:4/4:5/9:16/16:9), rotate 90°, flip H/V.
- Adjust: brightness, contrast, saturation, exposure, temperature, tint, vibrance, sharpen (preview + export parity).
- 14 filters + all 12 CapCut filter pack presets, 8 photo effects (Soft Glow, Dream Blur, Vignette, Film Grain, Light Leak, Neon Edge, Retro Fade).
- Text layer engine: 7 styles (Plain, Outline, Neon, Gradient, 3D, Comic, Curved), 7 fonts, colour/accent, drag on photo; emoji stickers (+ extras from pack).
- **Remove BG** (offline U²-Net) + **Change BG** colour/blur original/photo, PNG transparency export.
- **Auto Enhance** (histogram-based exposure/contrast/colour/sharpen), Upscale ×2/×4 (ESRGAN), **Portrait Retouch** (skin smooth, brighten, denoise, sharpen) and **Clone/Heal + Blur spot Object Eraser** in Memi Motion.
- **AI Photo Edits** (Gemini own key, Memi Motion): object remove, background replace, expand, enhance, anime restyle; explicit tap only, offline tools unaffected.
- **Collage Maker** (2–9 photos, 7 grids, 4 canvas ratios, spacing, radius, background) and **Sizes/Templates** (YouTube Thumbnail, Insta Post/Story, Reels, Meme).
- Saved photo projects + recent list in IndexedDB; export JPG/PNG up to 4K.

### Android APK phase
- Source in [`android/`](android): Android 10+ WebView wrapper with JavaScript bridge (`MemiCutAndroid`), MediaStore saving to `Movies/MemiCut` and `Pictures/MemiCut`, Android share sheet, document picker, mic permission for voiceover, keep-awake + foreground service (`ExportService`) for background export, hardware acceleration, back button → WebView history, external links open browser, **share-to-edit** (`Share → Memi Motion / MemiCut Lite` or Open with) for videos & photos up to 12 MB through the bridge.
- Two flavors: `motion` (`com.memimotion.app`, Memi Motion) and `lite` (`com.memicut.lite`, MemiCut Lite), R8 minify + resource shrink.
- GitHub Actions workflow template [`android/build-apk.workflow.yml`](android/build-apk.workflow.yml): builds both web apps → copies flavor assets → builds both APKs → uploads artifacts → attaches to GitHub Release on `v*` tags. **To enable CI**, an account with `workflow` scope (or the GitHub web UI) must move this file to `.github/workflows/build-apk.yml` — the current automation token only had `repo/gist/read:org` scope. v3.0.0 APKs were built and attached locally with the same Gradle steps.
- Release APKs are debug-keystore-signed for sideloading. For store publishing, replace signing config with your own keystore secrets.

## 📱 Install / try

- **Web (live)**
  - Memi Motion (full): https://rabindra112-memeroll.github.io/MemiCut/
  - MemiCut Lite: https://rabindra112-memeroll.github.io/MemiCut/lite.html
  - Works offline after first load (PWA service worker caches the app + packs).
- **APK**
  - Download from [GitHub Releases](https://github.com/rabindra112-memeroll/MemiCut/releases).
  - Latest stable release: `MemiMotion-v3.0.0.apk` and `MemiCut-Lite-v3.0.0.apk` (built by Actions).
  - Install via GitHub Releases directly or **Obtainium** (tracks GitHub Releases for auto-updates).
- **Community / admin**: Supabase project already configured (publishable key in client; admin login is server-verified via `profiles.role='admin'`, no email embedded).
- **Gemini**: bring your own free key (`AQ.…` auth key or legacy `AIza…`) in Settings → AI. Stored only on device. Image generation availability depends on your key/free quota; Prompt Builder always works offline.

## 🛠 Build from source

```bash
# 1) Web apps (single self-contained HTML files)
cd source
python3 build.py
# → ../index.html (Memi Motion full), ../lite.html (MemiCut Lite), ../packs/*.json

# 2) Android APKs (requires JDK 17 + Android SDK; GitHub Actions does this for you)
mkdir -p android/app/src/motion/assets android/app/src/lite/assets
cp index.html android/app/src/motion/assets/index.html
cp lite.html android/app/src/lite/assets/lite.html
cd android
gradle assembleMotionRelease assembleLiteRelease
```

### Source layout
```
source/
  build.py            # assembles single-file HTMLs from app.js + modules
  src/
    app.js            # core engine: catalog, model, media, MP4 muxer, WebCodecs codec, WebGL renderer, exporter, AI, templates, editor, panels, export UI
    v3.js             # v3 layer: editions, packs/store, CC/XML importer, masks/animations/change BG/Object/Enhance/audio cleanup, AI Thumbnail, Photo Editor, Smart Cut, Quick Styles, Export Queue, Legal, Home
    next.js           # About/Updates/OTA, troubleshooting logs, Cache Manager, Backup & Restore, Import/Export, captions, audio duck/volume keyframes
    community.js      # Supabase community library, submissions, admin moderation
    luts.js           # .cube LUT parser + runtime 3D LUT
    i18n.js + i18n/   # English ⇄ Hinglish runtime translator dictionary
    base.css, theme.css, origin.html (extracted CreaMotion engine + assets/fonts/models)
  assets/ packs/ tools/
android/              # WebView wrapper, 2 product flavors, foreground export service
.github/workflows/    # APK build + release workflow
docs/REQUIREMENTS-NEXT.md  # full requirements/notes history + analysis
packs/                # published pack JSON files fetched by the Store
```
Edit only `source/src/*`, then run `python3 source/build.py`; never hand-edit generated `index.html` / `lite.html`.

## 🔒 Privacy & legal
- All media, projects, photo projects and packs stay in the device's private IndexedDB / localStorage; nothing is uploaded.
- Internet is used only for Community sync (Supabase), update checks/OTA (GitHub), optional Gemini calls triggered by you with your own key, and links you tap.
- See in-app **About → Legal**: Privacy Policy, Copyright & Content Policy, Community Guidelines. In-app pages are the canonical versions.
- MemiCut Lite and Memi Motion are independent apps, not affiliated with or endorsed by Alight Motion, CapCut, InShot, Canva, PicsArt, PixelLab, Wink, Google or YouTube. All trademarks belong to their owners.

## 🔗 Links
- YouTube main: https://youtube.com/@gunxplains
- YouTube backup: https://youtube.com/@rdmanhwarecaps
- Instagram: https://www.instagram.com/gunxplains
- GitHub: https://github.com/rabindra112-memeroll
- Discord: https://discord.gg/PFaAyBzNzb

## Known limits / next
- Alight Motion XML import is **best-effort**: XML files don't contain their media, custom imported fonts or paid plugins; the import report lists anything skipped. Own `<memixml>` CC/project format is fully reliable.
- Direct AI image generation/editing depends on your Gemini model/quota; Prompt Builder works offline.
- Export speed on the web build depends on WebView hardware H.264 encoder support; untouched clips use passthrough. Native APK background export uses a foreground service. Test performance on your Android 10 phone before publishing.
- Video beauty/retouch (Wink-style for video) was intentionally left out; photo retouch is included.
- Community CC upload moderation uses GitHub/Discord sharing for now; existing community schema supports audio/effects/filters/LUTs/templates.
