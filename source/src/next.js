/* ---- 90_next.js ---- */
/* =====================================================================
   NEXT PHASE — About, Updates + OTA, Troubleshooting logs, Cache manager,
   Backup & Restore, Import/Export, caption CC files, caption import/export,
   audio ducking + volume keyframes, export presets/notifications.
   ===================================================================== */

/* ---------- audio mix helpers: volume keyframes + auto-ducking ---------- */
const AudioMix = (() => {
  const isVoice = (l) => l && l.type === 'audio' && /^Voiceover/i.test(l.name || '');
  function volAt(l, tl) {
    const kfs = (l.volKf || []).slice().sort((a, b) => a.t - b.t);
    if (!kfs.length) return l.vol === undefined ? 1 : l.vol;
    if (tl <= kfs[0].t) return kfs[0].v;
    const last = kfs[kfs.length - 1];
    if (tl >= last.t) return last.v;
    for (let i = 1; i < kfs.length; i++) {
      if (tl <= kfs[i].t) {
        const a = kfs[i - 1], b = kfs[i], u = (tl - a.t) / Math.max(1e-4, b.t - a.t);
        return a.v + (b.v - a.v) * u;
      }
    }
    return last.v;
  }
  function duck(p, l, t) {
    if (!p || l.duck === false || isVoice(l)) return 1;
    if (l.type !== 'audio' && l.type !== 'video') return 1;
    const vox = (p.layers || []).filter(x => isVoice(x) && !x.muted && !x.hidden);
    if (!vox.length) return 1;
    const level = l.duckLevel === undefined ? 0.28 : l.duckLevel;
    const ramp = 0.25;
    let k = 0;
    for (const v of vox) {
      const a = v.start, b = v.start + v.dur;
      let q = 0;
      if (t >= a && t <= b) q = 1;
      else if (t >= a - ramp && t < a) q = 1 - (a - t) / ramp;
      else if (t > b && t <= b + ramp) q = 1 - (t - b) / ramp;
      if (q > k) k = q;
    }
    return k > 0 ? 1 - (1 - level) * k : 1;
  }
  function envAt(p, l, tl) {
    if (!l || l.muted || l.hidden) return 0;
    if (l.curve && !l.curveAudio) return 0;
    let g = volAt(l, tl);
    if (l.fadeIn > 0) g *= U.clamp(tl / l.fadeIn, 0, 1);
    if (l.fadeOut > 0) g *= U.clamp((l.dur - tl) / l.fadeOut, 0, 1);
    g *= duck(p, l, (l.start || 0) + tl);
    return U.clamp(g, 0, 2);
  }
  function envelope(p, l, n = 600) {
    n = Math.max(2, Math.min(4000, Math.round(n)));
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = envAt(p, l, (i / (n - 1)) * Math.max(0.01, l.dur));
    return out;
  }
  return { volAt, duck, envAt, envelope, isVoice };
})();

/* ---------- troubleshooting / detailed logs ---------- */
const Diag = (() => {
  const DBKEY = 'diag:log';
  const MAX_BYTES = 2 * 1024 * 1024;
  let entries = [], loaded = false, saveT = 0;
  function isActive() {
    if (!Settings.get('detailedLogs')) return false;
    const until = Settings.get('detailedLogsUntil') || 0;
    if (until && Date.now() > until) { Settings.set('detailedLogs', false); return false; }
    return true;
  }
  async function init() {
    if (loaded) return;
    loaded = true;
    try { const r = await DB.get('lib', DBKEY); if (Array.isArray(r)) entries = r; } catch (e) { }
  }
  function trim() {
    let bytes = 0;
    for (let i = entries.length - 1; i >= 0; i--) {
      bytes += JSON.stringify(entries[i]).length + 2;
      if (bytes > MAX_BYTES) { entries.splice(0, i + 1); break; }
    }
    while (entries.length > 1200) entries.shift();
  }
  function save() {
    if (saveT) return;
    saveT = setTimeout(async () => { saveT = 0; try { await DB.put('lib', DBKEY, entries); } catch (e) { } }, 600);
  }
  function add(kind, msg, extra) {
    if (!isActive()) return;
    const e = { t: new Date().toISOString(), kind, msg: String(msg === undefined ? '' : msg).slice(0, 700) };
    if (extra !== undefined) e.extra = String(extra).slice(0, 500);
    entries.push(e); trim(); save();
  }
  async function get() { await init(); return entries.slice(); }
  async function clear() { await init(); entries = []; try { await DB.put('lib', DBKEY, []); } catch (e) { } }
  async function setEnabled(on) {
    await init();
    Settings.set('detailedLogs', !!on);
    Settings.set('detailedLogsUntil', on ? Date.now() + 24 * 3600 * 1000 : 0);
    if (on) add('log', 'Detailed logging enabled for 24 hours');
  }
  function timeLeft() {
    if (!Settings.get('detailedLogs')) return '';
    const ms = (Settings.get('detailedLogsUntil') || 0) - Date.now();
    if (ms <= 0) return '';
    const h = Math.floor(ms / 3600000), m = Math.max(0, Math.floor((ms % 3600000) / 60000));
    return h + 'h ' + m + 'm left';
  }
  function screens() {
    try { return { screen: Nav.current() && Nav.current().name, stack: Nav.stack.map(s => s.name) }; } catch (e) { return {}; }
  }
  function hook() {
    let inHook = false;
    const origWarn = console.warn, origErr = console.error;
    console.warn = function (...a) { try { if (!inHook && isActive()) { inHook = true; add('warn', a.map(x => typeof x === 'string' ? x : (x && x.message) || String(x)).join(' ')); inHook = false; } } catch (e) { inHook = false; } return origWarn.apply(console, a); };
    console.error = function (...a) { try { if (!inHook && isActive()) { inHook = true; add('error', a.map(x => typeof x === 'string' ? x : (x && x.message) || String(x)).join(' ')); inHook = false; } } catch (e) { inHook = false; } return origErr.apply(console, a); };
    try { Nav.on('change', (name) => add('nav', 'screen: ' + name)); } catch (e) { }
    window.addEventListener('error', (e) => add('window-error', e.message || 'error', e.filename ? (e.filename + ':' + e.lineno) : ''));
    window.addEventListener('unhandledrejection', (e) => add('promise', (e.reason && (e.reason.message || e.reason)) || 'unhandled rejection'));
  }
  return { init, add, get, clear, setEnabled, isActive, timeLeft, hook, screens };
})();

