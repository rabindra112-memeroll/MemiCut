#!/usr/bin/env python3
"""Post MemiCut release/website/app notifications to Discord webhooks.

Webhook URLs are read ONLY from environment variables (GitHub Actions secrets):
  DISCORD_WEBHOOK   – target channel webhook URL (required unless --dry-run)

Usage:
  python3 tools/discord_notify.py updates      # release announcement (all-in-one)
  python3 tools/discord_notify.py website      # release announcement (web/PWA focus)
  python3 tools/discord_notify.py app          # release announcement (APK focus)
  python3 tools/discord_notify.py app-ci       # manual/CI APK build finished
  python3 tools/discord_notify.py website-ci   # website source updated on main

The URL is never printed. Missing webhook => clean skip (exit 0) so workflows
without secrets never fail.
"""
import json
import os
import sys
import urllib.error
import urllib.request

REPO = "rabindra112-memeroll/MemiCut"
BASE = "https://github.com/" + REPO
WEB_FULL = "https://rabindra112-memeroll.github.io/MemiCut/"
WEB_LITE = "https://rabindra112-memeroll.github.io/MemiCut/lite.html"
ICON = "https://raw.githubusercontent.com/" + REPO + "/main/icon-512.png"
HERO = "https://raw.githubusercontent.com/" + REPO + "/main/docs/screenshots/hero.jpg"
TG_CHANNEL = "https://t.me/MemiCutUpdates"
TG_GROUP = "https://t.me/+3r-lhJDE7ksxMjk1"
YOUTUBE = "https://youtube.com/@gunxplains"
YOUTUBE_BACKUP = "https://youtube.com/@rdmanhwarecaps"
INSTAGRAM = "https://www.instagram.com/gunxplains"
DISCORD_INVITE = "https://discord.gg/PFaAyBzNzb"
RELEASES = BASE + "/releases/latest"


def env(name, default=""):
    return (os.environ.get(name) or default).strip()


def short(text, limit):
    text = "\n".join(" ".join(line.split()) for line in (text or "").splitlines())
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def bullets(text, limit=5):
    """Turn release notes / '|' separated notes into a short • bullet string."""
    lines = []
    for raw in (text or "").replace("|", "\n").splitlines():
        line = raw.strip().lstrip("-*• ").strip()
        if not line or line.startswith("#") or line.startswith("![") or line.startswith("<"):
            continue
        line = line.replace("**", "").replace("`", "")
        lines.append(short(line, 120))
        if len(lines) >= limit:
            break
    return " • ".join(lines)


def human_size(path):
    try:
        n = os.path.getsize(path)
    except OSError:
        return ""
    if n <= 0:
        return ""
    return f"{n / (1024 * 1024):.1f} MB"


def release_info():
    version = env("APP_VERSION", "3.0.0")
    tag = env("GITHUB_REF_NAME", "v" + version)
    if not tag.startswith("v"):
        tag = "v" + version
    base = f"{BASE}/releases/download/{tag}"
    return {
        "version": version,
        "tag": tag,
        "release_url": f"{BASE}/releases/tag/{tag}",
        "apk_motion": f"{base}/MemiMotion-v{version}.apk",
        "apk_lite": f"{base}/MemiCut-Lite-v{version}.apk",
        "sha_url": f"{base}/SHA256SUMS.txt",
        "motion_size": human_size(env("APK_MOTION_PATH", "dist/MemiMotion-v" + version + ".apk")),
        "lite_size": human_size(env("APK_LITE_PATH", "dist/MemiCut-Lite-v" + version + ".apk")),
    }


def embed(title, description, color, fields=None, url=None, image=None, footer="MemiCut Lite + Memi Motion"):
    e = {
        "title": short(title, 256),
        "description": short(description, 1800),
        "color": color,
        "thumbnail": {"url": ICON},
        "footer": {"text": short(footer, 2048)},
    }
    if url:
        e["url"] = url
    if fields:
        e["fields"] = [
            {"name": short(f["name"], 256), "value": short(f["value"], 1024), "inline": bool(f.get("inline", False))}
            for f in fields
        ]
    if image:
        e["image"] = {"url": image}
    return e


