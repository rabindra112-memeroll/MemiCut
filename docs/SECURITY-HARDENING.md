# MemiCut — Security & privacy checklist

## Already good (v3.7.x)
- No secrets committed in repo/app: Gemini key is user-supplied locally; Supabase uses publishable anon key only; admin check server-side; service_role never shipped.
- Discord webhooks live only in GitHub Actions secrets / Supabase private table (RLS revoked for clients).
- Telegram bot token lives only in GitHub Actions secrets; never printed by tools.
- App offline-first: no login, no ads, no tracking; projects/media stay in local IndexedDB.
- Android: `usesCleartextTraffic=false`, WebView mixed content never allow, external links open external browser, JS bridge not exposed to external pages.
- Bug reports: anon can only INSERT (RLS); read/update only admins; logs redact API keys/tokens.
- Stable signing cert; update-compatible; projects/media preserved across updates.
- v3.7.1 hardening: Android `allowBackup=false` + `dataExtractionRules` exclude all app data from cloud backup/device transfer; WebView `setAllowFileAccessFromFileURLs(false)` / `setAllowUniversalAccessFromFileURLs(false)` / Safe Browsing on; native `openLink` only allows http/https (blocks file/content/javascript/intent schemes).

## Action items for owner (recommended)
1. **Rotate Telegram bot token once** if it was ever pasted in a chat: BotFather → `/revoke` → copy new token → update GitHub secret `TELEGRAM_BOT_TOKEN` (do NOT paste token in chat). Old token stops working.
2. **Backup keystore + passwords safely offline** (password manager / encrypted drive). If the Android keystore is lost, Play-style updates to installed apps are no longer possible; if leaked, someone can sign updates.
3. **Supabase bug inbox** is public-insert by design (anon key is public). Recommendations:
   - Add a per-device/IP rate limit or turn on Supabase usage alerts / spend cap.
   - Periodically delete old rows and `bug-attachments/bugs/*` files (10 MB limit each).
   - Consider private bucket + signed URL in trigger later; currently attachment URLs are public (UUID paths, hard to guess).
4. **Gemini API key storage**: currently stored in app localStorage inside WebView sandbox. Fine for normal phones; on rooted/shared devices consider adding native EncryptedSharedPreferences via bridge in a future version. Users can revoke key anytime in Google AI Studio.
5. **Telegram/Discord moderators**: keep least privilege (Rose/Shieldy delete+ban only; MemiCutOfficialBot needs change info/pin/manage messages; never give Add New Admins to random bots). Do not add unknown bots.
6. **Backups exported from app** (`.zip`) are unencrypted — keep them private; don't share publicly.
