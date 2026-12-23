# MemiCut Telegram — community moderation & channel links

## Official bot (already working)
`@MemiCutOfficialBot` (admin in channel + community group):
- Release announcements → channel + community group
- Website updates → channel
- Pinned “Follow & Join” links message → channel (Discord, YouTube ×2, Instagram, web apps, APK releases, community group)
- Channel + group descriptions include Discord / YouTube / Instagram links

## Recommended moderation bots (add manually in Telegram app)

You only need **2 bots** in the community group. More bots = more conflicts and more admin permissions to trust.

### 1) Rose — `@MissRose_bot` (main moderation + welcome)
What it does:
- Welcome message for new members (like the “Welcome, <name>!” message in other groups)
- Captcha / verification for new joins
- **Bad-word / link blacklist → auto-delete messages**
- Anti-flood / anti-spam, warnings, mute, kick, ban
- Rules (`/rules`), notes and pinned info

How to add:
1. Open **MemiCut Community group** → Group name → **Add Members** → search `@MissRose_bot` (or `MissRose_bot`) → Add.
2. Promote Rose to **Admin**: enable **Delete messages**, **Ban users**, **Invite users via link**, **Change group info**.
3. Open private chat with Rose → tap **Start** → choose your group → use the inline buttons to set:
   - Welcome message on + captcha on
   - Add bad words / blacklist (Hindi + English abuses, scam words, links)
   - Flood limit (e.g. 5 messages / 10 sec)
   - Rules text (respectful, no spam/self-promo/adult/abuse)

### 2) Shieldy — `@shieldy_bot` (join captcha / spam-bot filter)
What it does:
- New members must tap “I’m not a robot” / captcha before chatting
- Auto-removes bot spam accounts that join and post instantly
- Simple, low-config — works well with Rose

How to add:
1. Add `@shieldy_bot` to the group.
2. Promote to **Admin** with **Ban users** + **Delete messages**.
3. Send `/captcha on` in the group (or follow Shieldy’s start message).

### Built-in Telegram settings (no bot needed)
- Group → Edit → **Permissions**: restrict new members or disable media/links for a short time if raid happens.
- Group → Edit → **Aggressive Anti-Spam** (if available) + **Slow Mode** during raids.
- Group → **Recent Actions** → remove spam manually if needed.

> Important: auto-delete only works for **new messages after the bot becomes admin**.
> Only add well-known bots (`@MissRose_bot`, `@shieldy_bot`). Never give admin to random bots.

## Channel links
The channel has a pinned “🔗 MemiCut — Follow & Join” message with buttons:
- YouTube: https://youtube.com/@gunxplains (backup: https://youtube.com/@rdmanhwarecaps)
- Instagram: https://www.instagram.com/gunxplains
- Discord: https://discord.gg/PFaAyBzNzb
- Web apps: https://rabindra112-memeroll.github.io/MemiCut/ and /lite.html
- APKs: https://github.com/rabindra112-memeroll/MemiCut/releases/latest
- Community group: https://t.me/+3r-lhJDE7ksxMjk1

To re-post/pin links or refresh descriptions later: GitHub → Actions → **Telegram — Pin channel links & descriptions** → Run workflow.


## FAQ: permissions & adding other bots
- `@MemiCutOfficialBot` can post, pin, and (with **Change Channel Info** admin right) update channel description. For group description it needs **Change Group Info** in the community group.
- It **cannot add another bot** (Rose/Shieldy) to a group or channel: Telegram Bot API has no method for a bot to add/invite other bots. The group/channel owner must add moderation bots manually via **Add Members**.
- `@MemiCutOfficialBot` also cannot do live chat moderation by itself because it runs from GitHub Actions (no always-on webhook server). Rose/Shieldy run 24/7 on their own servers — that's why we use them for auto-delete/captcha/welcome.
