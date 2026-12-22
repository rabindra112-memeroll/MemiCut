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
