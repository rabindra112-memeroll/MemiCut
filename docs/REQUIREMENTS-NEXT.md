# MemiCut — Next Phase Requirements (noted 2026-12-22)

> **STATUS: NOTES ONLY — waiting for user's complete About + remaining list before implementing.**
> User said: "tum yeh sabko note karlo fir uske baad mai aur about and dusre chize bataunga fir sab batane ke baad ham website and app ka kaam karege."

## Current live baseline
- Live preview: https://8090-agrdyncaxurayq5my7xs5ow46q.instabox.tech/
- Main file: `/data/workspace/MemiCut.html` (v2 engine + i18n EN/Hinglish + Simple/Pro/Motion + Community/Admin + free crop + 27 InShot Picks effects + stronger effects + pinch zoom/rotate + Smooth Mode fixes + AQ. Gemini key support + admin email privacy).
- Source/build: `/data/workspace/memicut/v2/`.

---

## A. Website phase — items user selected to add

1. **Community templates**
   - Admin can publish/unpublish official templates; they appear in the **Templates** tab for every user after sync.
   - Users can use official templates via Slot Fill; existing local “Mine” templates and `.crea` import stay.
   - (Schema kind `template` already reserved/admin-only in Supabase.)

2. **Text + Stickers/Shapes pack**
   - More text presets / styles.
   - Emoji + sticker pack (bundled/offline-friendly).
   - Glow text, outline text styles, and more anime/manhwa-recap-friendly shape/text presets.

3. **Audio tools**
   - Auto ducking: when voiceover exists, BGM volume automatically lowers under voiceover.
   - Audio fade in / fade out (UI + engine/export parity).
   - Volume keyframes (animated volume over time).
   - Official trending BGM packs (admin-published audio_bgm; synced in audio picker).

4. **More transitions + effect presets**
   - InShot-style transitions: Zoom, Glitch, Whip, Spin, Flash, Slide, 3D (implement in shared WebGL renderer so preview/export match; likely Pro/Motion).
   - Ready-made recap presets: **Anime Impact**, **Manhwa Recap**, **Hook Intro**, **Suspense**.
   - Presets should combine effects/text/transitions and be usable from editor + Motion Lab.

5. **In-app feedback / bug report**
   - User can send feedback or bug report from app.
   - Attach screenshot + error log automatically/optionally.
   - Delivered to admin (new Supabase table/bucket or existing community backend + admin review screen).

6. **Export presets**
   - One-tap presets: **Reels 1080p**, **Shorts 1080p**, **YouTube 4K** (and keep existing manual 480p–4K/fps/quality controls).
   - Show estimated file size.
   - Export complete notification (web Notification API where allowed + in-app done notification; APK phase uses native notification).

(Items 5/6/8 from the earlier suggestion list — community moderation/reports/search, legal pages, optional account/cloud backup — were NOT selected in this message. User may add more later.)

---

## B. APK phase — items user selected (all listed)

1. **Native WebView wrapper + bridge**
   - File chooser, MediaStore save to `Movies/MemiCut` and `Pictures/MemiCut`, Android share sheet, mic permission, haptics, keepAwake.

2. **Background export**
   - Foreground Service + progress notification so export continues when screen is off / app minimized.
   - (WebView tab closing currently can stop export.)

3. **Share-to-edit**
   - From Gallery: “Share → MemiCut” / “Edit with MemiCut” opens video/photo directly in editor.

4. **Android permissions**
   - Scoped storage (Android 10+ compatible), mic, notification permission where needed.
   - No broad storage permission on newer Android.

5. **App polish**
   - Adaptive icon, splash screen, edge-to-edge, back gesture handling, dark status bar.
   - ⚠️ **Must work on Android 10 and above** — do not require Android 12/13-only APIs for core flow; test on Android 10 WebView.

6. **In-app updates**
   - Check updates from GitHub Releases / Play Store.
   - Prompt user when new version exists; redirect to latest download link.

7. **Crash reporting + error log export**
   - Opt-in crash reporting (Sentry/Firebase Crashlytics or lightweight alternative) + export/share error log.

8. **Push notification (optional)**
   - Notify when a submission is approved/rejected or a new official drop arrives.

9. **Performance for low-end phones**
   - Light mode for low-RAM devices.
   - Hardware encoder check.
   - APK size splitting (AAB).
   - Old phones / low-end devices are a primary target.

---

## C. Android version floor (IMPORTANT)

- User's own phone is **Android 10**.
- App must support **Android 10 (API 29) and above**.
- Must **not** require Android 12/13+ for normal use.
- Target current Play Store target SDK as required, but keep `minSdk = 29` and runtime compatibility guards for Android 10.
- Many target users are on older low-end devices; default to lighter performance mode there.

---

## D. About section improvements + social/update links

User wants the About section upgraded:
- **YouTube channel(s)** — tapping opens user's YouTube channel so people can subscribe. (Need actual channel URL/handle; multiple channels possible — user said "youtube channels".)
- **Instagram** — open user's Instagram profile. (Need URL/handle.)
- **GitHub** — open user's GitHub profile/repo. (Need URL.)
- **Discord** — open user's Discord invite/server. (Need invite link.)
- **Check for updates** inside About/Settings:
  - Checks GitHub Releases for the app.
  - If a **new version** exists → show update available → redirect to the **latest version download link on GitHub**.
  - **Pre-releases must NOT be shown** — only latest stable release (filter drafts + prereleases; use latest stable release).
  - Need GitHub repo owner/name + release asset convention (e.g. `MemiCut-vX.Y.Z.apk`); if no asset matches, redirect to release page.

---

## D2. Distribution decision (2026-12-22, user confirmed)

- **No Google Play Store** — Play Store charges ~₹2k–4k, so not using it.
- Primary distribution: **GitHub Releases** (APK + release notes + download links).
- In-app update checker → **GitHub latest stable release only** (no pre-releases/drafts).
- Also research/choose **free alternative app stores** where the APK can be uploaded free and users can discover/download it actively.
  - Candidates to evaluate: **Obtainium** (tracks GitHub Releases, auto-updates), **IzzyOnDroid** (free F-Droid-compatible repo), **F-Droid** (free but open-source build rules), **Aptoide**, **Uptodown**, **APKPure**, **Huawei AppGallery**, **Samsung Galaxy Store** (check current fees/rules).
  - No Play Store Data Safety / Play policy work needed now (still keep privacy/copyright/community pages for trust & stores that ask).

## F. Settings / About / Updates redesign — reference screenshots (Vega, AniSpin, Crea Motion, current MemiCut) — user: "isme jaise sab hai vaise ham hamare mai add karege"

### F1. Settings main layout (Vega-style groups to add alongside existing CreaMotion sections)
- **Options**
  - **Appearance** — theme mode, background, colors, layout.
  - **Player settings** — playback controls, captions/subtitles, gestures.
  - **Preferences** — downloads, search, app behavior.
- **Data Management**
  - **Data management / Cache Manager** — backups, cache, sync/progress; calculates & clears app caches (thumbnails, waveforms, proxies, community/font/LUT cache etc.).
  - **Backup & Restore** — export/import settings & progress (project backup, settings, local presets/templates; keep `.crea` project/template/preset import/export).
  - **Import & Export** — MemiCut equivalent of MAL XML: `.crea` project/template/preset, settings backup JSON, full project+media backup archive.
  - **Updates** — check for updates & current version.
- **Community** — join links (see F4).
- **About** — About MemiCut (version/app details) + Star on GitHub (external link).
- Keep all existing MemiCut/CreaMotion settings sections (Editing, Performance, Export, AI, Storage, Help, About, Community & Admin, App language) — reorganize under these groups, do not remove.

### F2. About MemiCut page (redesign, reference Vega About + Crea Motion About + current MemiCut About)
- Logo/icon, **MemiCut** wordmark, tagline, version badge.
- **App information → App → Version** (Version x.y.z / version code).
- **OTA updates** section:
  - Toggle **OTA updates** — “Check for verified JS & UI updates from GitHub Releases on startup” (default ON; user can turn off).
  - **Check for OTA update** — fetch & verify latest signed/published OTA manifest from GitHub Releases; show available/up-to-date.
  - **Current bundle** — e.g. “Built-in (v2.x.x)” (or downloaded bundle version).
- **Troubleshooting** section:
  - **Detailed logging** toggle — records more detail for bug reports; keeps up to ~2 MB logs; turns off automatically after 24 hours.
  - **Export logs** — share recent app logs with developer; links & sign-in data removed (redacted).
  - **Clear logs** — clear old logs before reproducing a problem.
- **Links / Community**: YouTube channel(s), Instagram, GitHub, Discord (+ Star on GitHub), pending URLs from user.
- Open-source licences (keep existing TensorFlow.js, U²-Net, ESRGAN, fonts, icons etc.).
- Privacy note (keep; update if cloud/backup features change it).

### F3. Updates page (AniSpin reference)
- Separate **Updates** screen:
  - Card showing **Current Version** (e.g. v3.0.0 style).
  - **Check for Updates** button.
  - If latest: dialog **“App Up to Date”** — “You're using the latest version of MemiCut. Current Version: vX.Y.Z” + OK.
  - If newer stable version on GitHub: show new version + changelog/size → Update button redirects to **latest GitHub release download link**.
  - **Never show prereleases/drafts** — only latest stable release.
  - Also an **OTA update check** on startup if OTA toggle is ON (verified bundle/UI update from GitHub Releases; checksum/signature verification; mark as verified).
- Need from user: GitHub repo owner/name, release asset naming (APK and/or HTML/OTA bundle + manifest), and signing/verification preference.

### F4. Social / Community links (pending actual URLs from user)
- **YouTube channel(s)** — open channel to subscribe (multiple allowed).
- **Instagram** — open profile.
- **GitHub** — open profile/repo; “Star on GitHub”.
- **Discord** — open server invite.
- Crea Motion reference also had Telegram/Email; Vega/AniSpin reference had Telegram/Reddit — add only if user has them (await list).

### F5. Notifications (AniSpin reference)
- **Notifications** page — manage alert preferences (export complete, community approval/rejection, new official drops, update available). Web: Notification API + in-app; APK: native notification channels + optional push.

### F6. Appearance / Player / Preferences (pending exact options from user)
- Planned defaults to confirm:
  - Appearance: Theme mode (Dark / AMOLED pure black / Light optional?), accent color (Blue default / Cyan / others), background style (gradient / flat), layout density/compact.
  - Player settings: autoplay while editing effects, loop preview, show safe-zone/grid defaults, captions preview, gesture sensitivity (pinch/rotate, snap), haptics.
  - Preferences: default export folder/format, auto-download official audio, search behavior, auto-update checks, community content filter, reset preferences.

## E. Still to come from user
- More details about **About section** and other features.
- Actual social links: YouTube channel(s), Instagram, GitHub, Discord.
- GitHub repo for release/update checking.
- Any further changes/features after this message.

## G. Scope correction from user (latest message) — overrides parts of F

User clarified what to take from each reference app:

### G1. From Vega — ONLY:
- **About page** style (logo/name/tagline/version + sections).
- **Star on GitHub** link/row.
- **App version info** (current version/version code).
- **Troubleshooting** section:
  - Detailed logging toggle (more detail for bug reports; capped ~2 MB; auto-off after 24h).
  - Export logs (redact links/sign-in data).
  - Clear logs.
- **NOT** Vega's Appearance / Player settings / Preferences / Data management / main Settings layout.