/* ---------- NextFeatures module ---------- */
const NextFeatures = (() => {
  const { h } = U;
  const REPO = CONFIG.GITHUB_REPO;

  /* ----- version / GitHub release helpers ----- */
  function cmpVer(a, b) {
    const pa = String(a || '').replace(/^v/i, '').split(/[.\-+]/).map(x => parseInt(x, 10) || 0);
    const pb = String(b || '').replace(/^v/i, '').split(/[.\-+]/).map(x => parseInt(x, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d > 0 ? 1 : -1; }
    return 0;
  }
  async function latestStableRelease() {
    if (!U.online()) { const e = new Error('Internet is needed to check for updates.'); e.offline = true; throw e; }
    const res = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('GitHub update check failed (' + res.status + '). Try again later.');
    const rel = await res.json();
    if (!rel || rel.draft || rel.prerelease) return null; // never offer pre-releases or drafts
    return rel;
  }
  function releaseVersion(rel) { return String((rel && (rel.tag_name || rel.name)) || '').replace(/^v/i, ''); }
  function findAsset(rel, test) { return ((rel && rel.assets) || []).find(a => test(String(a.name || ''), a)); }
  function cleanReleaseNotes(body, maxLines = 8) {
    const out = [];
    for (let raw of String(body || '').split(/\r?\n/)) {
      let line = raw.trim();
      if (!line) continue;
      if (/^<!--/.test(line)) continue;
      if (/^#\s+/.test(line)) continue;
      line = line.replace(/^##+\s+/, '');
      line = line.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/__([^_]+)__/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/^\s*[-*]\s+/, '• ');
      line = line.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
      line = line.replace(/[ \t]+/g, ' ').trim();
      if (!line) continue;
      if (line.length > 150) line = line.slice(0, 147).trimEnd() + '…';
      out.push(line);
      if (out.length >= maxLines) break;
    }
    return out.join('\n');
  }
  async function checkAppUpdate() {
    const current = CONFIG.VERSION_NAME;
    const rel = await latestStableRelease();
    if (!rel) return { status: 'none', current, latest: current, release: null };
    const latest = releaseVersion(rel) || current;
    if (cmpVer(latest, current) <= 0) return { status: 'latest', current, latest, release: rel };
    // Pick the APK that matches this edition (MemiCut Lite vs Memi Motion) when a release has both.
    const apkAsset = findAsset(rel, (n) => /\.apk$/i.test(n) && (CONFIG.IS_LITE ? /lite/i.test(n) : /motion/i.test(n)))
      || findAsset(rel, (n) => /\.apk$/i.test(n) && !/lite/i.test(n))
      || findAsset(rel, (n) => /\.apk$/i.test(n));
    const url = (apkAsset && apkAsset.browser_download_url) || rel.html_url;
    return { status: 'update', current, latest, release: rel, url, apkUrl: apkAsset ? apkAsset.browser_download_url : '', assetName: apkAsset ? String(apkAsset.name || '') : '', notes: cleanReleaseNotes(rel.body, 8), htmlUrl: rel.html_url };
  }
  function otaMeta() { return KV.get('otaMeta', null); }
  function bundleVersion() { const m = otaMeta(); return m && m.version ? m.version : CONFIG.VERSION_NAME; }
  function bundleLabel() { const m = otaMeta(); return m && m.version ? ('Downloaded OTA (v' + m.version + ')') : ('Built-in (v' + CONFIG.VERSION_NAME + ')'); }
  function openDownloadSheet() {
    let sh = null;
    const openApk = (label, url) => {
      try { Diag.add('download', 'Opened direct APK download', label + ' · ' + url); } catch (e) { }
      U.openLink(url);
    };
    const opt = (icon, title, size, sub, getUrl, primary) => h('button', { class: 'download-opt' + (primary ? ' primary' : ''), onclick: () => { try { sh && sh.close(); } catch (e) { } setTimeout(() => openApk(title, getUrl()), 80); } },
      h('div', { class: 'do-top' }, h('div', { class: 'do-ic' }, ic(icon, 'sm')), h('div', { class: 'do-t', text: title }), h('span', { class: 'do-meta', text: size })),
      h('div', { class: 'do-s', text: sub }),
      h('div', { class: 'do-cta', text: 'Download APK  ↓' }));
    const siteBase = 'https://rabindra112-memeroll.github.io/MemiCut/';
    const aliasM = siteBase + 'download/MemiMotion.apk';
    const aliasL = siteBase + 'download/MemiCut-Lite.apk';
    let mUrl = aliasM, lUrl = aliasL;
    let verNote = 'Direct APK download from MemiCut website (hosted on rabindra112-memeroll.github.io — not a github.com redirect). Android 10+ · install over the old app (don\'t uninstall) — projects, videos & edits stay safe.';
    const noteEl = h('div', { class: 't-cap muted', style: 'line-height:17px', text: verNote });
    sh = UI.sheet({ title: 'Download app', body: h('div', { class: 'col', style: 'gap:10px' },
      noteEl,
      h('div', { class: 't-cap muted', style: 'line-height:16px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '10px', padding: '8px 10px', text: 'Browser may show a “File might be harmful” warning for any APK — this is normal for sideloading. Tap Download anyway; file is signed and SHA-256 is in the website latest.json / release SHA256SUMS.' }),
      opt('sparkles', 'Memi Motion — Full', '~5.4 MB', 'All-in-one editor: Pro + Motion modes, Motion Lab, XML/CC importer, BG Remover, Upscaler, Retouch, AI Photo Edits, all AM/CapCut packs.', () => mUrl, true),
      opt('book', 'MemiCut Lite — Basic', '~1.1 MB', 'Fast & light for manhwa recap & explanation videos: Recap Studio, Auto Captions, Recap FX, Photo Editor, templates & light packs.', () => lUrl, false),
      h('div', { class: 't-cap muted', style: 'text-align:center;padding-top:2px', text: 'Both apps work offline · no login · no watermark.' }),
      h('button', { class: 'link', style: 'align-self:center;min-height:34px;font-size:12px;color:var(--secondary)', onclick: () => { try { sh && sh.close(); } catch (e) { } setTimeout(() => U.openLink(CONFIG.GITHUB_RELEASES), 80); } }, 'Older versions — GitHub Releases')) });
    // Always resolve the NEWEST versioned APK files (unique filenames avoid old-file downloads / browser cache).
    (async () => {
      try {
        const r = await fetch(siteBase + 'download/latest.json?t=' + Date.now(), { cache: 'no-store' });
        if (!r.ok) return;
        const j = await r.json();
        if (j && j.motion) mUrl = /^https?:/i.test(j.motion) ? j.motion : siteBase + String(j.motion).replace(/^\/+/, '');
        if (j && j.lite) lUrl = /^https?:/i.test(j.lite) ? j.lite : siteBase + String(j.lite).replace(/^\/+/, '');
        if (j && j.version) noteEl.textContent = 'Latest v' + j.version + ' · direct APK download from MemiCut website (hosted on rabindra112-memeroll.github.io — not a github.com redirect). Android 10+ · install over the old app (don\'t uninstall) — projects, videos & edits stay safe.';
      } catch (e) { }
    })();
  }
  function sha256Hex(buf) {
    if (!(crypto && crypto.subtle)) return Promise.reject(new Error('SHA-256 verification is not available in this browser.'));
    return crypto.subtle.digest('SHA-256', buf).then(d => Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, '0')).join(''));
  }
  async function checkOtaUpdate(o = {}) {
    const rel = o.release || await latestStableRelease();
    if (!rel) return { status: 'none' };
    const asset = findAsset(rel, (n) => n === CONFIG.OTA_MANIFEST_ASSET || /ota-manifest\.json$/i.test(n));
    if (!asset) return { status: 'none', reason: 'no-manifest', release: rel };
    let man;
    try {
      const r = await fetch(asset.browser_download_url + (o.nocache ? '?t=' + Date.now() : ''), { cache: 'no-store' });
      if (!r.ok) throw new Error('manifest HTTP ' + r.status);
      man = await r.json();
    } catch (e) { return { status: 'error', reason: 'manifest: ' + (e.message || e) }; }
    const ver = String(man.version || releaseVersion(rel) || '').replace(/^v/i, '');
    if (!ver) return { status: 'error', reason: 'manifest has no version' };
    const current = bundleVersion();
    if (cmpVer(ver, CONFIG.VERSION_NAME) < 0) return { status: 'none', reason: 'older', version: ver };
    if (cmpVer(ver, current) <= 0) return { status: 'latest', version: current, manifest: man, release: rel };
    const bundleAsset = findAsset(rel, (n, a) => n === String(man.file || man.asset || '') || (man.url && a.browser_download_url === man.url));
    let bundleUrl = man.url || man.bundleUrl || (bundleAsset && bundleAsset.browser_download_url) || '';
    if (bundleUrl && !/^https?:/i.test(bundleUrl)) {
      try { bundleUrl = new URL(bundleUrl, asset.browser_download_url).href; } catch (e) { }
    }
    if (!bundleUrl && bundleAsset) bundleUrl = bundleAsset.browser_download_url;
    if (!bundleUrl) return { status: 'error', reason: 'OTA manifest has no bundle URL' };
    return { status: 'update', version: ver, manifest: man, release: rel, url: bundleUrl, sha256: String(man.sha256 || '').toLowerCase(), notes: man.notes || '' };
  }
  async function downloadOta(o) {
    if (!o || !o.url) throw new Error('No OTA bundle URL.');
    const res = await fetch(o.url, { cache: 'no-store' });
    if (!res.ok) throw new Error('OTA bundle download failed (' + res.status + ').');
    const buf = await res.arrayBuffer();
    let sha = '';
    if (o.sha256) {
      sha = await sha256Hex(buf);
      if (sha !== o.sha256) throw new Error('OTA bundle checksum mismatch — update rejected.');
    } else if (o.requireChecksum) throw new Error('OTA manifest is missing sha256 — update rejected.');
    const text = new TextDecoder().decode(buf);
    await DB.put('lib', 'ota:bundle', { version: o.version, html: text, sha256: sha, size: buf.byteLength, at: Date.now() });
    const meta = { version: o.version, sha256: sha, size: buf.byteLength, at: Date.now(), source: o.release ? o.release.html_url : '' };
    KV.set('otaMeta', meta);
    KV.set('lastOtaCheck', Date.now());
    Diag.add('ota', 'OTA bundle verified & saved v' + o.version, 'bytes=' + buf.byteLength + ' sha256=' + sha);
    return meta;
  }
  async function runOtaCheck(silent) {
    try {
      const rel = await latestStableRelease();
      const r = await checkOtaUpdate({ release: rel, nocache: true });
      KV.set('lastOtaCheck', Date.now());
      if (r.status === 'update') {
        if (!silent) {
          const ok = await UI.dialog({ title: 'OTA update available', text: 'MemiCut bundle v' + r.version + ' is available on GitHub.' + (r.notes ? '\n\n' + String(r.notes).slice(0, 400) : '') + '\n\nDownload & verify now?', icon: 'download', actions: [{ label: 'Later', kind: 'secondary', value: false }, { label: 'Download & verify', kind: 'primary', value: true }], cancelValue: false });
          if (!ok) return r;
        }
        const b = Shell.busy('Downloading OTA bundle…', { progress: true, text: 'Verifying SHA-256…' });
        try { b.set(0.3); const meta = await downloadOta(Object.assign({ requireChecksum: true }, r)); b.set(1, 'Verified ✓'); setPressedBundle(); await U.sleep(350); b.close(); if (!silent) UI.toast('OTA bundle v' + meta.version + ' verified & saved for next launch', { type: 'ok', ms: 3200 }); return Object.assign({}, r, { saved: true, meta }); }
        catch (e) { b.close(); if (!silent) UI.alert('OTA update failed', e.message || 'Could not install OTA bundle.', 'alert', 'err'); return Object.assign({}, r, { error: e.message }); }
      }
      if (!silent) {
        if (r.status === 'latest') UI.toast('OTA bundle is up to date (v' + r.version + ')', { type: 'ok' });
        else if (r.status === 'none' && r.reason === 'no-manifest') UI.toast('This release has no OTA bundle — the built-in bundle is up to date.', { ms: 2600 });
        else UI.toast(r.reason ? 'OTA check: ' + r.reason : 'No OTA update available.', { ms: 2600 });
      }
      return r;
    } catch (e) {
      if (!silent) UI.alert('OTA check failed', e.offline ? 'Internet is needed to check for OTA updates. The built-in bundle keeps working.' : (e.message || 'Could not check OTA updates.'), 'alert', e.offline ? 'warn' : 'err');
      return { status: 'error', error: e.message };
    }
  }
  function setPressedBundle() { }
  async function boot() {
    try { installCaptionOverride(); } catch (e) { }
    await Diag.init();
    try { Diag.hook(); } catch (e) { }
    const until = Settings.get('detailedLogsUntil') || 0;
    if (Settings.get('detailedLogs') && until && Date.now() > until) Settings.set('detailedLogs', false);
    Diag.add('boot', 'App boot v' + CONFIG.VERSION_NAME + ' (' + CONFIG.VERSION_CODE + ')', JSON.stringify(Diag.screens()));
    if (Settings.get('otaUpdates') !== false && U.online()) {
      const since = Date.now() - (KV.get('lastOtaCheck') || 0);
      if (since > 6 * 3600 * 1000) runOtaCheck(true).then(r => {
        if (r && r.status === 'update') UI.toast('OTA bundle v' + r.version + ' available — open Settings → Updates', { type: 'info', ms: 4200, action: { label: 'Open', fn: () => Nav.go('updates') } });
      }).catch(() => { });
    }
  }
  function exportDone(result, p) {
    Diag.add('export', 'Export complete' + (p ? ' — ' + p.name : ''), result && result.name ? result.name : '');
    if (Settings.get('exportNotify') === false) return;
    const show = () => {
      try {
        if (typeof Notification === 'undefined') return;
        if (Notification.permission === 'granted') new Notification('MemiCut — export complete', { body: (p && p.name ? p.name + ' · ' : '') + (result && result.name || 'Video') + ' is ready.', icon: 'icon-512.png', tag: 'memicut-export' });
        else if (Notification.permission === 'default') Notification.requestPermission().then(perm => { if (perm === 'granted') new Notification('MemiCut — export complete', { body: (result && result.name || 'Video') + ' is ready.', icon: 'icon-512.png', tag: 'memicut-export' }); }).catch(() => { });
      } catch (e) { }
    };
    if (typeof document !== 'undefined' && document.hidden) show();
    else setTimeout(show, 250);
    UI.toast('Export complete — your video is ready', { type: 'ok', ms: 2600 });
  }

  /* ----- logs ----- */
  function redact(text) {
    return String(text || '')
      .replace(/https?:\/\/[^\s"'<>]+/gi, '[link]')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]')
      .replace(/\b(?:AIza|AQ\.|eyJ|gho_|ghp_|github_pat_|sk-)[A-Za-z0-9_.\-]{6,}\b/g, '[redacted]')
      .replace(/((?:api[_-]?key|token|password|passwd|webhook|secret)["'\s]*[:=]\s*["']?)[^\s"',}]+/gi, '$1[redacted]');
  }
  async function buildLogsText() {
    await Diag.init();
    const info = {
      app: CONFIG.APP_NAME, version: CONFIG.VERSION_NAME, versionCode: CONFIG.VERSION_CODE, bundle: bundleLabel(),
      time: new Date().toISOString(), online: U.online(), platform: navigator.platform || '', userAgent: navigator.userAgent || '',
      language: I18N && I18N.get ? I18N.get() : '', screen: window.innerWidth + '×' + window.innerHeight + ' @' + (window.devicePixelRatio || 1),
      standalone: (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || U.isApp(), ...Diag.screens()
    };
    const payload = { appInfo: info, errorLog: ErrLog.list(), detailedLogs: await Diag.get() };
    return redact(JSON.stringify(payload, null, 1));
  }
  async function exportLogs() {
    try {
      const txt = await buildLogsText();
      const blob = new Blob([txt], { type: 'text/plain' });
      const name = 'MemiCut-logs-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '.txt';
      const r = await U.shareFile(blob, name, 'MemiCut logs');
      if (r === 'failed') { await U.download(blob, name); UI.toast('Logs exported', { type: 'ok' }); }
      else UI.toast('Logs exported (links & sign-in data removed)', { type: 'ok' });
      Diag.add('logs', 'Logs exported', 'bytes=' + blob.size);
    } catch (e) { UI.toast('Could not export logs: ' + (e.message || e), { type: 'err' }); }
  }

  /* ----- About screen ----- */
  Nav.register('about', () => {
    const body = h('div', { class: 'scroll' });
    const top = UI.topbar('About');
    const el = h('div', null, top, body);
    let offs = [];
    async function render() {
      body.innerHTML = '';
      const linkRow = (icon, title, sub, url) => h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: () => U.openLink(url) },
        h('div', { class: 'li-ic' }, ic(icon, 'sm')), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t', text: title }), sub ? h('div', { class: 'li-s ell', text: sub }) : null),
        h('span', { class: 'ibtn sm', 'aria-hidden': 'true' }, ic('link', 'sm')));
      const actionRow = (icon, title, sub, fn, right) => h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: fn },
        h('div', { class: 'li-ic' }, ic(icon, 'sm')), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t', text: title }), sub ? h('div', { class: 'li-s', text: sub }) : null),
        right || ic('chevr', 'sm'));
      const lic = [
        ['TensorFlow.js 4.22', 'Apache-2.0', 'Google — on-device AI engine'],
        ['U²-Net / U²-Netp model', 'Apache-2.0', 'Xuebin Qin et al. — background remover'],
        ['ESRGAN-slim models (UpscalerJS)', 'MIT', 'Kevin Scott — image upscaler'],
        ['Poppins, Mukta, Anton, JetBrains Mono', 'SIL Open Font License 1.1', 'Bundled fonts (via Fontsource)'],
        ['Plus Jakarta Sans', 'SIL Open Font License 1.1', 'UI font (bundled)'],
        ['Downloadable Google Fonts', 'SIL OFL 1.1 / Apache-2.0', 'Bebas Neue, Montserrat, Oswald, Teko, Baloo 2, Hind, Rozha One, Yatra One, Kalam, Rajdhani, Archivo Black, Bangers, Lobster, Pacifico'],
        ['Icons', 'MIT', 'Feather-style line icons'],
      ].filter(x => !(CONFIG.IS_LITE && /TensorFlow|U²-Net|ESRGAN/.test(x[0])));
      const logOn = !!Settings.get('detailedLogs');
      const left = Diag.timeLeft();
      U.append(body, [
        h('div', { class: 'col', style: 'align-items:center;padding:22px 16px 10px;gap:8px;text-align:center' }, logo(88, '#0D1420'),
          h('div', { class: 'wordmark', style: 'font-size:26px', html: CONFIG.IS_LITE ? 'Memi<b>Cut</b> <span class="badge accent">Lite</span>' : 'Memi&nbsp;<b>Motion</b>' }),
          h('div', { class: 'muted', text: CONFIG.APP_TAGLINE }),
          h('span', { class: 'badge dim' }, 'Version ' + CONFIG.VERSION_NAME + ' (' + CONFIG.VERSION_CODE + ')')),
        h('div', { class: 'pad', style: 'padding:4px 16px 6px' }, h('button', { class: 'btn primary block', onclick: openDownloadSheet }, ic('download', 'sm'), 'Download app (APK)')),
        h('div', { class: 'group-h', text: 'Community' }),
        h('div', { class: 'card group list' },
          linkRow('youtube', 'YouTube — Main channel', '@gunxplains · subscribe', CONFIG.LINKS.youtube),
          linkRow('youtube', 'YouTube — Backup channel', '@rdmanhwarecaps · subscribe', CONFIG.LINKS.youtubeBackup),
          linkRow('instagram', 'Instagram', '@gunxplains', CONFIG.LINKS.instagram),
          linkRow('globe', 'GitHub', '@rabindra112-memeroll', CONFIG.LINKS.github),
          linkRow('send', 'Telegram — Updates channel', '@MemiCutUpdates · releases, APKs & news', CONFIG.LINKS.telegram),
          CONFIG.LINKS.telegramChat ? linkRow('send', 'Telegram — Community group', 'Beta testing, bugs & feedback', CONFIG.LINKS.telegramChat) : null,
          linkRow('send', 'Discord server', 'Join for updates, help & bug reports', CONFIG.LINKS.discord),
          actionRow('star', 'Star on GitHub', 'rabindra112-memeroll/MemiCut', () => U.openLink(CONFIG.LINKS.repo))),
        h('div', { class: 'group-h', text: 'Tools & Downloads' }),
        h('div', { class: 'card group list' },
          actionRow('download', 'Effect & Filter Store', 'Download / delete AM & CapCut style packs', () => Nav.go('packs')),
          actionRow('layers', 'CC / XML Library', 'Apply CC presets or import Alight Motion XML', () => Nav.go('cc')),
          actionRow('brush', 'Photo Editor', 'Photo studio, BG remover, retouch & collage', () => Nav.go('photo')),
          actionRow('sparkles', 'AI Thumbnail Maker', 'Prompt builder + direct Gemini image generation', () => Nav.go('thumb')),
          actionRow('export', 'Export Queue', 'Queue exports with ETA and fast passthrough', () => Nav.go('exportqueue'))),
        h('div', { class: 'group-h', text: 'Legal' }),
        h('div', { class: 'card group list' },
          actionRow('shield', 'Privacy Policy', 'Your media stays on your phone', () => Nav.go('legal', { doc: 'privacy' })),
          actionRow('file', 'Copyright & Content Policy', 'Copyright, trademarks & removal requests', () => Nav.go('legal', { doc: 'copyright' })),
          actionRow('book', 'Community Guidelines', 'Rules for community submissions', () => Nav.go('legal', { doc: 'guidelines' }))),
        h('div', { class: 'group-h', text: 'App information' }),
        h('div', { class: 'card group list' },
          h('div', { class: 'li' }, h('div', { class: 'li-ic' }, ic('info', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Version' }), h('div', { class: 'li-s', text: CONFIG.APP_NAME + ' ' + CONFIG.VERSION_NAME + ' · build ' + CONFIG.VERSION_CODE + ' · ' + (CONFIG.IS_LITE ? 'MemiCut Lite' : 'Memi Motion') }))),
          actionRow('download', 'Check for updates', 'Latest stable release from GitHub', () => Nav.go('updates')),
          h('div', { class: 'li' }, h('div', { class: 'li-ic' }, ic('shield', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Current bundle' }), h('div', { class: 'li-s', text: bundleLabel() })))),
        h('div', { class: 'group-h', text: 'OTA updates' }),
        h('div', { class: 'card group list' },
          h('div', { class: 'li' }, h('div', { class: 'li-ic' }, ic('cloud', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'OTA updates' }), h('div', { class: 'li-s', text: 'Check for verified JS & UI updates from GitHub Releases on startup' })), UI.switch(Settings.get('otaUpdates') !== false, (v) => { Settings.set('otaUpdates', v); Diag.add('settings', 'otaUpdates=' + v); }, 'OTA updates')),
          actionRow('refresh', 'Check for OTA update', 'Fetch & verify the latest signed OTA manifest from GitHub', () => runOtaCheck(false)),
          h('div', { class: 'li' }, h('div', { class: 'li-ic' }, ic('check', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Current bundle' }), h('div', { class: 'li-s', text: bundleLabel() })))),
        h('div', { class: 'group-h', text: 'Troubleshooting' }),
        h('div', { class: 'card group list' },
          h('div', { class: 'li', style: 'align-items:flex-start;padding-top:12px;padding-bottom:12px' }, h('div', { class: 'li-ic' }, ic('bug', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Detailed logging' }), h('div', { class: 'li-s', text: 'Records more detail for bug reports. Keeps up to 2 MB of logs. Turns off after 24 hours.' + (logOn && left ? ' (' + left + ')' : '') })), UI.switch(logOn, async (v) => { await Diag.setEnabled(v); render(); }, 'Detailed logging')),
          actionRow('fileimp', 'Export logs', 'Share recent app logs with the developer. Links and sign-in data are removed.', () => exportLogs()),
          actionRow('trash', 'Clear logs', 'Clear old logs before reproducing a problem.', async () => { if (!(await UI.confirm('Clear logs?', 'Error log and detailed logs will be cleared.', 'Clear', true))) return; await Diag.clear(); ErrLog.clear(); UI.toast('Logs cleared', { type: 'ok' }); render(); }),
          actionRow('edit', 'Create bug report', 'Description + screenshot + redacted logs — save & share on Discord', () => openBugReport()),
          actionRow('send', 'Report a problem on Discord', 'Join the Discord server and describe the issue (automatic video upload comes later)', () => U.openLink(CONFIG.LINKS.discord))),
        h('div', { class: 'group-h', text: 'Open-source licences' }),
        h('div', { class: 'card group list' }, lic.map(([n, l, s]) => h('div', { class: 'li' }, h('div', { class: 'grow' }, h('div', { class: 'li-t', text: n }), h('div', { class: 'li-s', text: s })), h('span', { class: 'badge dim' }, l)))),
        h('p', { class: 'muted pad', style: 'font-size:12px;line-height:18px', text: 'Your videos and photos stay only on your phone. ' + CONFIG.APP_NAME + ' doesn\'t use an account, login or tracking. Gemini features (Idea Finder, Captions, AI Thumbnail image, AI Photo Edit) run only when you tap them, through Google Gemini using your own key. Community sync and update checks need internet. MemiCut Lite and Memi Motion are independent apps — not affiliated with Alight Motion, CapCut, InShot, Canva, PicsArt, PixelLab, Wink or Google.' }),
        h('div', { style: 'height:28px' })]);
    }
    return { el, mount() { Diag.init(); render(); offs.push(Nav.on('change', () => { if (Nav.current() && Nav.current().name === 'about') render(); })); }, unmount() { offs.forEach(f => { try { f(); } catch (e) { } }); offs = []; } };
  });

  /* ----- Updates screen ----- */
  Nav.register('updates', () => {
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Updates', { right: h('button', { class: 'ibtn', 'aria-label': 'Open GitHub releases', onclick: () => U.openLink(CONFIG.GITHUB_RELEASES) }, ic('link')) }), body);
    let updateInfo = null;
    function openUpdate(r) {
      const url = r.apkUrl || r.url || CONFIG.GITHUB_RELEASES;
      Diag.add('updates', 'Opened update link', url);
      U.openLink(url);
    }
    function render() {
      body.innerHTML = '';
      const checkBtn = h('button', { class: 'btn primary block', onclick: runCheck }, ic('search', 'sm'), 'Check for Updates');
      const otaBtn = h('button', { class: 'btn secondary block', onclick: runOta }, ic('cloud', 'sm'), 'Check for OTA Update');
      const nodes = [
        h('div', { class: 'card', style: 'margin:16px;padding:22px 18px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px' },
          h('div', { class: 'em-ic', style: 'width:68px;height:68px;border-radius:20px;background:var(--primary-tint);color:var(--secondary);display:flex;align-items:center;justify-content:center' }, ic('download')),
          h('div', { class: 'muted', text: 'Current Version' }),
          h('div', { style: 'font-size:34px;line-height:40px;font-weight:800;color:var(--secondary)', text: 'v' + CONFIG.VERSION_NAME }),
          h('div', { class: 't-cap muted', text: 'Build ' + CONFIG.VERSION_CODE + ' · ' + bundleLabel() })),
        h('div', { class: 'pad', style: 'display:flex;flex-direction:column;gap:10px' }, checkBtn, otaBtn),
      ];
      if (updateInfo) {
        const r = updateInfo;
        const card = h('div', { class: 'card update-card', style: 'margin:0 16px 14px;padding:14px;display:flex;flex-direction:column;gap:10px' },
          h('div', { style: 'display:flex;align-items:center;gap:8px' }, h('span', { class: 'badge accent' }, 'Update available'), h('span', { class: 'li-t', style: 'margin-left:auto', text: 'v' + r.latest })),
          h('div', { class: 't-cap muted', text: 'You have v' + r.current + '. Download the latest APK (' + (r.assetName || 'APK') + '). Install it over the old app — don\'t uninstall — your projects, videos and edits stay safe on this phone.' }),
          r.notes ? h('div', { class: 'update-notes', text: r.notes }) : null,
          h('button', { class: 'btn primary block', onclick: () => openUpdate(r) }, ic('download', 'sm'), 'Download APK v' + r.latest),
          h('button', { class: 'btn secondary block', onclick: () => U.openLink(r.htmlUrl || CONFIG.GITHUB_RELEASES) }, ic('link', 'sm'), 'Open release page'));
        nodes.push(card);
      }
      nodes.push(
        h('div', { class: 'card group list', style: 'margin:8px 16px 16px;overflow:hidden' },
          h('div', { class: 'li' }, h('div', { class: 'li-ic' }, ic('cloud', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'OTA updates' }), h('div', { class: 'li-s', text: 'Check for verified JS & UI updates from GitHub Releases on startup' })), UI.switch(Settings.get('otaUpdates') !== false, (v) => { Settings.set('otaUpdates', v); Diag.add('settings', 'otaUpdates=' + v); }, 'OTA updates')),
          h('div', { class: 'li' }, h('div', { class: 'li-ic' }, ic('shield', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Current bundle' }), h('div', { class: 'li-s', text: bundleLabel() }))),
          h('div', { class: 'li' }, h('div', { class: 'li-ic' }, ic('info', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Release channel' }), h('div', { class: 'li-s', text: 'Stable releases only — pre-releases and drafts are ignored' })))),
        h('div', { class: 't-cap muted', style: 'padding:0 20px 28px;text-align:center', text: 'Updates are published on GitHub Releases (' + REPO + ').' }));
      U.append(body, nodes);
    }
    async function runCheck() {
      const btn = body.querySelector('.btn.primary'); if (btn) { btn.disabled = true; btn.textContent = 'Checking…'; }
      Diag.add('updates', 'Manual app update check');
      try {
        const r = await checkAppUpdate();
        if (r.status === 'update') {
          updateInfo = r;
          render();
          const go = await UI.dialog({
            title: 'Update available — v' + r.latest,
            text: 'You have v' + r.current + '. A newer APK is ready. Install it over the old app (don\'t uninstall) — your projects, videos and edits stay safe.',
            body: r.notes ? h('div', { class: 'update-notes', text: r.notes }) : null,
            icon: 'download',
            actions: [{ label: 'Later', kind: 'secondary', value: false }, { label: 'Download APK', kind: 'primary', value: true }], cancelValue: false,
          });
          if (go) openUpdate(r);
        } else {
          if (btn) { btn.disabled = false; btn.replaceChildren(ic('search', 'sm'), document.createTextNode('Check for Updates')); }
          const txt = r.status === 'none' ? 'No GitHub release has been published yet.\n\nCurrent Version: v' + r.current : 'You\'re using the latest version of ' + CONFIG.APP_NAME + '.\n\nCurrent Version: v' + r.current;
          await UI.dialog({ title: r.status === 'none' ? 'No Releases Yet' : 'App Up to Date', text: txt, icon: 'ok', actions: [{ label: 'OK', kind: 'primary', value: true }], cancelValue: true });
        }
      } catch (e) {
        if (btn) { btn.disabled = false; btn.replaceChildren(ic('search', 'sm'), document.createTextNode('Check for Updates')); }
        const msg = e.offline ? 'Internet is needed to check for updates. Connect and try again.' : (e.message || 'Could not check GitHub releases.');
        const openPage = await UI.dialog({ title: 'Update check failed', text: msg, icon: 'alert', iconType: 'err', actions: [{ label: 'Close', kind: 'secondary', value: false }, { label: 'Open releases page', kind: 'primary', value: true }], cancelValue: false });
        if (openPage) U.openLink(CONFIG.GITHUB_RELEASES);
      }
    }
    async function runOta() { await runOtaCheck(false); if (Nav.current() && Nav.current().name === 'updates') render(); }
    return { el, mount() { Diag.init(); render(); } };
  });

  /* ----- Cache Manager ----- */
  async function cacheStats() {
    const out = { cache: { n: 0, size: 0 }, proxies: { n: 0, size: 0 }, fonts: { n: 0, size: 0 }, community: { n: 0, size: 0 }, ota: { n: 0, size: 0 } };
    const sizeOf = (v) => { try { return v && v.blob ? v.blob.size : (v && v.v && v.v.length) ? v.v.length * 2 : JSON.stringify(v || '').length; } catch (e) { return 0; } };
    for (const store of ['cache', 'proxies']) { try { for (const x of await DB.list(store)) { out[store].n++; out[store].size += sizeOf(x.value); } } catch (e) { } }
    try { const fk = await DB.keys('lib', 'font:'); out.fonts.n = fk.length; for (const k of fk) out.fonts.size += sizeOf(await DB.get('lib', k)); } catch (e) { }
    try { const c = await DB.get('lib', 'community:catalog'); out.community.n = Array.isArray(c) ? c.length : 0; out.community.size = sizeOf(c); const r = await DB.get('lib', 'community:filterRegistry'); out.community.size += sizeOf(r); } catch (e) { }
    try { const ob = await DB.get('lib', 'ota:bundle'); if (ob) { out.ota.n = 1; out.ota.size = (ob.html || '').length * 2; } } catch (e) { }
    return out;
  }
  Nav.register('cache', () => {
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Cache Manager'), body);
    async function render() {
      body.innerHTML = '';
      const est = await DB.estimate();
      const st = await cacheStats();
      const totalCache = st.cache.size + st.proxies.size + st.fonts.size + st.community.size + st.ota.size;
      const row = (icon, title, sub, size, btnLabel, fn) => h('div', { class: 'li', style: 'align-items:flex-start;padding-top:12px;padding-bottom:12px' },
        h('div', { class: 'li-ic' }, ic(icon, 'sm')),
        h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t', text: title }), h('div', { class: 'li-s', text: sub }), h('div', { class: 't-cap muted', style: 'margin-top:4px', text: U.bytes(size || 0) }), fn ? h('div', { style: 'margin-top:8px' }, h('button', { class: 'btn secondary sm', onclick: fn }, btnLabel)) : null));
      U.append(body, [
        h('div', { class: 'comm-hero' }, h('div', { class: 'ic-wrap' }, ic('db', 'sm')), h('div', { class: 'grow' }, h('h3', { text: 'Cache Manager' }), h('p', { text: 'Calculates and clears app caches. Projects and media are never deleted here.' }))),
        h('div', { class: 'card', style: 'margin:10px 16px 14px;padding:14px 16px' },
          h('div', { class: 'row' }, h('span', { class: 'grow muted', text: 'Cache data' }), h('b', { text: U.bytes(totalCache) })),
          h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'grow muted', text: 'App storage use' }), h('span', { text: U.bytes(est && est.usage || 0) })),
          h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'grow muted', text: 'Available quota' }), h('span', { text: U.bytes(est && est.quota || 0) }))),
        h('div', { class: 'group-h', text: 'Caches' }),
        h('div', { class: 'card group list' },
          row('image', 'Thumbnails & waveforms', st.cache.n + ' cached items', st.cache.size, 'Clear', async () => { await DB.clear('cache'); UI.toast('Thumbnails & waveforms cleared', { type: 'ok' }); render(); }),
          row('film', 'Smooth Mode proxies', st.proxies.n + ' proxy files', st.proxies.size, 'Clear', async () => { await Proxies.clearAll(); UI.toast('Proxy files cleared', { type: 'ok' }); render(); }),
          row('text', 'Downloaded fonts', st.fonts.n + ' font files', st.fonts.size, 'Clear', async () => { for (const k of await DB.keys('lib', 'font:')) await DB.del('lib', k); UI.toast('Fonts cleared (restart to free memory)', { type: 'ok' }); render(); }),
          row('globe', 'Community cache', st.community.n + ' cached catalog entries', st.community.size, 'Clear', async () => { await DB.del('lib', 'community:catalog'); UI.toast('Community cache cleared — it will re-sync next time', { type: 'ok' }); render(); }),
          row('cloud', 'OTA bundle cache', st.ota.n ? bundleLabel() : 'No OTA bundle', st.ota.size, st.ota.n ? 'Remove' : '', st.ota.n ? async () => { if (!(await UI.confirm('Remove OTA bundle?', 'The built-in bundle will be used.', 'Remove', true))) return; await DB.del('lib', 'ota:bundle'); KV.del('otaMeta'); UI.toast('OTA bundle removed', { type: 'ok' }); render(); } : null)),
        h('div', { class: 'pad', style: 'padding-top:12px' }, h('button', { class: 'btn danger block', onclick: async () => { if (!(await UI.confirm('Clear all caches?', 'Thumbnails, waveforms, proxies, downloaded fonts, community cache and saved OTA bundle will be cleared. Projects and media stay.', 'Clear all', true))) return; const b = Shell.busy('Clearing caches'); try { await DB.clear('cache'); await Proxies.clearAll(); for (const k of await DB.keys('lib', 'font:')) await DB.del('lib', k); await DB.del('lib', 'community:catalog'); await DB.del('lib', 'ota:bundle'); KV.del('otaMeta'); UI.toast('All caches cleared', { type: 'ok' }); } finally { b.close(); } render(); } }, ic('trash', 'sm'), 'Clear all caches')),
        h('div', { class: 't-cap muted', style: 'padding:0 20px 28px', text: 'Safe to clear anytime. Music, projects, videos and community submissions are stored separately.' })]);
    }
    return { el, mount() { render(); } };
  });

  /* ----- Backup & Restore ----- */
  async function buildBackup(onProgress) {
    const projects = await DB.list('projects'); const presets = await Presets.list(); const templates = await Templates.userList(); const sounds = await SFX.userList();
    const used = new Set();
    for (const rec of projects) { try { const p = M.normalize(rec.value); M.all(p).forEach(l => { if (l.media) used.add(l.media); }); } catch (e) { } }
    for (const t of templates) { try { M.all(t.project).forEach(l => { if (l.media) used.add(l.media); }); } catch (e) { } }
    for (const s of sounds) used.add(s.hash);
    const mediaIndex = [], files = [];
    for (const hsh of Array.from(used)) {
      if (/^(sfx_|demo_)/.test(hsh)) continue;
      const rec = await DB.get('media', hsh); if (!rec || !rec.blob) continue;
      const meta = Object.assign({}, rec); delete meta.blob; mediaIndex.push(meta);
      files.push({ name: 'media/' + hsh + '.bin', data: rec.blob });
    }
    const backup = { format: 'memicut-backup', version: 1, app: 'MemiCut', appVersion: CONFIG.VERSION_NAME, createdAt: Date.now(), settings: Settings.all(), communityName: KV.get('communityName', ''), projects: projects.map(x => x.value), presets, templates, sounds, mediaIndex };
    files.unshift({ name: 'backup.json', data: JSON.stringify(backup) });
    const blob = await Zip.build(files, (f) => onProgress && onProgress(f * 0.9));
    return blob;
  }
  Nav.register('backup', () => {
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Backup & Restore'), body);
    async function render() {
      body.innerHTML = '';
      const projects = await Projects.list(); const presets = await Presets.list(); const templates = await Templates.userList();
      const est = await DB.estimate();
      const expBtn = h('button', { class: 'btn primary block', onclick: async () => {
        const b = Shell.busy('Building backup archive…', { progress: true, text: 'Packing projects, media, presets & settings…' });
        try { const blob = await buildBackup((f) => b.set(f)); b.close(); const name = 'MemiCut-backup-' + new Date().toISOString().slice(0, 10) + '.zip'; const r = await U.shareFile(blob, name, 'MemiCut backup'); if (r === 'downloaded' || r === 'saved') UI.toast('Backup saved: ' + name + ' (' + U.bytes(blob.size) + ')', { type: 'ok', ms: 3200 }); else if (r === 'failed') { await U.download(blob, name); UI.toast('Backup downloaded', { type: 'ok' }); } Diag.add('backup', 'Backup exported', 'bytes=' + blob.size); }
        catch (e) { b.close(); UI.alert('Backup failed', e.message || 'Could not build backup.', 'alert', 'err'); }
      } }, ic('download', 'sm'), 'Export backup (.zip)');
      const impBtn = h('button', { class: 'btn secondary block', onclick: async () => {
        const files = await U.pickFiles('.zip,application/zip,*/*', false); if (!files.length) return;
        const f = files[0];
        if (f.size > 500 * 1024 * 1024) { UI.alert('Backup too large', 'This backup is larger than 500 MB. Export individual projects with .crea instead.', 'alert', 'warn'); return; }
        const b = Shell.busy('Reading backup…', { progress: true, text: 'Verifying archive…' });
        try {
          const z = await Zip.read(f);
          if (!z.has('backup.json')) throw new Error('This is not a MemiCut backup archive.');
          const bk = JSON.parse(await z.text('backup.json'));
          if (!bk || bk.format !== 'memicut-backup') throw new Error('This backup file is not compatible.');
          b.set(0.15, 'Restoring media…');
          let i = 0; const mediaIndex = bk.mediaIndex || [];
          for (const meta of mediaIndex) {
            const path = 'media/' + meta.hash + '.bin';
            if (!z.has(path)) continue;
            const blob = await z.blob(path);
            await DB.put('media', meta.hash, Object.assign({}, meta, { blob }));
            b.set(0.15 + 0.55 * (++i / Math.max(1, mediaIndex.length)), 'Restoring media… ' + i + '/' + mediaIndex.length);
          }
          b.set(0.72, 'Restoring projects & presets…');
          for (const p of (bk.projects || [])) { try { await Projects.save(M.normalize(p)); } catch (e) { console.warn('restore project', e); } }
          for (const pr of (bk.presets || [])) { if (pr && pr.id && Presets.KINDS[pr.kind]) await DB.put('lib', 'preset:' + pr.id, pr); }
          for (const t of (bk.templates || [])) { if (t && t.id) await DB.put('lib', 'tpl:' + t.id, t); }
          for (const s of (bk.sounds || [])) { if (s && s.hash) await DB.put('lib', 'usersfx:' + s.hash, s); }
          if (bk.communityName) KV.set('communityName', String(bk.communityName).slice(0, 40));
          b.set(0.86, 'Restoring settings…');
          if (bk.settings && typeof bk.settings === 'object') {
            const keepLang = Settings.get('language'); const keepKey = Settings.get('onboardingDone');
            Settings.set('defaultProject', Object.assign({}, Settings.DEF.defaultProject, bk.settings.defaultProject || {}));
            ['defaultMode', 'smoothMode', 'lowQualityPreview', 'defaultLayerDur', 'audioQuality', 'safeZoneDefault', 'crashReports', 'haptics', 'geminiModel', 'otaUpdates', 'pinchRotate', 'exportNotify'].forEach(k => { if (bk.settings[k] !== undefined) Settings.set(k, bk.settings[k]); });
            if (keepKey !== undefined) Settings.set('onboardingDone', keepKey);
            if (keepLang) Settings.set('language', keepLang);
          }
          b.set(1, 'Done!'); await U.sleep(350); b.close();
          Diag.add('backup', 'Backup restored', 'projects=' + (bk.projects || []).length);
          await UI.dialog({ title: 'Backup restored', text: 'Projects, presets, templates and settings are restored. The app will reload now.', icon: 'ok', actions: [{ label: 'Reload', kind: 'primary', value: true }], cancelValue: true });
          location.reload();
        } catch (e) { b.close(); UI.alert('Restore failed', e.message || 'Could not restore this backup.', 'alert', 'err'); }
      } }, ic('upload', 'sm'), 'Restore from backup (.zip)');
      U.append(body, [
        h('div', { class: 'comm-hero' }, h('div', { class: 'ic-wrap' }, ic('cloud', 'sm')), h('div', { class: 'grow' }, h('h3', { text: 'Backup & Restore' }), h('p', { text: 'Export/import settings, presets, templates, projects and their media in one archive.' }))),
        h('div', { class: 'card', style: 'margin:10px 16px 14px;padding:14px 16px;font-size:13px' },
          h('div', { class: 'row' }, h('span', { class: 'grow muted', text: 'Projects' }), h('b', { text: String(projects.length) })),
          h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'grow muted', text: 'Presets / templates' }), h('b', { text: presets.length + ' / ' + templates.length })),
          h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'grow muted', text: 'Storage available' }), h('span', { text: U.bytes(est && est.quota || 0) }))),
        h('div', { class: 'pad', style: 'display:flex;flex-direction:column;gap:10px' }, expBtn, impBtn),
        h('div', { class: 't-cap muted', style: 'padding:0 20px 8px', text: 'Backup includes non-built-in project media, user presets, templates and custom sounds. Large projects can take time and storage. Keep backup files safe — they may contain your private videos.' }),
        h('div', { class: 'group-h', text: 'Single project files' }),
        h('div', { class: 'card group list' }, h('div', { class: 'li' }, h('div', { class: 'li-ic' }, ic('fileimp', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Use .crea project files' }), h('div', { class: 'li-s', text: 'Share or import one project/template/preset with its media via Import & Export.' })), ic('chevr', 'sm'))),
        h('div', { class: 'pad', style: 'padding-top:12px' }, h('button', { class: 'btn ghost block', onclick: () => Nav.go('dataio') }, ic('fileimp', 'sm'), 'Open Import & Export')),
        h('div', { style: 'height:24px' })]);
    }
    return { el, mount() { render(); } };
  });

  /* ----- Import & Export screen ----- */
  Nav.register('dataio', () => {
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Import & Export'), body);
    async function exportProjectSheet() {
      const list = await Projects.list();
      const sh = UI.sheet({ title: 'Export project (.crea)', body: h('div', { class: 'col', style: 'gap:0;margin:0 -16px' }) });
      if (!list.length) { sh.body.appendChild(UI.empty('folder', 'No projects yet.')); return; }
      list.slice(0, 30).forEach(e => sh.body.appendChild(h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: () => { sh.close(); Shell.shareProject(e.id); } },
        h('div', { class: 'li-ic' }, ic('film', 'sm')), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: e.name }), h('div', { class: 'li-s', text: U.dur(e.dur) + ' · ' + (e.layers || 0) + ' layers · ' + ((e.w || 0) + '×' + (e.h || 0)) })), ic('share', 'sm'))));
    }
    function render() {
      body.innerHTML = '';
      const row = (icon, title, sub, fn) => h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: fn }, h('div', { class: 'li-ic' }, ic(icon, 'sm')), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t', text: title }), h('div', { class: 'li-s', text: sub })), ic('chevr', 'sm'));
      U.append(body, [
        h('div', { class: 'comm-hero' }, h('div', { class: 'ic-wrap' }, ic('fileimp', 'sm')), h('div', { class: 'grow' }, h('h3', { text: 'Import & Export' }), h('p', { text: 'Bring in or share MemiCut files, captions and backups.' }))),
        h('div', { class: 'group-h', text: 'Project files (.crea)' }),
        h('div', { class: 'card group list' },
          row('upload', 'Import .crea file', 'Project, template or preset — with its media', () => Shell.importCrea()),
          row('share', 'Export project (.crea)', 'Pick a project and share/save it with media', () => exportProjectSheet()),
          row('layout', 'Import .crea as template', 'Templates → Import (or use the button on Templates)', () => Nav.tab('templates'))),
        h('div', { class: 'group-h', text: 'Captions / CC files' }),
        h('div', { class: 'card group list' },
          h('div', { class: 'li' }, h('div', { class: 'li-ic' }, ic('captions', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Import .srt / .vtt captions' }), h('div', { class: 'li-s', text: 'Open a project in the editor → Captions → Import captions. Downloaded YouTube CC files can be applied there.' }), h('div', { style: 'margin-top:8px' }, h('button', { class: 'btn secondary sm', onclick: chooseProjectForCaptions }, ic('captions', 'sm'), 'Choose project & open Captions')))),
          h('div', { class: 'li' }, h('div', { class: 'li-ic' }, ic('download', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Export captions (.srt)' }), h('div', { class: 'li-s', text: 'Open the project in the editor → Captions → Export captions.' })))),
        h('div', { class: 'group-h', text: 'Backup' }),
        h('div', { class: 'card group list' }, row('cloud', 'Backup & Restore', 'Settings, presets, templates and full projects', () => Nav.go('backup'))),
        h('div', { style: 'height:24px' })]);
    }
    async function chooseProjectForCaptions() {
      const list = await Projects.list(); const sh = UI.sheet({ title: 'Captions — choose project', body: h('div', { class: 'col', style: 'gap:0;margin:0 -16px' }) });
      if (!list.length) { sh.body.appendChild(UI.empty('folder', 'Create a project first.')); return; }
      list.slice(0, 30).forEach(e => sh.body.appendChild(h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: () => { sh.close(); setTimeout(() => Shell.openProject(e.id, { tool: 'captions' }), 80); } },
        h('div', { class: 'li-ic' }, ic('film', 'sm')), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: e.name }), h('div', { class: 'li-s', text: U.dur(e.dur) + ' · ' + (e.layers || 0) + ' layers' })), ic('chevr', 'sm'))));
    }
    return { el, mount: render };
  });

  /* ----- Caption import/export + override E.captions ----- */
  function parseCaptionText(text) {
    let src = String(text || '').replace(/^\uFEFF/, '').replace(/\r/g, '');
    const t2s = (t) => { const m = String(t).trim().match(/(?:(\d+):)?(\d+):(\d+)[.,](\d+)/); return m ? (+m[1] || 0) * 3600 + (+m[2]) * 60 + (+m[3]) + parseInt((m[4] + '000').slice(0, 3), 10) / 1000 : null; };
    const cues = [];
    for (const block of src.split(/\n{2,}/)) {
      const lines = block.split('\n').map(x => x.trim()).filter(Boolean);
      if (!lines.length) continue;
      if (/^WEBVTT/i.test(lines[0]) || /^NOTE\b/i.test(lines[0]) || /^STYLE\b/i.test(lines[0])) continue;
      let i = 0; if (/^\d+$/.test(lines[0])) i = 1;
      const line = lines[i] || ''; const m = line.match(/([0-9:.,]+)\s*-->\s*([0-9:.,]+)/);
      if (!m) continue;
      const a = t2s(m[1]), b = t2s(m[2]); if (a == null || b == null || b <= a) continue;
      let txt = lines.slice(i + 1).join(' ').replace(/<[^>]+>/g, '').replace(/\{\\[^}]+\}/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
      if (txt) cues.push({ s: a, e: b, text: txt });
    }
    cues.sort((x, y) => x.s - y.s);
    return cues;
  }
  function srtTime(t) {
    t = Math.max(0, t); const ms = Math.round((t - Math.floor(t)) * 1000); let s = Math.floor(t);
    const hh = Math.floor(s / 3600); s %= 3600; const mm = Math.floor(s / 60); s %= 60;
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ':' + String(s).padStart(2, '0') + ',' + String(ms).padStart(3, '0');
  }
  async function importCaptionFile() {
    const E = Ed, p = E.p; if (!p) return;
    const files = await U.pickFiles('.srt,.vtt,text/plain,*/*', false); if (!files.length) return;
    try {
      const txt = await files[0].text();
      const segs = parseCaptionText(txt);
      if (!segs.length) throw new Error('No timed captions were found. Use a valid .srt or .vtt file.');
      const layers = AI.captionLayers(p, segs, { style: 'cap_bold_pop', pos: 'bottom' });
      const old = p.layers.filter(l => l.type === 'caption' && l.cap && l.cap.auto);
      const apply = (replace) => {
        E.edit(() => {
          if (replace) old.forEach(l => { const f = M.find(p, l.id); if (f) f.arr.splice(f.i, 1); });
          const idx = p.layers.findIndex(l => l.type === 'audio');
          if (idx >= 0) p.layers.splice(idx, 0, ...layers); else p.layers.push(...layers);
        }, { structure: true, toolbar: true });
        E.select(layers[0] ? layers[0].id : null);
        E.seek(layers[0].start); E.timeline && E.timeline.scrollTo(layers[0].start);
        UI.toast(layers.length + ' captions imported from ' + files[0].name, { type: 'ok', ms: 2600 });
        Diag.add('captions', 'Imported captions', files[0].name + ' cues=' + segs.length);
      };
      if (old.length) {
        const v = await UI.dialog({ title: 'Existing captions?', text: 'This project already has ' + old.length + ' auto captions. Replace them with the imported CC file?', icon: 'captions', actions: [{ label: 'Keep both', kind: 'secondary', value: false }, { label: 'Replace', kind: 'primary', value: true }], cancelValue: null });
        if (v !== null) apply(v);
      } else apply(false);
    } catch (e) { UI.alert('Caption import failed', e.message || 'Could not read this caption file.', 'alert', 'err'); }
  }
  async function exportCaptionFile() {
    const E = Ed, p = E.p; if (!p) return;
    const caps = M.all(p).filter(l => l.type === 'caption' && l.text && String(l.text.str || '').trim()).sort((a, b) => a.start - b.start);
    if (!caps.length) { UI.toast('No captions in this project yet.', { type: 'warn' }); return; }
    const srt = caps.map((l, i) => (i + 1) + '\n' + srtTime(l.start) + ' --> ' + srtTime(l.start + l.dur) + '\n' + String(l.text.str).trim() + '\n').join('\n');
    try {
      const blob = new Blob([srt], { type: 'text/plain' });
      const nm = Crea.safeName(p.name) + '_captions.srt';
      const r = await U.download(blob, nm);
      AIScreens.saved(r, 'Captions exported: ' + nm);
      Diag.add('captions', 'Exported captions', nm + ' cues=' + caps.length);
    } catch (e) { UI.toast('Could not export captions: ' + (e.message || e), { type: 'err' }); }
  }
  function installCaptionOverride() {
    if (typeof Ed === 'undefined' || !Ed.captions || Ed.captions.__next) return;
    const orig = Ed.captions;
    const fn = () => {
      const b = (icon, title, sub, f) => h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: () => { sh.close(); setTimeout(f, 80); } }, h('div', { class: 'li-ic' }, ic(icon, 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: title }), h('div', { class: 'li-s', text: sub })), ic('chevr', 'sm'));
      const sh = UI.sheet({ title: 'Captions', body: h('div', { class: 'col', style: 'gap:8px' },
        h('div', { class: 'card list' },
          b('sparkles', 'AI Auto Captions', 'Generate timed captions from video, audio or voiceover', () => orig()),
          b('captions', 'Import captions (.srt / .vtt)', 'Use a CC/subtitle file downloaded from YouTube or another editor', () => importCaptionFile()),
          b('download', 'Export captions (.srt)', 'Save this project\'s captions as a subtitle file', () => exportCaptionFile())),
        h('div', { class: 't-cap muted', text: 'Imported captions become editable caption layers on the timeline. Export works for auto captions and text-caption layers.' })) });
    };
    fn.__next = true;
    Ed.captions = fn;
  }

  /* ----- Bug report (packages description + screenshot + redacted logs) ----- */
  function openBugReport() {
    const desc = h('textarea', { class: 'input', rows: 4, maxlength: 1200, placeholder: 'What happened? Steps to reproduce, what you expected…', 'aria-label': 'Describe the problem' });
    let att = null;
    const attName = h('div', { class: 't-cap muted', text: 'No screenshot or screen recording attached (optional)' });
    const pickAtt = async (accept, kind) => {
      const fs = await U.pickFiles(accept, false); if (!fs.length) return;
      const f = fs[0];
      if (f.size > 10 * 1024 * 1024) { UI.toast('Attachment must be 10 MB or smaller. For longer videos, post it in the Discord bugs channel directly.', { type: 'warn', ms: 3600 }); return; }
      att = f; att.kind = kind;
      attName.textContent = (kind === 'video' ? 'Screen recording: ' : 'Screenshot: ') + f.name + ' · ' + U.bytes(f.size);
    };
    const pickShot = h('button', { class: 'btn secondary sm', onclick: () => pickAtt('image/*', 'image') }, ic('image', 'sm'), 'Screenshot');
    const pickVid = h('button', { class: 'btn secondary sm', onclick: () => pickAtt('video/*', 'video') }, ic('video', 'sm'), 'Screen recording');
    const err = h('div', { class: 'err-text hidden' });
    const btn = h('button', { class: 'btn primary block' }, ic('send', 'sm'), 'Send to MemiCut Bugs');
    const shareBtn = h('button', { class: 'btn secondary block' }, ic('share', 'sm'), 'Share / save report file instead');
    const resetBtn = () => { btn.disabled = false; btn.replaceChildren(ic('send', 'sm'), document.createTextNode('Send to MemiCut Bugs')); };
    const sh = UI.sheet({ title: 'Bug report / feedback', body: h('div', { class: 'col', style: 'gap:12px' },
      h('div', { class: 't-cap muted', text: 'Your report is sent privately to the MemiCut Bugs Discord channel with redacted app logs + device info. Attach a screenshot or short screen recording (max 10 MB). No account needed.' }),
      UI.field('Describe the problem', desc),
      UI.field('Attachment (optional)', h('div', { class: 'col', style: 'gap:6px' }, h('div', { class: 'row', style: 'flex-wrap:wrap;gap:6px' }, pickShot, pickVid), attName)), err,
      h('div', { class: 't-cap muted', text: 'If automatic sending is unavailable (bug inbox not activated / offline), use “Share / save report file” and post it on our Discord server.' }), shareBtn), footer: btn });

    async function buildPackage() {
      const logs = await buildLogsText();
      const reportTxt = CONFIG.APP_NAME + ' bug report\n==================\n\nUser description:\n' + desc.value.trim() + '\n\n' + logs;
      let blob, name;
      if (att) {
        const ext = (att.name.split('.').pop() || (att.kind === 'video' ? 'mp4' : 'jpg')).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin';
        blob = await Zip.build([{ name: 'report.txt', data: reportTxt }, { name: (att.kind === 'video' ? 'recording.' : 'screenshot.') + ext, data: att }]);
        name = CONFIG.APP_NAME.replace(/\s+/g, '') + '-bug-report-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '.zip';
      } else {
        blob = new Blob([reportTxt], { type: 'text/plain' });
        name = CONFIG.APP_NAME.replace(/\s+/g, '') + '-bug-report-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '.txt';
      }
      return { logs, reportTxt, blob, name };
    }

    shareBtn.onclick = async () => {
      err.classList.add('hidden');
      if (desc.value.trim().length < 5) { err.textContent = 'Please describe the problem in a few words.'; err.classList.remove('hidden'); desc.focus(); return; }
      try {
        const pkg = await buildPackage();
        Diag.add('report', 'Bug report file created', 'attachment=' + (att ? att.kind : 'none'));
        sh.close();
        const r = await U.shareFile(pkg.blob, pkg.name, CONFIG.APP_NAME + ' bug report');
        if (r === 'failed') await U.download(pkg.blob, pkg.name);
        UI.toast('Report ready — post it in our Discord bugs channel', { type: 'ok', ms: 3200, action: { label: 'Open Discord', fn: () => U.openLink(CONFIG.LINKS.discord) } });
      } catch (e) { err.textContent = e.message || 'Could not create report.'; err.classList.remove('hidden'); }
    };

    btn.onclick = async () => {
      err.classList.add('hidden');
      if (desc.value.trim().length < 5) { err.textContent = 'Please describe the problem in a few words.'; err.classList.remove('hidden'); desc.focus(); return; }
      btn.disabled = true; btn.textContent = 'Sending report…';
      try {
        const logs = await buildLogsText();
        let attachUrl = '', attachType = '';
        if (att) {
          if (att.size > 10 * 1024 * 1024) throw new Error('Attachment is larger than 10 MB. Use “Share / save report file” instead.');
          const ext = (att.name.split('.').pop() || (att.kind === 'video' ? 'mp4' : 'jpg')).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin';
          const path = 'bugs/' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
          const up = await fetch(COMMUNITY.URL + '/storage/v1/object/bug-attachments/' + path, { method: 'POST', headers: { apikey: COMMUNITY.KEY, Authorization: 'Bearer ' + COMMUNITY.KEY, 'Content-Type': att.type || 'application/octet-stream', 'x-upsert': 'false' }, body: att });
          if (!up.ok) {
            let detail = ''; try { detail = await up.text(); } catch (e) { }
            throw new Error((up.status === 404 || /bucket/i.test(detail)) ? 'Attachment storage isn\'t activated yet. Use “Share / save report file” and post it in Discord.' : 'Attachment upload failed (' + up.status + '). Try a smaller file or share the report file.');
          }
          attachUrl = COMMUNITY.URL + '/storage/v1/object/public/bug-attachments/' + path;
          attachType = att.type || (att.kind === 'video' ? 'video/mp4' : 'image/jpeg');
        }
        const row = {
          description: desc.value.trim().slice(0, 1800),
          app: CONFIG.APP_NAME,
          version: CONFIG.VERSION_NAME,
          platform: (navigator.userAgent || '').slice(0, 300),
          attachment_url: attachUrl || null,
          attachment_type: attachType || null,
          report: {
            appInfo: { app: CONFIG.APP_NAME, edition: CONFIG.EDITION, version: CONFIG.VERSION_NAME, versionCode: CONFIG.VERSION_CODE, language: (I18N && I18N.get ? I18N.get() : ''), screen: window.innerWidth + '×' + window.innerHeight + ' @' + (window.devicePixelRatio || 1), online: U.online() },
            detailedLogs: logs.slice(0, 60000),
          },
        };
        const res = await fetch(COMMUNITY.URL + '/rest/v1/bug_reports', { method: 'POST', headers: { apikey: COMMUNITY.KEY, Authorization: 'Bearer ' + COMMUNITY.KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row) });
        if (!res.ok) {
          let detail = ''; try { detail = await res.text(); } catch (e) { }
          throw new Error((res.status === 404 || /42P01|PGRST205|schema cache|does not exist/i.test(detail)) ? 'Bug inbox isn\'t activated yet. Use “Share / save report file” and post it in Discord.' : 'Could not send report (' + res.status + '). Use “Share / save report file” instead.');
        }
        Diag.add('report', 'Bug report sent', 'attachment=' + (att ? att.kind : 'none'));
        sh.close();
        UI.toast('Bug report sent to MemiCut Bugs ✓', { type: 'ok', ms: 3200, action: { label: 'Open Discord', fn: () => U.openLink(CONFIG.LINKS.discord) } });
      } catch (e) {
        resetBtn();
        err.textContent = (e && e.message && /fetch|network/i.test(e.message)) ? 'No connection. Use “Share / save report file” and post it in Discord when online.' : (e.message || 'Could not send report.');
        err.classList.remove('hidden');
      }
    };
  }

  return {
    boot, checkAppUpdate, checkOtaUpdate, downloadOta, runOtaCheck, openDownloadSheet, exportDone, exportLogs, buildLogsText, parseCaptionText, srtTime, importCaptionFile, exportCaptionFile, installCaptionOverride,
    cmpVer, bundleLabel, otaMeta, latestStableRelease, cacheStats, buildBackup, redact, openBugReport
  };
})();
window.NextFeatures = NextFeatures;
window.AudioMix = AudioMix;
window.Diag = Diag;

/* ---------- Emoji sticker picker ---------- */
Ed.stickerSheet = (() => {
  const { h } = U;
  return () => {
  const p = Ed.p; if (!p) return;
  const EMOJI = ['🔥','💥','⚡','😱','😎','🤯','💀','👊','🗡️','🩸','✨','💫','😭','😂','🤔','👀','💯','❗','❓','⚔️','🛡️','👑','🐉','🦊','😈','👻','💢','💨','🌀','🎯','🔱','📢','🎬','📌','⭐','❤️','💔','✅','❌','🚀','🍥','🌸','❄️','☄️','🌙','🤩','😤','🫡','🙌','👑'];
  const grid = h('div', { class: 'toolgrid', style: 'padding:0;background:none' });
  const sh = UI.sheet({ title: 'Stickers', body: h('div', { class: 'col', style: 'gap:10px' }, h('div', { class: 't-cap muted', text: 'Tap an emoji sticker to add it at the playhead. Move, scale and rotate it like any text layer.' }), grid) });
  EMOJI.forEach(e => grid.appendChild(h('button', { onclick: () => {
    sh.close();
    const S = M.shortSide(p);
    const start = Player.time() >= M.duration(p) - 0.05 ? Math.max(0, M.duration(p) - 3) : Player.time();
    const l = M.newLayer(p, 'text', { start, dur: Math.max(1.5, Settings.get('defaultLayerDur') || 3), name: 'Sticker ' + e, text: { str: e, font: 'poppins', weight: 700, size: Math.round(S * 0.22), color: '#FFFFFF', stroke: { w: 0, color: '#000000' }, box: { on: false, color: '#0D1420', op: 1, pad: 16, r: 12 }, align: 'center', maxW: 1, anim: { in: { id: 'ta_pop', dur: 0.3 }, out: null, loop: null } } });
    Ed.addLayer(l);
    UI.toast('Sticker added', { type: 'ok', ms: 1000 });
  } }, h('span', { style: 'font-size:30px;line-height:36px' }, e))));
  };
})();

/* ---------- Templates screen with official community templates ---------- */
(() => {
  const { h } = U;
  const officialTplLocal = () => KV.get('officialTplLocal', {});
  function rememberTpl(remoteId, localId) { const m = officialTplLocal(); m[remoteId] = localId; KV.set('officialTplLocal', m); }
  Nav.register('templates', () => {
    let cat = KV.get('tplCat', 'all');
    const grid = h('div', { class: 'tgrid' });
    const topRight = [];
    if (Community.isAdmin()) topRight.push(h('button', { class: 'ibtn', 'aria-label': 'Publish official template', title: 'Publish official template', onclick: publishOfficial }, ic('cloud')));
    topRight.push(h('button', { class: 'ibtn', 'aria-label': 'Import .crea template', onclick: () => Shell.importCrea() }, ic('fileimp')));
    const el = h('div', null,
      h('div', { class: 'topbar' }, h('div', { class: 'title', text: 'Templates' }), topRight),
      UI.chips([{ value: 'all', label: 'All' }].concat(Templates.CATS.filter(c => c.id !== 'all').map(c => ({ value: c.id, label: c.name })), [{ value: 'official', label: 'Official' }]), Templates.CATS.some(c => c.id === cat) || cat === 'official' ? cat : 'all', (v) => { cat = v; KV.set('tplCat', v); render(); }, { style: 'padding-bottom:12px' }),
      h('div', { class: 'scroll' }, grid), Shell.bottomNav('templates'));

    function localCard(t) {
      const tt = h('div', { class: 'tt skel' });
      const m = h('div', { class: 'tm', text: (t.dur ? U.dur(t.dur) : '') });
      const card = h('button', { class: 'tcard', 'aria-label': 'Template ' + t.name, onclick: () => Nav.go('tpl', { id: t.id }) },
        tt, h('div', { class: 'tn ell', text: t.name }), m);
      Templates.thumb(t.id).then(u => { tt.classList.remove('skel'); tt.innerHTML = ''; if (u) tt.appendChild(h('img', { src: u, alt: '' })); else tt.appendChild(h('div', { class: 'empty', style: 'padding:20px' }, ic('layout'))); if (t.cat === 'mine') tt.appendChild(h('span', { class: 'badge accent' }, 'Mine')); }).catch(() => { tt.classList.remove('skel'); });
      Templates.info(t.id).then(inf => { if (inf) m.textContent = `${inf.slots || 0} ${inf.slots === 1 ? 'slot' : 'slots'} · ${inf.ratio}`; }).catch(() => { });
      return card;
    }
    function officialCard(item) {
      const tt = h('div', { class: 'tt' }, h('div', { class: 'empty', style: 'padding:22px' }, ic('layout')), h('span', { class: 'badge red' }, 'Official'));
      const sub = h('div', { class: 'tm', text: (item.data && item.data.ratio ? item.data.ratio + ' · ' : '') + (item.author_name || 'MemiCut Official') });
      const card = h('button', { class: 'tcard', 'aria-label': 'Official template ' + item.title, onclick: async () => {
        if (card.disabled) return; card.disabled = true; tt.style.opacity = '0.55';
        try {
          const map = officialTplLocal(); let localId = map[item.id];
          if (localId) { const exists = await Templates.getProject(localId).catch(() => null); if (exists) { Nav.go('tpl', { id: localId }); return; } }
          const b = Shell.busy('Downloading official template…', { progress: true, text: item.title || '' });
          try {
            const res = await fetch(Community.publicUrl(item.storage_path)); if (!res.ok) throw new Error('Download failed (' + res.status + ')');
            const blob = await res.blob(); const f = new File([blob], (item.title || 'official-template') + '.crea', { type: 'application/zip' });
            const r = await Crea.importFile(f, (x) => b.set(Math.max(0.1, x)));
            b.close();
            if (r && r.kind === 'template' && r.id) { rememberTpl(item.id, r.id); UI.toast('Official template added to Mine', { type: 'ok', ms: 1600 }); Nav.go('tpl', { id: r.id }); }
            else throw new Error('This official template could not be imported.');
          } catch (e) { b.close(); throw e; }
        } catch (e) { card.disabled = false; tt.style.opacity = '1'; UI.alert('Template download failed', e.message || 'Could not download this official template.', 'alert', 'err'); }
      } }, tt, h('div', { class: 'tn ell', text: item.title || 'Official template' }), sub);
      return card;
    }
    async function render() {
      grid.innerHTML = ''; grid.style.display = '';
      const built = Templates.builtIn();
      const mine = (await Templates.userList()).map(r => { const p = r.project; return { id: r.id, name: r.name, cat: 'mine', ratio: r.ratio, builtIn: false, dur: p ? M.duration(M.normalize(U.clone(p))) : 0, slots: p ? M.all(p).filter(l => l.type === 'placeholder').length : 0 }; });
      let official = Community.official('template');
      if (!official.length && Community.lastSyncAt() && U.online()) { /* already synced or empty */ }
      let list = [];
      if (cat === 'mine') list = mine.map(localCard);
      else {
        if (cat === 'all' || cat === 'official') official.forEach(it => list.push(officialCard(it)));
        if (cat === 'official') { /* only official */ }
        else {
          const builtFiltered = built.filter(t => cat === 'all' || t.cat === cat);
          builtFiltered.forEach(t => list.push(localCard(t)));
          if (cat === 'all') mine.forEach(t => list.push(localCard(t)));
        }
      }
      if (!list.length) {
        grid.style.display = 'block';
        grid.appendChild(UI.empty('layout', cat === 'official' ? 'No official templates published yet. Admin can publish one from the cloud button above.' : cat === 'mine' ? 'No saved templates yet. Use “Save as template” in the editor or import a .crea file.' : 'No templates in this category.', cat === 'mine' ? h('button', { class: 'btn secondary', onclick: () => Shell.importCrea() }, ic('fileimp'), 'Import .crea') : null));
        return;
      }
      list.forEach(c => grid.appendChild(c));
    }
    async function publishOfficial() {
      const files = await U.pickFiles('.crea,application/zip,*/*', false); if (!files.length) return;
      const f = files[0];
      const title = await UI.prompt('Publish official template', String(f.name || 'Official template').replace(/\.crea$/i, ''), { text: 'Upload a template .crea exported from Templates → Mine → Share. It becomes Official for all users immediately.', maxLength: 80, okLabel: 'Publish' });
      if (!title) return;
      const b = Shell.busy('Publishing official template…', { progress: true, text: 'Uploading .crea…' });
      try { b.set(0.4); await Community.addOfficialTemplate({ file: f, fileName: f.name, title, description: 'Official MemiCut template' }); b.set(1, 'Published ✓'); await U.sleep(250); b.close(); UI.toast('Template published as Official', { type: 'ok' }); render(); }
      catch (e) { b.close(); UI.alert('Publish failed', e.message || 'Could not publish this template.', 'alert', 'err'); }
    }
    let offs = [];
    return { el, mount() { render(); offs.push(Community.on('change', () => { if (Nav.current() && Nav.current().name === 'templates') render(); })); }, unmount() { offs.forEach(f => { try { f(); } catch (e) { } }); offs = []; } };
  });
})();
