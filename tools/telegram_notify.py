#!/usr/bin/env python3
"""Post MemiCut release / website / APK notifications to a Telegram channel or group via Bot API.

Secrets come ONLY from environment variables (GitHub Actions secrets):
  TELEGRAM_BOT_TOKEN  – token from @BotFather (required unless --dry-run)
  TELEGRAM_CHAT_ID    – @channelusername or numeric chat id (required unless --dry-run)
  TELEGRAM_THREAD_ID  – optional forum topic id (message_thread_id)

Usage:
  python3 tools/telegram_notify.py updates        # full release post (channel)
  python3 tools/telegram_notify.py group-release  # compact release post (community group)
  python3 tools/telegram_notify.py website-ci     # website source updated (channel)
  python3 tools/telegram_notify.py app-ci         # manual CI APK build passed (channel)

Token and URL are never printed. Missing config => clean skip (exit 0).
"""
import html
import json
import os
import sys
import urllib.error
import urllib.request

REPO = "rabindra112-memeroll/MemiCut"
BASE = "https://github.com/" + REPO
WEB_FULL = "https://rabindra112-memeroll.github.io/MemiCut/"
WEB_LITE = "https://rabindra112-memeroll.github.io/MemiCut/lite.html"


def env(name, default=""):
    return (os.environ.get(name) or default).strip()


def esc(s):
    return html.escape(str(s if s is not None else ""), quote=True)


def short(text, limit):
    text = "\n".join(" ".join(line.split()) for line in (text or "").splitlines())
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def human_size(path):
    try:
        n = os.path.getsize(path)
    except OSError:
        return ""
    return f"{n / (1024 * 1024):.1f} MB" if n > 0 else ""


def bullets(text, limit=5):
    out = []
    for raw in (text or "").replace("|", "\n").splitlines():
        line = raw.strip().lstrip("-*• ").strip()
        if not line or line.startswith("#") or line.startswith("![") or line.startswith("<"):
            continue
        line = line.replace("**", "").replace("`", "")
        out.append(short(line, 130))
        if len(out) >= limit:
            break
    return out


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