### G2. Bug report with screen-recording video → Discord bugs channel
- If a user has a problem while editing, they can **record or attach a video** (screen recording) + description; it uploads **directly to our Discord bugs/etc channel**.
- Needs from user later: **Discord webhook URL / channel** for bugs.
- Recommended implementation: client sends video + logs + description to a **Supabase Edge Function / backend proxy** which posts to Discord webhook (so webhook URL isn't exposed in client and can't be spammed); fallback direct webhook only if user prefers.
- Web phase: attach existing screen-recording video file (and/or `getDisplayMedia` recording where browser supports it; mobile Chrome often doesn't support screen capture — file attach is reliable). APK phase: native screen recorder / pick recording + upload.
- Include app version, device info, error logs, optionally screenshot.

### G3. From AniSpin — ONLY:
- **Cache Manager** (calculate & clear caches).
- **Backup & Restore** (export/import settings & project progress/data).
- **Import & Export** (`.crea`, settings JSON, backup archive).
- **NOT** AniSpin Notifications, Telegram/Reddit, MAL XML, or its other screens.

### G4. Updates
- Add **Updates page**: Current Version + **Check for Updates**.
- Latest → “App Up to Date” dialog; new stable version → redirect to **latest GitHub release download link**.
- Only latest **stable** release (draft/prerelease hidden).
- ⚠️ OTA JS/UI bundle updates (Vega-style toggle/check/current bundle) — **pending confirmation** whether user wants that too, or only normal app version check/update download.

### G5. About / Community links (Crea Motion style)
- Add **YouTube, Instagram, Discord, GitHub** links (actual URLs pending from user).
- **Business email** — not now; add later when user creates it.

### G6. Editor Import / Export (new — like Alight Motion / YouTube CC)
- **Caption/CC import & export inside editing**:
  - Import `.srt` / `.vtt` (and possibly `.ass`) caption files downloaded from YouTube/other editors and apply them as caption layers with timing on the video.
  - Export project captions as `.srt`/`.vtt`.
- **Alight Motion-style project/preset import & export** ("XML ya kuch file jaisa"):
  - Keep existing `.crea` project/template/preset import/export.
  - Add editor-accessible Import/Export (project/preset/XML/JSON file) so users can share/send edit files or presets and others can import them.
  - Exact Alight Motion XML compatibility / format details pending user confirmation.

### G7. Still pending from user
- Discord bugs channel webhook / invite.
- YouTube channel(s), Instagram, Discord, GitHub URLs.
- GitHub repo for releases + release asset naming.
- Confirm whether OTA bundle updates (JS/UI updates without APK reinstall) are wanted.
- Exact caption/subtitle formats wanted and what Alight Motion XML-style import they expect.
- Any more features.

**Do not start implementing this next phase until user finishes listing everything.**

---

## H. Latest confirmations from user (links, OTA, Discord troubleshooting)

### H1. OTA updates — CONFIRMED include
- Add Vega-style **OTA updates** section in About:
  - Toggle **OTA updates** — “Check for verified JS & UI updates from GitHub Releases on startup” (default ON).
  - **Check for OTA update** — fetch + verify latest published OTA bundle/manifest from GitHub Releases.
  - **Current bundle** — Built-in (vX.Y.Z) or downloaded OTA bundle version.
- Plus normal Updates page: current version + Check for Updates → stable GitHub release download link (no prereleases/drafts).
- Need from user later: GitHub repository for releases (only profile URL given so far), release asset naming and OTA manifest/bundle asset naming. Verify OTA bundle with SHA-256 checksum (and signature if available); fall back to built-in bundle on failure.

### H2. Social / community links — CONFIRMED
| Link | URL |
|---|---|
| YouTube main channel | https://youtube.com/@gunxplains |
| YouTube backup channel | https://youtube.com/@rdmanhwarecaps |
| Instagram | https://www.instagram.com/gunxplains |
| GitHub profile | https://github.com/rabindra112-memeroll |
| Discord server | https://discord.gg/PFaAyBzNzb |

- Add to **About** (Crea Motion-style links) and Community links section.
- Business email: later, when user creates it.

### H3. Troubleshooting / Discord bug upload
- User has **not yet created** MemiCut category/channels in Discord server → automated video upload to Discord bugs channel is **deferred to later**.
- For now:
  - Keep local Troubleshooting tools: **Detailed logging** toggle, **Export logs** (redacted), **Clear logs**.
  - Add **Join Discord / Report a problem** link → opens the Discord server invite above, so users can report issues directly in the server for now.
- Later (when user creates `MemiCut` category + bug channel + webhook): enable in-app troubleshooting video upload → Discord via Supabase Edge Function proxy (webhook kept server-side, not in client).

### H4. Pending items still needed from user
- GitHub repository name for releases (and APK/OTA asset naming) when created.
- Discord webhook (later, after category/channels are created).
- Business email (later).
- Any further features/details before implementation starts.
- Explicit "start" signal — user has not yet said to begin implementing the full next phase.

---

## J. MAJOR scope update (2026-12-23): Two apps (Light + Full), XML/CC, downloadable effects & filters

User message + 3 tutorial videos (Alight Motion CC XML usage) + Telegram CC XML screenshot. User: "yeh sab note karlo aur kuch yaad aayega to bata dunga."

### J1. Naming
- Alight Motion CC / overlay project files are called **XML** — in MemiCut too we will call this feature **XML / CC** ("CC" feature).

### J2. TWO apps from now on (Light version + Full version)
- **Light app** (e.g. MemiCut Lite):
  - CapCut-like easy/normal editor + a little Alight Motion feel.
  - Remove heavy features to avoid lag on low-end phones.
  - **Motion mode removed** (only Simple + Pro-lite; user first said "Simple and Pro rahega, Motion hata denge", later "bas Simple rahega + thoda Pro features" → exact mode layout to confirm).
  - Limited filters/effects; lighter feature set; smaller storage use.
- **Full app** (MemiCut Full / Pro):
  - Everything: **Simple | Pro | Motion (full)** modes.
  - All features + **all Alight Motion effects & filters** (as far as technically possible) + good CapCut features/effects/filters.
  - XML/CC support, downloadable effects/filters, pre-made CCs + user CCs.
- **Recommended implementation architecture (to confirm):** one codebase, two build flavors/channels (feature flags) — not two separate codebases:
  - Light flavor: hides Motion mode + heavy packs; Full flavor: all modes/features.
  - Separate app IDs, separate APK releases/OTA channels, same shared engine; `.crea` / XML files compatible between both.
  - Website shows both editions with separate download links.

### J3. XML / CC compatibility with Alight Motion
- Goal: users download Alight Motion CC XML from YouTube/Telegram, import into MemiCut, and the CC's effects/filters/keyframes apply to their video properly.
- **Critical technical note recorded:** Add "all AM effect names" alone is NOT enough. Alight Motion XML encodes its own layer tree, keyframes, effect/filter parameter IDs, masks, fonts and sometimes third-party/paid effect packs. 100% compatibility with every AM XML cannot be guaranteed. Plan:
  1. **MemiCut XML/CC format** (our own, reliable, full support) — pre-made CCs + users can add their own CC.
  2. **Best-effort Alight Motion XML importer** — parse AM project XML (zipped or plain), map layers/keyframes/transforms/masks/text/shapes; map supported AM effects/filters to our compatible modules; show an import report for unsupported effects/fonts/packs instead of silently failing.
  3. Add as many AM-style built-in effects/filters as feasible (CapCut + AM equivalents), especially ones used by popular CCs.
  4. Need **2–3 real sample AM XML CC files** from user (from Telegram) to reverse-engineer real structure and test importer.
- CC (overlay) usage flow (from tutorials): import XML project, copy/keep overlay layers, add user's video underneath, scale to fill, apply CC. In MemiCut: apply CC to project/layer with duration/fit controls.
- **CC feature**: pre-made CC library built in + users can add/save their own CC; manage/delete CCs; each CC lists required effect/filter packs; prompt to download missing packs before use.
- XML import/export should also cover project presets like Alight Motion (share edit project/preset XML) + CC overlays.

### J4. Downloadable effects & filters (to keep app light, storage & lag under control)
- Do **not** bundle every effect/filter by default.
- Some essential effects/filters are bundled ready-to-use.
- Others live in a **downloadable store/manager**:
  - Users browse/list effects & filters, download the ones they need, then use them offline.
  - Downloaded packs can be **deleted** anytime; app shows storage used per pack / total.
  - Pre-made CCs declare required effects/filters; tapping missing ones prompts download; once installed, CC works offline.
  - Light app gets fewer base packs; Full app gets full catalog + AM/CapCut packs.
- Pack integrity: only official/admin/GitHub-signed packs; verify checksum; no arbitrary unsafe code from users. Pack format must allow renderer to load effect/filter definitions on demand without bloating initial download.

### J5. Effect quality feedback (current build)
- User: "MemiCut mai jo effects tumne add kara hai wo ab bhi sahi se nhi chalrha — Shake zyada horha hai aur dusre effects ke bhi. Sahi se karo jaise CapCut aur Alight Motion ke effects chalte hai waise hi chale."
- Earlier default Shake was too subtle (18 px); recent boost (45 px × 2.05 ≈ 92 px effective) is now **too strong / wrong feeling**.
- Action:
  - Recalibrate Shake & all transform/new effects to CapCut/Alight feel: smooth, realistic frequencies, moderate amplitude, natural rotation (not violent), no over-zoom/over-cover, no jarring jumps.
  - Provide easy presets per effect: **Subtle / Medium / Strong** (default Medium) rather than one extreme default.
  - Test with real video clips on phone, tune before release.

### J6. Still pending / to confirm
- Confirm Light app modes: Simple + Pro-lite (no Motion) vs only Simple + selected Pro tools.
- App names for Light/Full (e.g. MemiCut Lite + MemiCut Full/Pro).
- Sample Alight Motion XML CC files (2–3) to analyze and build importer.
- Exact AM effects/filters priority list (or just "all commonly used").
- Downloadable pack catalog + who publishes packs (admin via existing Supabase official storage? or GitHub release assets).
- More features user remembers later.

---

## I. GitHub repository created (2026-12-22)

- Repo: **https://github.com/rabindra112-memeroll/MemiCut**
- Confirmed via GitHub API: public repo, default branch **main**, currently contains only `README.md` (size 0).
- User: "isme apk aur baki sab add karege jo sab tumne bataya".
- Plan for repo contents (once implementation starts):
  - Web app source/build (`src/`, `build.py`, `assets/`, `MemiCut.html` or `index.html` / `preview/`).
  - Android WebView wrapper project (`android/`) with **minSdk 29 (Android 10)**, native bridge, background export service, share intent, etc.
  - `.github/workflows/build-apk.yml` → builds APK on GitHub Actions and attaches to GitHub Releases.
  - GitHub Actions release workflow / asset naming recommendation:
    - Stable tags: `vX.Y.Z` (pre-releases marked as GitHub prerelease; app ignores them).
    - Assets: `MemiCut-vX.Y.Z.apk`, OTA bundle zip + `ota-manifest.json` (version, sha256, min shell version, bundle URL), optional `update.json`.
    - Update checker: GitHub `/releases/latest` (non-draft/non-prerelease) → APK asset / release page.
    - OTA checker: latest stable release asset manifest → verify SHA-256 → download/apply JS+UI bundle; fallback built-in.
- **GitHub push auth pending**: sandbox `gh` not logged in; no SSH keys. Need either:
  - GitHub device login (run `gh auth login --web` / device code, user authorizes on phone — never share password/token in chat), or
  - user uploads files manually / connects repo another way.
- README in repo should be updated with app description, screenshots, features, install (Releases), social links, privacy/community rules.

---

## K. Analysis (2026-12-23): 6 real Alight Motion XML CC files + export performance

### K1. Light / Full — user confirmed
- **MemiCut Light** = **Simple + Pro-lite** (no Motion mode).
- **MemiCut Full** = **Simple + Pro + Motion (everything)**, all effects/filters/features.
- (Light/Full exact names still to finalize.)

### K2. Real XML samples received (6 files from user's Telegram/YouTube CCs)
Files analysed:
1. `WHITE HDR CC 😍.xml` — 45 KB, 1080×1080, 7.6 s, 60 fps, 88 effects, 40 keyframes, 1 content image (missing).
2. `8bit Thug Edit Presets By @dead.efx.xml` — 69 KB, 1080×1920, 25.9 s, 60 fps, 175 effects, 169 keyframes, 24 text layers, 20 shapes, 5 embedded scenes, 12 media (videos/audio, all missing), 2 custom imported fonts (missing).
3. `anand_editxx.xml 🥶` — 5.6 KB, 1080×1080, 29.7 s, 30 fps, 12 effects, 0 keyframes, 5 shapes, no text/media (color-grade + flicker style preset CC).
4. `After Hours - CR7 Edit Presets By @dead.efx.xml` — 38 KB, 1080×1080, 11.3 s, 60 fps, 110 effects, 132 keyframes, 1 media (missing), 1 text (Montserrat 700).
5. `Abhishek and Jiya Edit - Tere Vaste Presets By @dead.e.xml` — 33 KB, 1080×1920, 25.6 s, 60 fps, 83 effects, 66 keyframes, 5 Hindi text layers (Eczar font + imported MAROLA font missing), base video media missing.
6. `After Hours - Aesthetic Spiritual Edit Presets By @dea.xml` — 33 KB, 1080×1080, 6.2 s, 60 fps, 37 effects, 31 media (memes/images/video — all missing), 44 shapes, 1 custom font missing.

**Structure learned:**
- Real files are full **Alight Motion project XML** (`<scene>` root with width/height/totalTime(ms)/fps/bgcolor; `<embedScene>` groups; `<shape>`, `<text><content>`, `<media>`, `<audio>`, `<effect id="com.alightcreative.effects...">`, `<property>` values, `<kf t v e>` keyframes with cubicBezier easing, transforms/scale/rotation/opacity/shadow/gradient).
- Media URIs are `am-internal:///...`, `am-docs:///...`, `content://...` — **media is not embedded in XML** (no videos/images/audio). Some "CC" files depend on base media/memes/audio that we don't have.
- Fonts can be Google fonts (`googlefonts?name=Eczar&weight=400`, Montserrat 700) or imported custom `.ttf/.otf` (`AltoneTrial-Bold`, `LEMONMILK-Light`, `MAROLA__`, `I Found My Valentine`) not included.
- 46 unique AM effect IDs found across 6 files. Most frequent:
  - **Color/grade:** `lift` (47), `exposure` (36), `softglow` (30), `fade` (26), `satvib` (8), `gradientoverlay2` (5), `highlightshadow` (5), `channelmap` (4), `brightcont2` (2), `colortemperature` (1), `threshold` (9), `spectralmap` (9), `glow` (4), `longshadow2` (8), `edgeglow` (9).
  - **Blur/glow:** `gaussianblur` (26), `innerblur` (20), `zoomblur3` (19), `motionblur3` (17), `dblur` (6), `sharpen` (6), `motionblur` (4), `motionblur2/4` (2 each).
  - **Distort/transition/texture:** `tile` (30), `randomdisplace` (21), `fractalwarp4` (7), `pinchbulge2` (18), `pinchbulge` (6), `wipe2` (7), `wavewarp2` (6), `streaks` (14), `rays` (8), `turbulentdisplace3` (2), `circularripple` (2), `displacemaprad` (1), `timequant` (2).
  - **Text/shapes:** `textspacing` (33), `texttransform` (4), `stretchsegment` (4), `magnifybg` (4), `flicker2` (23), `blink2` (2), `oscillate` (2), `oscillate3` (2), `rgbsep` (2).
- **Conclusion:** To make downloaded AM CCs run meaningfully we need (a) an AM XML parser/importer (layers/groups/keyframes/text/shapes), (b) compatible implementations of ~30–45 AM effect modules above (priority to frequent ones), including wipe/tile/displace/wave/blur/glow/color effects, (c) font handling (Google fonts + fallback for missing custom fonts), (d) missing-media handling (skip/mark, or use user's base video), (e) import report listing unsupported/missing items. 100% fidelity for every AM XML (esp. third-party plugins, custom fonts, missing media) is NOT guaranteed — be transparent.

### K3. CC / XML feature plan (updated)
- **Own MemiCut XML/CC format** for reliable in-app CCs (pre-made + user-created + import/export).
- **AM XML importer (best-effort)** for downloaded CCs, with conversion report.
- **CC library**: built-in pre-made CCs + user saved CCs + downloaded official CCs; search/categories; apply to selected video/project; manage/delete; submit to community later maybe.
- **Effect/filter packs**: base bundled + downloadable/removable store; CC declares required effects/filters → prompt download missing; offline after download; pack sizes shown; storage manager.
- Suggested pack categories: AM Color/Grade, AM Blur/Glow, AM Distort/Warp, AM Glitch/Transition, CapCut Effects, Filters/LUTs, CC Templates.

### K4. Export performance problem (user report)
- User exported a 1 min 30+ sec video with NO effects (just imported video, no edits) and it took very long. CapCut exports 1–4 min video in 2–4 min, 10–20 min in 20–50 min depending on effects.
- Current pipeline: WebView JS + WebGL renderer + WebCodecs H.264 encoder + per-frame `new VideoFrame(canvas)` readback + JS MP4 muxer, all on main thread; on many Android phones WebCodecs H.264 encoder falls back to **software encoding** (slow), and there is **no passthrough** for unedited clips.
- Root causes to fix:
  1. Software encoder fallback/profile selection (`avc1.64...` high profile vs hardware baseline support). Probe `hardwareAcceleration:'prefer-hardware'` + Baseline/Main/High candidates via `VideoEncoder.isConfigSupported`; choose real hardware config.
  2. No **stream copy / passthrough** path: single unedited video with matching output resolution/fps (or even with containers) should remux original H.264/AAC without re-encoding (seconds instead of minutes), or re-encode audio only.
  3. Per-frame renderer/readback overhead; queue depth (currently waits at encodeQueueSize>3 and yields often); reduce render passes; avoid unnecessary canvas/VideoFrame copies; use OffscreenCanvas/worker where possible.
  4. No chunked/streaming mux output → long videos hold huge sample buffers in JS memory; add chunked muxing/File System/OPFS output or WebCodecs mux streaming to avoid memory pressure.
  5. Browser/WebView fundamental limits: CapCut uses native C++/MediaCodec hardware pipeline. Web version can be significantly faster with passthrough + proper hardware config + fast export mode, but for true CapCut-like speed (10–20 min videos with effects), APK phase needs native export engine (Android MediaCodec/Media3 or native FFmpeg/MediaCodec hybrid).
- Export modes to add:
  - **Fast (Smart) export** — hardware baseline, smart settings, passthrough when possible.
  - **High quality (slower)**.
  - Show estimated speed/quality note; keep 480p–4K/fps choices.
- APK phase: native export (MediaCodec hardware, background foreground service, progress notification), benchmark on Android 10 phone.

### K5. Effect quality feedback (carried from J5)
- Current Shake/other InShot effects still not right — Shake too much / other effects off; needs recalibration to CapCut/Alight Motion feel, smooth natural motion, presets Subtle/Medium/Strong; test on real video before releasing. (No further code tuning done yet after user's latest feedback.)

### K6. Still pending from user
- Confirm Light/Full app names.
- More CC XML samples welcome (especially popular ones + any with no missing media) to improve importer; otherwise these 6 are enough to begin mapper.
- Priority list of AM/CapCut effects & filters they want first (or we choose by frequency in samples).
- More features user remembers later.

---

## L. CapCut features requested (2026-12-23) — user screenshots of CapCut overlay editing UI

User: "isme kuch capcut ke features add karege overlay add karege aur animations add karenge aur remove bg aur mask aur bhe chize bataunga phele sab decide karege"

### L1. Confirmed to add (from message)
- **Overlay** — CapCut-style overlay editing:
  - Timeline overlay tracks/lanes + "Add overlay" button/slot; overlay clips can be selected/moved/split/trimmed independently over main track.
  - Selected overlay toolbar like CapCut: Split, Animations, Effects, Delete, Crop, Duplicate, Replace, Overlay, Adjust, Filters, Transform, Mask, Unlink (unlink audio if linked).
- **Animations** — CapCut-style in / out / loop / combo animations for video, image and overlay layers (not only text): presets like Zoom In/Out, Slide, Pop/Bounce, Rotate, Shake, Wobble, Fade, Blur, Flip, Pulse, Elastic, Spring, Drop, Swing, etc. Distinct from effects; applied as reusable animation presets/keyframe combos. (Existing text animations remain.)
- **Remove BG** — cutout/background removal:
  - Photo: already offline U²-Net BG Remover; make it accessible from selected video/image toolbar like CapCut "Remove BG".
  - Video: add offline options where feasible (brief evaluation below) + Change BG (blur/solid/image background) on cutout layers.
- **Mask** — dedicated Mask tool/panel for video/image/overlay layers:
  - Shapes: linear, mirror, rectangle, ellipse/circle, triangle, star/heart, split, roundness.
  - Controls: position/size, rotation, feather, invert, expansion, blur; keyframe-able mask path/value; renderer support shared preview/export.

### L2. CapCut screenshot features seen (evaluate / prioritize)
Screenshots show CapCut overlay UI + selected-clip toolbars:
- Top: **AI UHD** (export quality enhancement), **Export**.
- Overlay editing timeline: Main video track, "Add audio"/"Add text", multiple overlay effect tracks (e.g. "Rebound Swing", "HD Cam 2"), left quick actions Mute clip / AI clipper (New) / Cover, Add overlay (+), selected overlay card with duration (3.0s).
- Selected overlay toolbars:
  - **Split, Animations, Effects, AI image, Delete, AI video**
  - **Crop, Duplicate, Replace, Overlay, Adjust, Filters**
  - **Retouch, Video quality, Remove BG, Change BG, AI remove, AI remix**
  - **Mimic motion, Change expressions, Transform, Mask, Unlink**
- Interpretations / notes:
  - **AI image / AI video / AI clipper / AI remix / AI UHD / AI remove / Mimic motion / Change expressions** are CapCut AI features; most need cloud AI or paid models. We have BYO free Gemini key only for Idea Finder + Auto Captions; free Gemini has no video generation and limited image generation. These AI features likely **not free / not fully feasible**; can add only where free/offline or BYO Gemini supports. Mark as optional/future unless user insists.
  - **Retouch / Video quality** = enhance filter/sharpen/denoise/upscale — can be implemented as offline presets/upscale (existing ESRGAN x2/x4 for photos).
  - **Remove BG / Change BG** on video = per-frame segmentation; native ML Kit/MediaPipe in APK phase is practical; browser per-frame U²-Net is slow for video. Plan: photo BG removal now; video BG removal via chroma key/mask + short clips in web (if feasible) and native ML segmentation in APK phase.
  - **Transform** = existing Move & Transform panel; **Unlink** = unlink linked video audio; **Replace**, **Duplicate**, **Crop**, **Adjust**, **Filters**, **Cover** mostly existing/expandable.
  - **Overlay** in MemiCut engine already supports multiple layers; need CapCut-like overlay track presentation + Add overlay button + overlay toolbar/Animations/Mask integration.

### L3. Design caution
- Implement similar functionality with **MemiCut's own UI/design/branding** — do not copy CapCut logos/assets/trademarks or exact proprietary UI artwork. Feature names generic where needed (e.g., "Enhance", "Cutout", "Motion").

### L4. Pending
- User will send more features; all to be decided before implementation starts. No code changes made after v2.1.0 release yet.

---

## M. Final naming + CapCut scope confirmed (2026-12-23)

### M1. App names — CONFIRMED
- Light app: **MemiCut Lite** (Simple + Pro-lite)
- Full app: **Memi Motion** (Simple + Pro + Motion, Alight Motion-style full power; name reflects Alight Motion features)
- (Repo currently named MemiCut; both apps can live in this repo with separate flavors/releases.)

### M2. CapCut feature list — scope closed
Included:
- **Overlay** workflow/tracks + Add overlay.
- Overlay toolbar actions: **Transform, Replace, Duplicate, Crop, Adjust, Filters, Unlink** + Split, Animations, Effects, Delete, Mask, Overlay.
- **Animations** for video/image/overlay (in/out/loop/combo).
- **Remove BG + Change BG**.
- **Mask**.
- **Retouch / Video quality / AI UHD** → implement as **offline Enhance / Sharpen / Upscale** equivalents (no paid AI).
Explicitly NOT needed (from CapCut AI list): AI image, AI video, AI clipper, AI remix, AI remove, Mimic motion, Change expressions.
User: "bas itne aur kuch nhi" (for CapCut list); more general features may still be added later if user remembers.

### M3. My suggested additional features (for user to pick — not confirmed yet)
High priority (recommended):
1. **Auto Scene Detection / Smart Cut** — offline detect scene changes in anime episodes and auto-cut into clips; huge time saver for recaps (Light + Full).
2. **Paste Attributes / Copy Effects + Keyframes** — copy effect stack, color grade, animations, mask, filters from one clip to another (CapCut-style "Copy" / "Paste").
3. **Multi-select clips/layers + Group/Ungroup overlay** for moving/deleting several layers together.
4. **Cover / Thumbnail picker** — choose frame or image as project cover/thumbnail (CapCut "Cover").
5. **Export queue + estimated time + cancel/resume**; passthrough fast export (already planned).
6. **Quick Style presets in Simple/Lite** — "Anime Edit", "Manhwa Recap", "Hook Intro", "Suspense" (so Lite users also get one-tap good-looking edits, using light effects).
7. **Favorites / recents / search** in Effects, Filters, CC & downloadable pack store.

Medium priority:
8. **Voice cleanup / audio noise reduction** (Web Audio filter simple) + **auto volume leveling**; silence detection.
9. **Speed ramp presets** & reverse clip/gif export (small).
10. **Text behind subject / text mask**, keyword auto-highlight (uses Remove BG mask).
11. **Downloadable font packs + sticker packs** via the same pack store (storage control like effects/filters).
12. **Template slots auto-fill from gallery multi-select** & more anime/manhwa templates.

Community / trust:
13. **Report content / Report copyright** button on community items; admin report queue; block/report user submissions (good practice even on GitHub distribution).
14. **Community CC sharing** (submit XML/CC for review) after official CC library works; creator profile/download counts/favorites.
15. **Star/rate & share app** buttons in About (GitHub star already).

APK / performance:
16. **Low-RAM / Lite performance profile** auto default; disable preview effects on very old devices; hardware encoder capability check.
17. **64-bit + ABI splits + R8 shrink** to keep APK small; Android 10 WebView compatibility test.
18. **Native screen recorder / bug video attach** for Discord bug pipeline (once channel ready).
19. **In-app update/OTA verification** already planned; optionally patch notes screen in Updates.
20. **Privacy/copyright/community guidelines pages** in About (text only, lightweight) for trust.

Not recommended now (avoid complexity/cost): CapCut cloud AI video generation, AI remix/mimic motion/change expressions, full cloud account sync, paid API services.

---

## N. All 16 suggestions accepted + AI Thumbnail Maker (2026-12-23)

### N1. Confirmed
- App names: **MemiCut Lite** (Simple + Pro-lite) and **Memi Motion** (Simple + Pro + Motion, full).
- User: "thik hai sab add karege jo bola tumne" → **ALL 16 suggestions accepted**:
  - Top 6: Auto Scene Detection/Smart Cut; Paste Attributes; Multi-select + Group/Ungroup; Cover/Thumbnail picker; Export queue + fast passthrough + time estimate; Quick Style presets for Lite (Anime Edit, Manhwa Recap, Hook Intro, Suspense).
  - Medium: Favorites/Recents/Search; Audio cleanup (noise reduce, auto-level, silence detect); Text behind subject/text mask; Downloadable font & sticker packs; Community report/copyright report + admin queue; Community CC sharing.
  - APK/performance: Low-RAM auto profile; APK size optimization (64-bit, ABI splits, R8); Native screen recorder/bug video attach (later); About Privacy Policy / Copyright / Community Guidelines pages.

### N2. AI Thumbnail Maker (based on Creavant Studio reference)
User shared:
- YouTube video: https://youtu.be/lCjBQXKRdPM (Creavant's "FREE AI Thumbnail Maker")
- Telegram-style App Developer Kit prompts (Prompt 01 idea + Prompt 02 build instructions) for **Creavant Studio**.
- APK: `Creavant-Studio-v1.0.apk` (186 KB; single WebView `assets/index.html` 176 KB; no API calls; no paid service).
- Screenshot: Creavant YouTube channel (@CreavantYt) showing "I Built a FREE AI Thumbnail Maker..." video.

**What Creavant Studio actually is (analysis):**
- It is an offline **Thumbnail Prompt Builder**, not an image generator. User enters video title → app builds a detailed ChatGPT image-generation prompt + ordered list of images to attach; user copies prompt & opens ChatGPT manually to generate.
- Screens/features in APK:
  - Title input · optional kicker/main word overrides · Clear title.
  - Layout selection: **Auto, Hero, Big word, Story, Object** with live 16:9 SVG sketch preview (character, scene, pedestal, text, underline brush, logos, avatar expressions).
  - Expression: **Auto, Serious, Smile, Shocked, Curious, Funny** (live avatar sketch).
  - Colour palettes: **Red glow (default), Teal × orange, Night blue, Royal stage, Gold spark, Custom** (custom bg/glow/accent hex controls).
  - Assets: **Character image = mandatory** (Image 1); **Logo detection** from title for 50+ brands (ChatGPT, Gemini, CapCut, Alight Motion, YouTube, Instagram, Zomato, Swiggy, PhonePe, etc.) + extra logos; optional old-thumbnail style reference; numbered attachment order (Image 1,2,3…).
  - “Prompt ready” screen: generated prompt (copy + open ChatGPT via Android bridge), numbered attach list, fix-prompt buttons (Face bada, Text bada, Spelling fix, Character same, Logo sharp, Background simple, Zyada glow, 16:9 fix), alternate layout.
  - History (search, reopen, copy, delete), draft autosave in localStorage, About with creator name/links + palette.
  - One fixed anime thumbnail style: high-detail anime illustration, semi-realistic digital painting, cinematic rim light/glow, white heavy Sans text + brush underline, dark background, 16:9 1280×720, bottom-right safe area.
- No network/API/keys; works fully offline. **Reference app brand Creavant Studio / Varun must not be copied** — MemiCut builds its own version with own UI/copy/prompts.

**Planned integration in MemiCut Lite + Memi Motion (decide both or Full only):**
1. **AI Thumbnail Maker** entry in AI hub / Home/AI tools (lightweight; works in both Lite and Full; offline prompt builder core).
2. **Mode A — Prompt Builder (free, offline, like Creavant Studio):**
   - Title + optional kicker/main text, layout (Auto/Hero/Big word/Story/Object), expression (Auto/Serious/Smile/Shocked/Curious/Funny), palette presets + custom hex, character reference (mandatory), auto-detected brand logos + extra logos, style reference, live 16:9 preview sketch.
   - Generate detailed prompt + numbered “attach these images in this order” checklist.
   - One-tap Copy prompt / Open ChatGPT / Open Gemini / Share; fix-prompt chips after generation; history + draft autosave; save thumbnails/cover.
   - Default channel style can be customized for user's channels (anime/manhwa recap style; @gunxplains / @rdmanhwarecaps).
3. **Mode B — Direct AI generation via user's own Gemini API key (optional, depends on key/model availability):**
   - Send prompt + attached character/logo/style references to a Gemini image-capable model using the user's BYO key (key remains on device).
   - Show generated thumbnail, allow **download/save**, regenerate, apply fix prompts, and **Set as project cover / Save to project** (ties into Cover picker).
   - If the user's Gemini key/model cannot generate images (free tier limits / model unavailable), clearly fall back to Prompt Builder + copy to ChatGPT/Gemini; never promise free unlimited image generation.
   - User can also import an AI-generated thumbnail from ChatGPT/Gallery and edit/overlay title text in MemiCut.
4. **Thumbnail Canvas (optional small editor, later):** 1280×720 crop/resize, add title text/stickers/logos, export JPG/PNG, set as project cover. Reuse existing text engine/stickers/crop.
5. Data saved locally: draft (title/options/assets), history of prompts, saved thumbnails (in IndexedDB), default palette/style. Images (character/logo refs) need local storage (IndexedDB) or session-only reference picker.
6. Privacy: prompt builder is offline; direct generation sends prompt + attached reference images to Google Gemini only when user taps Generate (with their key); disclose clearly.

**Open questions for user:**
- AI Thumbnail Maker in **both Lite & Full**, or Full only? (Recommend both — it's light and useful.)
- Keep both modes (Prompt Builder + direct Gemini image generation) or only Prompt Builder first?

---

## O. Photo editing request (2026-12-23)

### O1. AI Thumbnail Maker — CONFIRMED
- Add to **both apps: MemiCut Lite + Memi Motion**.
- Add **both modes**: Prompt Builder (offline, free) **and** Direct Gemini image generation (user's own BYO key; falls back to Prompt Builder if image model unavailable).
- Includes 1280×720 save, set as project cover, prompt/reference images go to Gemini only when user taps Generate.

### O2. Photo editing — user wants it too
User: "aur video ke sath photo editing wala bhe add karege jaise capcut aur inshot mai hai aur canva aur picsart and pixellab jaisa. aur jo wink ya winkit hai usme jo photo improve hota hai edit hota hai uske jaise add kare kya?"

Interpretation: MemiCut Lite + Memi Motion should also have a full **Photo Editor** (besides video editing), inspired by CapCut/InShot (photo edit), Canva (templates/collage), PicsArt (effects/retouch/stickers), PixelLab (text on photo), and Wink/Winkit (photo enhance/retouch).

**Proposed Photo Editor scope (for user to confirm/trim):**

**A. Core photo editor (MVP — both Lite & Full, offline):**
- Separate **Photo Editor** entry on Home + AI hub (or New Project → Photo). Photo projects saved in Projects list with thumbnail/cover; export PNG/JPG up to 4K (keep aspect).
- Open photo → free crop, aspect ratios (1:1, 4:5, 9:16, 16:9, 3:4, 4:3, custom), rotate/flip, resize canvas, fill/fit.
- Adjust: brightness, contrast, saturation, exposure, temperature, tint, vibrance, sharpen, highlights/shadows, fade, B&W. (Reuse existing color engine.)
- Filters/LUT `.cube` (existing), effects from downloadable packs (same store shared with video), presets.
- Text: fonts (bundled + downloadable), style presets (outline, glow, shadow, box, curved text? basic), stickers/emojis, shapes.
- **Background Remover + Change BG** (existing U²-Net offline) for photos; blur/solid/image background.
- **Upscaler** (existing offline ESRGAN x2/x4) + **Auto Enhance** (auto brightness/contrast/color + sharpen).
- Save to gallery as JPG/PNG; set as project cover; share.

**B. PicsArt / Canva / PixelLab-inspired additions (recommended):**
- **Collage maker** — 2–9 photo grids/layouts, spacing/background/border radius, Canva-style starter layouts/social sizes (Instagram post/story, YouTube thumbnail 1280×720, Pinterest).
- **PixelLab-style text tools** — big stylized text presets (3D-ish shadow/extrude using layered text, neon glow, gradient text, outline, curved text along arc), text background box, sticker overlays; maybe text packs downloadable.
- **PicsArt-style extras** — stickers pack, frames/borders, vignette, grain, light leaks, double exposure/blend modes (existing blend modes), mirror/kaleidoscope effects (optional packs), perspective/tilt shift blur.
- **Templates** — Thumbnail, Meme, Instagram Story/Post, YouTube thumbnail templates with editable text/photo slots (official/downloadable, community submissions later).

**C. Wink / Winkit-style photo improve/edit (analysis):**
- Wink/Winkit = photo/video beautify/retouch: **skin smoothing, blemish/spot removal, teeth/eye brighten, face slim, auto enhance, denoise, sharpen, makeup/beauty filters**.
- Offline feasible versions for photos:
  - **AI Auto Enhance** — analyze histogram, auto exposure/contrast/color, dehaze-ish, sharpen.
  - **Portrait Retouch** — skin smoothing (bilateral/edge-preserving filter), blemish heal/clone brush, under-eye/teeth brighten; simplified sliders (Smooth, Brighten, Sharpen, Spot Heal).
  - **Denoise / Sharpen / Upscale** — offline filters/ESRGAN.
  - **Object Eraser (basic)** — clone/heal brush offline; advanced content-aware erase via direct Gemini image edit (BYO key, optional).
  - **AI image edits via Gemini** (optional, depends on model availability): background replace, object remove, expand/outpaint, restyle, "enhance photo" prompt — sends photo to user's Gemini key only on explicit action.
- Full face reshaping/liquify (face slim, eye size, nose) and real-time video beauty filters are heavy; recommend:
  - Photos: implement simpler retouch + liquify push tool (mesh warp) if feasible later.
  - Video beauty/retouch (Wink-style) can be optional/future in Full app/native, not first build.

**D. Complexity warning:** Canva + PicsArt + PixelLab + Wink together is huge. Recommendation: ship strong **Photo Editor MVP (A)** + **auto enhance + BG remove/change + upscale + text/stickers + filters + collage** first; then add advanced packs (object eraser AI, advanced retouch, templates, frames, curved/3D text) incrementally. Keep Light app lighter (basic photo editor, limited packs); Full app gets all advanced packs.
- Reuse video engine's WebGL renderer, layer model, filter/LUT, text rasterizer, crop, mask, effects packs; build a dedicated photo UI/timeline-free editor.
- Both apps? Recommend Photo Editor in **Lite + Full** (basic in Lite; advanced in Full).
- Direct AI photo generation/editing uses user's own Gemini key; if model unavailable, offline tools + prompt copy still work.

### O3. Pending confirmations
- Photo editor in both apps or Full only? (recommend both; Lite basic, Full advanced)
- Which advanced C features are must-have: Collage, PixelLab text/3D, Wink retouch/beauty, Object eraser AI, Templates, Frames? (or all phased)
- Video beauty/retouch (Wink-style for video) needed or photo-only for now?

---

## P. Photo Editor scope confirmed (2026-12-23)

- **Photo Editor in BOTH apps**: MemiCut Lite + Memi Motion (Lite basic, Full advanced).
- **Wink/Winkit-style retouch**: PHOTO ONLY. User: "ham photo wala rakhenge video heavy ho jayega" → no video beauty/retouch for now (video retouch would make video heavy; skipped).
- Confirmed additions in Photo Editor:
  - **Auto Enhance** — auto brightness/contrast/color + sharpen.
  - **Portrait Retouch** — skin smoothing, blemish/spot heal brush, teeth/under-eye brighten (simple sliders).
  - **Denoise + Sharpen + Upscale** (offline).
  - **Basic Object Eraser** — clone/heal brush offline.
  - **Advanced AI edits (optional, BYO Gemini key)** — object remove, background replace, expand image, enhance; only sent when user taps Generate; fallback to offline tools if model unavailable.
  - Core photo editor: free crop/ratios/rotate/flip/resize, adjust, filters/LUTs, effects (shared download packs), text/fonts/stickers/shapes, Remove BG + Change BG, blend modes, save PNG/JPG up to 4K, set project cover, share.
- **Advanced extras selected for first implementation:**
  - **Collage + Templates** (grids/layouts, YouTube thumbnail 1280×720, Insta Post/Story, Meme templates).
  - **PixelLab-style stylish text** (glow, outline, shadow, gradient/3D-layered, curved text, text background).
  - **AI object eraser / AI photo edits** (Gemini key).
  - (PicsArt-style frames/light leaks/double exposure are optional later; not explicitly requested in final list.)
- AI Thumbnail Maker: already confirmed for both apps, both Prompt Builder + direct Gemini image generation.

---

## Q. InShot “Object” / layer selection + remaining InShot tools (2026-12-23)

User: "aur yeh sab bhe add karna hai object main and all wala aur bhe inshot mai jo baki chize dikh rhi hai; aur wo object wala sabse important hai sare editing apps keliye important hai"

### Q1. Screenshots show InShot Object workflow
1. Main clip selected toolbar: **Effect, AI Effect, Filter, Adjust, Edit, Split, Delete, Object…** + **Link element** (chain icon) top-right; timeline label “Main / ZOOM”.
2. After tapping **Object**: toolbar switches to **Split, Delete, Object (highlighted — tip “Select layers”), Front, Move Here, Edit Tracks, Copy, Duplicate…**; Link element icon stays top-right.
3. Object screen: title **Object**, checkmark; tabs **All / Main** (layer groups/folders with multi-select checkbox); preview with play controls; tap objects/layers to select.

Interpretation — **Object tool = universal layer/object selection & management**:
- Enter Object mode from selected clip/layer or main toolbar.
- Select objects/layers by **tapping directly on the preview** and/or from **All / Main** layer groups (folders: All layers, Main track, overlays, text, shapes, etc.).
- **Multi-select** objects (checkboxes) + select all in a group.
- Object actions in the toolbar:
  - **Front** — bring object(s) to front (order).
  - **Move Here** — move selected object(s) to current playhead time/track position.
  - **Edit Tracks** — open/manage tracks/layers (rename/assign track/visibility/lock etc.).
  - **Copy** — copy object(s) (paste elsewhere / duplicate).
  - **Duplicate** — duplicate object(s) in place.
  - **Delete** — delete selected object(s) with confirmation/undo.
  - **Split** — split at playhead where applicable.
  - **Link element / Unlink** — link multiple objects/elements so transform/move/scale/rotate/effects apply together, and unlink later.
  - Also keep existing: Order, Lock, Hide, Mute, Blend, etc.
- This complements/dovetails with accepted Top-6 suggestion #3 **Multi-select + Group/Ungroup** (Group is stronger linking; Link element works like temporary link; Move Here/Front/Edit Tracks are additional object operations).
- Important for all editing apps — put in **BOTH apps** (MemiCut Lite basic object select/delete/duplicate/order/link; Memi Motion full object panel with groups/tracks/all actions). Could simplify Lite UI but functionality should exist.

### Q2. Other InShot items visible in screenshots to add
- **Link element / Unlink** (chain icon top bar) — same as above; link selected elements.
- **AI Effect** button — in InShot “AI Effect” applies AI-based effects/presets; in MemiCut map to AI Effect presets/quick smart effects using built-in packs (offline) + optional AI suggestions via own Gemini key (not paid cloud). Note as to evaluate/lightweight.
- **Edit** (Trim/Edit clip), **Split**, **Delete**, **Effect**, **Filter**, **Adjust** — already exist; ensure same toolbar placement/behavior.
- Timeline track labels like “Main / ZOOM” + “Click to add filters to entire clip” hints — improve timeline track clarity; add “Apply to entire clip” filters shortcut similar to existing apply-to-all.
- Object tabs: **All / Main** folder-style selection.

### Q3. Pending
- No code changes yet (v2.1.0 remains live). All items being collected before v3 build (Lite + Full/Memi Motion, XML/CC, packs, export speed, CapCut + photo editor + InShot object tools + AI Thumbnail Maker).
- User still has more features to tell; wait for final list/start signal.

---

## R. v3.0.0 implementation status (2026-12-23)

**Implemented in source (v2 build + repo source):**
- Editions: `index.html` = **Memi Motion** (motion/full, `CONFIG.IS_LITE=false`), `lite.html` = **MemiCut Lite** (`window.__MC_EDITION='lite'`; Simple + Pro only, Motion mode coerced to Pro, heavy packs hidden). APK flavors `motion` / `lite` in `android/` + `.github/workflows/build-apk.yml`.
- Packs/Store: 9 downloadable packs, install/delete/storage, verified hash, offline fallback, pack gating; 47 AM effect IDs mapped (all 6 real XML samples parse with 0 unsupported IDs) + 8 CapCut-style effects + 12 CapCut filters + fonts/stickers/CC packs.
- CC/XML: 7 built-in CCs, save/delete/export own CC, `<memixml>` CC + project XML, Alight Motion scene XML importer (effects/properties/keyframes/text overlays/report), CC screen with search/favorites/recents, apply in editor or to a project.
- Engine: masks (9 shapes, feather/expand/round/invert/rotation + keyframes), layer animations (21 in/out, 7 loop, 4 combos), Change BG (colour/blur/photo) behind cutouts, linked/grouped transform propagation, multi-select Object panel (All/Main, preview pick, Front, Move Here, Edit Tracks, Copy, Duplicate, Split, Link/Unlink, Group/Ungroup, Copy/Paste style, Delete), text behind subject helper, unlink audio, enhance panel, audio cleanup (noise reduction, auto-level, silence detect/trim/markers), Shake/CamShake/Tremble recalibrated with Subtle/Medium/Strong, Smart Scene Cut, Quick Styles, Cover picker (persists in `cover:<pid>`), Export Queue with ETA + smart passthrough + hardware-first encoder.
- Photo Editor both editions: crop/rotate/flip, adjust, 14 filters + 12 CapCut filters, 8 effects, text (7 styles inc. curved/3D/neon/gradient/comic) + stickers, BG remove/change, Auto Enhance, Upscale ×2/×4, collage builder, size templates, save JPG/PNG up to 4K, recent photo projects; Memi Motion adds Portrait Retouch, Clone/Heal & Blur eraser, AI Photo Edits (Gemini key).
- AI Thumbnail Maker both editions: offline Prompt Builder (layouts, expressions, palettes, character/logo/style refs, auto brand detection, live SVG preview, fixes, history, draft) + direct Gemini image generation/fallback; download/set cover/send to Photo Editor.
- Legal pages (Privacy/Copyright/Guidelines), report content/copyright flow + admin local report queue, About/Settings links, low-RAM auto profile, share-to-edit Android hook, Android WebView wrapper with MediaStore/bridge/foreground export service, two flavors R8, CI workflow.
- QA done in headless Chromium: onboarding/editions, home, settings/Hinglish, About/Legal, Store install, Effects search/favorites/packs, all 59 new effect IDs + 9 mask shapes render without console errors, animation/mask/change BG/Object, CC built-in apply + AM XML import + round-trip XML, Photo Editor flow + collage + mocked BG remove + JPG/PNG export, AI Thumbnail prompt/history/key dialog, Smart Cut analysis/create, audio cleanup/silence, link propagation + text-behind, export passthrough (4s 720p copied in ~1.5s), queue done, rendered export with effects (4s 480p verified mp4 frames), Lite onboarding/home/photo/mode checks.

**Limits/deferred:**
- Native screen recorder / video bug-report upload still deferred (Discord channel/webhook pending).
- Community CC submission uses XML file sharing + admin import for now (no new Supabase table).
- Bluetooth/other advanced local AI not added; image generation relies on user's Gemini key/model availability.
- APK signing in CI uses debug keystore for sideload; replace with own keystore for store uploads.

### R2. Release status (2026-12-23)
- Web deployed on GitHub Pages: `https://rabindra112-memeroll.github.io/MemiCut/` (Memi Motion) and `/lite.html` (MemiCut Lite); `/packs/*.json` live. Verified live pages boot with 0 console errors and update check reports 3.0.0 latest.
- APKs built locally with Android SDK 35 / build-tools 35.0.0 / Gradle 8.9 / JDK 21 after SDK packages downloaded to `/data/tmp/opencode/android-sdk`:
  - `MemiMotion-v3.0.0.apk` (5.3 MB, `com.memimotion.app`, label Memi Motion, minSdk 29, target 35)
  - `MemiCut-Lite-v3.0.0.apk` (5.3 MB, `com.memicut.lite`, label MemiCut Lite, minSdk 29, target 35)
  - Both R8 minified, single flavor asset via `src/<flavor>/assets`, debug-keystore signed.
- GitHub Release v3.0.0 published (stable, latest) with both APKs + SHA256SUMS.txt; tag moved to final commit `8725420`.
- `.github/workflows/build-apk.yml` could not be pushed with the current gh token (OAuth scopes: gist, read:org, repo — missing `workflow`). Workflow template committed at `android/build-apk.workflow.yml`; enable CI by copying to `.github/workflows/build-apk.yml` via GitHub web UI or after `gh auth refresh -s workflow`.

### R3. CI workflow enabled & verified (2026-12-23)
- User approved `gh auth refresh -s workflow` device login. Token scopes now include `workflow`.
- `.github/workflows/build-apk.yml` pushed (commit `1304fd6`); dynamic version naming from `android/app/build.gradle`; release step attaches `dist/MemiMotion-*.apk`, `dist/MemiCut-Lite-*.apk`, `dist/SHA256SUMS.txt` on `v*` tags.
- Manual `workflow_dispatch` run `51253555441` succeeded in 1m26s; artifacts `MemiMotion-v3.0.0.apk` (5,546,527 B), `MemiCut-Lite-v3.0.0.apk` (5,546,518 B), `SHA256SUMS.txt` downloaded and verified identical sizes to release APKs.
- Repo About/description/homepage/topics updated. README hero + screenshot showcase added (`docs/screenshots/hero.jpg`, 8 Memi Motion + 4 MemiCut Lite webp screenshots); release notes updated with hero.

### R4. Discord channels & webhook notifications (2026-12-23)
- User created `MEMICUT` category with channels: `#memicut-updates`, `#memicut-website`, `#memicut-app`, `#memicut-bugs` in RD MANHWA RECAPS Discord server.
- Implemented `tools/discord_notify.py` (payloads for updates / website / app / app-ci / website-ci; env-based webhook; missing secret => clean skip; redacts nothing since URLs never printed).
- Updated `.github/workflows/build-apk.yml`: dynamic version env; reads release notes; notifies Updates, Website, App on `v*` tags; App CI post on workflow_dispatch. Added `.github/workflows/notify-website.yml` for pushes to main touching web app files.
- Added `docs/discord-bugs-setup.sql`: creates `bug_reports`, private `app_private_config` webhook table, `bug-attachments` bucket (10 MB), `pg_net` trigger posting embeds to #memicut-bugs. Placeholder URL only in repo.
- Updated in-app `openBugReport` (next.js): attach screenshot or screen recording (<=10 MB), primary "Send to MemiCut Bugs" (uploads attachment to `bug-attachments`, inserts `bug_reports`), secondary "Share / save report file instead"; graceful fallback error when SQL not yet run. Web build synced.
- Pending from user: create 4 Discord webhooks, provide/set 3 GitHub Actions secrets, run SQL in Supabase with bugs webhook URL.

### R5. Discord webhooks configured & bug inbox verified (2026-12-23)
- GitHub Secrets set: `DISCORD_WEBHOOK_UPDATES`, `DISCORD_WEBHOOK_WEBSITE`, `DISCORD_WEBHOOK_APP` (values never committed/printed).
- Test posts sent: `#memicut-updates` setup message (204), `#memicut-website` setup message (204), `#memicut-app` real workflow_dispatch CI notification from run 51257443569 (`[discord] app-ci: sent (204)`).
- Supabase bug relay: user ran `docs/discord-bugs-setup.sql` + set `app_private_config.bug_webhook` + grants for anon insert. Verified: anon table read 401 (RLS expected), attachment upload 200, public attachment read 200, `bug_reports` insert 201.
- End-to-end live website test: About → Create bug report → Send to MemiCut Bugs → toast “Bug report sent to MemiCut Bugs ✓”, no console errors. Test reports inserted (with attachment via curl; live text report).
- APK release v3.0.0 assets refreshed with new bug-report sheet (Send + screenshot/recording attach).

### R6. Tester feedback, selection-box glitch fix & Telegram automation (2026-12-23)
- Tester found selection-box glitch: `.sel-box` in `base.css` lacked `top:0;left:0`, so absolute box sat one canvas-height below preview and misbehaved during play/drag. Fixed in `source/src/base.css` (`top:0;left:0`), verified box rect == canvas rect when paused, hidden while playing. Web live updated (commit 29b75a5). APK fix pending v3.0.1.
- Stable signing: CI now decodes `ANDROID_KEYSTORE_BASE64` (existing local debug keystore) to sign release APKs with the same certificate as v3.0.0 local release → future updates install over v3.0.0 without uninstall. build.gradle uses ANDROID_KEYSTORE_PATH env if present.
- Telegram automation code ready: `tools/telegram_notify.py` (updates, group-release, website-ci, app-ci; HTML messages; token/chat from env, never prints); workflow steps added to `build-apk.yml` (channel release, group release, channel app-ci) and `notify-website.yml` (channel website-ci). Pending user to create Telegram channel + community group + BotFather bot, add bot as admin, then provide bot token + channel/group IDs for GitHub secrets (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHANNEL_ID`, `TELEGRAM_GROUP_ID`, optional var `TELEGRAM_CHANNEL_LINK`).
- Tester UI feedback: looks too "AI/purple", cluttered; wants minimal UI; acknowledged. Also asked why users would install: positioning = 5 MB offline all-in-one editor (AM-style XML/CC + CapCut-style tools + Photo Editor + AI Thumbnail), low-RAM phones, no login/watermark/subscription. Planned v3.0.1/v3.1 minimal UI refresh (fewer Home tiles, editor advanced tools in More sheet, calmer gradients/glows, cleaner type hierarchy) — awaiting user go-ahead.

### R7. Telegram setup complete + v3.0.1 release (2026-12-23)
- Telegram channel: `@MemiCutUpdates` (`https://t.me/MemiCutUpdates`, id -1005755843252); group: MemiCut Community (`https://t.me/+3r-lhJDE7ksxMjk1`, id -1005694580103, linked Discussion group). Bot: `@MemiCutOfficialBot` admin in channel (Manage Messages 3/3) and group.
- GitHub secrets set: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHANNEL_ID=@MemiCutUpdates`, `TELEGRAM_GROUP_ID=-1005694580103`; var `TELEGRAM_CHANNEL_LINK`. Direct test posts: channel updates 200, group group-release 200. Website workflow test: Discord website-ci 204 + Telegram website-ci 200.
- App About → Community / Settings → Community now includes Telegram channel + community group links (web live commit 6af6ecc).
- v3.0.1 released via tag push: workflow 51287639037 success; APK assets MemiMotion-v3.0.1.apk & MemiCut-Lite-v3.0.1.apk (5.3 MB); CI signing cert SHA-256 `5469bf10…` matches v3.0.0 (update-compatible); Discord updates/website/app all 204; Telegram updates + group-release both 200. Release notes updated with changelog.

### R8. v3.1.0 Minimal Studio UI refresh (2026-12-23)
- Tester feedback addressed: new calm graphite + single cobalt palette (replaced neon/purple gradients, glows, shadows); flat surfaces; quieter typography with uppercase section labels.
- Home simplified: primary 6 tiles (Templates, Photo Editor, AI Thumbnail, XML/CC, Effect Store, Smart Cut) + More tools sheet (Quick Styles, Export Queue, Collage, Import, Idea Finder, Auto Captions, BG Remover, Upscaler, Community, Updates); Recent projects + Templates moved up; edition row reduced to one muted tagline.
- Editor toolbar overridden in v3.js (`installCompactToolbar`): no-selection [Add, Media, Overlay, Text, Canvas, More]; media [Done, Effects, Filters, Adjust, Crop, Mask, Animation, Object, More]; text [Done, Edit, Font, Style, (Caption), Animation, Object, More]; audio [Done, Speed, Volume, Clean up, Beats, More]; More sheet exposes Move, Object, Split, Duplicate, Replace, Opacity, Enhance, Change BG, Keyframes, Blending, Border, In/Out, Order (sheet), Text anim, Text behind, Unlink audio, Motion Lab, Mute/Hide/Lock/Delete.
- Photo Editor toolbar compact: Crop, Adjust, Filters, Effects, Text, BG, Enhance + More (Stickers, Collage, Canvas sizes + Retouch/Eraser/AI Edit in Full).
- Restored openReportFlow + reports screen accidentally removed during home block replacement; verified home/editor/photo flows + all More tools with no console errors. Screenshots/hero recaptured with new UI.
- Version bumped to 3.1.0 (versionCode 6); release via tag v3.1.0.

### R9. v3.1.0 verified (2026-12-23)
- Web live updated (Pages); website notify workflow run posted to Discord website (204) + Telegram channel (200).
- Tag v3.1.0 workflow run 51293823500 success: built both APKs signed with same cert SHA-256 `5469bf10…` (update-compatible); Discord updates/website/app all 204; Telegram channel updates + group-release both 200; release assets MemiMotion-v3.1.0.apk / MemiCut-Lite-v3.1.0.apk (5.3 MB) + SHA256SUMS; release notes updated with UI refresh changelog.

### R10. v3.2.0 Update Center fix (2026-12-23)
- Root cause 1: `CONFIG.VERSION_NAME`/`VERSION_CODE` stayed `3.0.0`/`4` in v3.1.0 APK, so Updates showed v3.0.0 / Build 4 and offered the same v3.1.0 release again. Fixed: bumped to `3.2.0`/`7` and added Android bridge `getVersionName()`/`getVersionCode()` (from PackageManager) synced into CONFIG at boot, so the displayed version always matches the APK.
- Root cause 2: release body raw markdown (1200 chars) was passed into `UI.dialog` which had no max-height/scroll, pushing Later/Download buttons off-screen. Fixed: `cleanReleaseNotes()` strips markdown/truncates to 8 short lines in a scrollable `.update-notes` box; `.dialog`/`.dialog-wrap` capped to viewport with scroll so action buttons stay visible; added persistent inline Update card in Updates screen with Download APK + Open release page; failed checks offer Open releases page.
- Root cause 3: Android WebView `target=_blank` anchor in `U.openLink` did nothing (supportMultipleWindows false), so Download update didn't open browser. Fixed: added `Bridge.openLink(url)` using `Intent.ACTION_VIEW | FLAG_ACTIVITY_NEW_TASK` (browser/download manager, fallback to release page) and `U.openLink` prefers native bridge; web keeps anchor fallback.
- Verified with Playwright (mocked latest release v3.3.0 long markdown): version card v3.2.0 Build 7, dialog fully inside 390x844 viewport, notes clean/scrollable, Download APK calls native openLink with exact edition APK URL (Motion vs Lite), inline card works, 0 errors; local `gradle assembleLiteRelease` succeeded.

### R11. v3.2.0 released & verified (2026-12-23)
- Tag `v3.2.0` workflow run 51297214623 success; assets `MemiMotion-v3.2.0.apk` (5.55 MB), `MemiCut-Lite-v3.2.0.apk` (5.55 MB), `SHA256SUMS.txt`; signing cert unchanged (`5469bf10…`) so installs over v3.0.0/v3.0.1/v3.1.0.
- Embedded APK web app reports `VERSION_NAME: '3.2.0'`, `VERSION_CODE: 7`; Android bridge exposes `openLink`, `getVersionName`, `getVersionCode`.
- Discord updates/website/app all 204; Telegram channel + community group all 200; release notes edited with v3.2.0 update-fix changelog; live GitHub Pages updated (`update-card` present, version 3.2.0).
- Note: old v3.1.0 APK still reports 3.0.0 internally and has the broken `target=_blank` download link, so existing testers should install v3.2.0 once directly; future in-app updates work from v3.2.0 onward.

### R12. v3.3.0 Draft safety & update-proof projects (2026-12-23)
- User request: if user is editing and has to leave / wants to continue later / app updates mid-edit and they install it, the in-progress project/video must not corrupt or be lost, and app update must not delete old projects/videos.
- Implemented `Projects.journalNow` (sync localStorage draft snapshot) + flush through `window.MC.onAppPause` on visibilitychange/pagehide, U.openLink before external navigation, and Android MainActivity `onPause`/`onStop`/`onBackPressed`/`onDestroy` calling JS flush. Flush also persists per-project resume time (`resume:<id>`), lastEditing, triggers immediate debounced project save and rolling safety backup.
- Per-project resume: editor opens at saved timeline position; Home shows "Continue editing" card with project thumb, name, "Resume at 0:42 · Draft saved · <ago>" that opens the project. Project delete cleans resume/lastEditing/journal.
- Update safety: app update keeps Android app data (same package/signature, no uninstall); boot detects version change via `lastVersion`, calls `Projects.safetyCheck(prevVer)` which normalizes every project, repairs missing/stale index entries, creates rolling backups for every project (keep 5), never deletes projects/media. `Projects.list()` self-heals missing indexes from the main `projects` store; `Projects.load()` falls back to newest backup if main record is unreadable; `recover()` uses touch save.
- Update dialog/card copy now reminds: install over the old app (don't uninstall) — projects, videos and edits stay safe.
- Playwright verified: create project + clip, edit name, seek 2.4s, pause, Home continue card shows; simulate app update (`lastVersion` 3.2.0 + reload) -> project/media intact, backups increased 1→2, resume 2.4s restored, editor loads media + canvas; delete index -> self-heal restores list/index; journal recovery recovers newer crash draft; 0 errors. Local gradle assembleLiteRelease passed.

### R13. v3.3.0 released & verified (2026-12-23)
- Tag `v3.3.0` workflow run 51304676375 success; assets `MemiMotion-v3.3.0.apk` (5.56 MB), `MemiCut-Lite-v3.3.0.apk` (5.56 MB), `SHA256SUMS.txt`; signing cert unchanged (`5469bf10…`) so installs over v3.0.0/v3.0.1/v3.1.0/v3.2.0 and keeps app data.
- Embedded web app reports `VERSION_NAME: '3.3.0'`, `VERSION_CODE: 8`; live GitHub Pages updated (continue-card present).
- Discord updates/website/app 204; Telegram channel + group 200; release notes updated with draft-safety changelog.

### R14. v3.4.0 True background video export (2026-12-23)
- Foundation also included: `U.tick()`/`U.backoff()` MessageChannel-based background-safe yields in `Exporter.run` + `DecoderSource`; ref-counted `U.keepAwake`; wake lock + live progress/notification channels in `ExportService`; `WAKE_LOCK` permission and `stopWithTask` in AndroidManifest; `U.exportProgress`/`U.exportDoneNotify` bridge calls.

- User request: after pressing Export, minimizing the app should keep exporting; only swiping app from recents / fully removing from background stops it.
- Unified direct Export button with persistent `V3.ExportQueue`: `Ed.X.open` Export video now adds a job snapshot (`U.clone(project)`) and navigates to job-bound `exporting` screen. Queue owns `U.keepAwake(true/false)` (foreground ExportService + wake lock + progress notifications) and stores result in IndexedDB `cache/qres:<jobId>`.
- Rewrote `exporting` screen to observe job state: live progress/ETA/stage, background banner, Cancel, Retry on cancel/failure, done preview + Save/Share. Back/topbar back while running shows toast and leaves job running (does NOT cancel or stop service); results remain accessible from Export Queue. Poll + queue events + visibilitychange refresh.
- ExportQueue: project snapshot map per job (edits after starting/queuing don't affect running job), `result(id)` accessor, retry clears state, snapshots deleted on done/remove; `queueCurrentProject(opts)` override support; export sheet shows background note.
- Android: `keepAwake(on)` now calls `WebView.setRendererPriorityPolicy(RENDERER_PRIORITY_IMPORTANT / BOUND, false)` + `web.resumeTimers()` so WebView renderer keeps high priority while minimized; ExportService done notification opens app with extra `open_export=true`; MainActivity handles pending/open_export intents and routes to `V3.openExportQueue()`; swiping from recents still stops service via `onTaskRemoved` (as user requested).
- Playwright verified with simulated hidden document + navigation: direct Export starts job, leaving to Home while running, completes via MessageChannel tick/backoff, native calls `keepAwake true/false`, progress + exportDone, Export Queue shows Done + Save to phone, job-bound done screen shows video preview + Save + Share; 0 errors. Local gradle assembleLiteRelease passed.

### R15. v3.4.0 released & verified (2026-12-23)
- Tag `v3.4.0` workflow run 51308443405 success; assets `MemiMotion-v3.4.0.apk` (5.56 MB), `MemiCut-Lite-v3.4.0.apk` (5.56 MB), `SHA256SUMS.txt`; signing cert unchanged (`5469bf10…`).
- Embedded web app reports `VERSION_NAME: '3.4.0'`, `VERSION_CODE: 9`; live GitHub Pages updated (background export banner/queue present).
- Discord updates/website/app 204; Telegram channel + group 200; release notes updated with background-export changelog.

### R16. v3.5.0 Lite APK size reduction (2026-12-23)
- User asked why both APKs are same size when Lite has fewer features/effects. Root cause: both `index.html` and `lite.html` embedded identical `assets` block (same full JS/CSS + TensorFlow.js 1.47 MB, U²-Net weights 3.0 MB, ESRGAN x2/x4 models+weights 2.4 MB) and Lite only hid features at runtime via IS_LITE.
- Build (`v2/build.py` + `source/build.py`): `assets_for(edition)` strips `asset-tfjs`, `asset-u2net-graph`, `asset-u2net-weights`, `asset-esrgan-x2-model/x2-weights/x4-model/x4-weights` from lite.html. lite.html 9.12 MB → 2.14 MB; local release APK 5.56 MB → ~1.1 MB (Motion ~5.4 MB).
- JS gating for Lite: AI hub hides BG Remover/Image Upscaler cards; Home More tools hides those tiles; Photo Editor removes BG tool and Upscale ×2/×4/Advance buttons (Auto Enhance stays); editor Enhance sheet hides AI Upscale button; Change BG shows Chroma Key (video) only with a friendly note for photo BG remove; textBehind explains green-screen flow; direct bgremove/upscale routes show friendly “Available in Memi Motion” empty state; onboarding/about licences adjust. Full Motion retains all features + models untouched.
- Playwright verified Lite: no errors, More tools 8 items, AI hub 3 cards, photo tools Crop/Adjust/Filters/Effects/Text/Enhance/More, enhance hides upscale, guards for bgremove/upscale show friendly message, About hides TFJS/U²-Net/ESRGAN; Full still shows BG Remover/Upscaler. Local gradle build: lite 1.1M, motion 5.4M.

### R17. v3.6.0 Lite = basic Manhwa Recap editor, Motion = all-in-one (2026-12-23)
- User direction: Lite should stay like a basic editing app, most Lite effects/features focused on manhwa explanation & recap videos; Motion full all-in-one.
- Lite is now Basic-only: `M.normalize` forces simple mode for IS_LITE; new project hides Mode field; Settings shows "Editing mode: Basic" note; editor top shows static Basic badge; onboarding offers single Basic option. Lite toolbar simplified (visual: Done, Effects, Filters, Adjust, Crop, Animation, More; text: without Object; More hides XML/CC/Change BG/Text behind/Object; Mask & Object removed).
- Added `Recap Studio` screen (route `recap`, opened from Lite Home CTA): hero, New 9:16/16:9 recap project buttons (open editor picker), recap tools list (Recap Styles, Auto Captions, Beat Sync, Smart Scene Cut, AI Thumbnail, Photo Editor/Cover, Templates), 5-step how-to guide.
- Added Quick Style `q_explain` "Manhwa Explain" (flt_cinematic + slow zoom + soft glow + crossfade); Quick Styles now 5 items. Home Lite primary tiles switched to Recap Styles, Templates, Auto Captions, AI Thumbnail, Effect Store, Photo Editor; subtitle "Basic editor · Manhwa recap & explanation tools"; create card "New Recap / Video Project"; More tools Lite custom 8 items (Smart Cut, Export Queue, Collage, Beat Sync, Import .crea, Idea Finder, Community, Updates).
- Added Cat.RECAP_FX curated 12 effects and Lite Effects panel "Recap FX" tab first (Zoom Punch, Slow Zoom, Zoom, Jump Zoom, Tremble, Shake, Film, Glow, Vignette, Flash, Fade, Flicker) with note that more packs/Motion Lab are in Memi Motion. Full Motion still shows all FX categories/packs.
- Playwright verified Lite: home subtitle/CTA/6 tiles, Recap Studio 7 rows/5 steps, Quick Styles 5 including Manhwa Explain, new project no Mode field, editor Basic badge, toolbar Done/Effects/Filters/Adjust/Crop/Animation/More, Effects tabs Added/Recap FX/Quick effects/Presets with 12 recap FX, text toolbar works, 0 errors. Full sanity: original tiles retained, no recap CTA, 0 errors.

### R18. v3.6.0 released & verified (2026-12-23)
- Tag `v3.6.0` workflow run 51313018749 success; assets `MemiCut-Lite-v3.6.0.apk` (1.13 MB), `MemiMotion-v3.6.0.apk` (5.56 MB), `SHA256SUMS.txt`; cert unchanged (`5469bf10…`).
- Embedded version 3.6.0 / code 11; live Pages updated (Recap Studio present). Discord updates/website/app 204; Telegram channel/group 200; release notes updated.

### R19. Telegram/Discord website update message cleanup (2026-12-23)
- User reported Telegram channel showing a "commit" option/link on website updates (and "Leave a comment" buttons).
- Removed git commit hash/actor/"commit" link and raw SHA from Telegram `website-ci` and Discord `website-ci` messages (tools/telegram_notify.py, tools/discord_notify.py); cleaned notify-website workflow (dropped COMMIT_URL env). Website updates now show user-friendly title + reload note + web links only.
- "Leave a comment" on channel posts comes from Telegram's linked Discussion group (MemiCut Community) — channel owner can unlink it in Telegram Channel Settings → Discussion if comments are not wanted; group can remain separate.

### R20. Telegram channel links + moderation recommendations (2026-12-23)
- User asked to add useful moderation bots for community group (auto-delete abuses/bad words/manage community) and put Discord/YouTube/Instagram links on Telegram channel.
- Extended `tools/telegram_notify.py`: added `channel-links` message (Discord server, YouTube main+backup, Instagram, web apps, APK releases, community group), inline keyboard buttons for channel posts (`updates`, `website-ci`, `app-ci`, `channel-links`), links also in release/website/app-ci posts; `--pin` pins links message; `--set-descriptions` updates channel & group descriptions with links/rules via Bot API.
- Added `.github/workflows/telegram-channel-links.yml` (workflow_dispatch) to send/pin links message and set descriptions using existing secrets (no token printed).
- Added `docs/TELEGRAM-MODERATION.md`: recommends 2 bots only — Rose (@MissRose_bot) for welcome/captcha/bad-word blacklist/anti-flood/warnings and Shieldy (@shieldy_bot) for join captcha/spam-bot filtering; steps to add/promote with necessary admin rights + built-in Telegram anti-spam settings; explains bots must be added manually by group owner.

### R21. Telegram channel description updated (2026-12-23)
- User granted bot Change Channel Info permission. Ran `telegram-channel-links.yml` in `descriptions-only` mode: channel setChatDescription returned 200 (description now includes community group, Discord, YouTube, Instagram links). Group setChatDescription returned 400 "not enough rights to set chat description" — group admin still needs Change Group Info permission (channel permissions are separate). Pinned links message + inline buttons already live.
- Clarified: Telegram Bot API does not allow a bot to add other bots to groups/channels; user must add Rose (@MissRose_bot) and Shieldy (@shieldy_bot) manually and promote with Delete messages + Ban users. @MemiCutOfficialBot runs via GitHub Actions (no always-on webhook server), so live bad-word moderation is handled by those dedicated bots.

### R22. Discord all-links cards & channel link guide (2026-12-23)
- User asked to add all links (Telegram channel/group, YouTube main/backup, Instagram, Discord, GitHub, MemiCut downloads/websites, APKs) to Discord server RD MANHWA RECAPS.
- Extended `tools/discord_notify.py`: added shared `links_field()` ("🔗 Follow & join") to updates/website/app/website-ci embeds; added `links` payload (clean all-links card with web apps, latest APK downloads, Telegram updates/community, YouTube main+backup, Instagram, GitHub, Discord).
- Added `.github/workflows/discord-channel-links.yml` (workflow_dispatch) to post all-links card to #memicut-updates, #memicut-website, #memicut-app via existing webhook secrets.
- Added `docs/DISCORD-LINKS.md` with ready-to-copy/pin messages for #my-channels, #instagram, #all-websites, #memicut-updates, #memicut-website, #memicut-app, #server-info (other channels need manual posting or new webhooks since no webhook/bot for them yet).

### R23. v3.7.0 Direct APK download button in About/Settings (2026-12-25)
- User requested a Download button in About: clicking shows 2 options — MemiCut Lite (Basic) and Memi Motion (Full) — downloading directly from MemiCut website, not redirecting to GitHub.
- Added `CONFIG.LINKS.apkMotion` and `apkLite` pointing to `https://rabindra112-memeroll.github.io/MemiCut/download/MemiMotion.apk` and `.../download/MemiCut-Lite.apk`.
- Added `NextFeatures.openDownloadSheet()` (next.js): sheet "Download app" with direct-download cards for Memi Motion — Full (~5.4 MB) and MemiCut Lite — Basic (~1.1 MB), direct website note + install-over-old-app note; opens URL via `U.openLink` (web new tab / Android native browser download bridge). Added button in About top and row "Download app (APK)" in Settings → About. Added `.download-opt` styles in theme.css.
- Added `download/MemiMotion.apk` + `download/MemiCut-Lite.apk` in repo root (served by GitHub Pages) seeded from v3.6.0 APKs. Updated `.github/workflows/build-apk.yml` (and synced `android/build-apk.workflow.yml`): on stable tags after release publish, copies built APKs to `download/` on main and commits "[skip ci]" so direct links auto-update each release (notify-website paths do not include download/, no duplicate notifications).
- Playwright verified both index/lite: Settings row & About button present, Download app sheet shows two options with sizes, clicking Motion/Lite calls openLink with exact `/download/MemiMotion.apk` and `/download/MemiCut-Lite.apk` URLs, 0 errors.

### R24. v3.7.0 released & verified (2026-12-25)
- Tag `v3.7.0` workflow run 51743253345 success; assets `MemiMotion-v3.7.0.apk` (5.56 MB), `MemiCut-Lite-v3.7.0.apk` (1.13 MB), `SHA256SUMS.txt`; signing cert unchanged.
- Workflow auto-published built APKs to `download/MemiMotion.apk` + `download/MemiCut-Lite.apk` on main (commit 714f2ac, "[skip ci]"); SHA256 matches release assets. Direct website download URLs serve latest APKs (no GitHub redirect).
- Discord updates/website/app 204; Telegram channel updates + community group 200; release notes updated with direct-download details. Live repo main includes download files + About/Settings download button.

### R25. v3.7.1 Security hardening (2026-12-25)
- Audit performed: secrets not in repo; Supabase anon insert-only RLS + private webhook; WebView mixed content blocked; stable signing.
- Hardened Android: `allowBackup=false`, `fullBackupContent=false`, `dataExtractionRules` excluding root/file/database/sharedpref/external from cloud backup & device transfer (prevents project/media/API key leak into cloud backups); WebView `setAllowFileAccessFromFileURLs(false)`, `setAllowUniversalAccessFromFileURLs(false)`, Safe Browsing enabled; native `openLink` only accepts http/https (blocks file/content/javascript/intent).
- Added `docs/SECURITY-HARDENING.md` checklist: rotate Telegram token if ever exposed, backup signing keystore offline, Supabase bug endpoint rate-limit/cleanup, Gemini key future encrypted storage, moderator least privilege.
- Bumped 3.7.1 / versionCode 13.

### R26. v3.7.1 released & verified (2026-12-25)
- Tag `v3.7.1` workflow run 51744348774 success; assets `MemiMotion-v3.7.1.apk` (5.57 MB), `MemiCut-Lite-v3.7.1.apk` (1.13 MB), `SHA256SUMS.txt`; auto-published to `download/` on main (commit caaa252) with SHA256 matching release assets; live website direct download URLs verified matching updated sizes.
- Discord updates/website/app 204; Telegram channel updates + group 200; release notes updated with security hardening details.

### R27. v3.8.0 Phase 1 new features + backward compatibility guarantee (2026-12-25)
- User approved adding all proposed features and required old versions continue working unchanged; new features only in new APKs; users may stay on any version.
- Added `docs/BACKWARD-COMPATIBILITY.md` policy: no forced updates, old APKs self-contained, no silent OTA, additive-only server/schema changes, old releases kept online, no signing/package changes, project format backward compatible.
- Added "Older versions — GitHub Releases" link in Download app sheet (alongside direct latest APK buttons).
- Offline **AI Voiceover (Text-to-Speech)** phase 1:
  - Android bridge `ttsSpeak(text, lang, rate, pitch, reqId)` using native `TextToSpeech.synthesizeToFile` WAV (no internet/key), UtteranceProgressListener → base64 → `window.MC_TTS` callback; manifest `<queries>` for TTS_SERVICE; TTS shutdown in onDestroy.
  - JS `U.ttsSpeak()` promise + `P.ttsVoiceover()` panel (script textarea 2500 chars, English/Hindi language seg, speed/pitch sliders, offline note, Generate → Media.importFile WAV → Voiceover audio layer at playhead, named "Voiceover N (TTS)"). Entry points in Add sheet, Audio sheet, and Recap Studio row.
- Caption styles: added **Recap Yellow**, **Recap Box**, **Chapter** presets (alongside existing 6).
- Quick win: **Freeze frame** in editor More → Layer for visual layers — captures project frame at playhead via `Exporter.framePng`, imports PNG as image layer (1.2s) at playhead.
- Version bumped 3.8.0 / versionCode 14.

### R28. v3.8.0 released & verified (2026-12-25)
- Tag `v3.8.0` workflow run 51746374332 success; assets `MemiMotion-v3.8.0.apk` (5.57 MB), `MemiCut-Lite-v3.8.0.apk` (1.13 MB) + SHA256SUMS; auto-published to `download/` on main (commit 339f250), SHA256 matches; live direct URLs verified matching new sizes.
- Discord updates/website/app 204; Telegram channel + group 200; release notes updated. Old versions remain unaffected and downloadable via GitHub Releases; backward compatibility policy documented.

### R29. v3.8.1 Versioned direct APK downloads + latest.json manifest (2026-12-25)
- User reported download button seemed to download old APK with same filename / browser "Download file again?" confusion.
- download/ now keeps versioned APKs (`MemiMotion-vX.Y.Z.apk`, `MemiCut-Lite-vX.Y.Z.apk`) + `latest.json` (version, filenames, sizes, sha256); workflow updates versioned files, manifest and backward-compatible aliases on every release (removes previous versioned files from download/, old releases stay on GitHub Releases).
- Download sheet now fetches `download/latest.json?t=...` no-store and shows "Latest vX.Y.Z"; buttons use versioned URLs (tested with mocked manifest). Fallback alias URLs if offline/manifest fails.
- Version bumped 3.8.1 / versionCode 15.

### R30. v3.8.1 released & verified (2026-12-25)
- Tag `v3.8.1` workflow run 51749201315 success; assets `MemiMotion-v3.8.1.apk` (5.57 MB), `MemiCut-Lite-v3.8.1.apk` (1.13 MB) + SHA256SUMS; auto-published versioned files + `latest.json` (version 3.8.1, sizes/sha256) and aliases on main; live website manifest verified version 3.8.1 and versioned URLs return 200 with matching sizes; previous versioned 3.8.0 files replaced (old builds still on GitHub Releases).
- Discord updates/website/app 204; Telegram channel + group 200; release notes updated.

### R31. v3.8.2 New professional logo/icon + clean splash + download warning note (2026-12-25)
- User feedback: splash logo looked bad; requested professional logo; also confused Brave's "File might be harmful" warning on github.io as GitHub redirect.
- Designed new minimal two-tone geometric "M" monogram icon (graphite rounded square, white left + cobalt-blue gradient right stroke) rendered at 512/192/maskable sizes via Chromium; replaced all icon copies: repo root icon-192/512/maskable/MemiCut-icon-512, source/assets icons, Android drawable/ic_launcher.png, workspace icon.
- Splash updated in both build.py: centered 112px icon + brand wordmark + edition tagline (Memi Motion: "Offline video & photo studio"; Lite: "Basic editor · Manhwa recap & explanation"), removed old glow/shadow CSS, added splash-inner/name/tag styles in theme.css.
- Download sheet note clarified host is MemiCut website on rabindra112-memeroll.github.io (not github.com redirect) and adds warning explanation box: "File might be harmful" is normal for APK sideload; tap Download anyway; signed + SHA-256 in latest.json/SHA256SUMS.
- Version bumped 3.8.2 / versionCode 16.

### R32. v3.8.2 released & verified (2026-12-25)
- Tag `v3.8.2` workflow run 51751265953 success; assets `MemiMotion-v3.8.2.apk` (5.63 MB), `MemiCut-Lite-v3.8.2.apk` (1.20 MB) + SHA256SUMS; auto-published `download/MemiMotion-v3.8.2.apk`, `download/MemiCut-Lite-v3.8.2.apk`, aliases + `latest.json` (version 3.8.2, sha256 matching release assets).
- Live website manifest verified version 3.8.2; versioned URLs 200 with matching sizes. Discord updates/website/app 204; Telegram channel + group 200; release notes updated.
- New M-monogram icon + clean splash live on web; download sheet clarifies github.io hosting (not github.com redirect) and Brave "File might be harmful" APK warning (tap Download anyway).

### R33. v3.9.0 Restored Lite features + Remove Text/Bubble tool (2026-12-25)
- User complained Lite lost useful features (Idea Finder, Remove BG) and requested a Remove Text tool in both editions to erase manhwa dialogue text + whole speech bubble by selection.
- Lite build: `LITE_SKIP_ASSETS` now only strips ESRGAN x2/x4 models; TFJS + U-Net restored in lite.html (6.84 MB html; APK ~4.4 MB) so offline BG Remover works in Lite again. Upscaler remains Motion-only.
- Restored UI in Lite: BG Remover screen guard removed; AI hub BG Remover card shown; Recap Studio + More tools BG/Remove Text; editor More Change BG + direct Remove BG/Remove text for image layers; Text behind subject working in Lite; Photo Editor BG tool + hero copy; Lens? unchanged.
- Added Idea Finder row in Recap Studio (and remains in More tools/AI hub).
- Implemented new `Nav.register('removetext')` screen (both editions):
  - Canvas brush selection overlay (red tint), brush size slider, Clear, Undo stack, Save PNG, Apply (updates image layer media via Ed.edit if layerId).
  - Auto-detect white speech bubbles: downscale to 900px, connected components of near-white pixels (not touching border, reasonable area), require dark ink pixels, select whole ellipse (bbox expanded 1.12 + margin) so text, outline and tail area removed together.
  - Erase selected: offline inpainting using horizontal + vertical boundary interpolation merge + 2 smoothing passes on masked region; tested on synthetic manhwa bubble: center white/black text replaced by surrounding gray background (107,114,128).
  - Entry points: Recap Studio row, editor More → Remove text (image layers), More tools Lite.
- Version bumped 3.9.0 / versionCode 17.

### R34. v3.9.1 Recap Studio/editor feature entry fixes (2026-12-25)
- User said listed features existed but "inside" they were missing (screenshots were v3.8.2 old install). Fixed actual UX gaps in v3.9.x:
  - Recap Studio AI Voiceover (TTS) now opens project picker when no Ed.p and navigates to editor with tool:'tts' (editor mount opens TTS sheet); earlier from hub only toasted.
  - Editor More tools (no layer selected) Studio section now includes Remove BG, Remove text, Idea Finder in both editions (so they are reachable from the main More sheet, not only on selected image layers).
  - Memi Motion Home More tools hub also includes Remove Text.
- Version 3.9.1 / versionCode 18. Note for user: screenshots showing old Recap Studio without new rows are v3.8.2 or older; must install v3.9.0+ APK.

### R35. v3.9.1 released & verified (2026-12-25)
- Tag `v3.9.1` workflow run 51759737621 success; assets `MemiMotion-v3.9.1.apk` (5.64 MB), `MemiCut-Lite-v3.9.1.apk` (3.81 MB), SHA256SUMS; auto-published versioned files + latest.json (version 3.9.1) on main; live manifest verified 3.9.1.
- Discord updates/website/app 204; Telegram channel + group 200; release notes updated.
- Playwright verified: Recap Studio AI Voiceover from hub opens project picker → editor → TTS panel; editor More tools Studio shows Remove BG / Remove text / Idea Finder; version 3.9.1, 0 errors.
