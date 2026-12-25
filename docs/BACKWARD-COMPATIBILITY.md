# MemiCut — Old Version Compatibility Policy

Goal: **users can keep using any older version of the app without problems**; new features and changes appear only in new APKs. Nobody is forced to update.

## Rules we follow
1. **No forced update** — update checks are optional; old apps keep working even if the user taps “Later” forever.
2. **Old APKs stay self-contained** — every APK has its full HTML/CSS/JS + models inside `assets/`. Web/website changes or new releases never modify an installed old APK.
3. **No silent OTA changes** — no `ota-manifest.json` is published, so old apps don't auto-download new JS bundles. If OTA is ever enabled, it must be opt-in and per-version compatible.
4. **Server/API changes are additive only** —
   - Existing Supabase tables/policies used by bug reports/community stay unchanged; new features use new tables/buckets/columns (nullable/defaulted).
   - Existing bug-report insert endpoint (`bug_reports` + `bug-attachments`) remains backward compatible.
   - Old `.crea`/project/XML files keep importing (`M.normalize` fills defaults).
5. **Old releases & files are never deleted** — every GitHub Release tag/APK remains available under Releases; `download/` always points to the newest APK only for convenience, old builds can still be downloaded from their release tags.
6. **New APK features are gated by app version/edition** — Lite stays the basic ~1.1 MB editor; Motion stays all-in-one. New features don't change existing project formats destructively; project JSON/DB schema changes are additive with defaults.
7. **Project/media safety** — `Projects.safetyCheck` + self-healing index + backups run on version change without deleting anything; updating or staying old both keep projects/media safe.
8. **Telegram/Discord/website** are external and may show newer info, but old apps don't depend on them for offline editing/export.

## For developers (checklist before any release)
- Never rename/remove existing DB fields or project properties — add new ones with defaults in `M.normalize`/mergeDefaults.
- Never drop/alter existing Supabase RLS policies/tables in a breaking way; add migrations.
- Never change the signing key; keep package IDs `com.memimotion.app` / `com.memicut.lite` stable.
- Keep old release assets online (no deleting tags/releases).
- Test opening a project created by the previous version with the new build.
- Keep update prompt dismissible; never block app usage or delete data on update.