def message(kind):
    if kind == "updates":
        r = release_info()
        hl = bullets(env("RELEASE_NOTES", ""), 5)
        lines = [f"🚀 <b>MemiCut {esc(r['tag'])} is live!</b>", ""]
        if hl:
            lines += ["<b>What's new</b>"] + [f"• {esc(x)}" for x in hl] + [""]
        lines += [
            "📱 <b>Android APKs (10+)</b>",
            f"• <a href=\"{r['apk_motion']}\">Memi Motion</a>" + (f" · {esc(r['motion_size'])}" if r["motion_size"] else ""),
            f"• <a href=\"{r['apk_lite']}\">MemiCut Lite</a>" + (f" · {esc(r['lite_size'])}" if r["lite_size"] else ""),
            "",
            "🌐 <b>Web apps (offline PWA)</b>",
            f"• <a href=\"{WEB_FULL}\">Memi Motion</a>",
            f"• <a href=\"{WEB_LITE}\">MemiCut Lite</a>",
            "",
            f"📄 <a href=\"{r['release_url']}\">Release notes</a> · <a href=\"{r['sha_url']}\">SHA256SUMS</a>",
            "",
            "No login · media stays on your device · <a href=\"https://github.com/rabindra112-memeroll/MemiCut#screenshots\">Screenshots</a>",
        ]
        return "\n".join(lines)[:4090]

    if kind == "group-release":
        r = release_info()
        hl = bullets(env("RELEASE_NOTES", ""), 3)
        lines = [f"🚀 <b>MemiCut {esc(r['tag'])} released!</b>", ""]
        if hl:
            lines += [f"• {esc(x)}" for x in hl] + [""]
        lines += [
            f"📥 <a href=\"{r['release_url']}\">Download APKs + release notes</a>",
            f"🌐 <a href=\"{WEB_FULL}\">Memi Motion web</a> · <a href=\"{WEB_LITE}\">MemiCut Lite web</a>",
            "",
            "🧪 Bugs / feedback: reply in this group, or app → Settings/About → Troubleshooting → Create bug report → <b>Send to MemiCut Bugs</b>.",
            f"📢 Updates channel: {esc(channel_label())}",
        ]
        return "\n".join(lines)[:4090]

    if kind == "website-ci":
        msg = env("COMMIT_MESSAGE", "Website source updated").split("\n")[0]
        sha = env("GITHUB_SHA", "")[:7]
        actor = env("GITHUB_ACTOR", "maintainer")
        link = env("COMMIT_URL", f"{BASE}/commit/{env('GITHUB_SHA', '')}")
        return "\n".join([
            "🌐 <b>MemiCut website updated</b>",
            "",
            f"<b>{esc(short(msg, 180))}</b>",
            f"<code>{esc(sha)}</code> by {esc(actor)} · <a href=\"{esc(link)}\">commit</a>",
            "",
            f"👉 <a href=\"{WEB_FULL}\">Memi Motion</a> · <a href=\"{WEB_LITE}\">MemiCut Lite</a>",
            "PWA already installed? Reload once to get the update.",
        ])[:4090]

    if kind == "app-ci":
        version = env("APP_VERSION", "3.0.0")
        run_url = f"{BASE}/actions/runs/{env('GITHUB_RUN_ID', '')}"
        return "\n".join([
            "🛠️ <b>APK CI build passed</b>",
            "",
            f"Version <b>{esc(version)}</b> · branch <b>main</b> (manual workflow run)",
            f"Artifacts: <a href=\"{run_url}\">open GitHub Actions run</a> (GitHub login needed).",
            "",
            "Tagged releases publish APKs automatically to GitHub Releases + this channel.",
        ])[:4090]

    raise SystemExit("Unknown notification kind: " + kind)


def channel_label():
    cid = env("TELEGRAM_CHANNEL_ID", "")
    if cid.startswith("@"):
        return cid
    link = env("TELEGRAM_CHANNEL_LINK", "")
    if link:
        return link
    return "MemiCut Updates"


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit("Usage: telegram_notify.py updates|group-release|website-ci|app-ci [--dry-run] [--chat-id @x]")
    kind = args[0]
    chat_id = env("TELEGRAM_CHAT_ID")
    for i, a in enumerate(sys.argv):
        if a == "--chat-id" and i + 1 < len(sys.argv):
            chat_id = sys.argv[i + 1]
    text = message(kind)
    if "--dry-run" in sys.argv:
        print(f"[dry-run] chat_id={chat_id or '(unset)'} kind={kind} chars={len(text)}\n{text[:2000]}")
        return
    token = env("TELEGRAM_BOT_TOKEN")
    if not token or not chat_id:
        print(f"[telegram] {kind}: bot token or chat id not configured — skipped")
        return
    payload = {"chat_id": chat_id, "text": text, "parse_mode": "HTML", "disable_web_page_preview": True}
    thread = env("TELEGRAM_THREAD_ID")
    if thread and thread.isdigit():
        payload["message_thread_id"] = int(thread)
    url = "https://api.telegram.org/bot" + token + "/sendMessage"
    req = urllib.request.Request(url, data=json.dumps(payload, ensure_ascii=False).encode("utf-8"), headers={"Content-Type": "application/json", "User-Agent": "MemiCut-Notify/1.0"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            print(f"[telegram] {kind}: sent ({res.status})")
    except urllib.error.HTTPError as e:
        desc = ""
        try:
            desc = json.loads(e.read().decode("utf-8", "replace")).get("description", "")[:200]
        except Exception:
            pass
        print(f"[telegram] {kind}: HTTP {e.code} {desc}")
    except Exception as e:
        print(f"[telegram] {kind}: send failed ({e.__class__.__name__})")


if __name__ == "__main__":
    main()
