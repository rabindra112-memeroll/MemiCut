# MemiCut

**Light editor for anime & manhwa recaps.**  
Offline, lag-free video editor with English/Hinglish UI, Simple | Pro | Motion modes, templates, keyframes, InShot-style effects, LUT filters, AI tools, and a Supabase community library with admin moderation.

- 🌐 **Web app / live preview:** https://8090-agrdyncaxurayq5my7xs5ow46q.instabox.tech/ (also served from this repo's `index.html`)
- 🐙 **GitHub:** https://github.com/rabindra112-memeroll
- 📦 **Releases / APK / OTA:** GitHub Releases (coming soon — Android 10+)
- ▶️ **YouTube:** [@gunxplains](https://youtube.com/@gunxplains) · backup [@rdmanhwarecaps](https://youtube.com/@rdmanhwarecaps)
- 📸 **Instagram:** https://www.instagram.com/gunxplains
- 💬 **Discord:** https://discord.gg/PFaAyBzNzb

> Play Store par publish nahi hoga. Distribution GitHub Releases (aur free alternative stores) se hoga.

---

## Repository layout

| Path | What it is |
|---|---|
| `index.html` | Built single-file web app (~8.6 MB) — works offline, all fonts/models embedded. |
| `manifest.webmanifest`, `sw.js` | PWA manifest + offline service worker. |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | Cat-with-thug-glasses icon (cyan/blue ring, navy background, side lines removed). |
| `source/build.py` | Rebuilds `index.html` from `source/src` + engine assets. |
| `source/src/` | App source (`app.js`, `base.css`, `theme.css`, `i18n.js`, `luts.js`, `community.js`, `i18n/*.tsv`, `origin.html` reference shell). |
| `source/assets/` | Font, icons, original icon uploads. |
| `source/tools/` | PNG / icon processing helper scripts. |
| `docs/REQUIREMENTS-NEXT.md` | Confirmed roadmap for the next phase (See below). |

### Build locally

```bash
cd source
python3 build.py        # writes repo-root index.html and copies PWA assets/icons
```

Only Python 3 is needed (no npm/pip dependencies).

---

## What's new in v2.1.0 (build 3)

- **About MemiCut redesign** — cat logo/version badge, **Version 2.1.0 (3)**, **Star on GitHub**, and Community links: YouTube Main (`@gunxplains`), YouTube Backup (`@rdmanhwarecaps`), Instagram (`@gunxplains`), GitHub (`@rabindra112-memeroll`), Discord server.
- **Updates page** — Current Version card, **Check for Updates** (latest stable GitHub release only; pre-releases/drafts ignored) → “App Up to Date” dialog or Update Available → GitHub download link.
- **OTA updates** — About/Updates toggle (“Check for verified JS & UI updates from GitHub Releases on startup”), **Check for OTA update** (fetches `ota-manifest.json`, verifies SHA-256 bundle, saves it for next launch), Current bundle (Built-in / Downloaded OTA).
- **Troubleshooting** — Detailed logging toggle (24-hour auto-off, up to 2 MB, stored in IndexedDB), Export logs (links, emails, keys & sign-in data redacted), Clear logs, **Create bug report** (description + optional screenshot + redacted logs packaged as `.zip`), Report a problem on Discord link. Automatic Discord bug-channel upload comes later when the channel/webhook exists.
- **Data Management** — **Cache Manager** (storage estimate + clear thumbnails/waveforms, proxies, fonts, community cache, OTA cache), **Backup & Restore** (`.zip` with settings, presets, templates, projects + their media; restore reloads app), **Import & Export** (`.crea` project/template/preset import/export, caption tools).
- **Captions / CC files** — editor Captions sheet now has **AI Auto Captions**, **Import captions (.srt/.vtt)** (creates editable caption layers with timing) and **Export captions (.srt)**.
- **Audio tools** — fade in/out (already in engine, now alongside), **auto-ducking under voiceover** (~28% with smooth ramp, on/off per layer), **volume keyframes** (add at playhead, timeline chips, remove), applied in both preview and export mix.
- **Export presets** — Reels 1080p, Shorts 1080p, YouTube 4K quick chips, estimated size, export-complete notification (browser Notification where allowed + in-app toast).
- **New transitions + recap presets** — added **3D Flip** transition (with existing Zoom, Slide, Whip, Spin, Glitch, Flash); Motion Lab adds **Manhwa Recap**, **Hook Intro**, **Suspense** alongside Anime Impact / Beat Pulse / Retro VHS / Dreamy Glow / Glitch Cut / Cinematic.
- **Text + Stickers pack** — Add → Sticker emoji sheet (50 emojis as text layers); Text style → Presets adds built-in **Anime Title, Neon Glow, Bold Outline, Recap Caption, Clean Quote, Comic Pop**.
- **Official community templates** — Templates tab shows **Official** category; admins can publish a `.crea` template (cloud button in Templates). Users download/import official templates into Mine and open them; existing built-in & Mine templates unchanged.

## Features (v2 core)

- **Simple | Pro | Motion modes** — Simple hides advanced tools; Pro unlocks keyframes, blending, speed curves, Shape/Solid/Slot, border & shadow, In/Out, order, full effects; Motion adds **Motion Lab** combos and up to 16 effects per layer. Switching modes never deletes project data.
- **English default + Hinglish switch** — choose on first launch or in **Settings → Editing → App language**; switching is instant with lossless restore.
- **Full editor** — templates (20 built-in + own), media/overlay, text/captions + 10 animations, 17 fonts, 8 transitions, 13 synthesised SFX + own sounds, 6 caption styles, beat sync, adjust sliders, filters, 20 effects, keyframes/easing, blending, border/shadow, In/Out, crop/fit, speed curves, markers, safe zone, grid, `.crea` import/export, PNG frame export, MP4 export (WebCodecs H.264 + AAC + faststart muxer, 480p–4K).
- **InShot Picks effects pack (27)** — Zoom, Slow Zoom, Jump Zoom, Zoom Out, Focus, Cam Shake, Shake, Tremble, Glitch, Glitch Pulse, Thrill, Roll, Strobe, Flash, Flicker, Flow, Flip, Multi, Node, Whirl, Left, Flutter, Bass, Leap, Fade, Film, Blur. All have adjustment controls; main-track clips auto-cover so transform effects never expose black edges.
- **Free crop editor** — drag handles on the real source frame, Free / Original / 1:1 / 4:5 / 9:16 / 16:9, Fill / Fit / Stretch, Flip H/V, Rotate 90°.
- **Pinch zoom + rotate** — two-finger pinch zooms, rotates and moves; stays exactly where you leave it, 3° deadzone avoids accidental tilt, snaps near 0°/90°/180°.
- **AI tools (BYO Gemini key)** — Idea Finder + Auto Captions online with the user's own free key (new `AQ.…` auth keys and `AIza…` supported, automatic Flash model fallback); BG Remover (U²-Net), Upscaler (ESRGAN) and Beat Sync offline.
- **LUT engine** — real `.cube` 3D LUT rendering used by preview, thumbnails and export.
- **Community + admin** — official audio, colour filters, effect presets and LUTs synced from Supabase; users submit private items for review; admin approves/rejects/publishes/unpublishes. App ships only the publishable Supabase key — no service-role key, no admin email in client.
- **Smooth Mode** — background-only proxies for short 4K/high-fps clips; no blocking overlay; auto skips 1080p and long clips.
- **Icon** — cat with thug glasses preserved, orange ring replaced with cyan→blue gradient, navy gradient background, right-side flash lines removed.

---

## Community backend

- Supabase project + publishable key are configured in `source/src/community.js` (client-safe config only).
- Database/storage setup SQL is kept private (contains server-side admin identity) and is **not** in this public repo.
- Admin login email field is blank; admin identity lives server-side via `profiles.role = 'admin'`.
- Admin can enter from **Settings → Community & Admin → Admin sign in**.

---

## Next phase (confirmed scope — see `docs/REQUIREMENTS-NEXT.md`)

**Website phase:**
- Community official templates in Templates tab.
- Text + Stickers/Shapes pack (presets, emoji/stickers, glow text, outline styles).
- Audio tools (voiceover ducking, fade in/out, volume keyframes, official trending BGM packs).
- InShot-style transitions (Zoom, Glitch, Whip, Spin, Flash, Slide, 3D) + recap effect presets (Anime Impact, Manhwa Recap, Hook Intro, Suspense).
- In-app feedback/bug report; Discord bug channel video upload later once channels/webhook exist.
- Export presets (Reels 1080p, Shorts 1080p, YouTube 4K, estimated size, export-complete notification).
- About redesign: version, **Star on GitHub**, YouTube/Instagram/GitHub/Discord links, Check for Updates, OTA updates toggle/check/current bundle, Troubleshooting (detailed logging, export logs, clear logs).
- Updates page: current version + Check for Updates → latest stable GitHub release (pre-releases ignored).
- Cache Manager, Backup & Restore, Import & Export.
- Editor caption/CC import-export (`.srt`/`.vtt`) + Alight Motion-style project/preset file import/export.

**APK phase (Android 10+ / minSdk 29):**
- Native WebView wrapper + bridge (file chooser, MediaStore save under Movies/MemiCut & Pictures/MemiCut, share sheet, mic, haptics, keepAwake).
- Background export via Foreground Service + progress notification.
- Share-to-edit from Gallery.
- Scoped storage, permissions compatible with Android 10+.
- Adaptive icon, splash, edge-to-edge, back handling, dark status bar.
- GitHub Releases in-app updates + verified OTA JS/UI bundle updates.
- Crash reporting + redacted error log export.
- Optional push notifications; low-RAM light mode, hardware encoder checks, AAB split.

---

## Notes

- Main app is ~8.6 MB because it embeds fonts, TensorFlow.js, U²-Net and ESRGAN models for offline AI.
- Videos/photos stay on the user's phone; only scripts/audio go to Google Gemini with the user's own key.
- Community sync, submissions and admin actions need internet.
- Only royalty-free/owned audio, LUTs, templates and presets should be published.