def links_value():
    return (f"[Telegram updates]({TG_CHANNEL}) · [Community group]({TG_GROUP}) · "
            f"[YouTube]({YOUTUBE}) · [YouTube backup]({YOUTUBE_BACKUP}) · "
            f"[Instagram]({INSTAGRAM}) · [Discord]({DISCORD_INVITE}) · [GitHub]({BASE})")


def links_field():
    return {"name": "🔗 Follow & join", "value": links_value(), "inline": False}


def payload(kind):
    if kind == "updates":
        r = release_info()
        notes = env("RELEASE_NOTES", "New update with improvements and fixes.")
        highlights = bullets(notes, 5) or "See the release notes for full details."
        return {
            "username": "MemiCut Updates",
            "content": f"🚀 **MemiCut {r['tag']} is live!**",
            "allowed_mentions": {"parse": []},
            "embeds": [embed(
                f"🚀 MemiCut {r['tag']} — update released",
                highlights,
                0x2563EB,
                fields=[
                    {"name": "📱 Android APKs (10+)", "value": f"[Memi Motion]({r['apk_motion']})" + (f" · {r['motion_size']}" if r['motion_size'] else "") + f"\n[MemiCut Lite]({r['apk_lite']})" + (f" · {r['lite_size']}" if r['lite_size'] else ""), "inline": True},
                    {"name": "🌐 Web apps", "value": f"[Memi Motion]({WEB_FULL})\n[MemiCut Lite]({WEB_LITE})", "inline": True},
                    {"name": "📄 Release notes + checksums", "value": f"[GitHub Release {r['tag']}]({r['release_url']}) · [SHA256]({r['sha_url']})"},
                    links_field(),
                ],
                url=r["release_url"],
                image=HERO,
                footer="MemiCut Lite + Memi Motion · updates channel",
            )],
        }

    if kind == "website":
        r = release_info()
        notes = env("RELEASE_NOTES", "Website and PWA updated.")
        highlights = bullets(notes, 4) or "Fresh website build is live."
        return {
            "username": "MemiCut Website",
            "allowed_mentions": {"parse": []},
            "embeds": [embed(
                f"🌐 MemiCut website updated — {r['tag']}",
                "Both web apps (offline PWA) are live. If you already installed the PWA, reload once to pick up the new version.\n\n" + highlights,
                0x22D3EE,
                fields=[
                    {"name": "Memi Motion — full editor", "value": f"{WEB_FULL}", "inline": False},
                    {"name": "MemiCut Lite — light editor", "value": f"{WEB_LITE}", "inline": False},
                    {"name": "Store & CC files", "value": f"Downloadable packs and CC presets sync from the website automatically.\n[Release notes]({r['release_url']})", "inline": False},
                    links_field(),
                ],
                url=WEB_FULL,
                footer="MemiCut website · memicut.github.io/MemiCut",
            )],
        }

    if kind == "app":
        r = release_info()
        return {
            "username": "MemiCut App",
            "content": f"📱 **New APK build — {r['tag']}**",
            "allowed_mentions": {"parse": []},
            "embeds": [embed(
                f"📱 Memi Motion {r['tag']} APK",
                f"Download: [MemiMotion-v{r['version']}.apk]({r['apk_motion']})" + (f" ({r['motion_size']})" if r['motion_size'] else ""),
                0x2563EB,
                fields=[
                    {"name": "Memi Motion", "value": f"[Download APK]({r['apk_motion']})\nAndroid 10+ · debug-signed sideload", "inline": True},
                    {"name": "MemiCut Lite", "value": f"[Download APK]({r['apk_lite']})\nAndroid 10+ · light version", "inline": True},
                    {"name": "Install / update", "value": "GitHub Releases or Obtainium. Save projects before updating. Checksums: SHA256SUMS.txt in release assets.", "inline": False},
                    links_field(),
                ],
                url=r["release_url"],
                footer="MemiCut App · APK releases",
            )],
        }

    if kind == "app-ci":
        version = env("APP_VERSION", "3.0.0")
        run_url = f"{BASE}/actions/runs/{env('GITHUB_RUN_ID', '')}"
        return {
            "username": "MemiCut App",
            "allowed_mentions": {"parse": []},
            "embeds": [embed(
                "🛠️ APK CI build passed",
                "Workflow test build finished successfully for **main** (workflow_dispatch). Artifacts are attached to the Actions run (GitHub login required). Tagged releases publish to GitHub Releases automatically.",
                0x34D399,
                fields=[
                    {"name": "Version", "value": version, "inline": True},
                    {"name": "Run", "value": f"[Open workflow run]({run_url})", "inline": True},
                ],
                footer="MemiCut App · CI",
            )],
        }

    if kind == "website-ci":
        msg = env("COMMIT_MESSAGE", "Website source updated").split("\n")[0].strip()
        title = "Website content refreshed" if msg.lower().startswith("docs:") else short(msg, 180)
        return {
            "username": "MemiCut Website",
            "allowed_mentions": {"parse": []},
            "embeds": [embed(
                "🌐 MemiCut website updated",
                f"**{title}**\nPWA already installed? Reload once to get the update.",
                0x22D3EE,
                fields=[
                    {"name": "Memi Motion", "value": WEB_FULL, "inline": True},
                    {"name": "MemiCut Lite", "value": WEB_LITE, "inline": True},
                    links_field(),
                ],
                url=WEB_FULL,
                footer="MemiCut website · auto-notify on main",
            )],
        }

    if kind == "links":
        return {
            "username": "MemiCut Links",
            "content": "🔗 **MemiCut — All Links**",
            "allowed_mentions": {"parse": []},
            "embeds": [embed(
                "🔗 MemiCut — All Links",
                "Apps, updates, socials & downloads — sab ek jagah.",
                0x3B6CF6,
                fields=[
                    {"name": "🌐 Web apps (offline PWA)", "value": f"[Memi Motion — full editor]({WEB_FULL})\n[MemiCut Lite — basic recap editor]({WEB_LITE})", "inline": False},
                    {"name": "📲 Android APKs (10+)", "value": f"[Latest APK downloads]({RELEASES})\nMemi Motion (~5.4 MB) · MemiCut Lite (~1.1 MB)", "inline": False},
                    {"name": "📢 Telegram", "value": f"[Updates channel]({TG_CHANNEL})\n[Community & beta testing group]({TG_GROUP})", "inline": True},
                    {"name": "▶️ YouTube", "value": f"[Main — @gunxplains]({YOUTUBE})\n[Backup — @rdmanhwarecaps]({YOUTUBE_BACKUP})", "inline": True},
                    {"name": "📸 Instagram", "value": f"[@gunxplains]({INSTAGRAM})", "inline": True},
                    {"name": "🐙 GitHub & 💬 Discord", "value": f"[GitHub repository]({BASE})\n[Discord server]({DISCORD_INVITE})", "inline": False},
                ],
                url=WEB_FULL,
                footer="MemiCut Lite + Memi Motion · all links",
            )],
        }

    raise SystemExit("Unknown notification kind: " + kind)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit("Usage: discord_notify.py updates|website|app|app-ci|website-ci|links [--dry-run]")
    kind = args[0]
    data = payload(kind)
    if "--dry-run" in sys.argv:
        print(json.dumps(data, ensure_ascii=False, indent=2)[:4000])
        return
    url = env("DISCORD_WEBHOOK")
    if not url:
        print(f"[discord] {kind}: webhook secret not configured — skipped")
        return
    if not url.startswith("https://discord.com/api/webhooks/") and not url.startswith("https://discordapp.com/api/webhooks/"):
        print(f"[discord] {kind}: webhook env value is not a Discord webhook URL — skipped")
        return
    req = urllib.request.Request(
        url,
        data=json.dumps(data, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json", "User-Agent": "MemiCut-Notify/1.0"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            print(f"[discord] {kind}: sent ({res.status})")
    except urllib.error.HTTPError as e:
        body = ""
        try:
            body = e.read().decode("utf-8", "replace")[:300]
        except Exception:
            pass
        print(f"[discord] {kind}: HTTP {e.code} {body}")
    except Exception as e:
        print(f"[discord] {kind}: send failed ({e.__class__.__name__}: {e})")


if __name__ == "__main__":
    main()
