
"use strict";
/* ---- 00_config.js ---- */
/* =====================================================================
   CONFIG — the only place to change online settings and limits.
   Everything in the app works offline; the AI text features (Idea Finder,
   Auto-Captions) need internet + a Gemini API key (each user adds their
   own free key in Settings → AI). Never put a shared key here for a
   public APK: anyone can read it out of the file.
   ===================================================================== */
const EDITION = (typeof window !== 'undefined' && window.__MC_EDITION === 'lite') ? 'lite' : 'motion';
const IS_LITE = EDITION === 'lite';
const CONFIG = {
  APP_NAME: IS_LITE ? 'MemiCut Lite' : 'Memi Motion',
  APP_BRAND: IS_LITE ? 'MemiCut' : 'Memi',
  APP_BRAND_2: IS_LITE ? 'Lite' : 'Motion',
  APP_TAGLINE: IS_LITE ? 'Fast, light video & photo editor for every phone.' : 'Alight Motion-style video, XML/CC & photo editor.',
  EDITION,
  IS_LITE,
  VERSION_NAME: '3.9.1',
  VERSION_CODE: 18,

  GEMINI: {
    ENDPOINT: 'https://generativelanguage.googleapis.com/v1beta/models/',
    MODEL_TEXT: 'gemini-flash-latest',      // auto-updated alias → latest Flash model
    MODEL_AUDIO: 'gemini-flash-latest',
    SHARED_KEY: '',                         // keep empty (see note above)
    DAILY_LIMIT_IDEA: 5,                    // only applied when SHARED_KEY is used
    DAILY_LIMIT_CAPTIONS: 3,
    KEY_GUIDE_URL: 'https://aistudio.google.com/api-keys',
    TIMEOUT_MS: 45000,
  },

  /* Optional: URL of a JSON file you host (e.g. on GitHub Pages) with
     { latest_version_code, latest_version_name, min_supported_version_code, apk_url, changelog }.
     Leave empty to hide the update check. */
  UPDATE_URL: '',
  GITHUB_REPO: 'rabindra112-memeroll/MemiCut',
  GITHUB_RELEASES: 'https://github.com/rabindra112-memeroll/MemiCut/releases',
  OTA_MANIFEST_ASSET: 'ota-manifest.json',

  TUTORIAL_URL: 'https://youtube.com/@gunxplains',
  FONT_CDN: 'https://cdn.jsdelivr.net/npm/@fontsource/',

  LINKS: {
    youtube: 'https://youtube.com/@gunxplains',
    youtubeBackup: 'https://youtube.com/@rdmanhwarecaps',
    instagram: 'https://www.instagram.com/gunxplains',
    github: 'https://github.com/rabindra112-memeroll',
    repo: 'https://github.com/rabindra112-memeroll/MemiCut',
    discord: 'https://discord.gg/PFaAyBzNzb',
    telegram: 'https://t.me/MemiCutUpdates',
    telegramChat: 'https://t.me/+3r-lhJDE7ksxMjk1',
    apkMotion: 'https://rabindra112-memeroll.github.io/MemiCut/download/MemiMotion.apk',
    apkLite: 'https://rabindra112-memeroll.github.io/MemiCut/download/MemiCut-Lite.apk',
    email: '',
  },

  LIMITS: {
    maxLayers: 30,
    lowTierLayerWarn: 15,
    maxDuration: 600,          // seconds (10 min)
    maxScript: 5000,           // Idea Finder characters
    maxScenes: 40,
    maxCaptionAudio: 600,      // seconds per run
    maxCreaImport: 200 * 1024 * 1024,
    maxCreaAssets: 20 * 1024 * 1024,
    undoSteps: 100,
    maxEffectsPerLayer: 8,
  },
};
CONFIG.LIMITS.maxEffectsPerLayer = IS_LITE ? 8 : 16;
CONFIG.LIMITS.maxLayers = IS_LITE ? 40 : 80;

/* ---- 01_util.js ---- */
/* =====================================================================
   UTILITIES
   ===================================================================== */
const U = (() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /** Tiny DOM builder: h('div', {class:'x', onclick}, child, [children]) */
  function h(tag, attrs, ...kids) {
    const el = tag === 'frag' ? document.createDocumentFragment() : document.createElement(tag);
    if (attrs && tag !== 'frag') {
      for (const k in attrs) {
        const v = attrs[k];
        if (v === undefined || v === null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'style') {
          if (typeof v === 'string') el.style.cssText = v; else Object.assign(el.style, v);
        } else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k in el && typeof v !== 'string' && k !== 'list') el[k] = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    append(el, kids);
    return el;
  }
  function append(el, kids) {
    for (const c of kids) {
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) append(el, c);
      else if (c instanceof Node) el.appendChild(c);
      else el.appendChild(document.createTextNode(String(c)));
    }
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const round = (v, d = 0) => { const p = Math.pow(10, d); return Math.round(v * p) / p; };
  let _id = 0;
  const uid = (p = 'id') => p + '_' + Date.now().toString(36) + (++_id).toString(36) + Math.random().toString(36).slice(2, 6);
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));

  function pad2(n) { return String(n).padStart(2, '0'); }
  /** hh:mm:ss:ff */
  function timecode(sec, fps = 30) {
    sec = Math.max(0, sec || 0);
    const f = Math.floor((sec % 1) * fps + 1e-6);
    const s = Math.floor(sec) % 60, m = Math.floor(sec / 60) % 60, hh = Math.floor(sec / 3600);
    return `${pad2(hh)}:${pad2(m)}:${pad2(s)}:${pad2(Math.min(f, fps - 1))}`;
  }
  /** 0:20 or 1:05:03 */
  function dur(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    const s = sec % 60, m = Math.floor(sec / 60) % 60, hh = Math.floor(sec / 3600);
    return hh ? `${hh}:${pad2(m)}:${pad2(s)}` : `${m}:${pad2(s)}`;
  }
  function bytes(n) {
    if (!n && n !== 0) return '';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(2) + ' GB';
  }
  function debounce(fn, ms) {
    let t; const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
    d.flush = (...a) => { clearTimeout(t); fn(...a); }; d.cancel = () => clearTimeout(t);
    return d;
  }
  function throttle(fn, ms) {
    let last = 0, t;
    return (...a) => {
      const n = Date.now();
      if (n - last >= ms) { last = n; fn(...a); }
      else { clearTimeout(t); t = setTimeout(() => { last = Date.now(); fn(...a); }, ms - (n - last)); }
    };
  }
  const clone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));

  /* ---------- hashing (no crypto.subtle needed: works on file://) ---------- */
  function fnv64(bytesArr, h1 = 0x811c9dc5, h2 = 0xcbf29ce4) {
    for (let i = 0; i < bytesArr.length; i++) {
      h1 ^= bytesArr[i]; h1 = Math.imul(h1, 16777619);
      h2 ^= bytesArr[i] ^ (i & 255); h2 = Math.imul(h2, 0x01000193);
    }
    return [h1 >>> 0, h2 >>> 0];
  }
  async function hashBlob(blob) {
    const MB = 1048576;
    const head = new Uint8Array(await blob.slice(0, MB).arrayBuffer());
    const tail = new Uint8Array(await blob.slice(Math.max(0, blob.size - MB)).arrayBuffer());
    let [a, b] = fnv64(head);
    [a, b] = fnv64(tail, a ^ blob.size, b ^ (blob.size / 4294967296 | 0));
    return 'm' + a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0') + blob.size.toString(36);
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }

  /* ---------- easing ---------- */
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t;
    const sy = (t) => ((ay * t + by) * t + cy) * t;
    const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = sx(t) - x; const d = dx(t); if (Math.abs(e) < 1e-5) break; if (Math.abs(d) < 1e-6) break; t -= e / d; }
      if (t < 0 || t > 1 || Math.abs(sx(t) - x) > 1e-3) { let lo = 0, hi = 1; t = x; for (let i = 0; i < 30; i++) { const v = sx(t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
      return sy(t);
    };
  }
  function bounceOut(x) {
    const n1 = 7.5625, d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
    return n1 * (x -= 2.625 / d1) * x + 0.984375;
  }
  const _bzCache = new Map();
  function ease(e, x) {
    x = clamp(x, 0, 1);
    const type = e && e.type ? e.type : (typeof e === 'string' ? e : 'linear');
    switch (type) {
      case 'linear': return x;
      case 'in': return x * x * x;
      case 'out': return 1 - Math.pow(1 - x, 3);
      case 'inout': return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      case 'back': { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
      case 'bounce': return bounceOut(x);
      case 'custom': {
        const b = (e && e.b) || [0.25, 0.1, 0.25, 1];
        const k = b.join(',');
        let f = _bzCache.get(k); if (!f) { f = cubicBezier(b[0], b[1], b[2], b[3]); _bzCache.set(k, f); }
        return f(x);
      }
      default: return x;
    }
  }

  /* ---------- deterministic randomness / noise ---------- */
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash1(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  /** smooth value noise in [-1,1] */
  function noise1(x, seed = 0) {
    const i = Math.floor(x), f = x - i;
    const a = hash1(i + seed * 57.3), b = hash1(i + 1 + seed * 57.3);
    const u = f * f * (3 - 2 * f);
    return (a + (b - a) * u) * 2 - 1;
  }

  /* ---------- colour ---------- */
  function hexToRgb(hex) {
    let s = String(hex || '#000').replace('#', '');
    if (s.length === 3) s = s.split('').map(c => c + c).join('');
    const n = parseInt(s.slice(0, 6), 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const hexTo01 = (hex) => hexToRgb(hex).map(v => v / 255);
  const rgbToHex = (r, g, b) => '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  const isHex = (s) => /^#?[0-9a-fA-F]{6}$/.test(String(s || ''));

  /* ---------- base64 ---------- */
  function b64ToBytes(b64) {
    const bin = atob(b64); const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function bytesToB64(bytes) {
    let s = ''; const CH = 0x8000;
    for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return btoa(s);
  }
  async function blobToB64(blob) { return bytesToB64(new Uint8Array(await blob.arrayBuffer())); }

  /* ---------- files / sharing ---------- */
  /* when the page runs inside a host that offers a save capability (e.g. a hosted preview) use it */
  let _hostDl = null;
  function hostDownloads() {
    if (_hostDl) return _hostDl;
    try {
      if (window.self !== window.top && window.claude && typeof window.claude.use === 'function') _hostDl = Promise.resolve(window.claude.use('downloads')).then(d => d || null).catch(() => null);
    } catch (e) { _hostDl = null; }
    return _hostDl;
  }
  /* inside the Android app (APK) a native bridge saves files into the phone's gallery / Downloads */
  const android = () => { try { const A = window.MemiCutAndroid; return A && typeof A.begin === 'function' ? A : null; } catch (e) { return null; } };
  const isApp = () => !!android();
  const MIMES = { mp4: 'video/mp4', webm: 'video/webm', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', wav: 'audio/wav', zip: 'application/zip', crea: 'application/octet-stream' };
  let lastSaved = null;
  async function androidSave(A, blob, name) {
    const ext = String(name).split('.').pop().toLowerCase();
    const mime = MIMES[ext] || blob.type || 'application/octet-stream';
    let id = '';
    try { id = A.begin(name, mime); } catch (e) { id = ''; }
    if (!id) return 'failed';
    const CH = 786432;
    try {
      for (let o = 0; o < blob.size; o += CH) {
        const b64 = await blobToB64(blob.slice(o, o + CH));
        if (!A.write(b64)) throw new Error('write');
      }
    } catch (e) { try { A.end(); } catch (e2) { } return 'failed'; }
    let uri = '';
    try { uri = A.end(); } catch (e) { uri = ''; }
    if (!uri) return 'failed';
    lastSaved = { uri, mime, name, blob };
    return 'saved';
  }
  /** save a file to the phone. Resolves 'downloaded' | 'saved' | 'declined' | 'failed' */
  async function download(blob, name) {
    const A = android();
    if (A) return androidSave(A, blob, name);
    const hp = hostDownloads();
    if (hp) {
      const d = await hp;
      if (d) {
        try { await d.save({ filename: name, data: blob }); return 'saved'; }
        catch (e) { return e && e.code === 'declined' ? 'declined' : 'failed'; }
      }
    }
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: name, style: 'display:none' });
    document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
    return 'downloaded';
  }
  async function shareFile(blob, name, title) {
    const A = android();
    if (A) {
      /* already saved this same file (Save, then Share)? share that copy instead of saving a second one */
      const r = lastSaved && lastSaved.blob === blob ? 'saved' : await androidSave(A, blob, name);
      if (r === 'saved' && lastSaved) { try { A.share(lastSaved.uri, lastSaved.mime, title || name); } catch (e) { } return 'shared'; }
      return r;
    }
    try {
      const file = new File([blob], name, { type: blob.type || 'application/octet-stream' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: title || name });
        return 'shared';
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
    }
    return download(blob, name);
  }
  function pickFiles(accept, multiple = false) {
    return new Promise((resolve) => {
      const inp = h('input', { type: 'file', accept, multiple, style: 'position:fixed;left:-1000px;top:0;opacity:0' });
      let done = false;
      const finish = (files) => { if (done) return; done = true; inp.remove(); resolve(files); };
      inp.addEventListener('change', () => finish(Array.from(inp.files || [])));
      inp.addEventListener('cancel', () => finish([]));
      window.addEventListener('focus', function f() { window.removeEventListener('focus', f); setTimeout(() => { if (!inp.files || !inp.files.length) finish([]); }, 1200); });
      document.body.appendChild(inp);
      inp.click();
    });
  }
  function openLink(url) {
    if (!url) return;
    // Save the current edit + resume point before leaving the app (update download, browser, etc.).
    try { if (window.MC && typeof window.MC.onAppPause === 'function') window.MC.onAppPause(); } catch (e) { }
    // Android WebView: use native bridge (external browser / system download). target=_blank anchors are unreliable here.
    try {
      const A = window.MemiCutAndroid;
      if (A && typeof A.openLink === 'function') { A.openLink(String(url)); return; }
    } catch (e) { }
    try { const a = h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', style: 'display:none' }); document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 100); }
    catch (e) { try { window.open(url, '_blank', 'noopener'); } catch (e2) { } }
  }

  /* ---------- wake lock & haptics ---------- */
  let _wl = null, _awakeCount = 0;
  async function keepAwake(on) {
    _awakeCount = Math.max(0, _awakeCount + (on ? 1 : -1));
    const active = _awakeCount > 0;
    const A = android();
    if (A && typeof A.keepAwake === 'function') { try { A.keepAwake(active); } catch (e) { } }
    try {
      if (active && 'wakeLock' in navigator) { if (!_wl) _wl = await navigator.wakeLock.request('screen'); }
      else if (!active && _wl) { await _wl.release(); _wl = null; }
    } catch (e) { /* not supported */ }
  }
  /* Yields that keep working while the app is minimized/backgrounded (MessageChannel tasks are not timer-throttled). */
  function tick() {
    return new Promise((resolve) => {
      if (!document.hidden) { setTimeout(resolve, 0); return; }
      try {
        const ch = new MessageChannel();
        ch.port1.onmessage = () => { try { ch.port1.close(); } catch (e) { } resolve(); };
        ch.port2.postMessage(0);
      } catch (e) { setTimeout(resolve, 0); }
    });
  }
  function backoff(ms = 2) {
    return new Promise((resolve) => {
      if (!document.hidden) { setTimeout(resolve, ms); return; }
      tick().then(resolve);
    });
  }
  let _expPct = -1, _expAt = 0;
  function exportProgress(frac, text) {
    const pct = clamp(Math.round((+frac || 0) * 100), 0, 100);
    const now = Date.now();
    if (pct !== 0 && pct !== 100 && (pct === _expPct || now - _expAt < 350)) return;
    _expPct = pct; _expAt = now;
    try { const A = android(); if (A && typeof A.exportProgress === 'function') A.exportProgress(pct, String(text || '')); } catch (e) { }
  }
  function exportDoneNotify(name) {
    _expPct = -1; _expAt = 0;
    try { const A = android(); if (A && typeof A.exportDone === 'function') A.exportDone(String(name || 'Video')); } catch (e) { }
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
        new Notification('MemiCut — export complete', { body: (name || 'Video') + ' is ready. Open the app to save it.', tag: 'memicut-export' });
      }
    } catch (e) { }
  }
  function haptic(ms = 8) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }

  /* ---------- device ---------- */
  function deviceTier() {
    const mem = navigator.deviceMemory || 4;
    if (mem < 4) return 'low';
    if (mem >= 8) return 'high';
    return 'mid';
  }
  const online = () => navigator.onLine !== false;

  /* ---------- offline Text-to-Speech (Android bridge) ---------- */
  let _ttsSeq = 0;
  const _ttsPending = new Map();
  window.MC_TTS = (id, b64, err) => {
    const p = _ttsPending.get(String(id || '')); if (!p) return;
    _ttsPending.delete(String(id || '')); clearTimeout(p.to);
    if (err || !b64) p.reject(new Error(err === 'text_too_long' ? 'Script is too long — keep it under 2500 characters per voiceover.' : err === 'tts_not_ready' ? 'Phone TTS engine is not ready. Install/enable Text-to-speech in Android settings and retry.' : 'Voiceover could not be generated (' + (err || 'no audio') + ').'));
    else p.resolve(b64);
  };
  function ttsSpeak(text, opts = {}) {
    return new Promise((resolve, reject) => {
      const A = android();
      if (!A || typeof A.ttsSpeak !== 'function') { reject(new Error('Offline TTS voiceover works in the Android app (APK). On web, use Voiceover recording or your keyboard voice input.')); return; }
      const id = 'tts' + (++_ttsSeq) + '_' + Date.now();
      const to = setTimeout(() => { if (_ttsPending.has(id)) { _ttsPending.delete(id); reject(new Error('Voiceover timed out — try shorter text.')); } }, 90000);
      _ttsPending.set(id, { resolve, reject, to });
      try { A.ttsSpeak(String(text || ''), String(opts.lang || 'en-IN'), +opts.rate || 1, +opts.pitch || 1, id); }
      catch (e) { clearTimeout(to); _ttsPending.delete(id); reject(new Error(e.message || 'TTS failed')); }
    });
  }

  /* ---------- images ---------- */
  function loadImage(src) {
    return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => rej(new Error('image load failed')); i.src = src; });
  }
  function canvas(w, h2) { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h2 | 0); return c; }
  function canvasToBlob(c, type = 'image/png', q) { return new Promise(r => c.toBlob(b => r(b), type, q)); }

  /* ---------- tiny emitter ---------- */
  function emitter() {
    const m = new Map();
    return {
      on(e, f) { (m.get(e) || m.set(e, new Set()).get(e)).add(f); return () => m.get(e).delete(f); },
      emit(e, ...a) { const s = m.get(e); if (s) [...s].forEach(f => { try { f(...a); } catch (err) { console.error(err); } }); },
    };
  }

  /* Devanagari / script detection */
  const hasDevanagari = (s) => /[\u0900-\u097F]/.test(s || '');
  function graphemes(str) {
    try {
      if (typeof Intl !== 'undefined' && Intl.Segmenter) {
        const seg = new Intl.Segmenter('hi', { granularity: 'grapheme' });
        return Array.from(seg.segment(str), s => s.segment);
      }
    } catch (e) { }
    return Array.from(str);
  }
  const wordCount = (s) => (String(s || '').trim().match(/\S+/g) || []).length;

  return {
    $, $$, h, append, clamp, lerp, round, uid, sleep, nextFrame, timecode, dur, bytes, debounce, throttle, clone,
    hashBlob, hashStr, hostDownloads, isApp, cubicBezier, ease, mulberry32, noise1, hash1, hexToRgb, hexTo01, rgbToHex, isHex,
    b64ToBytes, bytesToB64, blobToB64, download, shareFile, pickFiles, openLink, keepAwake, exportProgress, exportDoneNotify, ttsSpeak, tick, backoff, haptic, deviceTier, online,
    loadImage, canvas, canvasToBlob, emitter, hasDevanagari, graphemes, wordCount,
  };
})();

/* ---- 02_store.js ---- */
/* =====================================================================
   STORAGE — IndexedDB for projects & media (with an in-memory fallback
   so a storage problem never crashes the app) + localStorage settings.
   ===================================================================== */
const DB = (() => {
  const NAME = 'memicut_v2', VER = 1;
  const STORES = ['projects', 'media', 'proxies', 'cache', 'lib'];
  let dbp = null;
  let memory = null; // Map<store, Map<key,val>> when IDB is unavailable
  const ev = U.emitter();

  function useMemory(reason) {
    if (!memory) {
      memory = new Map(STORES.map(s => [s, new Map()]));
      console.warn('IndexedDB unavailable, using memory:', reason);
      ev.emit('fallback', reason);
    }
  }
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((resolve) => {
      try {
        if (!('indexedDB' in window) || !window.indexedDB) { useMemory('no indexedDB'); return resolve(null); }
        const req = indexedDB.open(NAME, VER);
        req.onupgradeneeded = () => {
          const db = req.result;
          STORES.forEach(s => { if (!db.objectStoreNames.contains(s)) db.createObjectStore(s); });
        };
        req.onsuccess = () => {
          const db = req.result;
          db.onversionchange = () => db.close();
          resolve(db);
        };
        req.onerror = () => { useMemory(req.error && req.error.message); resolve(null); };
        req.onblocked = () => { useMemory('blocked'); resolve(null); };
        setTimeout(() => { if (!memory) { /* still opening — leave it */ } }, 4000);
      } catch (e) { useMemory(e.message); resolve(null); }
    });
    return dbp;
  }
  function tx(db, store, mode) { return db.transaction(store, mode).objectStore(store); }
  function wrap(req) { return new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); }); }

  async function get(store, key) {
    const db = await open();
    if (!db) return memory.get(store).get(key);
    try { return await wrap(tx(db, store, 'readonly').get(key)); }
    catch (e) { console.warn('DB.get', e); return memory ? memory.get(store).get(key) : undefined; }
  }
  async function put(store, key, val) {
    const db = await open();
    if (!db) { memory.get(store).set(key, val); return true; }
    try { await wrap(tx(db, store, 'readwrite').put(val, key)); return true; }
    catch (e) {
      console.warn('DB.put', e);
      if (e && (e.name === 'QuotaExceededError' || /quota/i.test(e.message || ''))) { ev.emit('quota', e); throw e; }
      throw e;
    }
  }
  async function del(store, key) {
    const db = await open();
    if (!db) { memory.get(store).delete(key); return; }
    try { await wrap(tx(db, store, 'readwrite').delete(key)); } catch (e) { console.warn('DB.del', e); }
  }
  async function keys(store, prefix) {
    const db = await open();
    let all;
    if (!db) all = Array.from(memory.get(store).keys());
    else { try { all = await wrap(tx(db, store, 'readonly').getAllKeys()); } catch (e) { all = []; } }
    return prefix ? all.filter(k => String(k).startsWith(prefix)) : all;
  }
  async function list(store, prefix) {
    const ks = await keys(store, prefix);
    const out = [];
    for (const k of ks) { const v = await get(store, k); if (v !== undefined) out.push({ key: k, value: v }); }
    return out;
  }
  async function clear(store) {
    const db = await open();
    if (!db) { memory.get(store).clear(); return; }
    try { await wrap(tx(db, store, 'readwrite').clear()); } catch (e) { console.warn('DB.clear', e); }
  }
  async function estimate() {
    try { if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate(); } catch (e) { }
    return null;
  }
  async function persist() { try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch (e) { } return false; }
  const isMemory = () => !!memory;
  return { open, get, put, del, keys, list, clear, estimate, persist, isMemory, on: ev.on };
})();

/* ---------- small key/value settings (localStorage + memory fallback) ---------- */
const KV = (() => {
  const mem = new Map();
  let ok = true;
  try { const k = '__cm_t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); } catch (e) { ok = false; }
  function get(k, d) {
    try { if (ok) { const v = localStorage.getItem('mc:' + k); return v === null ? d : JSON.parse(v); } } catch (e) { }
    return mem.has(k) ? mem.get(k) : d;
  }
  function set(k, v) {
    mem.set(k, v);
    try { if (ok) localStorage.setItem('mc:' + k, JSON.stringify(v)); } catch (e) { }
  }
  function del(k) { mem.delete(k); try { if (ok) localStorage.removeItem('mc:' + k); } catch (e) { } }
  return { get, set, del };
})();

const Settings = (() => {
  const DEF = {
    defaultMode: 'simple',
    language: 'english',        // english | hinglish (UI language)
    smoothMode: 'auto',          // auto | always | off
    pinchRotate: true,           // two-finger pinch rotates like InShot (deadzone prevents accidental tilt)
    lowQualityPreview: false,
    defaultLayerDur: 3,
    defaultProject: { ratio: '9:16', res: 1080, fps: 30, bg: '#000000' },
    audioQuality: 'standard',    // standard (128k) | high (192k)
    safeZoneDefault: 'none',
    crashReports: true,
    haptics: true,
    geminiModel: CONFIG.GEMINI.MODEL_TEXT,
    onboardingDone: false,
    otaUpdates: true,          // check for verified OTA JS/UI bundle on startup
    detailedLogs: false,       // troubleshooting: detailed logs for bug reports
    detailedLogsUntil: 0,      // auto turn off timestamp
    exportNotify: true,        // notification when export completes
    deviceTier: null,
    lastUpdateCheck: 0,
  };
  let cur = Object.assign({}, DEF, KV.get('settings', {}));
  cur.defaultProject = Object.assign({}, DEF.defaultProject, cur.defaultProject || {});
  const ev = U.emitter();
  return {
    get: (k) => cur[k],
    all: () => cur,
    set(k, v) { cur[k] = v; KV.set('settings', cur); ev.emit('change', k, v); },
    on: ev.on,
    DEF,
  };
})();

/* ---------- error log (web stand-in for crash reports) ---------- */
const ErrLog = (() => {
  function add(kind, msg, stack) {
    if (!Settings.get('crashReports')) return;
    const list = KV.get('errlog', []);
    list.push({ t: new Date().toISOString(), kind, msg: String(msg).slice(0, 300), stack: String(stack || '').slice(0, 800), v: CONFIG.VERSION_NAME });
    while (list.length > 50) list.shift();
    KV.set('errlog', list);
  }
  window.addEventListener('error', (e) => add('error', e.message, e.error && e.error.stack));
  window.addEventListener('unhandledrejection', (e) => add('promise', e.reason && (e.reason.message || e.reason), e.reason && e.reason.stack));
  return { add, list: () => KV.get('errlog', []), clear: () => KV.set('errlog', []) };
})();

/* ---- 03_icons.js ---- */
/* =====================================================================
   ICONS — outlined, rounded caps, 2px stroke (Feather/Lucide style, MIT/ISC)
   ===================================================================== */
const Icons = {
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  sparkles: '<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  film: '<rect x="2" y="2" width="20" height="20" rx="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  exit: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="8 17 3 12 8 7"/><line x1="3" y1="12" x2="15" y2="12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  morev: '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>',
  moreh: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  sort: '<path d="M3 6h13M3 12h9M3 18h5"/><path d="M18 9v12M15 18l3 3 3-3"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  chevr: '<polyline points="9 18 15 12 9 6"/>',
  chevd: '<polyline points="6 9 12 15 18 9"/>',
  chevu: '<polyline points="18 15 12 9 6 15"/>',
  chevl: '<polyline points="15 18 9 12 15 6"/>',
  play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  start: '<line x1="5" y1="5" x2="5" y2="19"/><line x1="19" y1="12" x2="9" y2="12"/><polyline points="13 16 9 12 13 8"/>',
  end: '<line x1="19" y1="5" x2="19" y2="19"/><line x1="5" y1="12" x2="15" y2="12"/><polyline points="11 8 15 12 11 16"/>',
  full: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  export: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  paste: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
  dup: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16V5a2 2 0 0 1 2-2h11"/><line x1="14.5" y1="11.5" x2="14.5" y2="17.5"/><line x1="11.5" y1="14.5" x2="17.5" y2="14.5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  text: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>',
  shapes: '<rect x="3" y="12" width="9" height="9" rx="1"/><circle cx="16.5" cy="7.5" r="4.5"/><path d="M7.5 2.5l4 6.5h-8z"/>',
  square: '<rect x="3" y="3" width="18" height="18" rx="2"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
  video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  mic: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>',
  sfx: '<path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/>',
  captions: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10.5 10a2.5 2.5 0 1 0 0 4"/><path d="M17.5 10a2.5 2.5 0 1 0 0 4"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.56-2.5 5.56-5.56C22 6.04 17.5 2 12 2z"/>',
  bucket: '<path d="M19 11l-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11z"/><path d="M5 2l5 5"/><path d="M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4z"/>',
  effects: '<path d="M12 2v6M12 16v6M2 12h6M16 12h6M4.9 4.9l4.2 4.2M14.9 14.9l4.2 4.2M4.9 19.1l4.2-4.2M14.9 9.1l4.2-4.2"/>',
  move: '<polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/>',
  rotate: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
  scale: '<rect x="3" y="13" width="8" height="8" rx="1"/><path d="M3 9V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M14 10l5-5M14 5h5v5"/>',
  skew: '<path d="M8 5h13l-5 14H3z"/>',
  diamond: '<path d="M12 2.5l9.5 9.5-9.5 9.5L2.5 12z"/>',
  kfadd: '<path d="M12 2.5l9.5 9.5-9.5 9.5L2.5 12z"/><path d="M12 8.5v7M8.5 12h7"/>',
  easing: '<path d="M3 20C10 20 9 4 21 4"/><circle cx="3" cy="20" r="1.5"/><circle cx="21" cy="4" r="1.5"/>',
  speed: '<path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  splitl: '<line x1="12" y1="3" x2="12" y2="21"/><path d="M8 7H4v10h4" stroke-dasharray="2 3"/><path d="M16 7h4v10h-4"/>',
  split: '<line x1="12" y1="3" x2="12" y2="21"/><path d="M8 7H4v10h4M16 7h4v10h-4"/>',
  splitr: '<line x1="12" y1="3" x2="12" y2="21"/><path d="M8 7H4v10h4"/><path d="M16 7h4v10h-4" stroke-dasharray="2 3"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>',
  trim: '<path d="M6 4v16M18 4v16"/><path d="M6 12h12"/><polyline points="9 9 6 12 9 15"/><polyline points="15 9 18 12 15 15"/>',
  volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  unlock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M5 6h14M5 17h14"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  border: '<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 3"/><rect x="7" y="7" width="10" height="10" rx="1"/>',
  blend: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  opacity: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  wand: '<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8L19 13M17.8 6.2L19 5M3 21l9-9M12.2 6.2L11 5"/>',
  upscale: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
  beat: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  replace: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  ok: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  offline: '<line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55M5 12.55a10.94 10.94 0 0 1 5.17-2.39M10.71 5.05A16 16 0 0 1 22.58 9M1.42 9a15.91 15.91 0 0 1 4.7-2.88M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
  cloud: '<polyline points="8 17 12 21 16 17"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.88 18.09A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.29"/>',
  key: '<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  youtube: '<path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/>',
  instagram: '<rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>',
  telegram: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
  whatsapp: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  bulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.74V16a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-1.26A7 7 0 0 0 12 2z"/>',
  brush: '<path d="M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>',
  eraser: '<path d="M20 20H7L3 16a1 1 0 0 1 0-1.4l10-10a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L12 19.5"/><path d="M8.5 9.5l6 6"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  file: '<path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/>',
  fileimp: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><polyline points="9 15 12 18 15 15"/>',
  ratio: '<path d="M6.13 1L6 16a2 2 0 0 0 2 2h15"/><path d="M1 6.13L16 6a2 2 0 0 1 2 2v15"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  slot: '<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="4 3"/><path d="M12 8v8M8 12h8"/>',
  up: '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
  down: '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  bug: '<rect x="8" y="6" width="8" height="14" rx="4"/><path d="M12 20v-9M8 13H4M20 13h-4M8 9L5 6M16 9l3-3M8 17l-3 3M16 17l3 3M10 4l1 2M14 4l-1 2"/>',
  bowtie: '<path d="M4 6l8 6-8 6zM20 6l-8 6 8 6z"/>',
  bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  fit: '<path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>',
  globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>',
};

function ic(name, cls) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'i' + (cls ? ' ' + cls : ''));
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = Icons[name] || Icons.square;
  return s;
}

/** Brand mark: three concentric arcs forming a "C" + play triangle (redrawn from the owner's logo). */
function logoMarkup(bg) {
  const arc = (r, a0, a1) => {
    const rad = (d) => d * Math.PI / 180;
    const x0 = 50 + r * Math.cos(rad(a0)), y0 = 50 + r * Math.sin(rad(a0));
    const x1 = 50 + r * Math.cos(rad(a1)), y1 = 50 + r * Math.sin(rad(a1));
    return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 1 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  return `<rect x="2" y="2" width="96" height="96" rx="24" fill="${bg || '#0D1728'}" stroke="#1E2D47" stroke-width="2"/>` +
    `<path d="M36 28 L70 50 L36 72 Z" fill="#F8FAFC" stroke="#F8FAFC" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="M22 79 L78 21" fill="none" stroke="#0D1728" stroke-width="17" stroke-linecap="round"/>` +
    `<path d="M22 79 L78 21" fill="none" stroke="#22D3EE" stroke-width="9" stroke-linecap="round"/>`;
}
function logo(size = 32, bg) {
  if (window.__MC_ICON_URI) {
    const img = document.createElement('img');
    img.src = window.__MC_ICON_URI; img.width = size; img.height = size; img.alt = ''; img.setAttribute('aria-hidden', 'true');
    img.style.cssText = `width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.23)}px;flex:none;object-fit:cover;`;
    return img;
  }
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 100 100');
  s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = logoMarkup(bg);
  return s;
}

/* ---- 04_catalog.js ---- */
/* =====================================================================
   CATALOG — the shared IDs used by the UI, presets and AI (blueprint 7.4)
   ===================================================================== */
const Cat = (() => {
  const P = (min, max, def, step = 1, unit = '') => ({ type: 'num', min, max, def, step, unit });
  const SEL = (options, def) => ({ type: 'select', options, def });
  const COL = (def) => ({ type: 'color', def });
  const BOOL = (def) => ({ type: 'bool', def });

  const EFFECTS = {
    fx_shake: { name: 'Shake', cat: 'move', kind: 'transform', icon: 'move', desc: 'Natural camera shake (CapCut / Alight Motion feel)',
      params: { power: SEL(['subtle', 'medium', 'strong'], 'medium'), intensity: P(0, 120, 14, 1, 'px'), frequency: P(1, 24, 8, 1, 'Hz'), rotation: P(0, 10, 0.8, 0.1, '°'), trigger: SEL(['always', 'beats'], 'always'), pulse: P(0.1, 1, 0.3, 0.05, 's'), cover: BOOL(true) } },
    fx_zoom_punch: { name: 'Zoom Punch', cat: 'move', kind: 'transform', icon: 'upscale', desc: 'Quick zoom bump',
      params: { amount: P(100, 180, 125, 1, '%'), duration: P(0.1, 0.6, 0.28, 0.05, 's'), trigger: SEL(['once', 'beats', 'every'], 'once'), every: P(0.25, 4, 1, 0.25, 's') } },
    fx_swing: { name: 'Swing', cat: 'move', kind: 'transform', icon: 'rotate', desc: 'Pendulum swing',
      params: { angle: P(0, 45, 15, 1, '°'), speed: P(0.1, 5, 1, 0.1, 'Hz'), cover: BOOL(true) } },
    fx_oscillate: { name: 'Oscillate', cat: 'move', kind: 'transform', icon: 'move', desc: 'Back and forth',
      params: { axis: SEL(['x', 'y', 'both'], 'x'), distance: P(0, 300, 60, 1, 'px'), speed: P(0.1, 5, 1, 0.1, 'Hz'), cover: BOOL(true) } },
    fx_spin: { name: 'Spin', cat: 'move', kind: 'transform', icon: 'refresh', desc: 'Continuous spin',
      params: { speed: P(-720, 720, 90, 5, '°/s'), cover: BOOL(true) } },
    fx_fade: { name: 'Fade In/Out', cat: 'opacity', kind: 'transform', icon: 'opacity', desc: 'Fade at start/end',
      params: { in: P(0, 3, 0.5, 0.1, 's'), out: P(0, 3, 0.5, 0.1, 's') } },
    fx_flicker: { name: 'Flicker', cat: 'opacity', kind: 'transform', icon: 'zap', desc: 'Random flicker',
      params: { intensity: P(0, 100, 60, 1, '%'), speed: P(1, 30, 12, 1, 'Hz') } },
    fx_flash: { name: 'Flash', cat: 'opacity', kind: 'shader', icon: 'zap', desc: 'Colour flash',
      params: { color: COL('#FFFFFF'), amount: P(0, 100, 100, 1, '%'), duration: P(0.05, 1, 0.25, 0.05, 's'), trigger: SEL(['once', 'beats', 'every'], 'once'), every: P(0.25, 4, 1, 0.25, 's') } },
    fx_blur: { name: 'Blur', cat: 'blur', kind: 'shader', icon: 'eye', desc: 'Gaussian blur',
      params: { radius: P(0, 50, 8, 1, 'px') } },
    fx_motion_blur: { name: 'Motion Blur', cat: 'blur', kind: 'shader', icon: 'move', desc: 'Directional blur',
      params: { angle: P(0, 360, 0, 1, '°'), length: P(0, 100, 20, 1, 'px') } },
    fx_glow: { name: 'Glow', cat: 'blur', kind: 'shader', icon: 'sparkles', desc: 'Soft glow',
      params: { radius: P(0, 60, 16, 1, 'px'), intensity: P(0, 200, 80, 1, '%'), threshold: P(0, 100, 60, 1, '%'), tint: COL('#FFFFFF') } },
    fx_zoom_blur: { name: 'Zoom Blur', cat: 'blur', kind: 'shader', icon: 'target', desc: 'Radial blur',
      params: { strength: P(0, 100, 30, 1, '%'), cx: P(0, 100, 50, 1, '%'), cy: P(0, 100, 50, 1, '%') } },
    fx_rgb_split: { name: 'RGB Split', cat: 'stylize', kind: 'shader', icon: 'layers', desc: 'Chromatic shift',
      params: { offset: P(0, 30, 6, 0.5, 'px'), angle: P(0, 360, 0, 1, '°'), jitter: BOOL(false) } },
    fx_glitch: { name: 'Glitch', cat: 'stylize', kind: 'shader', icon: 'grid', desc: 'Digital glitch',
      params: { block: P(2, 60, 18, 1, 'px'), intensity: P(0, 100, 50, 1, '%'), speed: P(1, 30, 10, 1, 'Hz') } },
    fx_vhs: { name: 'VHS', cat: 'stylize', kind: 'shader', icon: 'film', desc: 'Retro tape',
      params: { scanlines: P(0, 100, 40, 1, '%'), noise: P(0, 100, 30, 1, '%'), bleed: P(0, 100, 40, 1, '%'), wobble: P(0, 100, 30, 1, '%') } },
    fx_grain: { name: 'Film Grain', cat: 'stylize', kind: 'shader', icon: 'film', desc: 'Animated grain',
      params: { amount: P(0, 100, 30, 1, '%'), size: P(1, 4, 1.5, 0.1, '') } },
    fx_light_leak: { name: 'Light Leak', cat: 'stylize', kind: 'shader', icon: 'sparkles', desc: 'Warm light leaks',
      params: { color: SEL(['warm', 'red', 'pink'], 'warm'), intensity: P(0, 100, 60, 1, '%'), speed: P(0.1, 3, 0.6, 0.1, '') } },
    fx_vignette: { name: 'Vignette', cat: 'stylize', kind: 'shader', icon: 'target', desc: 'Dark edges',
      params: { amount: P(0, 100, 50, 1, '%'), softness: P(0, 100, 50, 1, '%') } },
    fx_chroma_key: { name: 'Chroma Key', cat: 'key', kind: 'shader', icon: 'palette', desc: 'Green screen',
      params: { color: COL('#00FF00'), tolerance: P(0, 100, 30, 1, '%'), softness: P(0, 100, 10, 1, '%'), spill: P(0, 100, 50, 1, '%') } },
    fx_shape_mask: { name: 'Shape Mask', cat: 'key', kind: 'shader', icon: 'shapes', desc: 'Mask with a shape',
      params: { shape: SEL(['ellipse', 'rect', 'rrect'], 'ellipse'), w: P(0, 100, 80, 1, '%'), h: P(0, 100, 80, 1, '%'), x: P(0, 100, 50, 1, '%'), y: P(0, 100, 50, 1, '%'), feather: P(0, 50, 10, 1, '%'), invert: BOOL(false) } },

    /* ---------- InShot-style effect pack (favourites + friends) ---------- */
    fx_ins_zoom: { name: 'Zoom', cat: 'ins', kind: 'transform', icon: 'upscale', desc: 'Rhythmic zoom pulse — Strength & Interval controls',
      params: { strength: P(4, 60, 22, 1, '%'), interval: P(0.3, 5, 1.1, 0.1, 's'), ease: SEL(['smooth', 'punch'], 'smooth'), cover: BOOL(true) } },
    fx_ins_slow_zoom: { name: 'Slow Zoom', cat: 'ins', kind: 'transform', icon: 'upscale', desc: 'Slow continuous Ken Burns zoom',
      params: { strength: P(4, 100, 28, 1, '%'), direction: SEL(['in', 'out'], 'in'), curve: SEL(['smooth', 'linear'], 'smooth'), cover: BOOL(true) } },
    fx_ins_jump_zoom: { name: 'Jump Zoom', cat: 'ins', kind: 'transform', icon: 'zap', desc: 'Jump-in zoom that holds, with optional bounce back',
      params: { strength: P(8, 70, 30, 1, '%'), interval: P(0.4, 5, 1.2, 0.1, 's'), bounce: BOOL(true), cover: BOOL(true) } },
    fx_ins_zoom_out: { name: 'Zoom Out', cat: 'ins', kind: 'transform', icon: 'fit', desc: 'Zoom-out pulse while keeping the frame filled',
      params: { strength: P(8, 60, 26, 1, '%'), interval: P(0.4, 5, 1.4, 0.1, 's'), cover: BOOL(true) } },
    fx_ins_focus: { name: 'Focus', cat: 'ins', kind: 'shader', icon: 'target', desc: 'Blur-to-focus pulse on an interval',
      params: { blur: P(1, 30, 14, 1, 'px'), strength: P(2, 25, 8, 1, '%'), interval: P(0.5, 5, 1.5, 0.1, 's'), cover: BOOL(true) } },
    fx_ins_cam_shake: { name: 'Cam Shake', cat: 'ins', kind: 'transform', icon: 'video', desc: 'Handheld camera sway, auto-covered so no black edges',
      params: { power: SEL(['subtle', 'medium', 'strong'], 'medium'), intensity: P(0, 80, 16, 1, 'px'), speed: P(0.3, 8, 1.6, 0.1, 'Hz'), rotation: P(0, 8, 1.2, 0.2, '°'), cover: BOOL(true) } },
    fx_ins_tremble: { name: 'Tremble', cat: 'ins', kind: 'transform', icon: 'move', desc: 'Fine high-speed tremor',
      params: { power: SEL(['subtle', 'medium', 'strong'], 'medium'), intensity: P(0, 30, 6, 0.5, 'px'), speed: P(4, 30, 14, 1, 'Hz'), rotation: P(0, 4, 0.5, 0.1, '°'), cover: BOOL(true) } },
    fx_ins_thrill: { name: 'Thrill', cat: 'ins', kind: 'shader', icon: 'zap', desc: 'Periodic glitch burst with a zoom kick',
      params: { strength: P(10, 100, 80, 1, '%'), interval: P(0.5, 5, 1.6, 0.1, 's'), duration: P(0.08, 0.7, 0.28, 0.02, 's'), block: P(2, 60, 18, 1, 'px'), cover: BOOL(true) } },
    fx_ins_glitch: { name: 'Glitch Pulse', cat: 'ins', kind: 'shader', icon: 'grid', desc: 'Glitch bursts on an interval',
      params: { strength: P(10, 100, 80, 1, '%'), interval: P(0.4, 5, 1.4, 0.1, 's'), duration: P(0.06, 0.7, 0.26, 0.02, 's'), block: P(2, 60, 20, 1, 'px'), cover: BOOL(false) } },
    fx_ins_roll: { name: 'Roll', cat: 'ins', kind: 'transform', icon: 'refresh', desc: 'Roll the frame (pulse or continuous spin) with auto-cover',
      params: { angle: P(-360, 360, 180, 5, '°'), interval: P(0.5, 8, 2.4, 0.1, 's'), mode: SEL(['pulse', 'spin'], 'spin'), cover: BOOL(true) } },
    fx_ins_strobe: { name: 'Strobe', cat: 'ins', kind: 'shader', icon: 'zap', desc: 'Rapid light flashes',
      params: { amount: P(0, 100, 80, 1, '%'), speed: P(2, 20, 8, 1, 'Hz'), color: COL('#FFFFFF') } },
    fx_ins_flow: { name: 'Flow', cat: 'ins', kind: 'transform', icon: 'move', desc: 'Wavy zoom and sway',
      params: { strength: P(2, 35, 12, 1, '%'), sway: P(0, 80, 24, 1, 'px'), speed: P(0.2, 5, 1.1, 0.1, 'Hz'), cover: BOOL(true) } },
    fx_ins_flip: { name: 'Flip', cat: 'ins', kind: 'transform', icon: 'replace', desc: 'Periodic horizontal flip',
      params: { interval: P(0.3, 5, 0.9, 0.1, 's'), duration: P(0.08, 0.8, 0.35, 0.02, 's'), cover: BOOL(true) } },
    fx_ins_multi: { name: 'Multi', cat: 'ins', kind: 'transform', icon: 'layers', desc: 'Fast multi-step zoom rhythm',
      params: { strength: P(5, 50, 24, 1, '%'), interval: P(0.3, 4, 0.9, 0.1, 's'), pulses: P(2, 6, 3, 1, ''), cover: BOOL(true) } },
    fx_ins_node: { name: 'Node', cat: 'ins', kind: 'transform', icon: 'target', desc: 'Orbiting sway with gentle rotation — stays full-frame',
      params: { orbit: P(0, 80, 28, 1, 'px'), rotation: P(0, 16, 5, 0.5, '°'), speed: P(0.1, 3, 0.6, 0.1, 'Hz'), zoom: P(0, 25, 12, 1, '%'), cover: BOOL(true) } },
    fx_ins_whirl: { name: 'Whirl', cat: 'ins', kind: 'transform', icon: 'refresh', desc: 'Circular orbit plus spin wave',
      params: { radius: P(0, 100, 34, 1, 'px'), angle: P(0, 360, 240, 5, '°'), speed: P(0.1, 4, 1.0, 0.1, 'Hz'), cover: BOOL(true) } },
    fx_ins_left: { name: 'Left', cat: 'ins', kind: 'transform', icon: 'chevl', desc: 'Side-to-side push with auto-cover',
      params: { distance: P(0, 180, 70, 1, 'px'), interval: P(0.3, 4, 1.0, 0.1, 's'), cover: BOOL(true) } },
    fx_ins_flutter: { name: 'Flutter', cat: 'ins', kind: 'transform', icon: 'move', desc: 'Rapid flutter waves',
      params: { intensity: P(0, 40, 16, 1, 'px'), speed: P(2, 20, 11, 1, 'Hz'), zoom: P(0, 20, 8, 1, '%'), cover: BOOL(true) } },
    fx_ins_bass: { name: 'Bass', cat: 'ins', kind: 'transform', icon: 'volume', desc: 'Thumping bass scale pulses',
      params: { strength: P(2, 45, 22, 1, '%'), interval: P(0.25, 3, 0.75, 0.05, 's'), shake: P(0, 30, 10, 1, 'px'), cover: BOOL(true) } },
    fx_ins_leap: { name: 'Leap', cat: 'ins', kind: 'transform', icon: 'up', desc: 'Quick zoom jump with lift',
      params: { strength: P(8, 55, 30, 1, '%'), interval: P(0.5, 5, 1.4, 0.1, 's'), duration: P(0.1, 0.8, 0.4, 0.02, 's'), cover: BOOL(true) } },
    fx_ins_film: { name: 'Film', cat: 'ins', kind: 'shader', icon: 'film', desc: 'Film grain, flicker and vignette combo',
      params: { grain: P(0, 80, 28, 1, '%'), flicker: P(0, 80, 32, 1, '%'), vignette: P(0, 80, 40, 1, '%'), speed: P(1, 20, 9, 1, 'Hz') } },
  };
  const FX_CATS = [
    { id: 'ins', name: 'InShot Picks' }, { id: 'move', name: 'Move' }, { id: 'opacity', name: 'Opacity' },
    { id: 'blur', name: 'Blur & Glow' }, { id: 'stylize', name: 'Stylize' }, { id: 'key', name: 'Key & Mask' },
  ];
  const INSHOT_FX = ['fx_ins_zoom', 'fx_ins_slow_zoom', 'fx_ins_jump_zoom', 'fx_ins_zoom_out', 'fx_ins_focus',
    'fx_ins_cam_shake', 'fx_shake', 'fx_ins_tremble', 'fx_glitch', 'fx_ins_glitch', 'fx_ins_thrill', 'fx_ins_roll',
    'fx_ins_strobe', 'fx_flash', 'fx_flicker', 'fx_ins_flow', 'fx_ins_flip', 'fx_ins_multi', 'fx_ins_node', 'fx_ins_whirl',
    'fx_ins_left', 'fx_ins_flutter', 'fx_ins_bass', 'fx_ins_leap', 'fx_fade', 'fx_ins_film', 'fx_blur'];
  const QUICK_FX = ['fx_zoom_punch', 'fx_shake', 'fx_glow', 'fx_rgb_split', 'fx_vhs', 'fx_fade'];
  /* MemiCut Lite (basic manhwa recap/explanation editor) curated effect picks */
  const RECAP_FX = ['fx_zoom_punch', 'fx_ins_slow_zoom', 'fx_ins_zoom', 'fx_ins_jump_zoom', 'fx_ins_tremble', 'fx_shake', 'fx_ins_film', 'fx_glow', 'fx_vignette', 'fx_flash', 'fx_fade', 'fx_flicker'];

  const TEXT_ANIMS = {
    ta_typewriter: { name: 'Typewriter', modes: ['in', 'out'] },
    ta_randomizer: { name: 'Randomizer', modes: ['in'] },
    ta_letter_spacing: { name: 'Letter Spacing', modes: ['in', 'out'] },
    ta_pop: { name: 'Pop', modes: ['in', 'out'] },
    ta_slide_up: { name: 'Slide Up', modes: ['in', 'out'] },
    ta_fade_words: { name: 'Fade Words', modes: ['in', 'out'] },
    ta_bounce: { name: 'Bounce', modes: ['in'] },
    ta_wave: { name: 'Wave', modes: ['loop'] },
    ta_word_highlight: { name: 'Word Highlight', modes: ['loop'] },
    ta_count: { name: 'Count Up', modes: ['in'] },
  };

  const TRANSITIONS = {
    tr_crossfade: { name: 'Crossfade', icon: 'blend' },
    tr_dip_black: { name: 'Dip to Black', icon: 'opacity' },
    tr_slide: { name: 'Slide', icon: 'chevr' },
    tr_zoom_in: { name: 'Zoom', icon: 'upscale' },
    tr_3d: { name: '3D Flip', icon: 'layers' },
    tr_whip: { name: 'Whip', icon: 'move' },
    tr_spin: { name: 'Spin', icon: 'refresh' },
    tr_glitch: { name: 'Glitch', icon: 'grid' },
    tr_flash: { name: 'Flash', icon: 'zap' },
  };

  /* Filters: implemented as shader colour operations (no LUT files) */
  const FILTERS = {
    flt_warm: { name: 'Warm', sat: 0.08, con: 0.04, bri: 0.02, temp: 0.35, tint: 0.04, sh: [0, 0, 0], hi: [0.04, 0.02, -0.02], fade: 0, bw: 0, sw: '#E0A458' },
    flt_cool: { name: 'Cool', sat: 0.02, con: 0.04, bri: 0, temp: -0.35, tint: -0.02, sh: [0, 0.01, 0.04], hi: [0, 0, 0.02], fade: 0, bw: 0, sw: '#5A8FD6' },
    flt_teal_orange: { name: 'Teal & Orange', sat: 0.12, con: 0.1, bri: 0, temp: 0.05, tint: 0, sh: [-0.04, 0.05, 0.08], hi: [0.08, 0.03, -0.06], fade: 0, bw: 0, sw: '#2BA39B' },
    flt_bw: { name: 'B&W', sat: 0, con: 0.18, bri: 0, temp: 0, tint: 0, sh: [0, 0, 0], hi: [0, 0, 0], fade: 0, bw: 1, sw: '#9A9AA0' },
    flt_vintage: { name: 'Vintage', sat: -0.25, con: -0.08, bri: 0.02, temp: 0.25, tint: 0.05, sh: [0.06, 0.04, 0.02], hi: [0.02, 0.01, -0.04], fade: 0.12, bw: 0, sw: '#B08968' },
    flt_moody: { name: 'Moody', sat: -0.22, con: 0.12, bri: -0.06, temp: -0.12, tint: 0, sh: [-0.02, 0.0, 0.04], hi: [0, 0, 0], fade: 0.04, bw: 0, sw: '#4B4E63' },
    flt_vivid: { name: 'Vivid', sat: 0.35, con: 0.15, bri: 0.02, temp: 0, tint: 0, sh: [0, 0, 0], hi: [0, 0, 0], fade: 0, bw: 0, sw: '#2563EB' },
    flt_cinematic: { name: 'Cinematic', sat: -0.05, con: 0.2, bri: -0.03, temp: 0.03, tint: 0, sh: [-0.03, 0.04, 0.07], hi: [0.07, 0.03, -0.04], fade: 0.02, bw: 0, sw: '#1F6F78' },
  };

  const BLENDS = [
    { id: 'normal', name: 'Normal' }, { id: 'add', name: 'Add' }, { id: 'screen', name: 'Screen' },
    { id: 'multiply', name: 'Multiply' }, { id: 'overlay', name: 'Overlay' }, { id: 'lighten', name: 'Lighten' }, { id: 'darken', name: 'Darken' },
  ];
  const BLEND_ID = { normal: 0, add: 1, screen: 2, multiply: 3, overlay: 4, lighten: 5, darken: 6 };

  const SFX = {
    sfx_whoosh_1: { name: 'Whoosh 1', kind: 'whoosh', v: 0 }, sfx_whoosh_2: { name: 'Whoosh 2', kind: 'whoosh', v: 1 },
    sfx_pop_1: { name: 'Pop 1', kind: 'pop', v: 0 }, sfx_pop_2: { name: 'Pop 2', kind: 'pop', v: 1 },
    sfx_click_1: { name: 'Click 1', kind: 'click', v: 0 }, sfx_click_2: { name: 'Click 2', kind: 'click', v: 1 },
    sfx_riser_1: { name: 'Riser 1', kind: 'riser', v: 0 }, sfx_riser_2: { name: 'Riser 2', kind: 'riser', v: 1 },
    sfx_boom_1: { name: 'Boom 1', kind: 'boom', v: 0 }, sfx_boom_2: { name: 'Boom 2', kind: 'boom', v: 1 },
    sfx_ding_1: { name: 'Ding 1', kind: 'ding', v: 0 }, sfx_ding_2: { name: 'Ding 2', kind: 'ding', v: 1 },
  };

  const CAPTION_STYLES = {
    cap_bold_pop: { name: 'Bold Pop', text: { font: 'poppins', weight: 700, color: '#FFFFFF', stroke: { w: 8, color: '#000000' }, box: { on: false } }, anim: { in: { id: 'ta_pop', dur: 0.25 } } },
    cap_word_highlight: { name: 'Word Highlight', text: { font: 'poppins', weight: 700, color: '#FFFFFF', stroke: { w: 6, color: '#000000' }, box: { on: false }, hl: '#2563EB' }, anim: { loop: { id: 'ta_word_highlight' } } },
    cap_boxed: { name: 'Boxed', text: { font: 'poppins', weight: 600, color: '#FFFFFF', stroke: { w: 0, color: '#000000' }, box: { on: true, color: '#05070C', op: 0.82, pad: 18, r: 14 } }, anim: { in: { id: 'ta_fade_words', dur: 0.2 } } },
    cap_minimal: { name: 'Minimal', text: { font: 'poppins', weight: 500, color: '#FFFFFF', stroke: { w: 0, color: '#000000' }, box: { on: false } }, anim: { in: { id: 'ta_fade_words', dur: 0.15 } }, shadow: true },
    cap_karaoke: { name: 'Karaoke', text: { font: 'poppins', weight: 700, color: '#FFFFFF', stroke: { w: 6, color: '#000000' }, box: { on: false }, hl: '#FBBF24', karaoke: true }, anim: { loop: { id: 'ta_word_highlight' } } },
    cap_outline: { name: 'Outline', text: { font: 'anton', weight: 400, color: '#FBBF24', stroke: { w: 10, color: '#05070C' }, box: { on: false } }, anim: { in: { id: 'ta_slide_up', dur: 0.2 } } },
    cap_recap_yellow: { name: 'Recap Yellow', text: { font: 'poppins', weight: 800, color: '#FFD400', stroke: { w: 9, color: '#05070C' }, box: { on: false } }, anim: { in: { id: 'ta_pop', dur: 0.2 } } },
    cap_recap_box: { name: 'Recap Box', text: { font: 'poppins', weight: 700, color: '#FFFFFF', stroke: { w: 0, color: '#000000' }, box: { on: true, color: '#0B1220', op: 0.88, pad: 16, r: 12 } }, anim: { in: { id: 'ta_fade_words', dur: 0.18 } } },
    cap_chapter: { name: 'Chapter', text: { font: 'anton', weight: 400, color: '#FFFFFF', stroke: { w: 8, color: '#05070C' }, box: { on: false } }, anim: { in: { id: 'ta_slide_up', dur: 0.25 } } },
  };

  /* Fonts: family = CSS name used in canvas. Bundled fonts are embedded; others download from jsDelivr (@fontsource) and are cached for offline use. */
  const FONTS = {
    poppins: { name: 'Poppins', family: 'Poppins', group: 'bundled', weights: [400, 500, 600, 700], deva: true },
    mukta: { name: 'Mukta', family: 'Mukta', group: 'bundled', weights: [700], deva: true },
    anton: { name: 'Anton', family: 'Anton', group: 'bundled', weights: [400], deva: false },
    'bebas-neue': { name: 'Bebas Neue', family: 'Bebas Neue', group: 'display', weights: [400], subsets: ['latin'] },
    montserrat: { name: 'Montserrat', family: 'Montserrat', group: 'clean', weights: [400, 700], subsets: ['latin'] },
    oswald: { name: 'Oswald', family: 'Oswald', group: 'display', weights: [400, 700], subsets: ['latin'] },
    teko: { name: 'Teko', family: 'Teko', group: 'hindi', weights: [400, 700], subsets: ['latin', 'devanagari'], deva: true },
    'baloo-2': { name: 'Baloo 2', family: 'Baloo 2', group: 'hindi', weights: [400, 700], subsets: ['latin', 'devanagari'], deva: true },
    hind: { name: 'Hind', family: 'Hind', group: 'hindi', weights: [400, 700], subsets: ['latin', 'devanagari'], deva: true },
    'rozha-one': { name: 'Rozha One', family: 'Rozha One', group: 'hindi', weights: [400], subsets: ['latin', 'devanagari'], deva: true },
    'yatra-one': { name: 'Yatra One', family: 'Yatra One', group: 'hindi', weights: [400], subsets: ['latin', 'devanagari'], deva: true },
    kalam: { name: 'Kalam', family: 'Kalam', group: 'hindi', weights: [400, 700], subsets: ['latin', 'devanagari'], deva: true },
    rajdhani: { name: 'Rajdhani', family: 'Rajdhani', group: 'hindi', weights: [400, 700], subsets: ['latin', 'devanagari'], deva: true },
    'archivo-black': { name: 'Archivo Black', family: 'Archivo Black', group: 'display', weights: [400], subsets: ['latin'] },
    bangers: { name: 'Bangers', family: 'Bangers', group: 'display', weights: [400], subsets: ['latin'] },
    lobster: { name: 'Lobster', family: 'Lobster', group: 'display', weights: [400], subsets: ['latin'] },
    pacifico: { name: 'Pacifico', family: 'Pacifico', group: 'display', weights: [400], subsets: ['latin'] },
  };
  const FONT_GROUPS = [{ id: 'bundled', name: 'Bundled' }, { id: 'hindi', name: 'Hindi' }, { id: 'display', name: 'Display' }, { id: 'clean', name: 'Clean' }];

  const EASINGS = [
    { id: 'linear', name: 'Linear' }, { id: 'in', name: 'Ease In' }, { id: 'out', name: 'Ease Out' },
    { id: 'inout', name: 'Ease In-Out' }, { id: 'back', name: 'Overshoot' }, { id: 'bounce', name: 'Bounce' }, { id: 'custom', name: 'Custom' },
  ];

  const SPEED_PRESETS = {
    montage: { name: 'Montage', pts: [[0, 2], [0.25, 0.6], [0.5, 2], [0.75, 0.6], [1, 2]] },
    hero: { name: 'Hero', pts: [[0, 1], [0.35, 1], [0.5, 0.25], [0.65, 1], [1, 1]] },
    bullet: { name: 'Bullet', pts: [[0, 3], [0.4, 0.2], [0.6, 0.2], [1, 3]] },
    jumpcut: { name: 'Jump Cut', pts: [[0, 1], [0.4, 1], [0.5, 5], [0.6, 1], [1, 1]] },
    flashin: { name: 'Flash In', pts: [[0, 5], [0.3, 1], [1, 1]] },
    flashout: { name: 'Flash Out', pts: [[0, 1], [0.7, 1], [1, 5]] },
  };

  const SAFE_ZONES = {
    reels: { top: 0.10, bottom: 0.22, left: 0.04, right: 0.14 },
    shorts: { top: 0.08, bottom: 0.20, left: 0.04, right: 0.16 },
  };

  const RATIOS = { '9:16': [9, 16], '16:9': [16, 9], '1:1': [1, 1], '4:5': [4, 5], '4:3': [4, 3] };
  const RESOLUTIONS = [480, 720, 1080, 1440, 2160];
  const FPS = [24, 25, 30, 50, 60];
  /* export bitrates in Mbps for 30 fps: Small / Standard / High (blueprint F22) */
  const BITRATES = { 480: [2, 3, 5], 720: [4, 6, 10], 1080: [8, 12, 20], 1440: [16, 24, 35], 2160: [25, 40, 60] };
  const BG_SWATCHES = ['#000000', '#05070C', '#FFFFFF', '#2563EB', '#FBBF24', '#34D399', '#2563EB', '#7C3AED', '#D4D4D8'];
  const COLOR_SWATCHES = ['#FFFFFF', '#000000', '#2563EB', '#22D3EE', '#FBBF24', '#34D399', '#38BDF8', '#2563EB', '#A855F7', '#F472B6', '#F97316', '#B7C4D9'];

  return { EFFECTS, FX_CATS, INSHOT_FX, QUICK_FX, RECAP_FX, TEXT_ANIMS, TRANSITIONS, FILTERS, BLENDS, BLEND_ID, SFX, CAPTION_STYLES, FONTS, FONT_GROUPS, EASINGS, SPEED_PRESETS, SAFE_ZONES, RATIOS, RESOLUTIONS, FPS, BITRATES, BG_SWATCHES, COLOR_SWATCHES };
})();

/* ---- 05_model.js ---- */
/* =====================================================================
   MODEL — project & layer data, time mapping, keyframes (blueprint 7.2)
   Times are seconds (floats, snapped to frames). Positions in project px.
   ===================================================================== */
const M = (() => {
  const TYPE_NAMES = { video: 'Video', image: 'Photo', text: 'Text', shape: 'Shape', solid: 'Solid', audio: 'Audio', caption: 'Caption', placeholder: 'Slot' };
  const TR_KEYS = ['x', 'y', 'sx', 'sy', 'rot', 'skx', 'sky', 'op'];
  const EPS = 1e-4;

  function dims(ratio, res) {
    let rw, rh;
    if (typeof ratio === 'object' && ratio) { rw = ratio.w; rh = ratio.h; }
    else { const r = Cat.RATIOS[ratio] || Cat.RATIOS['9:16']; rw = r[0]; rh = r[1]; }
    const short = Math.min(rw, rh);
    let w = Math.round(res * rw / short), h = Math.round(res * rh / short);
    w += w % 2; h += h % 2;
    return { w, h };
  }
  function ratioOf(p) {
    for (const k in Cat.RATIOS) { const [a, b] = Cat.RATIOS[k]; if (Math.abs(p.width / p.height - a / b) < 0.01) return k; }
    return 'custom';
  }
  function shortSide(p) { return Math.min(p.width, p.height); }

  function newProject(o = {}) {
    const d = Settings.get('defaultProject');
    let w, h;
    if (o.width && o.height) { w = o.width; h = o.height; }
    else ({ w, h } = dims(o.ratio || d.ratio, o.res || d.res));
    const now = Date.now();
    return {
      id: U.uid('p'), schemaVersion: 1, name: o.name || 'Project 1',
      width: w, height: h, fps: o.fps || d.fps, bgColor: o.bg || d.bg,
      mode: o.mode || Settings.get('defaultMode') || 'simple',
      safeZone: Settings.get('safeZoneDefault') || 'none',
      main: [], layers: [], markers: [],
      createdAt: now, updatedAt: now,
    };
  }

  function baseLayer(p, type) {
    return {
      id: U.uid('l'), type, name: TYPE_NAMES[type] || 'Layer',
      start: 0, dur: Settings.get('defaultLayerDur') || 3,
      srcIn: 0, srcDur: 0, speed: 1, curve: null,
      hidden: false, locked: false, muted: false,
      tr: { x: p.width / 2, y: p.height / 2, sx: 1, sy: 1, rot: 0, skx: 0, sky: 0, ax: 0.5, ay: 0.5, op: 1 },
      link: true, kf: {}, fx: [], blend: 'normal',
      border: { w: 0, color: '#FFFFFF' },
      shadow: { on: false, color: '#000000', op: 0.6, blur: 14, dist: 10, angle: 135 },
      color: { bri: 0, con: 0, sat: 0, exp: 0, temp: 0, tint: 0, vib: 0, sharp: 0, filter: null, fi: 1 },
      tin: null, tout: null,
      /* v3: layer animations, masks, background replacement & grouping */
      anim: { in: null, out: null, loop: null, combo: null },
      mask: { on: false, shape: 'rect', x: 0.5, y: 0.5, w: 0.7, h: 0.7, rot: 0, feather: 0.08, invert: false, round: 0.2, expand: 0, blur: 0, kf: {} },
      changeBg: null, cutout: false, linkGroup: null, group: null, textBehind: false,
    };
  }

  function newLayer(p, type, o = {}) {
    const l = baseLayer(p, type);
    switch (type) {
      case 'video': case 'image':
        Object.assign(l, { media: o.media, fit: o.fit || 'fill', crop: { l: 0, t: 0, r: 0, b: 0 }, vol: 1, keepPitch: true, fadeIn: 0, fadeOut: 0, tnext: null });
        if (type === 'video') { l.srcDur = o.srcDur || 3; l.dur = l.srcDur; }
        break;
      case 'text': case 'caption':
        l.text = Object.assign({
          str: 'Your text', font: 'poppins', weight: 700, size: Math.round(shortSide(p) * 0.075), color: '#FFFFFF',
          stroke: { w: 0, color: '#000000' }, box: { on: false, color: '#2563EB', op: 1, pad: 16, r: 12 },
          align: 'center', ls: 0, lh: 1.15, maxW: 0.86, anim: { in: null, out: null, loop: null }, hl: '#2563EB', karaoke: false,
        }, o.text || {});
        if (type === 'caption') { l.cap = { group: o.group || 'g1', style: o.style || 'cap_bold_pop', words: o.words || [] }; l.name = 'Caption'; }
        break;
      case 'shape':
        l.shape = Object.assign({ kind: 'rect', w: Math.round(shortSide(p) * 0.4), h: Math.round(shortSide(p) * 0.4), fill: '#2563EB', stroke: { w: 0, color: '#FFFFFF' }, r: 24 }, o.shape || {});
        break;
      case 'solid':
        l.solid = { color: o.color || '#2563EB' };
        break;
      case 'audio':
        Object.assign(l, { media: o.media, vol: 1, keepPitch: true, fadeIn: 0, fadeOut: 0, beats: [] });
        l.srcDur = o.srcDur || 3; l.dur = l.srcDur;
        break;
      case 'placeholder':
        l.ph = Object.assign({ slot: U.uid('s'), kind: 'video', label: 'Clip', hint: '' }, o.ph || {});
        l.fit = 'fill'; l.crop = { l: 0, t: 0, r: 0, b: 0 }; l.vol = 1; l.keepPitch = true; l.fadeIn = 0; l.fadeOut = 0; l.tnext = null;
        break;
    }
    if (o.name) l.name = o.name;
    if (o.start !== undefined) l.start = o.start;
    if (o.dur !== undefined) l.dur = o.dur;
    return l;
  }

  /* ---------- lookup ---------- */
  const all = (p) => p.main.concat(p.layers);
  function find(p, id) {
    let i = p.main.findIndex(l => l.id === id);
    if (i >= 0) return { l: p.main[i], arr: p.main, i, main: true };
    i = p.layers.findIndex(l => l.id === id);
    if (i >= 0) return { l: p.layers[i], arr: p.layers, i, main: false };
    return null;
  }
  const isVisual = (l) => l.type !== 'audio';
  const isMedia = (l) => l.type === 'video' || l.type === 'audio';
  const end = (l) => l.start + l.dur;

  /* ---------- main track (magnetic) ---------- */
  function layoutMain(p) {
    let t = 0;
    for (let i = 0; i < p.main.length; i++) {
      const c = p.main[i], next = p.main[i + 1];
      c.start = t;
      let ov = 0;
      if (next && c.tnext && c.tnext.id) ov = Math.min(c.tnext.dur, c.dur / 2, next.dur / 2);
      c._ov = ov;
      t = c.start + c.dur - ov;
    }
    return t;
  }
  function duration(p) {
    let d = layoutMain(p);
    for (const l of p.layers) d = Math.max(d, end(l));
    return d;
  }
  function frame(p, t) { return Math.round(t * p.fps) / p.fps; }

  /* ---------- speed & curves ---------- */
  function curveAvg(pts) { let a = 0; for (let i = 1; i < pts.length; i++) a += (pts[i][0] - pts[i - 1][0]) * (pts[i][1] + pts[i - 1][1]) / 2; return a || 1; }
  function curveInt(pts, x) {
    let a = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      if (x <= x0) break;
      const xe = Math.min(x, x1);
      const ye = y0 + (y1 - y0) * ((xe - x0) / ((x1 - x0) || 1));
      a += (xe - x0) * (y0 + ye) / 2;
      if (x <= x1) break;
    }
    return a;
  }
  function curveAt(pts, x) {
    for (let i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * ((x - x0) / ((x1 - x0) || 1)); }
    }
    return pts[pts.length - 1][1];
  }
  /** layer-local time → source time (seconds) */
  function srcAt(l, tl) {
    if (!l.curve) return l.srcIn + tl * (l.speed || 1);
    const x = U.clamp(tl / (l.dur || 1), 0, 1);
    return l.srcIn + l.srcDur * curveInt(l.curve.pts, x) / curveAvg(l.curve.pts);
  }
  /** instantaneous speed (source sec per timeline sec) */
  function speedAt(l, tl) {
    if (!l.curve) return l.speed || 1;
    return curveAt(l.curve.pts, U.clamp(tl / (l.dur || 1), 0, 1));
  }
  /** source time → layer-local time (inverse of srcAt) */
  function localOfSrc(l, s) {
    if (!l.curve) return (s - l.srcIn) / (l.speed || 1);
    let lo = 0, hi = l.dur;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (srcAt(l, m) < s) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  function syncDur(l) {
    if (l.type !== 'video' && l.type !== 'audio') return;
    l.dur = l.curve ? l.srcDur / curveAvg(l.curve.pts) : l.srcDur / (l.speed || 1);
    l.dur = Math.max(0.05, l.dur);
  }
  function subCurve(pts, a, b) {
    const out = [[0, curveAt(pts, a)]];
    for (const [x, y] of pts) if (x > a && x < b) out.push([(x - a) / (b - a), y]);
    out.push([1, curveAt(pts, b)]);
    return out;
  }

  /* ---------- keyframes ---------- */
  function kfVal(arr, t) {
    if (t <= arr[0].t) return arr[0].v;
    const last = arr[arr.length - 1];
    if (t >= last.t) return last.v;
    let lo = 0, hi = arr.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (arr[m].t <= t) lo = m; else hi = m; }
    const a = arr[lo], b = arr[hi];
    return a.v + (b.v - a.v) * U.ease(a.e, (t - a.t) / ((b.t - a.t) || 1));
  }
  function prop(l, key, tl) {
    const arr = l.kf && l.kf[key];
    return arr && arr.length ? kfVal(arr, tl) : l.tr[key];
  }
  const hasKf = (l, key) => !!(l.kf && l.kf[key] && l.kf[key].length);
  function kfIndexAt(arr, tl, tol) { return arr ? arr.findIndex(k => Math.abs(k.t - tl) <= tol) : -1; }
  function upsertKf(arr, tl, v, tol, ease) {
    const i = kfIndexAt(arr, tl, tol);
    if (i >= 0) { arr[i].v = v; return; }
    arr.push({ t: tl, v, e: ease || { type: 'linear' } });
    arr.sort((a, b) => a.t - b.t);
  }
  /** set a transform property: keyframe if animated, else static */
  function setProp(l, key, v, tl, tol = 0.02) {
    if (hasKf(l, key)) upsertKf(l.kf[key], tl, v, tol);
    else l.tr[key] = v;
  }
  /** ◆ toggle for a group of keys at tl */
  function toggleKf(l, keys, tl, tol = 0.02) {
    l.kf = l.kf || {};
    const allHave = keys.every(k => kfIndexAt(l.kf[k], tl, tol) >= 0);
    if (allHave) {
      keys.forEach(k => { const i = kfIndexAt(l.kf[k], tl, tol); l.kf[k].splice(i, 1); if (!l.kf[k].length) { l.tr[k] = prop(l, k, tl); delete l.kf[k]; } });
      return false;
    }
    keys.forEach(k => {
      const v = prop(l, k, tl);
      l.kf[k] = l.kf[k] || [];
      if (kfIndexAt(l.kf[k], tl, tol) < 0) upsertKf(l.kf[k], tl, v, tol);
    });
    return true;
  }
  const kfStateAt = (l, keys, tl, tol = 0.02) => {
    const anyKf = keys.some(k => hasKf(l, k));
    const on = anyKf && keys.every(k => !hasKf(l, k) || kfIndexAt(l.kf[k], tl, tol) >= 0) && keys.some(k => kfIndexAt(l.kf && l.kf[k], tl, tol) >= 0);
    return on ? 'on' : anyKf ? 'has' : 'none';
  };
  function allKfTimes(l) {
    const s = new Set();
    for (const k in (l.kf || {})) l.kf[k].forEach(x => s.add(U.round(x.t, 3)));
    for (const f of (l.fx || [])) for (const k in (f.kf || {})) f.kf[k].forEach(x => s.add(U.round(x.t, 3)));
    return Array.from(s).sort((a, b) => a - b);
  }
  /** effect param with keyframes */
  function fxParam(f, key, tl) {
    const arr = f.kf && f.kf[key];
    if (arr && arr.length) return kfVal(arr, tl);
    const v = f.p[key];
    return v === undefined ? Cat.EFFECTS[f.id].params[key].def : v;
  }
  function newFx(id) {
    const def = Cat.EFFECTS[id];
    const p = {};
    for (const k in def.params) p[k] = def.params[k].def;
    return { iid: U.uid('f'), id, p, kf: {} };
  }

  /* ---------- beats (project time) ---------- */
  function beats(p) {
    const out = [];
    for (const l of p.layers) {
      if (l.type !== 'audio' || !l.beats || !l.beats.length || l.hidden) continue;
      for (const b of l.beats) {
        if (b < l.srcIn - EPS || b > l.srcIn + l.srcDur + EPS) continue;
        out.push(l.start + localOfSrc(l, b));
      }
    }
    out.sort((a, b) => a - b);
    return out.filter((v, i) => i === 0 || v - out[i - 1] > 0.03);
  }

  /* ---------- editing operations ---------- */
  function cloneLayer(l, keepId) {
    const c = U.clone(l);
    if (!keepId) c.id = U.uid('l');
    (c.fx || []).forEach(f => { f.iid = U.uid('f'); });
    delete c._ov;
    return c;
  }
  function splitKf(kf, at, keepLeft) {
    const out = {};
    for (const key in kf || {}) {
      const arr = kf[key];
      if (!arr.length) continue;
      const v = kfVal(arr, at);
      let part = keepLeft ? arr.filter(k => k.t < at - EPS) : arr.filter(k => k.t > at + EPS).map(k => Object.assign({}, k, { t: k.t - at }));
      if (keepLeft) part.push({ t: at, v, e: { type: 'linear' } });
      else part.unshift({ t: 0, v, e: (arr.find(k => k.t <= at) || arr[0]).e || { type: 'linear' } });
      out[key] = part;
    }
    return out;
  }
  /** Split layer at project time t → [left, right] (mutates project) */
  function split(p, id, t) {
    const f = find(p, id);
    if (!f) return null;
    const l = f.l;
    const at = t - l.start;
    if (at <= 0.05 || at >= l.dur - 0.05) return null;
    const right = cloneLayer(l);
    const left = l;
    if (l.type === 'video' || l.type === 'audio') {
      const sAt = srcAt(l, at);
      if (l.curve) {
        const x = at / l.dur;
        right.curve = { preset: null, pts: subCurve(l.curve.pts, x, 1) };
        left.curve = { preset: null, pts: subCurve(l.curve.pts, 0, x) };
      }
      right.srcIn = sAt; right.srcDur = l.srcIn + l.srcDur - sAt;
      left.srcDur = sAt - l.srcIn;
    }
    right.start = l.start + at; right.dur = l.dur - at;
    left.dur = at;
    right.kf = splitKf(l.kf, at, false); left.kf = splitKf(l.kf, at, true);
    (right.fx || []).forEach((fx, i) => { fx.kf = splitKf(l.fx[i].kf, at, false); });
    (left.fx || []).forEach(fx => { fx.kf = splitKf(fx.kf, at, true); });
    if (l.text && l.text.anim) { right.text.anim.in = null; left.text.anim.out = null; }
    if (l.cap) {
      left.cap.words = (l.cap.words || []).filter(w => w.s < at);
      right.cap.words = (l.cap.words || []).filter(w => w.s >= at).map(w => ({ w: w.w, s: w.s - at, e: w.e - at }));
    }
    if (f.main) { right.tnext = l.tnext; left.tnext = null; }
    left.tout = null; right.tin = null;
    f.arr.splice(f.i + 1, 0, right);
    return [left, right];
  }
  /** Trim from left/right by moving edge to project time t */
  function trimTo(p, l, side, t, mediaDur) {
    const minDur = Math.max(1 / p.fps, 0.1);
    const isMain = p.main.includes(l);
    if (side === 'l') {
      let delta = t - l.start;                     // >0 shrinks
      delta = Math.min(delta, l.dur - minDur);
      if (l.type === 'video' || l.type === 'audio') {
        const sNew = srcAt(l, delta);
        if (sNew < 0) delta = localOfSrc(l, 0);
        const s2 = Math.max(0, srcAt(l, delta));
        l.srcDur = l.srcIn + l.srcDur - s2; l.srcIn = s2;
        if (l.curve) { const x = U.clamp(delta / l.dur, 0, 0.95); if (delta > 0) l.curve.pts = subCurve(l.curve.pts, x, 1); }
        const oldEnd = end(l);
        syncDur(l);
        if (!isMain) l.start = oldEnd - l.dur;
      } else {
        if (!isMain) { l.start = Math.max(0, l.start + delta); l.dur = Math.max(minDur, l.dur - delta); }
        else l.dur = Math.max(minDur, l.dur - delta);
      }
      shiftKf(l, -delta);
    } else {
      let nd = Math.max(minDur, t - l.start);
      if (l.type === 'video' || l.type === 'audio') {
        const max = (mediaDur || Infinity) - l.srcIn;
        if (!l.curve) l.srcDur = Math.min(max, nd * (l.speed || 1));
        else { const ratio = nd / l.dur; l.srcDur = Math.min(max, l.srcDur * ratio); }
        syncDur(l);
      } else l.dur = nd;
    }
    l.start = Math.max(0, l.start);
  }
  function shiftKf(l, d) {
    if (!d) return;
    const sh = (kf) => { for (const k in kf || {}) { kf[k].forEach(x => { x.t += d; }); kf[k] = kf[k].filter(x => x.t >= -EPS); if (!kf[k].length) delete kf[k]; } };
    sh(l.kf); (l.fx || []).forEach(f => sh(f.kf));
    if (l.cap) l.cap.words = (l.cap.words || []).map(w => ({ w: w.w, s: w.s + d, e: w.e + d })).filter(w => w.e > 0);
  }

  /* ---------- snapping ---------- */
  function snapPoints(p, excludeId, playhead) {
    const pts = [0, playhead];
    for (const l of all(p)) { if (l.id === excludeId) continue; pts.push(l.start, end(l)); }
    p.markers.forEach(m => pts.push(m.t));
    beats(p).forEach(b => pts.push(b));
    return pts;
  }
  function snap(t, pts, thr) {
    let best = t, bd = thr;
    for (const s of pts) { const d = Math.abs(s - t); if (d < bd) { bd = d; best = s; } }
    return { t: best, snapped: best !== t };
  }

  /* ---------- pro detection ---------- */
  function usesPro(p) {
    for (const l of all(p)) {
      if (l.kf && Object.keys(l.kf).length) return true;
      if (l.blend && l.blend !== 'normal') return true;
      if (l.curve) return true;
      if (l.type === 'shape' || l.type === 'solid') return true;
      if (!p.main.includes(l) && (l.type === 'video' || l.type === 'image')) return true;
      if ((l.fx || []).some(f => !Cat.QUICK_FX.includes(f.id) || (f.kf && Object.keys(f.kf).length))) return true;
      if ((l.border && l.border.w > 0) || (l.shadow && l.shadow.on)) return true;
      if (l.tin || l.tout) return true;
      if (l.tr.skx || l.tr.sky) return true;
    }
    return false;
  }

  /* ---------- validation (imports / older data) ---------- */
  function mergeDefaults(target, def) {
    for (const k in def) {
      if (target[k] === undefined || target[k] === null) { if (def[k] !== null) target[k] = U.clone(def[k]); }
      else if (def[k] && typeof def[k] === 'object' && !Array.isArray(def[k]) && typeof target[k] === 'object') mergeDefaults(target[k], def[k]);
    }
    return target;
  }
  function normalizeLayer(p, l) {
    if (!l || typeof l !== 'object' || !TYPE_NAMES[l.type]) return null;
    const d = newLayer(p, l.type, {});
    delete d.id;
    mergeDefaults(l, d);
    l.id = l.id || U.uid('l');
    l.start = Math.max(0, +l.start || 0); l.dur = Math.max(0.05, +l.dur || 1);
    l.srcIn = Math.max(0, +l.srcIn || 0); l.srcDur = Math.max(0, +l.srcDur || 0);
    l.fx = (Array.isArray(l.fx) ? l.fx : []).filter(f => f && Cat.EFFECTS[f.id]).map(f => {
      const n = newFx(f.id); n.iid = f.iid || n.iid; Object.assign(n.p, f.p || {}); n.kf = f.kf || {}; return n;
    });
    if (l.curve && (!Array.isArray(l.curve.pts) || l.curve.pts.length < 2)) l.curve = null;
    for (const k in l.kf) if (!Array.isArray(l.kf[k])) delete l.kf[k];
    if (!l.mask || typeof l.mask !== 'object') l.mask = { on: false, shape: 'rect', x: 0.5, y: 0.5, w: 0.7, h: 0.7, rot: 0, feather: 0.08, invert: false, round: 0.2, expand: 0, blur: 0, kf: {} };
    if (!l.mask.kf || typeof l.mask.kf !== 'object') l.mask.kf = {};
    if (!l.anim || typeof l.anim !== 'object') l.anim = { in: null, out: null, loop: null, combo: null };
    return l;
  }
  function normalize(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('Invalid project');
    const p = Object.assign(newProject({ width: raw.width || 1080, height: raw.height || 1920 }), raw);
    p.width = U.clamp(Math.round(+p.width || 1080), 64, 4096); p.height = U.clamp(Math.round(+p.height || 1920), 64, 4096);
    p.width += p.width % 2; p.height += p.height % 2;
    p.fps = Cat.FPS.includes(+p.fps) ? +p.fps : 30;
    p.main = (Array.isArray(p.main) ? p.main : []).map(l => normalizeLayer(p, l)).filter(Boolean);
    p.layers = (Array.isArray(p.layers) ? p.layers : []).map(l => normalizeLayer(p, l)).filter(Boolean);
    p.markers = Array.isArray(p.markers) ? p.markers.filter(m => m && isFinite(m.t)) : [];
    p.mode = ['simple','pro','motion'].includes(p.mode) ? p.mode : 'simple';
    if (IS_LITE) p.mode = 'simple';
    if (!U.isHex(p.bgColor)) p.bgColor = '#000000';
    layoutMain(p);
    return p;
  }

  /* ---------- content size (project px) for layout & hit testing ---------- */
  function mediaBox(p, l, mw, mh) {
    const c = l.crop || { l: 0, t: 0, r: 0, b: 0 };
    const cw = Math.max(1, mw * (1 - c.l - c.r)), ch = Math.max(1, mh * (1 - c.t - c.b));
    const fit = l.fit || 'fill';
    if (fit === 'stretch') return { w: p.width, h: p.height };
    const s = fit === 'fill' ? Math.max(p.width / cw, p.height / ch) : Math.min(p.width / cw, p.height / ch);
    return { w: cw * s, h: ch * s };
  }

  return {
    TYPE_NAMES, TR_KEYS, dims, ratioOf, shortSide, newProject, newLayer, all, find, isVisual, isMedia, end,
    layoutMain, duration, frame, curveAvg, curveInt, curveAt, srcAt, speedAt, localOfSrc, syncDur, subCurve,
    kfVal, prop, hasKf, kfIndexAt, upsertKf, setProp, toggleKf, kfStateAt, allKfTimes, fxParam, newFx, beats,
    cloneLayer, split, trimTo, shiftKf, snapPoints, snap, usesPro, normalize, normalizeLayer, mediaBox,
  };
})();

/* =====================================================================
   HISTORY — undo/redo snapshots (100 steps)
   ===================================================================== */
const Hist = (() => {
  let undo = [], redo = [], pending = null;
  const ev = U.emitter();
  const snap = (p) => JSON.stringify(p);
  return {
    reset() { undo = []; redo = []; pending = null; ev.emit('change'); },
    begin(p) { if (pending === null) pending = snap(p); },
    commit(p) {
      if (pending === null) return false;
      const now = snap(p);
      const changed = now !== pending;
      if (changed) { undo.push(pending); if (undo.length > CONFIG.LIMITS.undoSteps) undo.shift(); redo = []; }
      pending = null;
      ev.emit('change');
      return changed;
    },
    cancel() { pending = null; },
    undo(p) { if (!undo.length) return null; redo.push(snap(p)); const r = JSON.parse(undo.pop()); ev.emit('change'); return r; },
    redo(p) { if (!redo.length) return null; undo.push(snap(p)); const r = JSON.parse(redo.pop()); ev.emit('change'); return r; },
    canUndo: () => undo.length > 0,
    canRedo: () => redo.length > 0,
    on: ev.on,
  };
})();

/* ---- 10_ui.js ---- */
/* =====================================================================
   UI KIT — toasts, dialogs, sheets, menus, sliders, switches, pickers
   ===================================================================== */
const UI = (() => {
  const { h } = U;
  let toastBox = null;

  function toast(msg, opts = {}) {
    if (!toastBox) { toastBox = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(toastBox); }
    const type = opts.type || 'info';
    const iconName = type === 'ok' ? 'ok' : type === 'err' ? 'alert' : type === 'warn' ? 'alert' : 'info';
    const el = h('div', { class: 'toast' },
      h('span', { class: 't-' + type }, ic(iconName, 'sm')),
      h('span', { class: 'grow' }, msg),
      opts.action ? h('button', { onclick: () => { close(); opts.action.fn(); } }, opts.action.label) : null);
    toastBox.appendChild(el);
    while (toastBox.children.length > 3) toastBox.firstChild.remove();
    let closed = false;
    function close() { if (closed) return; closed = true; el.classList.add('out'); setTimeout(() => el.remove(), 220); }
    setTimeout(close, opts.ms || (opts.action ? 5000 : 2600));
    return close;
  }

  /* ---- dialog ---- */
  function dialog(o) {
    return new Promise((resolve) => {
      const scrim = h('div', { class: 'scrim' });
      const wrap = h('div', { class: 'dialog-wrap', role: 'dialog', 'aria-modal': 'true' });
      let done = false;
      const finish = (val, fromBack) => {
        if (done) return; done = true;
        scrim.classList.add('closing'); wrap.style.opacity = '0'; wrap.style.transition = 'opacity 150ms';
        setTimeout(() => { scrim.remove(); wrap.remove(); }, 200);
        if (!fromBack) Nav.closeOverlay(tok);
        resolve(val);
      };
      const box = h('div', { class: 'dialog' },
        o.icon ? h('div', { class: 'd-ic ' + (o.iconType || '') }, ic(o.icon)) : null,
        h('h3', { text: o.title || '' }),
        o.text ? h('p', { text: o.text }) : null,
        o.body || null,
        h('div', { class: 'd-actions' }, (o.actions || [{ label: 'OK', kind: 'primary', value: true }]).map(a =>
          h('button', { class: 'btn ' + (a.kind || 'secondary'), onclick: async () => { if (a.validate && !(await a.validate())) return; finish(a.value); } }, a.label))));
      wrap.appendChild(box);
      wrap.addEventListener('click', (e) => { if (e.target === wrap && o.dismissible !== false) finish(o.cancelValue, false); });
      document.body.append(scrim, wrap);
      const tok = Nav.pushOverlay(() => finish(o.cancelValue, true));
      const first = box.querySelector('input,textarea') || box.querySelector('.btn.primary') || box.querySelector('.btn');
      if (first) setTimeout(() => first.focus(), 60);
    });
  }
  const confirm = (title, text, okLabel = 'OK', danger = false, icon) => dialog({
    title, text, icon: icon || (danger ? 'trash' : 'info'), iconType: danger ? 'err' : '',
    actions: [{ label: 'Cancel', kind: 'secondary', value: false }, { label: okLabel, kind: danger ? 'danger' : 'primary', value: true }], cancelValue: false,
  });
  const alert = (title, text, icon = 'info', iconType = '') => dialog({ title, text, icon, iconType, actions: [{ label: 'OK', kind: 'primary', value: true }], cancelValue: true });
  function prompt(title, value = '', o = {}) {
    const inp = h(o.multiline ? 'textarea' : 'input', { class: 'input', value, placeholder: o.placeholder || '', maxlength: o.maxLength || 80, rows: o.multiline ? 4 : undefined, 'aria-label': title });
    if (o.multiline) inp.value = value;
    const err = h('div', { class: 'err-text hidden' });
    const body = h('div', { class: 'col', style: 'margin-bottom:12px' }, inp, err);
    inp.addEventListener('input', () => { err.classList.add('hidden'); inp.classList.remove('err'); });
    return dialog({
      title, text: o.text, body,
      actions: [{ label: 'Cancel', kind: 'secondary', value: null }, {
        label: o.okLabel || 'Save', kind: 'primary', value: 'ok',
        validate: () => {
          const v = inp.value.trim();
          const msg = !v && !o.allowEmpty ? (o.emptyMsg || 'Please enter something — this can\'t be empty.') : (o.validate ? o.validate(v) : null);
          if (msg) { err.textContent = msg; err.classList.remove('hidden'); inp.classList.add('err'); inp.focus(); return false; }
          return true;
        },
      }], cancelValue: null,
    }).then(r => r === 'ok' ? inp.value.trim() : null);
  }

  /* ---- bottom sheet ---- */
  function sheet(o) {
    const scrim = h('div', { class: 'scrim' });
    const body = h('div', { class: 'sh-b' });
    const el = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || 'Sheet' },
      h('div', { class: 'handle' }),
      (o.title || o.headerExtra) ? h('div', { class: 'sh-h' }, h('h3', { text: o.title || '' }), o.headerExtra || null,
        h('button', { class: 'ibtn sm', 'aria-label': 'Close', onclick: () => close() }, ic('x', 'sm'))) : null,
      body, o.footer ? h('div', { class: 'sh-f' }, o.footer) : null);
    if (o.body) U.append(body, [typeof o.body === 'function' ? o.body(api) : o.body]);
    scrim.addEventListener('click', () => { if (o.dismissible !== false) close(); });
    document.body.append(scrim, el);
    let closed = false;
    const tok = Nav.pushOverlay(() => close(true));
    function close(fromBack) {
      if (closed) return; closed = true;
      el.classList.add('closing'); scrim.classList.add('closing');
      setTimeout(() => { el.remove(); scrim.remove(); }, 220);
      if (!fromBack) Nav.closeOverlay(tok);
      if (o.onClose) o.onClose();
    }
    // swipe down to close
    let sy = null;
    el.querySelector('.handle').addEventListener('pointerdown', (e) => { sy = e.clientY; });
    window.addEventListener('pointerup', function up(e) { if (sy !== null && e.clientY - sy > 60) close(); sy = null; });
    const api = { el, body, close, isOpen: () => !closed };
    return api;
  }

  /* ---- popup menu ---- */
  function menu(anchor, items) {
    const scrim = h('div', { class: 'scrim', style: 'background:transparent' });
    const m = h('div', { class: 'menu', role: 'menu' }, items.filter(Boolean).map(it => h('button', {
      class: it.danger ? 'danger' : '', role: 'menuitem', disabled: it.disabled,
      onclick: () => { close(); setTimeout(() => it.fn && it.fn(), 10); },
    }, it.icon ? ic(it.icon, 'sm') : null, h('span', { text: it.label }))));
    document.body.append(scrim, m);
    const r = anchor.getBoundingClientRect();
    const mw = m.offsetWidth, mh = m.offsetHeight;
    let x = Math.min(window.innerWidth - mw - 8, Math.max(8, r.right - mw));
    let y = r.bottom + 4; if (y + mh > window.innerHeight - 8) y = Math.max(8, r.top - mh - 4);
    m.style.left = x + 'px'; m.style.top = y + 'px';
    let closed = false;
    const tok = Nav.pushOverlay(() => close(true));
    function close(fromBack) { if (closed) return; closed = true; m.remove(); scrim.remove(); if (!fromBack) Nav.closeOverlay(tok); }
    scrim.addEventListener('click', () => close());
    return close;
  }

  /* ---- controls ---- */
  function seg(options, value, onChange, cls = '') {
    const el = h('div', { class: 'seg ' + cls, role: 'tablist' });
    const render = (v) => {
      el.innerHTML = '';
      options.forEach(o => el.appendChild(h('button', { class: o.value === v ? 'on' : '', role: 'tab', 'aria-selected': String(o.value === v), onclick: () => { render(o.value); onChange(o.value); } }, o.label)));
    };
    render(value);
    el.set = render;
    return el;
  }
  function switchEl(checked, onChange, label) {
    const inp = h('input', { type: 'checkbox', role: 'switch', 'aria-label': label || 'Toggle' });
    inp.checked = !!checked;
    inp.addEventListener('change', () => onChange(inp.checked));
    const el = h('label', { class: 'switch' }, inp, h('span'));
    el.set = (v) => { inp.checked = !!v; };
    return el;
  }
  /** slider: {name, min, max, step, value, fmt, onInput(v), onStart(), onEnd(), kf:{state, onToggle}} */
  function slider(o) {
    const id = U.uid('sl');
    const inp = h('input', { type: 'range', id, min: o.min, max: o.max, step: o.step || 1, 'aria-label': o.name });
    inp.value = o.value;
    const val = h('span', { class: 'sl-val' });
    const fmt = o.fmt || ((v) => (Math.abs(v) >= 100 || Number.isInteger(+v) ? Math.round(v) : (+v).toFixed(1)) + (o.unit || ''));
    const upd = () => {
      const pct = ((inp.value - o.min) / (o.max - o.min)) * 100;
      inp.style.setProperty('--fill', pct + '%');
      val.textContent = fmt(+inp.value);
    };
    let dragging = false;
    inp.addEventListener('pointerdown', () => { dragging = true; o.onStart && o.onStart(); });
    inp.addEventListener('input', () => { upd(); if (!dragging && o.onStart) { o.onStart(); dragging = true; } o.onInput && o.onInput(+inp.value); });
    inp.addEventListener('change', () => { dragging = false; o.onEnd && o.onEnd(+inp.value); });
    upd();
    const kfb = o.kf ? h('button', { class: 'kfbtn ' + (o.kf.state || ''), 'aria-label': 'Keyframe ' + o.name, onclick: () => o.kf.onToggle() }, ic('diamond', 'xs')) : null;
    const el = h('div', { class: 'slider' }, o.name ? h('label', { class: 'sl-name', for: id }, o.name) : null, inp, val, kfb);
    el.set = (v, kfState) => { inp.value = v; upd(); if (kfb && kfState !== undefined) kfb.className = 'kfbtn ' + kfState; };
    el.input = inp;
    return el;
  }
  function colorRow(value, onChange, swatches = Cat.COLOR_SWATCHES) {
    const wrap = h('div', { class: 'swatches' });
    let cur = (value || '').toUpperCase();
    const render = () => {
      wrap.innerHTML = '';
      swatches.forEach(c => wrap.appendChild(h('button', { class: 'swatch' + (c.toUpperCase() === cur ? ' on' : ''), style: { background: c }, 'aria-label': 'Colour ' + c, onclick: () => { cur = c.toUpperCase(); render(); onChange(cur); } })));
      const custom = h('input', { type: 'color', 'aria-label': 'Custom colour' });
      custom.value = U.isHex(cur) ? cur.toLowerCase() : '#ffffff';
      custom.addEventListener('input', () => { cur = custom.value.toUpperCase(); onChange(cur); });
      custom.addEventListener('change', () => render());
      const isCustom = !swatches.map(s => s.toUpperCase()).includes(cur);
      wrap.appendChild(h('label', { class: 'swatch custom' + (isCustom ? ' on' : ''), style: isCustom ? { background: cur } : null, title: 'Custom' }, isCustom ? null : ic('plus', 'xs'), custom));
    };
    render();
    wrap.set = (v) => { cur = (v || '').toUpperCase(); render(); };
    return wrap;
  }
  function chips(options, value, onChange, opts = {}) {
    const el = h('div', { class: 'chips' + (opts.cls ? ' ' + opts.cls : ''), style: opts.style || '' });
    const render = (v) => {
      el.innerHTML = '';
      options.forEach(o => el.appendChild(h('button', { class: 'chip' + (o.value === v ? ' on' : ''), onclick: () => { render(o.value); onChange(o.value); } }, o.sw ? h('i', { class: 'sw', style: { background: o.sw } }) : null, o.icon ? ic(o.icon, 'xs') : null, o.label)));
    };
    render(value);
    el.set = render;
    return el;
  }
  function empty(iconName, text, action) {
    return h('div', { class: 'empty' }, h('div', { class: 'em-ic' }, ic(iconName)), h('p', { text }), action || null);
  }
  function ring(pct) {
    const C = 2 * Math.PI * 56;
    const fg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    [bg, fg].forEach(c => { c.setAttribute('cx', 66); c.setAttribute('cy', 66); c.setAttribute('r', 56); });
    bg.setAttribute('class', 'bgc'); fg.setAttribute('class', 'fgc');
    fg.setAttribute('stroke-dasharray', C);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 132 132'); svg.append(bg, fg);
    const val = h('div', { class: 'rv' });
    const el = h('div', { class: 'ring', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100 }, svg, val);
    el.set = (p) => { p = U.clamp(p, 0, 1); fg.setAttribute('stroke-dashoffset', C * (1 - p)); val.textContent = Math.round(p * 100) + '%'; el.setAttribute('aria-valuenow', Math.round(p * 100)); };
    el.set(pct || 0);
    return el;
  }
  function field(label, control, hint) {
    return h('div', { class: 'field' }, h('label', { text: label }), control, hint || null);
  }
  function banner(kind, iconName, text, action) {
    return h('div', { class: 'banner ' + (kind || '') }, ic(iconName, 'sm'), h('div', { class: 'grow' }, text), action || null);
  }
  function topbar(title, opts = {}) {
    return h('div', { class: 'topbar' },
      opts.noBack ? null : h('button', { class: 'ibtn', 'aria-label': 'Back', onclick: () => (opts.onBack ? opts.onBack() : Nav.back()) }, ic('back')),
      h('div', { class: 'title ell', text: title }), opts.right || null);
  }
  return { toast, dialog, confirm, alert, prompt, sheet, menu, seg, switch: switchEl, slider, colorRow, chips, empty, ring, field, banner, topbar };
})();

/* ---- 11_router.js ---- */
/* =====================================================================
   NAVIGATION — screen stack + overlays tied to browser history, so the
   Android back button moves between screens instead of exiting the app.
   History writes are batched: a "close overlay" and an "open something"
   in the same moment cancel out, so the history never goes out of sync
   (browsers resolve history.back() against the entry at call time).
   ===================================================================== */
const Nav = (() => {
  const stack = [];      // {name, params, inst}
  const overlays = [];   // {id, close}
  let root = null;
  const screens = {};
  const ev = U.emitter();
  let skip = 0;          // programmatic traversals in flight (their popstate is ignored)
  let debt = 0;          // backs requested but not yet sent to history
  let pendPush = 0;      // pushes waiting for an in-flight traversal to land
  let flushT = 0;

  function realPush() { try { history.pushState({ cm: Date.now() }, ''); } catch (e) { } }
  function push() {
    if (debt > 0) { debt--; return; }           // reuse the entry we were about to leave
    if (skip > 0) { pendPush++; return; }       // wait for the in-flight back to land
    realPush();
  }
  function flush() {
    flushT = 0;
    if (debt <= 0) return;
    const d = debt; debt = 0;
    skip++;
    try { history.go(-d); } catch (e) { skip--; }
  }
  function back1() { debt++; if (!flushT) flushT = setTimeout(flush, 0); }

  function register(name, factory) { screens[name] = factory; }
  function init(el) {
    root = el;
    try { history.replaceState({ cm: 'root' }, ''); } catch (e) { }
    window.addEventListener('popstate', onPop);
  }

  function mount(entry, dir) {
    const factory = screens[entry.name];
    if (!factory) throw new Error('No screen ' + entry.name);
    const inst = factory(entry.params || {});
    entry.inst = inst;
    inst.el.classList.add('screen');
    if (dir) inst.el.classList.add(dir === 'back' ? 'enter-back' : 'enter');
    root.appendChild(inst.el);
    if (inst.mount) {
      try { const r = inst.mount(); if (r && r.catch) r.catch(e => { console.error(e); ErrLog.add('mount', e && e.message, e && e.stack); }); }
      catch (e) { console.error(e); ErrLog.add('mount', e && e.message, e && e.stack); }
    }
    ev.emit('change', entry.name);
  }
  function unmount(entry) {
    if (!entry || !entry.inst) return;
    try { entry.inst.unmount && entry.inst.unmount(); } catch (e) { console.error(e); }
    entry.inst.el.remove();
    entry.inst = null;
  }
  function closeAllOverlays() {
    while (overlays.length) { const o = overlays.pop(); try { o.close(); } catch (e) { } back1(); }
  }

  /** go to a screen. opts.replace replaces the current screen (no new history entry). */
  function go(name, params = {}, opts = {}) {
    const cur = stack[stack.length - 1];
    if (opts.replace && cur) { unmount(cur); stack.pop(); }
    else if (cur) { unmount(cur); push(); }
    const entry = { name, params };
    stack.push(entry);
    mount(entry, cur ? 'fwd' : null);
  }
  /** bottom-nav tabs: home is the root; other tabs replace each other */
  function tab(name) {
    const cur = stack[stack.length - 1];
    if (cur && cur.name === name) return;
    if (name === 'home') {
      if (stack.length <= 1) return;
      // pop everything above home in one history step
      const n = stack.length - 1;
      while (stack.length > 1) { unmount(stack[stack.length - 1]); stack.pop(); }
      for (let i = 0; i < n; i++) back1();
      mount(stack[0], 'back');
      return;
    }
    const tabs = ['templates', 'ai', 'projects'];
    if (cur && tabs.includes(cur.name)) go(name, {}, { replace: true }); else go(name);
  }
  function back() {
    if (debt > 0 || skip > 0) { setTimeout(back, 40); return; }
    try { history.back(); } catch (e) { onPop(); }
  }
  function onPop() {
    if (skip > 0) {
      skip--;
      if (skip === 0) while (pendPush > 0) { pendPush--; realPush(); }
      return;
    }
    if (overlays.length) { const o = overlays.pop(); o.close(); return; }
    if (stack.length > 1) {
      const cur = stack[stack.length - 1];
      if (cur.inst && cur.inst.onBack && cur.inst.onBack() === false) { push(); return; }
      unmount(cur); stack.pop();
      const prev = stack[stack.length - 1];
      mount(prev, 'back');
      return;
    }
    // at root: the system handles it (app exits / goes to the previous page)
  }
  /** overlays (sheets/dialogs/menus) take one history entry each */
  function pushOverlay(close) {
    const tok = U.uid('ov');
    overlays.push({ id: tok, close });
    push();
    return tok;
  }
  function closeOverlay(tok) {
    const i = overlays.findIndex(o => o.id === tok);
    if (i < 0) return;
    overlays.splice(i, 1);
    back1();
  }
  const current = () => stack[stack.length - 1];
  const depth = () => ({ stack: stack.length, overlays: overlays.length, skip, debt, pendPush });
  return { register, init, go, tab, back, pushOverlay, closeOverlay, closeAllOverlays, current, on: ev.on, stack, depth };
})();

/* ---- 20_media.js ---- */
/* =====================================================================
   MEDIA — import, metadata, object URLs, thumbnails, waveforms, bitmaps.
   Imported files are copied into IndexedDB (a web app cannot keep a
   permanent link to a file on the phone), keyed by a content hash.
   ===================================================================== */
const Media = (() => {
  const metas = new Map();      // hash -> meta (without blob)
  const urls = new Map();       // hash -> objectURL
  const proxyUrls = new Map();
  const bitmaps = new Map();
  const buffers = new Map();    // `${hash}@${rate}` -> AudioBuffer (LRU)
  const strips = new Map();
  const waves = new Map();
  const ev = U.emitter();

  function kindOf(file) {
    const t = (file.type || '').toLowerCase(), n = (file.name || '').toLowerCase();
    if (t.startsWith('video/') || /\.(mp4|mov|m4v|webm|3gp|mkv)$/.test(n)) return 'video';
    if (t.startsWith('image/') || /\.(jpe?g|png|webp|gif|heic|heif|bmp)$/.test(n)) return 'image';
    if (t.startsWith('audio/') || /\.(mp3|aac|m4a|wav|ogg|opus|flac)$/.test(n)) return 'audio';
    return null;
  }
  function stripBlob(rec) { const m = Object.assign({}, rec); delete m.blob; return m; }

  function probeVideoEl(url) {
    return new Promise((res, rej) => {
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'metadata';
      const to = setTimeout(() => { cleanup(); rej(new Error('timeout')); }, 15000);
      const cleanup = () => { clearTimeout(to); v.removeAttribute('src'); try { v.load(); } catch (e) { } };
      v.onloadedmetadata = () => { const r = { w: v.videoWidth, h: v.videoHeight, dur: v.duration }; cleanup(); if (!r.w || !r.h) rej(new Error('no video track')); else res(r); };
      v.onerror = () => { cleanup(); rej(new Error('unsupported')); };
      v.src = url;
    });
  }
  function probeAudioEl(url) {
    return new Promise((res, rej) => {
      const a = document.createElement('audio');
      a.preload = 'metadata';
      const to = setTimeout(() => rej(new Error('timeout')), 15000);
      a.onloadedmetadata = () => { clearTimeout(to); res({ dur: a.duration }); };
      a.onerror = () => { clearTimeout(to); rej(new Error('unsupported')); };
      a.src = url;
    });
  }

  /** Import a File/Blob. Returns meta. Throws Error with a Hinglish message on failure. */
  async function importFile(file, opts = {}) {
    const kind = opts.kind || kindOf(file);
    if (!kind) throw new Error('This file type isn\'t supported.');
    const hash = opts.hash || await U.hashBlob(file);
    const existing = await get(hash);
    if (existing) return existing;
    const tmpUrl = URL.createObjectURL(file);
    const rec = { hash, kind, name: file.name || (kind + '.' + (file.type.split('/')[1] || 'bin')), type: file.type || '', size: file.size, addedAt: Date.now() };
    try {
      if (kind === 'video') {
        let info = null;
        if (/mp4|quicktime|m4v|3gp/.test(file.type) || /\.(mp4|mov|m4v|3gp)$/i.test(rec.name) || !file.type) info = await MP4.probe(file);
        let el;
        try { el = await probeVideoEl(tmpUrl); }
        catch (e) { throw new Error('This video format isn\'t supported. Try MP4.'); }
        rec.w = el.w; rec.h = el.h; rec.dur = isFinite(el.dur) ? el.dur : (info ? info.duration : 0);
        rec.mp4 = !!(info && info.video);
        rec.rotation = info && info.video ? info.video.rotation || 0 : 0;
        rec.hasAudio = info ? !!info.audio : true;
        rec.fps = info && info.video && info.video.samples.length > 1 ? Math.round(info.video.samples.length / Math.max(0.1, info.video.duration)) : 30;
        if (!rec.dur || !isFinite(rec.dur)) throw new Error('Couldn\'t read the video length. Try another file.');
      } else if (kind === 'image') {
        let bmp;
        try { bmp = await createImageBitmap(file); }
        catch (e) { try { const im = await U.loadImage(tmpUrl); bmp = { width: im.naturalWidth, height: im.naturalHeight, close() { } }; } catch (e2) { throw new Error('This photo format isn\'t supported. Try JPG or PNG.'); } }
        rec.w = bmp.width; rec.h = bmp.height; rec.dur = 0; if (bmp.close) bmp.close();
      } else {
        try { const a = await probeAudioEl(tmpUrl); rec.dur = a.dur; }
        catch (e) { throw new Error('This audio format isn\'t supported. Try MP3.'); }
        if (!isFinite(rec.dur) || !rec.dur) { const ab = await audioBuffer(null, 22050, file).catch(() => null); rec.dur = ab ? ab.duration : 0; }
        rec.hasAudio = true;
        if (!rec.dur) throw new Error('Couldn\'t read the audio length.');
      }
    } finally { URL.revokeObjectURL(tmpUrl); }
    rec.blob = file instanceof Blob ? file : new Blob([file]);
    try { await DB.put('media', hash, rec); }
    catch (e) { throw new Error('Storage is full. Free up some space, then try again.'); }
    metas.set(hash, stripBlob(rec));
    ev.emit('added', hash);
    return metas.get(hash);
  }

  async function get(hash) {
    if (!hash) return null;
    if (metas.has(hash)) return metas.get(hash);
    const rec = await DB.get('media', hash);
    if (!rec) return null;
    metas.set(hash, stripBlob(rec));
    return metas.get(hash);
  }
  const cached = (hash) => metas.get(hash) || null;
  async function blob(hash) { const rec = await DB.get('media', hash); return rec ? rec.blob : null; }
  async function url(hash) {
    if (urls.has(hash)) return urls.get(hash);
    const b = await blob(hash);
    if (!b) return null;
    const u = URL.createObjectURL(b);
    urls.set(hash, u);
    return u;
  }
  async function proxyUrl(hash) {
    if (proxyUrls.has(hash)) return proxyUrls.get(hash);
    const rec = await DB.get('proxies', hash);
    if (!rec || !rec.blob) return null;
    const u = URL.createObjectURL(rec.blob);
    proxyUrls.set(hash, u);
    return u;
  }
  function dropProxyUrl(hash) { const u = proxyUrls.get(hash); if (u) URL.revokeObjectURL(u); proxyUrls.delete(hash); }

  async function bitmap(hash) {
    if (bitmaps.has(hash)) return bitmaps.get(hash);
    const p = (async () => {
      const b = await blob(hash);
      if (!b) return null;
      try { return await createImageBitmap(b); }
      catch (e) { const im = await U.loadImage(await url(hash)); return im; }
    })();
    bitmaps.set(hash, p);
    const r = await p;
    if (!r) bitmaps.delete(hash); else readyBitmaps.set(hash, r);
    return r;
  }
  const readyBitmaps = new Map();
  function bitmapSync(hash) {
    if (readyBitmaps.has(hash)) return readyBitmaps.get(hash);
    if (!bitmaps.has(hash)) bitmap(hash).then(() => ev.emit('bitmap', hash)).catch(() => { });
    return null;
  }

  /** decoded audio at a given sample rate (small rates for waveform/beat analysis) */
  async function audioBuffer(hash, rate = 48000, srcBlob) {
    const key = (hash || 'tmp') + '@' + rate;
    if (hash && buffers.has(key)) { const v = buffers.get(key); buffers.delete(key); buffers.set(key, v); return v; }
    const b = srcBlob || await blob(hash);
    if (!b) return null;
    const ab = await b.arrayBuffer();
    const ctx = new OfflineAudioContext(2, 2, rate);
    const buf = await new Promise((res, rej) => { try { const pr = ctx.decodeAudioData(ab, res, rej); if (pr && pr.then) pr.then(res, rej); } catch (e) { rej(e); } });
    if (hash) {
      buffers.set(key, buf);
      let bytes = 0; for (const v of buffers.values()) bytes += v.length * v.numberOfChannels * 4;
      while (bytes > 160 * 1048576 && buffers.size > 1) { const k = buffers.keys().next().value; const v = buffers.get(k); bytes -= v.length * v.numberOfChannels * 4; buffers.delete(k); }
    }
    return buf;
  }
  function releaseBuffers() { buffers.clear(); }

  /** waveform peaks (100 per second) */
  async function waveform(hash) {
    if (waves.has(hash)) return waves.get(hash);
    const p = (async () => {
      const c = await DB.get('cache', 'wave:' + hash);
      if (c && c.peaks) return c.peaks;
      const meta = await get(hash);
      if (!meta || (meta.kind === 'video' && meta.hasAudio === false)) return new Float32Array(0);
      let buf;
      try { buf = await audioBuffer(hash, 8000); } catch (e) { return new Float32Array(0); }
      if (!buf) return new Float32Array(0);
      const per = Math.max(1, Math.floor(buf.sampleRate / 100));
      const n = Math.ceil(buf.length / per);
      const peaks = new Float32Array(n);
      const chs = []; for (let c2 = 0; c2 < buf.numberOfChannels; c2++) chs.push(buf.getChannelData(c2));
      let mx = 0;
      for (let i = 0; i < n; i++) {
        let m = 0;
        for (let j = i * per, e = Math.min(buf.length, j + per); j < e; j += 2) for (const ch of chs) { const v = Math.abs(ch[j]); if (v > m) m = v; }
        peaks[i] = m; if (m > mx) mx = m;
      }
      if (mx > 0) for (let i = 0; i < n; i++) peaks[i] = Math.min(1, peaks[i] / mx);
      DB.put('cache', 'wave:' + hash, { peaks }).catch(() => { });
      return peaks;
    })();
    waves.set(hash, p);
    return p;
  }

  /** thumbnail strip across the whole media: {url, n, fw, fh} */
  async function strip(hash) {
    if (strips.has(hash)) return strips.get(hash);
    const p = (async () => {
      const meta = await get(hash);
      if (!meta) return null;
      const c = await DB.get('cache', 'strip:' + hash);
      if (c && c.blob) return { url: URL.createObjectURL(c.blob), n: c.n, fw: c.fw, fh: c.fh };
      const fh = 72;
      const fw = Math.max(24, Math.round(fh * (meta.w || 16) / (meta.h || 9)));
      let canvas, n;
      if (meta.kind === 'image') {
        n = 1; canvas = U.canvas(fw, fh);
        const bmp = await bitmap(hash);
        if (bmp) drawCover(canvas.getContext('2d'), bmp, 0, 0, fw, fh);
      } else if (meta.kind === 'video') {
        n = U.clamp(Math.ceil(meta.dur / 2), 4, 24);
        canvas = U.canvas(fw * n, fh);
        const ctx = canvas.getContext('2d');
        const v = document.createElement('video');
        v.muted = true; v.playsInline = true; v.preload = 'auto';
        const pUrl = Proxies.statusSync(hash) === 'ready' ? await proxyUrl(hash) : null;
        v.src = pUrl || await url(hash);
        await new Promise((res) => { v.onloadeddata = res; v.onerror = res; setTimeout(res, 8000); });
        let drawn = 0;
        for (let i = 0; i < n; i++) {
          const t = Math.min(Math.max(0, meta.dur - 0.05), (i + 0.5) / n * meta.dur);
          await new Promise((res) => {
            let done = false; const finish = () => { if (done) return; done = true; res(); };
            v.addEventListener('seeked', () => { if (typeof v.requestVideoFrameCallback === 'function') { v.requestVideoFrameCallback(() => setTimeout(finish, 20)); setTimeout(finish, 450); } else setTimeout(finish, 70); }, { once: true });
            try { v.currentTime = t; } catch (e) { finish(); }
            setTimeout(finish, 1800);
          });
          if (v.readyState >= 2 && v.videoWidth) { try { drawCover(ctx, v, i * fw, 0, fw, fh); drawn++; } catch (e) { } }
        }
        v.removeAttribute('src'); try { v.load(); } catch (e) { }
        if (!drawn) { strips.delete(hash); return null; }
      } else return null;
      const b = await U.canvasToBlob(canvas, 'image/jpeg', 0.72);
      if (!b) return null;
      DB.put('cache', 'strip:' + hash, { blob: b, n, fw, fh }).catch(() => { });
      return { url: URL.createObjectURL(b), n, fw, fh };
    })();
    strips.set(hash, p);
    return p;
  }
  function drawCover(ctx, src, x, y, w, h) {
    const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height;
    if (!sw || !sh) return;
    const s = Math.max(w / sw, h / sh);
    const dw = sw * s, dh = sh * s;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(src, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  }
  /** single small thumbnail data URL for lists */
  async function thumb(hash, size = 160) {
    const meta = await get(hash);
    if (!meta) return null;
    const c = U.canvas(size, size);
    const ctx = c.getContext('2d');
    if (meta.kind === 'image') { const b = await bitmap(hash); if (b) drawCover(ctx, b, 0, 0, size, size); }
    else if (meta.kind === 'video') {
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = await url(hash);
      await new Promise((res) => { v.onloadeddata = res; v.onerror = res; setTimeout(res, 6000); });
      await new Promise((res) => { let d = false; const f = () => { if (!d) { d = true; res(); } }; v.addEventListener('seeked', f, { once: true }); v.currentTime = Math.min(0.5, (meta.dur || 1) / 2); setTimeout(f, 1500); });
      try { drawCover(ctx, v, 0, 0, size, size); } catch (e) { }
      v.removeAttribute('src');
    } else return null;
    return c.toDataURL('image/jpeg', 0.75);
  }

  /** remove media + caches that no project/template/preset uses any more */
  async function gc() {
    const used = new Set();
    const collect = (p) => { if (!p) return; M.all(p).forEach(l => { if (l.media) used.add(l.media); }); };
    for (const { value } of await DB.list('projects')) collect(value);
    for (const { value } of await DB.list('lib', 'tpl:')) collect(value && value.project);
    for (const { value } of await DB.list('lib', 'usersfx:')) used.add(value.hash);
    for (const k of await DB.keys('media')) {
      if (String(k).startsWith('sfx_') || String(k).startsWith('demo_') || used.has(k)) continue;
      await DB.del('media', k); await DB.del('proxies', k);
      await DB.del('cache', 'strip:' + k); await DB.del('cache', 'wave:' + k);
      metas.delete(k); const u = urls.get(k); if (u) URL.revokeObjectURL(u); urls.delete(k); dropProxyUrl(k);
    }
  }

  return { kindOf, importFile, get, cached, blob, url, proxyUrl, dropProxyUrl, bitmap, bitmapSync, audioBuffer, releaseBuffers, waveform, strip, thumb, drawCover, gc, on: ev.on, emit: ev.emit };
})();

/* ---- 21_mp4.js ---- */
/* =====================================================================
   MP4 — minimal ISO-BMFF demuxer (for WebCodecs decoding) and muxer
   (H.264 + AAC/Opus, faststart: moov before mdat).
   ===================================================================== */
const MP4 = (() => {
  const td = new TextDecoder('ascii');
  const fourcc = (dv, o) => td.decode(new Uint8Array(dv.buffer, dv.byteOffset + o, 4));

  /* ------------------------- DEMUX ------------------------- */
  async function readTopBoxes(blob) {
    const boxes = [];
    let pos = 0;
    while (pos + 8 <= blob.size && boxes.length < 64) {
      const hb = new DataView(await blob.slice(pos, pos + 16).arrayBuffer());
      let size = hb.getUint32(0), hdr = 8;
      const type = fourcc(hb, 4);
      if (size === 1) { size = Number(hb.getBigUint64(8)); hdr = 16; }
      else if (size === 0) size = blob.size - pos;
      if (size < 8) break;
      boxes.push({ type, start: pos, size, hdr });
      pos += size;
    }
    return boxes;
  }
  function children(dv, start, end) {
    const out = [];
    let p = start;
    while (p + 8 <= end) {
      let size = dv.getUint32(p), hdr = 8;
      const type = fourcc(dv, p + 4);
      if (size === 1) { size = Number(dv.getBigUint64(p + 8)); hdr = 16; }
      else if (size === 0) size = end - p;
      if (size < 8 || p + size > end) break;
      out.push({ type, start: p, size, hdr, body: p + hdr, end: p + size });
      p += size;
    }
    return out;
  }
  const child = (dv, b, type) => children(dv, b.body, b.end).find(c => c.type === type);
  const hex2 = (n) => n.toString(16).padStart(2, '0');

  function codecString(entryType, dv, entry) {
    const kids = children(dv, entry.body + 78, entry.end);
    const box = (t) => kids.find(k => k.type === t);
    if (entryType === 'avc1' || entryType === 'avc3') {
      const c = box('avcC'); if (!c) return null;
      return { codec: 'avc1.' + hex2(dv.getUint8(c.body + 1)) + hex2(dv.getUint8(c.body + 2)) + hex2(dv.getUint8(c.body + 3)), desc: new Uint8Array(dv.buffer.slice(dv.byteOffset + c.body, dv.byteOffset + c.end)) };
    }
    if (entryType === 'hvc1' || entryType === 'hev1') {
      const c = box('hvcC'); if (!c) return null;
      const b = c.body;
      const b1 = dv.getUint8(b + 1);
      const space = b1 >> 6, tier = (b1 >> 5) & 1, prof = b1 & 31;
      let compat = dv.getUint32(b + 2), rev = 0;
      for (let i = 0; i < 32; i++) { rev = (rev << 1) | (compat & 1); compat >>>= 1; }
      const level = dv.getUint8(b + 12);
      const cons = [];
      for (let i = 0; i < 6; i++) cons.push(dv.getUint8(b + 6 + i));
      while (cons.length && cons[cons.length - 1] === 0) cons.pop();
      let s = entryType + '.' + (space ? 'ABC'[space - 1] : '') + prof + '.' + (rev >>> 0).toString(16).toUpperCase() + '.' + (tier ? 'H' : 'L') + level;
      if (cons.length) s += '.' + cons.map(x => x.toString(16).toUpperCase()).join('.');
      return { codec: s, desc: new Uint8Array(dv.buffer.slice(dv.byteOffset + c.body, dv.byteOffset + c.end)) };
    }
    if (entryType === 'vp09') {
      const c = box('vpcC'); if (!c) return { codec: 'vp09.00.10.08' };
      const b = c.body + 4;
      return { codec: 'vp09.' + String(dv.getUint8(b)).padStart(2, '0') + '.' + String(dv.getUint8(b + 1)).padStart(2, '0') + '.' + String(dv.getUint8(b + 2) >> 4).padStart(2, '0') };
    }
    if (entryType === 'av01') {
      const c = box('av1C'); if (!c) return null;
      const b1 = dv.getUint8(c.body + 1), b2 = dv.getUint8(c.body + 2);
      const profile = b1 >> 5, level = b1 & 31, tier = b2 >> 7, hbd = (b2 >> 6) & 1, twelve = (b2 >> 5) & 1;
      const bd = hbd ? (twelve ? 12 : 10) : 8;
      return { codec: `av01.${profile}.${String(level).padStart(2, '0')}${tier ? 'H' : 'M'}.${String(bd).padStart(2, '0')}`, desc: new Uint8Array(dv.buffer.slice(dv.byteOffset + c.body, dv.byteOffset + c.end)) };
    }
    return null;
  }

  function parseTrak(dv, trak) {
    const tkhd = child(dv, trak, 'tkhd');
    const mdia = child(dv, trak, 'mdia');
    if (!tkhd || !mdia) return null;
    const tv = dv.getUint8(tkhd.body);
    let p = tkhd.body + 4 + (tv === 1 ? 16 : 8);
    const trackId = dv.getUint32(p);
    p += 4 + 4 + (tv === 1 ? 8 : 4) + 8 + 8;
    const a = dv.getInt32(p) / 65536, b = dv.getInt32(p + 4) / 65536;
    let rotation = Math.round(Math.atan2(b, a) * 180 / Math.PI);
    rotation = ((rotation % 360) + 360) % 360;
    const mdhd = child(dv, mdia, 'mdhd');
    const mv = dv.getUint8(mdhd.body);
    const timescale = dv.getUint32(mdhd.body + 4 + (mv === 1 ? 16 : 8));
    const mdur = mv === 1 ? Number(dv.getBigUint64(mdhd.body + 4 + 20)) : dv.getUint32(mdhd.body + 4 + 12);
    const hdlr = child(dv, mdia, 'hdlr');
    const handler = fourcc(dv, hdlr.body + 8);
    const minf = child(dv, mdia, 'minf');
    const stbl = minf && child(dv, minf, 'stbl');
    if (!stbl) return null;
    const stsd = child(dv, stbl, 'stsd');
    const entries = children(dv, stsd.body + 8, stsd.end);
    const entry = entries[0];
    const track = { id: trackId, handler, type: handler === 'vide' ? 'video' : handler === 'soun' ? 'audio' : 'other', timescale, duration: mdur / timescale, rotation, entryType: entry ? entry.type : '' };
    if (track.type === 'video' && entry) {
      track.width = dv.getUint16(entry.body + 24); track.height = dv.getUint16(entry.body + 26);
      const cs = codecString(entry.type, dv, entry);
      if (cs) { track.codec = cs.codec; track.description = cs.desc; }
    } else if (track.type === 'audio' && entry) {
      track.channels = dv.getUint16(entry.body + 16);
      track.sampleRate = dv.getUint32(entry.body + 24) >>> 16;
    }
    // edit list
    let shift = 0;
    const edts = child(dv, trak, 'edts');
    if (edts) {
      const elst = child(dv, edts, 'elst');
      if (elst) {
        const ev = dv.getUint8(elst.body), n = dv.getUint32(elst.body + 4);
        let q = elst.body + 8;
        for (let i = 0; i < n; i++) {
          const mediaTime = ev === 1 ? Number(dv.getBigInt64(q + 8)) : dv.getInt32(q + 4);
          q += ev === 1 ? 20 : 12;
          if (mediaTime >= 0) { shift = mediaTime; break; }
        }
      }
    }
    // sample tables
    const tbl = (t) => child(dv, stbl, t);
    const stts = tbl('stts'), ctts = tbl('ctts'), stss = tbl('stss'), stsc = tbl('stsc'), stsz = tbl('stsz'), stco = tbl('stco'), co64 = tbl('co64');
    if (!stts || !stsc || !stsz || (!stco && !co64)) { track.samples = []; return track; }
    const count = dv.getUint32(stsz.body + 8), fixed = dv.getUint32(stsz.body + 4);
    const sizes = new Uint32Array(count);
    for (let i = 0; i < count; i++) sizes[i] = fixed || dv.getUint32(stsz.body + 12 + i * 4);
    const dts = new Float64Array(count);
    { let n = dv.getUint32(stts.body + 4), q = stts.body + 8, i = 0, t = 0;
      for (let e = 0; e < n; e++) { const c = dv.getUint32(q), d = dv.getUint32(q + 4); q += 8; for (let k = 0; k < c && i < count; k++) { dts[i++] = t; t += d; } } }
    const cto = new Float64Array(count);
    if (ctts) { const cv = dv.getUint8(ctts.body); let n = dv.getUint32(ctts.body + 4), q = ctts.body + 8, i = 0;
      for (let e = 0; e < n; e++) { const c = dv.getUint32(q), o = cv === 1 ? dv.getInt32(q + 4) : dv.getUint32(q + 4); q += 8; for (let k = 0; k < c && i < count; k++) cto[i++] = o; } }
    let keys = null;
    if (stss) { keys = new Uint8Array(count); const n = dv.getUint32(stss.body + 4); for (let e = 0; e < n; e++) { const s = dv.getUint32(stss.body + 8 + e * 4) - 1; if (s < count) keys[s] = 1; } }
    const chunkOffsets = [];
    if (stco) { const n = dv.getUint32(stco.body + 4); for (let e = 0; e < n; e++) chunkOffsets.push(dv.getUint32(stco.body + 8 + e * 4)); }
    else { const n = dv.getUint32(co64.body + 4); for (let e = 0; e < n; e++) chunkOffsets.push(Number(dv.getBigUint64(co64.body + 8 + e * 8))); }
    const scN = dv.getUint32(stsc.body + 4);
    const sc = [];
    for (let e = 0; e < scN; e++) sc.push([dv.getUint32(stsc.body + 8 + e * 12), dv.getUint32(stsc.body + 12 + e * 12)]);
    const samples = new Array(count);
    let si = 0;
    for (let ci = 0; ci < chunkOffsets.length && si < count; ci++) {
      let per = 1;
      for (let e = sc.length - 1; e >= 0; e--) if (ci + 1 >= sc[e][0]) { per = sc[e][1]; break; }
      let off = chunkOffsets[ci];
      for (let k = 0; k < per && si < count; k++) {
        const pts = (dts[si] + cto[si] - shift) / timescale;
        samples[si] = { offset: off, size: sizes[si], dts: dts[si] / timescale, pts, key: keys ? !!keys[si] : true };
        off += sizes[si]; si++;
      }
    }
    for (let i = 0; i < count; i++) {
      const nextDts = i + 1 < count ? dts[i + 1] : dts[i] + (count > 1 ? dts[count - 1] - dts[count - 2] : timescale / 30);
      if (samples[i]) samples[i].dur = (nextDts - dts[i]) / timescale;
    }
    track.samples = samples.filter(Boolean);
    return track;
  }

  /** Parse an MP4/MOV blob. Returns {tracks, video, audio, duration} or null if not ISO-BMFF. */
  async function probe(blob) {
    try {
      const top = await readTopBoxes(blob);
      if (!top.length || !['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'].includes(top[0].type)) return null;
      const moov = top.find(b => b.type === 'moov');
      if (!moov || moov.size > 200 * 1024 * 1024) return null;
      const buf = await blob.slice(moov.start, moov.start + moov.size).arrayBuffer();
      const dv = new DataView(buf);
      const root = { body: moov.hdr, end: moov.size };
      const tracks = children(dv, root.body, root.end).filter(c => c.type === 'trak').map(t => { try { return parseTrak(dv, t); } catch (e) { return null; } }).filter(Boolean);
      const video = tracks.find(t => t.type === 'video' && t.samples && t.samples.length);
      const audio = tracks.find(t => t.type === 'audio' && t.samples && t.samples.length);
      return { tracks, video, audio, duration: Math.max(video ? video.duration : 0, audio ? audio.duration : 0) };
    } catch (e) { console.warn('mp4 probe', e); return null; }
  }

  /* ------------------------- MUX ------------------------- */
  class Writer {
    constructor() { this.parts = []; this.len = 0; }
    u8(v) { this.parts.push(Uint8Array.of(v & 255)); this.len += 1; }
    u16(v) { const b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, v); this.raw(b); }
    i16(v) { const b = new Uint8Array(2); new DataView(b.buffer).setInt16(0, v); this.raw(b); }
    u24(v) { this.raw(Uint8Array.of((v >> 16) & 255, (v >> 8) & 255, v & 255)); }
    u32(v) { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v >>> 0); this.raw(b); }
    i32(v) { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, v); this.raw(b); }
    u64(v) { const b = new Uint8Array(8); new DataView(b.buffer).setBigUint64(0, BigInt(Math.floor(v))); this.raw(b); }
    str(s) { this.raw(new TextEncoder().encode(s)); }
    raw(b) { this.parts.push(b); this.len += b.length; }
    bytes() { const out = new Uint8Array(this.len); let o = 0; for (const p of this.parts) { out.set(p, o); o += p.length; } return out; }
  }
  function box(type, ...content) {
    const w = new Writer();
    let len = 8;
    const flat = [];
    for (const c of content) { if (!c) continue; const b = c instanceof Uint8Array ? c : c.bytes(); flat.push(b); len += b.length; }
    w.u32(len); w.str(type); flat.forEach(b => w.raw(b));
    return w.bytes();
  }
  function full(type, version, flags, fn) {
    const w = new Writer(); w.u8(version); w.u24(flags); fn && fn(w);
    return box(type, w);
  }
  const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000];
  function descLen(w, n) { w.u8(0x80 | ((n >> 21) & 0x7f)); w.u8(0x80 | ((n >> 14) & 0x7f)); w.u8(0x80 | ((n >> 7) & 0x7f)); w.u8(n & 0x7f); }
  function esds(asc, bitrate) {
    const dsi = new Writer(); dsi.u8(5); descLen(dsi, asc.length); dsi.raw(asc);
    const dcd = new Writer(); dcd.u8(0x40); dcd.u8(0x15); dcd.u24(0); dcd.u32(bitrate); dcd.u32(bitrate); dcd.raw(dsi.bytes());
    const dcdB = dcd.bytes();
    const dcdW = new Writer(); dcdW.u8(4); descLen(dcdW, dcdB.length); dcdW.raw(dcdB);
    const sl = new Writer(); sl.u8(6); descLen(sl, 1); sl.u8(2);
    const es = new Writer(); es.u16(1); es.u8(0); es.raw(dcdW.bytes()); es.raw(sl.bytes());
    const esB = es.bytes();
    const esW = new Writer(); esW.u8(3); descLen(esW, esB.length); esW.raw(esB);
    return full('esds', 0, 0, (w) => w.raw(esW.bytes()));
  }
  function ascFor(sampleRate, channels) {
    const rates = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
    const idx = Math.max(0, rates.indexOf(sampleRate));
    return Uint8Array.of((2 << 3) | (idx >> 1), ((idx & 1) << 7) | (channels << 3));
  }
  function dOps(desc, channels, sampleRate) {
    let pre = 312, rate = sampleRate, gain = 0, ch = channels;
    if (desc && desc.length >= 19) {
      const dv = new DataView(desc.buffer, desc.byteOffset, desc.byteLength);
      if (fourcc(dv, 0) === 'Opus') { ch = dv.getUint8(9); pre = dv.getUint16(10, true); rate = dv.getUint32(12, true); gain = dv.getInt16(16, true); }
    }
    const w = new Writer(); w.u8(0); w.u8(ch); w.u16(pre); w.u32(rate); w.i16(gain); w.u8(0);
    return box('dOps', w);
  }

  class Muxer {
    constructor(o) {
      this.v = o.video ? { ...o.video, samples: [], desc: null, timescale: 90000 } : null;
      this.a = o.audio ? { ...o.audio, samples: [], desc: null } : null;
      this.blobParts = []; this.pending = []; this.pendingLen = 0; this.dataLen = 0;
    }
    _store(chunk) {
      const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b);
      const off = this.dataLen;
      this.pending.push(b); this.pendingLen += b.length; this.dataLen += b.length;
      if (this.pendingLen > 16 * 1048576) { this.blobParts.push(new Blob(this.pending)); this.pending = []; this.pendingLen = 0; }
      return { off, size: b.length };
    }
    addVideo(chunk, meta) {
      if (meta && meta.decoderConfig && meta.decoderConfig.description && !this.v.desc) this.v.desc = new Uint8Array(meta.decoderConfig.description.buffer ? meta.decoderConfig.description.buffer.slice(meta.decoderConfig.description.byteOffset || 0, (meta.decoderConfig.description.byteOffset || 0) + meta.decoderConfig.description.byteLength) : meta.decoderConfig.description);
      const s = this._store(chunk);
      this.v.samples.push({ ...s, pts: chunk.timestamp, dur: chunk.duration || 0, key: chunk.type === 'key' });
    }
    addAudio(chunk, meta) {
      if (meta && meta.decoderConfig && meta.decoderConfig.description && !this.a.desc) { const d = meta.decoderConfig.description; this.a.desc = new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset || 0, (d.byteOffset || 0) + d.byteLength) : d); }
      const s = this._store(chunk);
      this.a.samples.push({ ...s, pts: chunk.timestamp, dur: chunk.duration || 0 });
    }
    _trakVideo(offsets, movieDur) {
      const v = this.v, n = v.samples.length, ts = v.timescale;
      const toTs = (us) => Math.round(us * ts / 1e6);
      const pts = v.samples.map(s => toTs(s.pts));
      const sorted = pts.slice().sort((x, y) => x - y);
      let delay = 0;
      for (let i = 0; i < n; i++) delay = Math.max(delay, sorted[i] - pts[i]);
      const dts = sorted.map(x => x - delay);
      const frameDur = n > 1 ? Math.round((sorted[n - 1] - sorted[0]) / (n - 1)) : Math.round(ts / (v.fps || 30));
      const durs = dts.map((d, i) => (i + 1 < n ? dts[i + 1] - d : frameDur));
      const trackDur = sorted.length ? sorted[n - 1] - sorted[0] + frameDur : 0;
      const needCtts = pts.some((p, i) => p !== dts[i]);
      const stts = full('stts', 0, 0, (w) => {
        const runs = []; for (const d of durs) { const r = runs[runs.length - 1]; if (r && r[1] === d) r[0]++; else runs.push([1, d]); }
        w.u32(runs.length); runs.forEach(r => { w.u32(r[0]); w.u32(r[1]); });
      });
      const ctts = needCtts ? full('ctts', 0, 0, (w) => {
        const runs = []; for (let i = 0; i < n; i++) { const o = pts[i] - dts[i]; const r = runs[runs.length - 1]; if (r && r[1] === o) r[0]++; else runs.push([1, o]); }
        w.u32(runs.length); runs.forEach(r => { w.u32(r[0]); w.u32(r[1]); });
      }) : null;
      const keys = []; v.samples.forEach((s, i) => { if (s.key) keys.push(i + 1); });
      const stss = full('stss', 0, 0, (w) => { w.u32(keys.length); keys.forEach(k => w.u32(k)); });
      const avcC = box('avcC', this.v.desc || new Uint8Array(0));
      const vse = new Writer();
      vse.raw(new Uint8Array(6)); vse.u16(1); vse.u16(0); vse.u16(0); vse.raw(new Uint8Array(12));
      vse.u16(v.width); vse.u16(v.height); vse.u32(0x00480000); vse.u32(0x00480000); vse.u32(0); vse.u16(1);
      const name = new Uint8Array(32); const nm = new TextEncoder().encode('MemiCut'); name[0] = nm.length; name.set(nm, 1); vse.raw(name);
      vse.u16(0x18); vse.i16(-1); vse.raw(avcC);
      vse.raw(box('pasp', (() => { const w = new Writer(); w.u32(1); w.u32(1); return w; })()));
      const stsd = full('stsd', 0, 0, (w) => { w.u32(1); w.raw(box('avc1', vse)); });
      const stbl = box('stbl', stsd, stts, ctts, stss, this._stsc(), this._stsz(v.samples), this._stco(offsets));
      const minf = box('minf', full('vmhd', 0, 1, (w) => { w.u16(0); w.u16(0); w.u16(0); w.u16(0); }), this._dinf(), stbl);
      const mdia = box('mdia', this._mdhd(ts, trackDur), this._hdlr('vide', 'VideoHandler'), minf);
      const edts = delay ? box('edts', full('elst', 0, 0, (w) => { w.u32(1); w.u32(Math.round(trackDur / ts * 1000)); w.i32(delay); w.u16(1); w.u16(0); })) : null;
      return box('trak', this._tkhd(1, Math.round(trackDur / ts * 1000), v.width, v.height, false), edts, mdia);
    }
    _trakAudio(offsets) {
      const a = this.a, n = a.samples.length, ts = a.sampleRate;
      const toTs = (us) => Math.round(us * ts / 1e6);
      const pts = a.samples.map(s => toTs(s.pts));
      const defDur = a.codec === 'opus' ? Math.round(ts * 0.02) : 1024;
      const durs = pts.map((p, i) => (i + 1 < n ? Math.max(1, pts[i + 1] - p) : (a.samples[i].dur ? toTs(a.samples[i].dur) : defDur)));
      const trackDur = durs.reduce((x, y) => x + y, 0);
      const stts = full('stts', 0, 0, (w) => {
        const runs = []; for (const d of durs) { const r = runs[runs.length - 1]; if (r && r[1] === d) r[0]++; else runs.push([1, d]); }
        w.u32(runs.length); runs.forEach(r => { w.u32(r[0]); w.u32(r[1]); });
      });
      const ase = new Writer();
      ase.raw(new Uint8Array(6)); ase.u16(1); ase.raw(new Uint8Array(8)); ase.u16(a.channels); ase.u16(16); ase.u16(0); ase.u16(0); ase.u32((a.codec === 'opus' ? 48000 : a.sampleRate) << 16 >>> 0);
      let entry;
      if (a.codec === 'opus') { ase.raw(dOps(a.desc, a.channels, a.sampleRate)); entry = box('Opus', ase); }
      else { ase.raw(esds(a.desc && a.desc.length >= 2 ? a.desc : ascFor(a.sampleRate, a.channels), a.bitrate || 128000)); entry = box('mp4a', ase); }
      const stsd = full('stsd', 0, 0, (w) => { w.u32(1); w.raw(entry); });
      const stbl = box('stbl', stsd, stts, this._stsc(), this._stsz(a.samples), this._stco(offsets));
      const minf = box('minf', full('smhd', 0, 0, (w) => { w.u16(0); w.u16(0); }), this._dinf(), stbl);
      const mdia = box('mdia', this._mdhd(ts, trackDur), this._hdlr('soun', 'SoundHandler'), minf);
      return box('trak', this._tkhd(2, Math.round(trackDur / ts * 1000), 0, 0, true), mdia);
    }
    _tkhd(id, durMs, w, h, audio) {
      return full('tkhd', 0, 3, (x) => { x.u32(0); x.u32(0); x.u32(id); x.u32(0); x.u32(durMs); x.u32(0); x.u32(0); x.u16(0); x.u16(0); x.u16(audio ? 0x0100 : 0); x.u16(0); MATRIX.forEach(m => x.u32(m)); x.u32(w << 16 >>> 0); x.u32(h << 16 >>> 0); });
    }
    _mdhd(ts, dur) { return full('mdhd', 0, 0, (x) => { x.u32(0); x.u32(0); x.u32(ts); x.u32(dur); x.u16(0x55c4); x.u16(0); }); }
    _hdlr(t, name) { return full('hdlr', 0, 0, (x) => { x.u32(0); x.str(t); x.u32(0); x.u32(0); x.u32(0); x.str(name); x.u8(0); }); }
    _dinf() { return box('dinf', full('dref', 0, 0, (x) => { x.u32(1); x.raw(full('url ', 0, 1)); })); }
    _stsc() { return full('stsc', 0, 0, (x) => { x.u32(1); x.u32(1); x.u32(1); x.u32(1); }); }
    _stsz(samples) { return full('stsz', 0, 0, (x) => { x.u32(0); x.u32(samples.length); samples.forEach(s => x.u32(s.size)); }); }
    _stco(offsets) {
      if (this.big) return full('co64', 0, 0, (x) => { x.u32(offsets.length); offsets.forEach(o => x.u64(o)); });
      return full('stco', 0, 0, (x) => { x.u32(offsets.length); offsets.forEach(o => x.u32(o)); });
    }
    _moov(base) {
      const vOff = this.v ? this.v.samples.map(s => base + s.off) : [];
      const aOff = this.a ? this.a.samples.map(s => base + s.off) : [];
      const traks = [];
      let durMs = 0;
      if (this.v && this.v.samples.length) { const t = this._trakVideo(vOff); traks.push(t); }
      if (this.a && this.a.samples.length) traks.push(this._trakAudio(aOff));
      if (this.v && this.v.samples.length) { const s = this.v.samples; durMs = Math.max(durMs, Math.round((s[s.length - 1].pts - s[0].pts) / 1000 + 1000 / (this.v.fps || 30))); }
      if (this.a && this.a.samples.length) { const s = this.a.samples; durMs = Math.max(durMs, Math.round((s[s.length - 1].pts + (s[s.length - 1].dur || 20000)) / 1000)); }
      const mvhd = full('mvhd', 0, 0, (x) => { x.u32(0); x.u32(0); x.u32(1000); x.u32(durMs); x.u32(0x00010000); x.u16(0x0100); x.raw(new Uint8Array(10)); MATRIX.forEach(m => x.u32(m)); x.raw(new Uint8Array(24)); x.u32(traks.length + 1); });
      return box('moov', mvhd, ...traks);
    }
    finalize() {
      if (this.pending.length) { this.blobParts.push(new Blob(this.pending)); this.pending = []; }
      const ftyp = box('ftyp', (() => { const w = new Writer(); w.str('isom'); w.u32(512); ['isom', 'iso2', 'avc1', 'mp41'].forEach(s => w.str(s)); return w; })());
      this.big = this.dataLen > 0xFFFFFFFF - 50 * 1048576;
      const mdatHdr = this.dataLen + 8 > 0xFFFFFFFF ? 16 : 8;
      const moov1 = this._moov(0);
      const base = ftyp.length + moov1.length + mdatHdr;
      const moov = this._moov(base);
      const hdr = new Writer();
      if (mdatHdr === 16) { hdr.u32(1); hdr.str('mdat'); hdr.u64(this.dataLen + 16); }
      else { hdr.u32(this.dataLen + 8); hdr.str('mdat'); }
      return new Blob([ftyp, moov, hdr.bytes(), ...this.blobParts], { type: 'video/mp4' });
    }
  }

  return { probe, Muxer };
})();

/* ---- 22_codec.js ---- */
/* =====================================================================
   CODEC — WebCodecs helpers: capability checks, frame sources for export
   and proxies, audio decode / WAV encode / pitch-kept time-stretch.
   ===================================================================== */
const Codec = (() => {
  const has = { venc: typeof VideoEncoder !== 'undefined', vdec: typeof VideoDecoder !== 'undefined', aenc: typeof AudioEncoder !== 'undefined', frame: typeof VideoFrame !== 'undefined' };

  function avcCandidates(w, h, fps) {
    const mbps = Math.ceil(w / 16) * Math.ceil(h / 16) * fps;
    let level = '28';
    if (mbps > 245760) level = '2A';
    if (w * h > 2228224 || mbps > 522240) level = '32';
    if (w * h > 5652480 || mbps > 589824) level = '33';
    if (mbps > 983040) level = '34';
    return ['avc1.6400' + level, 'avc1.4D00' + level, 'avc1.42E0' + level, 'avc1.640034', 'avc1.42001f'];
  }
  const cfgCache = new Map();
  async function videoConfig(w, h, fps, bitrate, fast) {
    if (!has.venc) return null;
    const key = [w, h, fps, bitrate, fast ? 'fast' : 'hq'].join('x');
    if (cfgCache.has(key)) return cfgCache.get(key);
    let found = null, fallback = null;
    // Pass 1: real hardware encoder only (CapCut-style speed). Pass 2: any encoder as fallback.
    for (const pass of ['hw', 'any']) {
      for (const codec of avcCandidates(w, h, fps)) {
        for (const hw of pass === 'hw' ? ['prefer-hardware'] : ['no-preference', 'prefer-software']) {
          const cfg = { codec, width: w, height: h, bitrate, framerate: fps, avc: { format: 'avc' }, hardwareAcceleration: hw, latencyMode: fast ? 'realtime' : 'quality', bitrateMode: fast ? 'constant' : 'variable' };
          try {
            const r = await VideoEncoder.isConfigSupported(cfg);
            if (r && r.supported) { const c = Object.assign({}, cfg, r.config || {}); c._hw = hw === 'prefer-hardware'; found = c; break; }
          } catch (e) { }
        }
        if (found) break;
      }
      if (found) break;
    }
    cfgCache.set(key, found);
    return found;
  }
  async function audioConfig(sampleRate, channels, bitrate) {
    if (!has.aenc) return null;
    const tries = [
      { codec: 'mp4a.40.2', sampleRate, numberOfChannels: channels, bitrate, aac: { format: 'aac' } },
      { codec: 'mp4a.40.2', sampleRate, numberOfChannels: channels, bitrate },
      { codec: 'opus', sampleRate: 48000, numberOfChannels: channels, bitrate },
    ];
    for (const c of tries) {
      try { const r = await AudioEncoder.isConfigSupported(c); if (r && r.supported) return Object.assign({ kind: c.codec === 'opus' ? 'opus' : 'aac' }, r.config || c); } catch (e) { }
    }
    return null;
  }
  async function encodableResolutions(p) {
    const out = {};
    for (const res of Cat.RESOLUTIONS) {
      const d = M.dims({ w: p.width, h: p.height }, res);
      for (const fps of Cat.FPS) {
        const br = (Cat.BITRATES[res] || [8, 12, 20])[1] * 1e6 * (fps > 30 ? 1.5 : 1);
        out[res + '@' + fps] = !!(await videoConfig(d.w, d.h, fps, br));
      }
    }
    return out;
  }

  /* ---------- frame sources ---------- */
  /** Sequential WebCodecs decoder over a demuxed MP4 track. frameAt(t) must be called with increasing t. */
  class DecoderSource {
    constructor(blob, track) { this.blob = blob; this.track = track; this.queue = []; this.next = 0; this.done = false; this.err = null; this.cur = null; this.rotation = track.rotation || 0; }
    async init() {
      const tr = this.track;
      const cfg = { codec: tr.codec, codedWidth: tr.width, codedHeight: tr.height, hardwareAcceleration: 'no-preference' };
      if (tr.description) cfg.description = tr.description;
      const sup = await VideoDecoder.isConfigSupported(cfg).catch(() => null);
      if (!sup || !sup.supported) throw new Error('decoder unsupported: ' + tr.codec);
      this.dec = new VideoDecoder({ output: (f) => this.queue.push(f), error: (e) => { this.err = e; } });
      this.dec.configure(cfg);
      this.cfg = cfg;
      // order by decode order (already), group reads
      this.samples = tr.samples;
      return this;
    }
    async _feed(n) {
      const s = this.samples;
      let fed = 0;
      while (fed < n && this.next < s.length) {
        // batch contiguous reads up to ~2MB
        const first = this.next;
        let last = first, bytes = s[first].size;
        while (last + 1 < s.length && last - first < 24 && s[last + 1].offset === s[last].offset + s[last].size && bytes + s[last + 1].size < 2097152) { last++; bytes += s[last].size; }
        const buf = new Uint8Array(await this.blob.slice(s[first].offset, s[last].offset + s[last].size).arrayBuffer());
        for (let i = first; i <= last; i++) {
          const sm = s[i];
          const data = buf.subarray(sm.offset - s[first].offset, sm.offset - s[first].offset + sm.size);
          this.dec.decode(new EncodedVideoChunk({ type: sm.key ? 'key' : 'delta', timestamp: Math.round(sm.pts * 1e6), duration: Math.round((sm.dur || 0) * 1e6), data }));
          fed++;
        }
        this.next = last + 1;
      }
      if (this.next >= s.length && !this.flushed) { this.flushed = true; await this.dec.flush().catch(() => { }); this.done = true; }
    }
    _seekTo(t) {
      // restart from keyframe ≤ t
      const s = this.samples;
      let k = 0;
      for (let i = 0; i < s.length; i++) { if (s[i].key && s[i].pts <= t + 1e-3) k = i; if (s[i].dts > t + 2) break; }
      this.queue.forEach(f => f.close()); this.queue = [];
      if (this.cur) { this.cur.close(); this.cur = null; }
      try { this.dec.reset(); this.dec.configure(this.cfg); } catch (e) { }
      this.next = k; this.flushed = false; this.done = false;
    }
    /** returns a VideoFrame (owned by the source; valid until next call) for source time t (seconds) */
    async frameAt(t) {
      if (this.err) throw this.err;
      const tus = t * 1e6 + 500;
      if (this.cur && this.cur.timestamp > tus + 1e5) this._seekTo(t);
      if (!this.cur && this.next === 0 && t > 1) this._seekTo(t);
      let guard = 0;
      for (;;) {
        this.queue.sort((a, b) => a.timestamp - b.timestamp);
        // drop frames older than the best candidate
        while (this.queue.length && this.queue[0].timestamp <= tus) {
          if (this.cur) this.cur.close();
          this.cur = this.queue.shift();
        }
        if (this.queue.length || this.done) break;
        if (this.dec.decodeQueueSize > 8) { await U.backoff(2); }
        else await this._feed(6);
        if (++guard > 5000) break;
        if (this.err) throw this.err;
        if (this.next >= this.samples.length && !this.queue.length) { await this.dec.flush().catch(() => { }); this.done = true; }
      }
      if (!this.cur && this.queue.length) { this.cur = this.queue.shift(); }
      return this.cur;
    }
    close() { try { this.queue.forEach(f => f.close()); if (this.cur) this.cur.close(); this.dec && this.dec.state !== 'closed' && this.dec.close(); } catch (e) { } }
  }

  /** Fallback: frame-accurate seeking on a <video> element (slow but works everywhere). */
  class SeekSource {
    constructor(url) { this.url = url; this.rotation = 0; }
    async init() {
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
      v.src = this.url;
      await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error('video load failed')); setTimeout(res, 8000); });
      this.v = v;
      return this;
    }
    async frameAt(t) {
      const v = this.v;
      t = Math.min(Math.max(0, t), Math.max(0, (v.duration || 0) - 0.001));
      if (Math.abs(v.currentTime - t) > 0.0005) {
        await new Promise((res) => {
          let ok = false;
          const done = () => { if (ok) return; ok = true; res(); };
          v.addEventListener('seeked', () => { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => done()); else done(); setTimeout(done, 250); }, { once: true });
          v.currentTime = t;
          setTimeout(done, 3000);
        });
      }
      return v;
    }
    close() { try { this.v.removeAttribute('src'); this.v.load(); } catch (e) { } }
  }

  async function openSource(hash) {
    const blob = await Media.blob(hash);
    if (!blob) throw new Error('missing media');
    const meta = await Media.get(hash);
    if (has.vdec && has.frame && meta && meta.mp4) {
      try {
        const info = await MP4.probe(blob);
        if (info && info.video && info.video.codec) return await new DecoderSource(blob, info.video).init();
      } catch (e) { console.warn('decoder path failed, using seek', e); }
    }
    return await new SeekSource(await Media.url(hash)).init();
  }

  /* ---------- audio ---------- */
  let _ac = null;
  function decodeCtx() {
    if (!_ac) { const AC = window.AudioContext || window.webkitAudioContext; _ac = new AC(); }
    return _ac;
  }
  async function decodeAudio(blob) {
    const buf = await blob.arrayBuffer();
    const ctx = decodeCtx();
    return await new Promise((res, rej) => { try { const p = ctx.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } });
  }
  function wav(channelData, sampleRate) {
    const n = channelData[0].length, ch = channelData.length;
    const buf = new ArrayBuffer(44 + n * ch * 2), dv = new DataView(buf);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); dv.setUint32(4, 36 + n * ch * 2, true); ws(8, 'WAVE'); ws(12, 'fmt '); dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true); dv.setUint16(22, ch, true); dv.setUint32(24, sampleRate, true); dv.setUint32(28, sampleRate * ch * 2, true);
    dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * ch * 2, true);
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, channelData[c][i])); dv.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7FFF, true); o += 2; }
    return new Blob([buf], { type: 'audio/wav' });
  }
  /** WSOLA time-stretch (keeps pitch). rate>1 = faster. */
  function stretch(data, sr, rate) {
    if (Math.abs(rate - 1) < 0.01) return data;
    const win = Math.round(sr * 0.04), hop = Math.round(win / 2), tol = Math.round(sr * 0.01);
    const outLen = Math.floor(data.length / rate);
    const out = new Float32Array(outLen + win);
    const norm = new Float32Array(outLen + win);
    const w = new Float32Array(win); for (let i = 0; i < win; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (win - 1));
    let prev = 0;
    for (let o = 0; o + win < outLen; o += hop) {
      const ideal = Math.round(o * rate);
      let best = ideal, bestC = -Infinity;
      if (o > 0) {
        for (let d = -tol; d <= tol; d += 4) {
          const s = ideal + d; if (s < 0 || s + win >= data.length) continue;
          let c = 0; for (let i = 0; i < win; i += 8) c += data[s + i] * data[prev + hop + i];
          if (c > bestC) { bestC = c; best = s; }
        }
      }
      if (best + win >= data.length) break;
      for (let i = 0; i < win; i++) { out[o + i] += data[best + i] * w[i]; norm[o + i] += w[i]; }
      prev = best;
    }
    for (let i = 0; i < outLen; i++) if (norm[i] > 1e-3) out[i] /= norm[i];
    return out.subarray(0, outLen);
  }

  return { has, videoConfig, audioConfig, encodableResolutions, DecoderSource, SeekSource, openSource, decodeAudio, decodeCtx, wav, stretch };
})();

/* ---- 23_proxy.js ---- */
/* =====================================================================
   PROXIES (Smooth Mode) — light 540p copies of heavy videos for preview.
   Built in the background with WebCodecs; export always uses originals.
   ===================================================================== */
const Proxies = (() => {
  const state = new Map();    // hash -> 'queued'|'building'|'ready'|'unsupported'|'failed'
  const progress = new Map();
  const queue = [];
  let running = false;
  const ev = U.emitter();

  function tier() { return Settings.get('deviceTier') || U.deviceTier(); }
  function wanted(meta) {
    if (!meta || meta.kind !== 'video') return false;
    const mode = Settings.get('smoothMode');
    if (mode === 'off') return false;
    const short = Math.min(meta.w, meta.h);
    if (mode === 'always') return short > 540;
    // Auto: keep normal 1080p clips and long videos on the hardware decoder.
    // Proxies are only built for short 4K/high-fps clips where they actually help.
    if ((meta.dur || 0) > 60) return false;
    if ((meta.fps || 30) > 60) return true;
    const tr = tier();
    if (tr === 'high') return short > 1440;
    if (tr === 'low') return false;
    return short > 1080;
  }
  async function status(hash) {
    if (state.has(hash)) return state.get(hash);
    const rec = await DB.get('proxies', hash);
    const s = rec && rec.blob ? 'ready' : 'none';
    state.set(hash, s);
    return s;
  }
  const statusSync = (hash) => state.get(hash) || 'none';
  async function ensure(hash) {
    const meta = await Media.get(hash);
    if (!wanted(meta)) return;
    const s = await status(hash);
    if (s === 'ready' || s === 'queued' || s === 'building' || s === 'unsupported') return;
    if (!Codec.has.venc || !Codec.has.vdec || !meta.mp4) { state.set(hash, 'unsupported'); return; }
    state.set(hash, 'queued'); queue.push(hash); ev.emit('change', hash);
    pump();
  }
  async function pump() {
    if (running) return;
    running = true;
    while (queue.length) {
      const hash = queue.shift();
      state.set(hash, 'building'); ev.emit('change', hash);
      try { await build(hash); state.set(hash, 'ready'); }
      catch (e) { console.warn('proxy failed', e); state.set(hash, e && e.message === 'unsupported' ? 'unsupported' : 'failed'); }
      ev.emit('change', hash);
    }
    running = false;
  }
  async function build(hash) {
    const meta = await Media.get(hash);
    const blob = await Media.blob(hash);
    const info = await MP4.probe(blob);
    if (!info || !info.video || !info.video.codec) throw new Error('unsupported');
    const src = await new Codec.DecoderSource(blob, info.video).init().catch(() => { throw new Error('unsupported'); });
    const dispW = meta.w, dispH = meta.h;
    const sc = 540 / Math.min(dispW, dispH);
    let w = Math.round(dispW * sc), h = Math.round(dispH * sc); w += w % 2; h += h % 2;
    const fps = Math.min(30, meta.fps || 30);
    const cfg = await Codec.videoConfig(w, h, fps, 2500000);
    if (!cfg) { src.close(); throw new Error('unsupported'); }
    const mux = new MP4.Muxer({ video: { width: w, height: h, fps } });
    let encErr = null;
    const enc = new VideoEncoder({ output: (c, m) => mux.addVideo(c, m), error: (e) => { encErr = e; } });
    enc.configure(cfg);
    const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : U.canvas(w, h);
    const ctx = canvas.getContext('2d');
    const rot = (meta.rotation || 0) % 360;
    const total = Math.max(1, Math.floor(meta.dur * fps));
    const kfEvery = Math.max(1, Math.round(fps / 2));
    try {
      for (let i = 0; i < total; i++) {
        // Never fight the preview for the decoder/encoder while the user is playing.
        while (typeof Player !== 'undefined' && Player.isPlaying && Player.isPlaying()) await new Promise(r => setTimeout(r, 140));
        if (encErr) throw encErr;
        const t = i / fps;
        const f = await src.frameAt(t);
        if (f) {
          ctx.save();
          ctx.translate(w / 2, h / 2);
          ctx.rotate(rot * Math.PI / 180);
          const dw = (rot === 90 || rot === 270) ? h : w, dh = (rot === 90 || rot === 270) ? w : h;
          ctx.drawImage(f, -dw / 2, -dh / 2, dw, dh);
          ctx.restore();
        }
        const vf = new VideoFrame(canvas, { timestamp: Math.round(t * 1e6), duration: Math.round(1e6 / fps) });
        enc.encode(vf, { keyFrame: i % kfEvery === 0 });
        vf.close();
        while (enc.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 4));
        if (i % 15 === 0) { progress.set(hash, i / total); ev.emit('progress', hash, i / total); await new Promise(r => setTimeout(r, 0)); }
      }
      await enc.flush();
    } finally { src.close(); try { enc.close(); } catch (e) { } }
    const out = mux.finalize();
    await DB.put('proxies', hash, { hash, blob: out, w, h });
    Media.dropProxyUrl(hash);
  }
  async function clearAll() {
    await DB.clear('proxies');
    state.clear();
  }
  return { ensure, status, statusSync, wanted, clearAll, on: ev.on, progress };
})();

/* ---- 30_render.js ---- */
/* =====================================================================
   RENDERER — one WebGL2 compositor used by BOTH preview and export,
   so the exported video matches what you see.
   Convention: intermediate targets are y-down (row 0 = top); only the
   final present pass flips onto the canvas.
   ===================================================================== */
const Renderer = (() => {
  const VS_QUAD = `#version 300 es
in vec2 a;
uniform mat3 u_m; uniform vec2 u_res; uniform vec4 u_uv; uniform int u_rot;
out vec2 v_uv;
void main(){
  vec3 p = u_m * vec3(a, 1.0);
  gl_Position = vec4(p.xy / u_res * 2.0 - 1.0, 0.0, 1.0);
  vec2 q = a;
  if (u_rot == 1) q = vec2(q.y, 1.0 - q.x); else if (u_rot == 2) q = vec2(1.0 - q.x, 1.0 - q.y); else if (u_rot == 3) q = vec2(1.0 - q.y, q.x);
  v_uv = mix(u_uv.xy, u_uv.zw, q);
}`;
  const VS_FULL = `#version 300 es
in vec2 a; out vec2 v_uv; uniform int u_flip;
void main(){ vec2 c = a * 2.0 - 1.0; gl_Position = vec4(c, 0.0, 1.0); v_uv = u_flip == 1 ? vec2(a.x, 1.0 - a.y) : a; }`;
  const HEAD = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 o;
uniform sampler2D u_t; uniform vec2 u_size; uniform float u_time;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 unpre(vec4 c){ return c.a > 0.0 ? c.rgb / c.a : vec3(0.0); }
`;
  const FS = {
    tex: HEAD + `uniform float u_op; uniform vec4 u_tint; uniform int u_mode;
void main(){ vec4 c = texture(u_t, v_uv);
  if (u_mode == 1) { o = vec4(u_tint.rgb, 1.0) * c.a * u_tint.a * u_op; return; }
  o = c * u_op; }`,
    present: HEAD + `void main(){ vec4 c = texture(u_t, v_uv); o = vec4(c.rgb, 1.0); }`,
    solid: HEAD + `uniform vec4 u_col; void main(){ o = u_col; }`,
    comp: HEAD + `uniform sampler2D u_src; uniform int u_mode;
void main(){ vec4 d = texture(u_t, v_uv), s = texture(u_src, v_uv);
  if (u_mode == 0) { o = s + d * (1.0 - s.a); return; }
  if (u_mode == 1) { o = vec4(min(s.rgb + d.rgb, vec3(1.0)), s.a + d.a * (1.0 - s.a)); return; }
  vec3 cs = unpre(s), cb = unpre(d), B;
  if (u_mode == 2) B = cs + cb - cs * cb;
  else if (u_mode == 3) B = cs * cb;
  else if (u_mode == 4) B = mix(2.0 * cs * cb, 1.0 - 2.0 * (1.0 - cs) * (1.0 - cb), step(0.5, cb));
  else if (u_mode == 5) B = max(cs, cb);
  else B = min(cs, cb);
  o = vec4(s.rgb * (1.0 - d.a) + d.rgb * (1.0 - s.a) + s.a * d.a * B, s.a + d.a * (1.0 - s.a)); }`,
    color: HEAD + `uniform float u_bri, u_con, u_sat, u_exp, u_temp, u_tint, u_vib, u_sharp;
uniform float u_fsat, u_fcon, u_fbri, u_ftemp, u_ftint, u_ffade, u_fbw, u_fi; uniform vec3 u_fsh, u_fhi;
vec3 adj(vec3 c, float bri, float con, float sat, float ex, float temp, float tint){
  c *= exp2(ex); c += bri; c = (c - 0.5) * (1.0 + con) + 0.5;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.0 + sat);
  c.r += temp * 0.12; c.b -= temp * 0.12; c.g += tint * 0.10; return c; }
void main(){ vec4 s = texture(u_t, v_uv); if (s.a <= 0.0) { o = vec4(0.0); return; }
  vec3 c = s.rgb / s.a;
  if (u_sharp > 0.0) { vec2 px = 1.0 / u_size;
    vec3 b = (unpre(texture(u_t, v_uv + vec2(px.x, 0.0))) + unpre(texture(u_t, v_uv - vec2(px.x, 0.0))) + unpre(texture(u_t, v_uv + vec2(0.0, px.y))) + unpre(texture(u_t, v_uv - vec2(0.0, px.y)))) * 0.25;
    c += (c - b) * u_sharp * 2.0; }
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
  float l0 = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l0), c, 1.0 + u_vib * (1.0 - (mx - mn)));
  c = adj(c, u_bri, u_con, u_sat, u_exp, u_temp, u_tint);
  if (u_fi > 0.0) { vec3 f = adj(c, u_fbri, u_fcon, u_fsat, 0.0, u_ftemp, u_ftint);
    float L = dot(clamp(f, 0.0, 1.0), vec3(0.2126, 0.7152, 0.0722));
    f += u_fsh * (1.0 - smoothstep(0.0, 0.55, L)) + u_fhi * smoothstep(0.45, 1.0, L);
    f = mix(f, vec3(L), u_fbw); f = u_ffade + f * (1.0 - u_ffade); c = mix(c, f, u_fi); }
  o = vec4(clamp(c, 0.0, 1.0) * s.a, s.a); }`,
    lut: HEAD + `uniform sampler2D u_lut; uniform float u_lutSize, u_lutAmt;
vec3 lutSample(float r, float g, float b){ float N = u_lutSize; float x = (r + N * g + 0.5) / (N * N); float y = (b + 0.5) / N; return texture(u_lut, vec2(x, y)).rgb; }
void main(){ vec4 s = texture(u_t, v_uv); if (s.a <= 0.0) { o = vec4(0.0); return; } vec3 c = s.rgb / s.a;
  float N = u_lutSize; vec3 p = clamp(c, 0.0, 1.0) * (N - 1.0);
  vec3 i0 = floor(p); vec3 i1 = min(i0 + 1.0, vec3(N - 1.0)); vec3 f = p - i0;
  vec3 c00 = mix(lutSample(i0.r, i0.g, i0.b), lutSample(i1.r, i0.g, i0.b), f.r);
  vec3 c10 = mix(lutSample(i0.r, i1.g, i0.b), lutSample(i1.r, i1.g, i0.b), f.r);
  vec3 c01 = mix(lutSample(i0.r, i0.g, i1.b), lutSample(i1.r, i0.g, i1.b), f.r);
  vec3 c11 = mix(lutSample(i0.r, i1.g, i1.b), lutSample(i1.r, i1.g, i1.b), f.r);
  vec3 lc = mix(mix(c00, c10, f.g), mix(c01, c11, f.g), f.b);
  c = mix(c, lc, clamp(u_lutAmt, 0.0, 1.0)); o = vec4(clamp(c, 0.0, 1.0) * s.a, s.a); }`,
    blur: HEAD + `uniform vec2 u_dir; uniform float u_r;
void main(){ if (u_r < 0.5) { o = texture(u_t, v_uv); return; }
  float sigma = max(u_r * 0.5, 0.5); int n = int(min(ceil(u_r), 24.0)); float stp = u_r / float(n);
  vec4 acc = vec4(0.0); float ws = 0.0;
  for (int i = -24; i <= 24; i++) { if (i < -n || i > n) continue; float x = float(i) * stp; float w = exp(-x * x / (2.0 * sigma * sigma));
    acc += texture(u_t, v_uv + u_dir * x / u_size) * w; ws += w; }
  o = acc / ws; }`,
    dilate: HEAD + `uniform vec2 u_dir; uniform float u_r;
void main(){ float m = 0.0; int n = int(min(ceil(u_r), 24.0)); float stp = u_r / float(max(n, 1));
  for (int i = -24; i <= 24; i++) { if (i < -n || i > n) continue; m = max(m, texture(u_t, v_uv + u_dir * float(i) * stp / u_size).a); }
  o = vec4(m); }`,
    mblur: HEAD + `uniform vec2 u_vec;
void main(){ vec4 acc = vec4(0.0); for (int i = 0; i < 16; i++) { float k = float(i) / 15.0 - 0.5; acc += texture(u_t, v_uv + u_vec * k / u_size); } o = acc / 16.0; }`,
    zblur: HEAD + `uniform vec2 u_c; uniform float u_s;
void main(){ vec4 acc = vec4(0.0); for (int i = 0; i < 20; i++) { float k = 1.0 - u_s * 0.3 * float(i) / 19.0; acc += texture(u_t, u_c + (v_uv - u_c) * k); } o = acc / 20.0; }`,
    thresh: HEAD + `uniform float u_thr; uniform vec3 u_tint;
void main(){ vec4 c = texture(u_t, v_uv); vec3 rgb = unpre(c); float l = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
  float k = smoothstep(u_thr, min(1.0, u_thr + 0.25), l); o = vec4(rgb * u_tint * k * c.a, k * c.a); }`,
    addglow: HEAD + `uniform sampler2D u_g; uniform float u_k;
void main(){ vec4 b = texture(u_t, v_uv), g = texture(u_g, v_uv) * u_k; o = vec4(min(b.rgb + g.rgb, vec3(1.0)), clamp(b.a + max(g.r, max(g.g, g.b)), 0.0, 1.0)); o.rgb = min(o.rgb, vec3(o.a)); }`,
    /* ---- v3: general mask, wipe, grade, gradient, spectral, edge, long shadow, warp, mix ---- */
  mixtex: HEAD + `uniform sampler2D u_g; uniform float u_k;
void main(){ vec4 a = texture(u_t, v_uv), b = texture(u_g, v_uv); o = mix(a, b, clamp(u_k, 0.0, 1.0)); }`,
  glowsoft: HEAD + `uniform sampler2D u_g; uniform float u_k, u_alpha; uniform vec3 u_tint;
void main(){ vec4 b = texture(u_t, v_uv); vec4 g = texture(u_g, v_uv); vec3 gg = unpre(g);
  float l = dot(clamp(gg, 0.0, 1.0), vec3(0.2126, 0.7152, 0.0722));
  vec3 add = u_tint * (0.25 + l) * g.a * u_k;
  vec3 rgb = clamp(unpre(b) + add, 0.0, 1.0);
  o = vec4(rgb * b.a, b.a); }`,
  wipe: HEAD + `uniform float u_prog, u_soft, u_ang;
void main(){ vec4 c = texture(u_t, v_uv); float ca = cos(u_ang), sa = sin(u_ang);
  float x = clamp((v_uv.x - 0.5) * ca + (v_uv.y - 0.5) * sa + 0.5, 0.0, 1.0);
  float m = 1.0 - smoothstep(u_prog - u_soft, u_prog + u_soft, x);
  o = c * m; }`,
  mask2: HEAD + `uniform vec2 u_c, u_hs; uniform float u_mrot, u_feather, u_round, u_expand; uniform int u_shape, u_inv;
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float sdTri(vec2 p, vec2 p0, vec2 p1, vec2 p2){ vec2 e0=p1-p0,e1=p2-p1,e2=p0-p2,v0=p-p0,v1=p-p1,v2=p-p2;
  vec2 pq0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.0,1.0), pq1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.0,1.0), pq2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.0,1.0);
  float s=sign(e0.x*e2.y-e0.y*e2.x); vec2 d=min(min(vec2(dot(pq0,pq0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(pq1,pq1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(pq2,pq2),s*(v2.x*e2.y-v2.y*e2.x)));
  return -sqrt(d.x)*sign(d.y); }
float sdHeart(vec2 p){ p.x=abs(p.x); p.y = -p.y + 0.55; if(p.y+p.x>1.0) return length(p-vec2(0.25,0.75))-0.35355; vec2 q=vec2(p.x,-p.y); q=q-(0.5*max(q.x+q.y,0.0)); return length(q)*sign(q.x-q.y)*0.55; }
void main(){ vec4 s = texture(u_t, v_uv); if (!(u_inv == 0 || u_inv == 1)) { o = s; return; }
  vec2 p = (v_uv - u_c) / max(u_hs, vec2(0.0001));
  float ca=cos(-u_mrot), sa=sin(-u_mrot); p = vec2(p.x*ca - p.y*sa, p.x*sa + p.y*ca);
  float d;
  if (u_shape == 0) d = -p.x;
  else if (u_shape == 1) d = abs(p.x) - 1.0;
  else if (u_shape == 2) d = sdBox(p, vec2(1.0), min(0.999, max(0.0, u_round)));
  else if (u_shape == 3) d = length(p) - 1.0;
  else if (u_shape == 4) d = sdTri(p, vec2(0.0,1.0), vec2(-1.0,-0.8), vec2(1.0,-0.8)) * 0.65;
  else if (u_shape == 5) { float a = atan(p.y, p.x); float r = length(p); d = r - (0.68 + 0.32 * cos(5.0 * a + 1.5708)); }
  else if (u_shape == 6) d = sdHeart(p);
  else d = 0.16 - abs(p.x);
  d -= u_expand; float fe = max(0.0005, u_feather);
  float m = 1.0 - smoothstep(-fe, fe, d);
  if (u_inv == 1) m = 1.0 - m;
  o = s * m; }`,
  amgrade: HEAD + `uniform vec3 u_lift, u_gain, u_sh, u_hi; uniform float u_exp, u_con, u_sat, u_vib, u_temp, u_tint, u_fade, u_gamma, u_bw;
void main(){ vec4 s = texture(u_t, v_uv); if (s.a <= 0.0) { o = vec4(0.0); return; } vec3 c = unpre(s);
  c *= exp2(u_exp) * u_gain + u_lift;
  c = pow(max(c, 0.0001), vec3(1.0 / max(0.2, u_gamma)));
  c = (c - 0.5) * (1.0 + u_con) + 0.5;
  float l = dot(clamp(c,0.0,1.0), vec3(0.2126,0.7152,0.0722));
  c = mix(vec3(l), c, 1.0 + u_sat);
  c = mix(vec3(l), c, 1.0 + u_vib * (1.0 - (max(c.r,max(c.g,c.b)) - min(c.r,min(c.g,c.b)))));
  c += u_sh * (1.0 - smoothstep(0.0, 0.55, l)) + u_hi * smoothstep(0.45, 1.0, l);
  c.r += u_temp * 0.12; c.b -= u_temp * 0.12; c.g += u_tint * 0.10;
  float l2 = dot(clamp(c,0.0,1.0), vec3(0.2126,0.7152,0.0722)); c = mix(c, vec3(l2), clamp(u_bw, 0.0, 1.0));
  c = c * (1.0 - u_fade) + u_fade * 0.45;
  o = vec4(clamp(c, 0.0, 1.0) * s.a, s.a); }`,
  gradient: HEAD + `uniform vec3 u_c1, u_c2; uniform float u_ang, u_scale, u_alpha; uniform int u_mode;
void main(){ vec4 s = texture(u_t, v_uv); vec3 c = unpre(s); vec2 p = v_uv - 0.5; float ca = cos(u_ang), sa = sin(u_ang);
  float t = clamp((p.x * ca + p.y * sa) / max(0.05, u_scale) + 0.5, 0.0, 1.0);
  vec3 g = mix(u_c1, u_c2, t);
  if (u_mode == 1) c = 1.0 - (1.0 - c) * (1.0 - g * u_alpha);
  else if (u_mode == 2) c = mix(c, c * g * 2.0, u_alpha);
  else c = mix(c, g, u_alpha * 0.55);
  o = vec4(clamp(c, 0.0, 1.0) * s.a, s.a); }`,
  spectralmap: HEAD + `uniform vec3 u_c1, u_c2; uniform float u_thr, u_amt; uniform int u_mode;
void main(){ vec4 s = texture(u_t, v_uv); if (s.a <= 0.0) { o = vec4(0.0); return; } vec3 c = unpre(s);
  float l = dot(clamp(c,0.0,1.0), vec3(0.2126,0.7152,0.0722));
  if (u_mode == 1) { float k = smoothstep(u_thr, min(1.0, u_thr + 0.22), l); c = mix(c, c * u_c1 * k, u_amt); }
  else { vec3 m = mix(u_c1, u_c2, smoothstep(0.0, 1.0, l)); c = mix(c, m, u_amt); }
  o = vec4(clamp(c, 0.0, 1.0) * s.a, s.a); }`,
  edgeglow: HEAD + `uniform vec3 u_col; uniform float u_amt, u_width;
vec3 px(vec2 o){ return unpre(texture(u_t, v_uv + o)); }
void main(){ vec4 s = texture(u_t, v_uv); vec3 c = unpre(s); vec2 d = vec2(1.0 + u_width, 0.0) / u_size;
  float gx = dot(px(vec2(d.x,0.0)) - px(vec2(-d.x,0.0)), vec3(0.33));
  float gy = dot(px(vec2(0.0,d.y)) - px(vec2(0.0,-d.y)), vec3(0.33));
  float e = clamp(length(vec2(gx, gy)) * (1.2 + u_width), 0.0, 1.0) * u_amt;
  c = c + u_col * e; o = vec4(clamp(c, 0.0, 1.0) * s.a, s.a); }`,
  longshadow: HEAD + `uniform vec2 u_dir; uniform vec3 u_col; uniform float u_amt, u_len;
void main(){ vec4 s = texture(u_t, v_uv); vec3 c = unpre(s); vec4 acc = vec4(0.0);
  for (int i = 1; i <= 8; i++) { vec4 t = texture(u_t, v_uv - u_dir * u_len * float(i) / 8.0 / u_size); acc += t * (1.0 - float(i) / 9.0); }
  vec3 sh = u_col * (acc.a * 0.18);
  c = mix(c, c * (1.0 - u_amt) + sh * u_amt, 0.75); o = vec4(clamp(c, 0.0, 1.0) * s.a, s.a); }`,
  warp: HEAD + `uniform int u_mode; uniform vec2 u_center, u_dir; uniform float u_amt, u_freq, u_speed, u_scale;
void main(){ vec2 uv = v_uv; vec2 p = uv - u_center; float t = u_time * u_speed; float n = 0.0;
  if (u_mode == 0) { vec2 q = uv * max(0.2, u_scale); q = abs(mod(q, 2.0) - 1.0); uv = q; }
  else if (u_mode == 1) { uv.x += sin(uv.y * u_freq + t * 6.28) * u_amt * 0.01; uv.y += cos(uv.x * u_freq * 0.7 + t * 5.1) * u_amt * 0.004; }
  else if (u_mode == 2 || u_mode == 3) { float r = length(p) / max(0.05, u_scale); float k = u_mode == 2 ? -1.0 : 1.0; float f = k * u_amt * 0.02 / (0.25 + r * r); uv = u_center + p * (1.0 + f); }
  else if (u_mode == 4) { float r = length(p); float a = atan(p.y, p.x); float w = sin(r * u_freq * 2.0 - t * 7.0) * u_amt * 0.012; uv = u_center + vec2(cos(a), sin(a)) * (r + w); }
  else if (u_mode == 5) { n = sin(uv.y * u_freq + t * 3.1) * sin(uv.x * u_freq * 1.3 - t * 2.3); uv += vec2(sin(n * 4.0 + t), cos(n * 3.0)) * u_amt * 0.006; }
  else if (u_mode == 6) { float a = atan(p.y, p.x); float r = length(p); n = fract(sin(a * 17.0 + floor(r * u_freq * 5.0)) * 43758.5); uv += normalize(p + 0.0001) * (n - 0.5) * u_amt * 0.04; }
  else if (u_mode == 7) { uv = u_center + p * (1.0 - u_amt * 0.003); uv += u_dir * sin(uv.y * u_freq + t * 6.0) * 0.003; }
  else if (u_mode == 8) { uv.x += (uv.x - 0.5) * u_amt * 0.012 * sin(uv.y * u_freq + t * 4.0); }
  o = texture(u_t, clamp(uv, vec2(0.001), vec2(0.999))); }`,
  rgb: HEAD + `uniform vec2 u_off;
void main(){ vec2 d = u_off / u_size; vec4 r = texture(u_t, v_uv + d), g = texture(u_t, v_uv), b = texture(u_t, v_uv - d);
  float a = max(g.a, max(r.a, b.a)); o = vec4(r.r, g.g, b.b, a); }`,
    glitch: HEAD + `uniform float u_block, u_int, u_speed;
void main(){ float t = floor(u_time * u_speed); vec2 uv = v_uv;
  float row = floor(uv.y * u_size.y / u_block); float r = hash(vec2(row, t));
  if (r < u_int * 0.45) uv.x += (hash(vec2(row * 1.7, t + 3.1)) - 0.5) * u_int * 0.25;
  float cb = floor(uv.x * u_size.x / (u_block * 3.0)); float r2 = hash(vec2(cb, row + t));
  vec2 sh = vec2(u_int * 0.012, 0.0);
  vec4 c = texture(u_t, uv); float rr = texture(u_t, uv + sh).r, bb = texture(u_t, uv - sh).b;
  c = vec4(rr, c.g, bb, c.a);
  if (r2 > 1.0 - u_int * 0.06) c.rgb = vec3(hash(vec2(t, cb)), hash(vec2(cb, t)), 1.0) * c.a;
  o = c; }`,
    vhs: HEAD + `uniform float u_scan, u_noise, u_bleed, u_wob;
void main(){ vec2 uv = v_uv; float line = floor(uv.y * u_size.y / 2.0);
  uv.x += (sin(uv.y * 40.0 + u_time * 6.0) * 0.0025 + (hash(vec2(line, floor(u_time * 24.0))) - 0.5) * 0.004) * u_wob;
  vec2 bl = vec2(u_bleed * 3.0 / u_size.x, 0.0);
  vec4 g = texture(u_t, uv); float r = texture(u_t, uv + bl).r, b = texture(u_t, uv - bl).b;
  vec3 c = vec3(r, g.g, b);
  c *= 1.0 - u_scan * 0.28 * (0.5 + 0.5 * sin(uv.y * u_size.y * 1.5708));
  c += (hash(uv * u_size + u_time) - 0.5) * u_noise * 0.18 * g.a;
  o = vec4(clamp(c, 0.0, g.a), g.a); }`,
    grain: HEAD + `uniform float u_amt, u_gs;
void main(){ vec4 c = texture(u_t, v_uv); vec2 p = floor(v_uv * u_size / u_gs); float n = hash(p + fract(u_time * 7.13) * 91.7) - 0.5;
  vec3 rgb = unpre(c) + n * u_amt * 0.3; o = vec4(clamp(rgb, 0.0, 1.0) * c.a, c.a); }`,
    leak: HEAD + `uniform float u_int, u_spd; uniform vec3 u_c1, u_c2;
void main(){ vec4 c = texture(u_t, v_uv); vec3 rgb = unpre(c); float t = u_time * u_spd; vec2 a = vec2(u_size.x / u_size.y, 1.0);
  vec2 p1 = vec2(0.15 + 0.35 * sin(t * 0.7), 0.2 + 0.3 * cos(t * 0.5)), p2 = vec2(0.85 + 0.2 * cos(t * 0.6), 0.75 + 0.25 * sin(t * 0.8));
  float d1 = length((v_uv - p1) * a), d2 = length((v_uv - p2) * a);
  vec3 L = u_c1 * smoothstep(0.75, 0.0, d1) + u_c2 * smoothstep(0.6, 0.0, d2) * 0.8;
  rgb = 1.0 - (1.0 - rgb) * (1.0 - clamp(L * u_int, 0.0, 1.0)); o = vec4(rgb * c.a, c.a); }`,
    vignette: HEAD + `uniform float u_amt, u_soft;
void main(){ vec4 c = texture(u_t, v_uv); vec2 d = (v_uv - 0.5) * vec2(u_size.x / u_size.y, 1.0); float r = length(d) * 1.25;
  float v = 1.0 - smoothstep(0.85 - u_soft * 0.6, 1.05, r); o = vec4(c.rgb * mix(1.0, v, u_amt), c.a); }`,
    chroma: HEAD + `uniform vec3 u_key; uniform float u_tol, u_soft, u_spill;
vec2 cbcr(vec3 c){ return vec2(-0.1687 * c.r - 0.3313 * c.g + 0.5 * c.b, 0.5 * c.r - 0.4187 * c.g - 0.0813 * c.b); }
void main(){ vec4 s = texture(u_t, v_uv); vec3 c = unpre(s);
  float d = distance(cbcr(c), cbcr(u_key)); float tol = u_tol * 0.35; float a = smoothstep(tol, tol + u_soft * 0.25 + 0.001, d);
  vec3 k = normalize(u_key + 0.0001); float kmax = max(k.r, max(k.g, k.b));
  if (kmax == k.g) c.g = mix(c.g, min(c.g, max(c.r, c.b)), u_spill); else if (kmax == k.b) c.b = mix(c.b, min(c.b, max(c.r, c.g)), u_spill); else c.r = mix(c.r, min(c.r, max(c.g, c.b)), u_spill);
  float A = s.a * a; o = vec4(c * A, A); }`,
    mask: HEAD + `uniform int u_shape; uniform vec2 u_c, u_hs; uniform float u_fe; uniform int u_inv;
void main(){ vec4 s = texture(u_t, v_uv); vec2 p = (v_uv - u_c) / max(u_hs, vec2(0.0001)); float d;
  if (u_shape == 0) d = length(p); else if (u_shape == 1) d = max(abs(p.x), abs(p.y));
  else { vec2 q = abs(p) - vec2(0.75); d = length(max(q, 0.0)) / 0.25 * 0.25 + 0.75 + min(max(q.x, q.y), 0.0); }
  float m = 1.0 - smoothstep(1.0 - u_fe, 1.0 + u_fe * 0.2, d); if (u_inv == 1) m = 1.0 - m; o = s * m; }`,
    flash: HEAD + `uniform vec3 u_col; uniform float u_amt;
void main(){ vec4 c = texture(u_t, v_uv); o = vec4(mix(c.rgb, u_col * c.a, u_amt), c.a); }`,
    film: HEAD + `uniform float u_grain, u_vig, u_flick, u_speed;
void main(){ vec4 c = texture(u_t, v_uv); vec2 p = floor(v_uv * u_size); float n = hash(p + fract(u_time * u_speed * 1.37) * 97.3) - 0.5;
  vec3 rgb = unpre(c) + n * u_grain * 0.36;
  float fl = 1.0 - u_flick * 0.34 * (0.5 + 0.5 * sin(u_time * u_speed * 7.0));
  vec2 d = (v_uv - 0.5) * vec2(u_size.x / u_size.y, 1.0); float v = smoothstep(0.95, 0.28, length(d));
  rgb *= mix(1.0, v, u_vig) * fl; o = vec4(clamp(rgb, 0.0, 1.0) * c.a, c.a); }`,
  };

  function create(canvas, opts = {}) {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: false, antialias: false, preserveDrawingBuffer: !!opts.preserve, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 not available');
    const progs = {};
    function compile(type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s));
      return s;
    }
    function prog(name, vs, fs) {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link ' + name + ': ' + gl.getProgramInfoLog(p));
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(p, i); u[inf.name.replace('[0]', '')] = gl.getUniformLocation(p, inf.name); }
      progs[name] = { p, u };
    }
    function initGL() {
      prog('quad', VS_QUAD, FS.tex);
      for (const k in FS) if (k !== 'tex') prog(k, VS_FULL, FS[k]);
      const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    }
    initGL();

    /* ---------- textures & targets ---------- */
    function newTex(w, h) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (w && h) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      return t;
    }
    const pool = [];
    function target(w, h) {
      w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
      const i = pool.findIndex(t => !t.busy && t.w === w && t.h === h);
      if (i >= 0) { pool[i].busy = true; return pool[i]; }
      const tex = newTex(w, h);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const t = { tex, fb, w, h, busy: true };
      pool.push(t);
      if (pool.length > 48) { const f = pool.findIndex(x => !x.busy); if (f >= 0) { const d = pool.splice(f, 1)[0]; gl.deleteTexture(d.tex); gl.deleteFramebuffer(d.fb); } }
      return t;
    }
    const release = (t) => { if (t && t.fb) t.busy = false; };
    function bindTarget(t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height); }
    function clear(t, r = 0, g = 0, b = 0, a = 0) { bindTarget(t); gl.disable(gl.BLEND); gl.clearColor(r, g, b, a); gl.clear(gl.COLOR_BUFFER_BIT); }

    const lutGl = new Map();
    function lutTex(id) {
      const info = (typeof Luts !== 'undefined') ? Luts.runtime(id) : null;
      if (!info) return null;
      const key = id + ':' + info.version;
      let e = lutGl.get(id);
      if (!e || e.key !== key) {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, info.size * info.size, info.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, info.rgba);
        if (e) gl.deleteTexture(e.tex);
        e = { tex: t, key, size: info.size }; lutGl.set(id, e);
      }
      return e;
    }
    /** full-screen pass: src texture → dst target */
    function pass(name, src, dst, uniforms = {}, extra) {
      const P = progs[name];
      bindTarget(dst); gl.disable(gl.BLEND); gl.useProgram(P.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform1i(P.u.u_t, 0);
      if (P.u.u_size) gl.uniform2f(P.u.u_size, src.w, src.h);
      if (P.u.u_flip) gl.uniform1i(P.u.u_flip, uniforms.u_flip || 0);
      if (extra) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, extra.tex.tex); gl.uniform1i(P.u[extra.name], 1); }
      for (const k in uniforms) {
        const loc = P.u[k]; if (!loc || k === 'u_flip') continue;
        const v = uniforms[k];
        if (typeof v === 'number') { if (k === 'u_mode' || k === 'u_shape' || k === 'u_inv' || k === 'u_rot') gl.uniform1i(loc, v); else gl.uniform1f(loc, v); }
        else if (v.length === 2) gl.uniform2fv(loc, v); else if (v.length === 3) gl.uniform3fv(loc, v); else if (v.length === 4) gl.uniform4fv(loc, v);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    /** draw a textured quad with matrix m (unit quad → target px) */
    function quad(src, dst, m, o = {}) {
      const P = progs.quad;
      bindTarget(dst); gl.useProgram(P.p);
      if (o.blend === false) gl.disable(gl.BLEND); else { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform1i(P.u.u_t, 0);
      gl.uniformMatrix3fv(P.u.u_m, false, m);
      gl.uniform2f(P.u.u_res, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height);
      gl.uniform4fv(P.u.u_uv, o.uv || [0, 0, 1, 1]);
      gl.uniform1i(P.u.u_rot, o.rot || 0);
      gl.uniform1f(P.u.u_op, o.op === undefined ? 1 : o.op);
      gl.uniform4fv(P.u.u_tint, o.tint || [1, 1, 1, 1]);
      gl.uniform1i(P.u.u_mode, o.mode || 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);
    }
    /** 3x3 column-major affine helpers */
    const mul = (a, b) => [
      a[0] * b[0] + a[3] * b[1] + a[6] * b[2], a[1] * b[0] + a[4] * b[1] + a[7] * b[2], a[2] * b[0] + a[5] * b[1] + a[8] * b[2],
      a[0] * b[3] + a[3] * b[4] + a[6] * b[5], a[1] * b[3] + a[4] * b[4] + a[7] * b[5], a[2] * b[3] + a[5] * b[4] + a[8] * b[5],
      a[0] * b[6] + a[3] * b[7] + a[6] * b[8], a[1] * b[6] + a[4] * b[7] + a[7] * b[8], a[2] * b[6] + a[5] * b[7] + a[8] * b[8]];
    const T = (x, y) => [1, 0, 0, 0, 1, 0, x, y, 1];
    const S = (x, y) => [x, 0, 0, 0, y, 0, 0, 0, 1];
    const R = (deg) => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [c, s, 0, -s, c, 0, 0, 0, 1]; };
    const K = (kx, ky) => [1, Math.tan(ky * Math.PI / 180), 0, Math.tan(kx * Math.PI / 180), 1, 0, 0, 0, 1];

    /* ---------- per-layer source textures ---------- */
    const cache = new Map(); // layerId -> {tex, key, w, h}
    function uploadTo(entry, img, w, h) {
      gl.bindTexture(gl.TEXTURE_2D, entry.tex);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); entry.w = w; entry.h = h; entry.ok = true; }
      catch (e) { entry.ok = false; }
    }
    function layerTex(id) {
      let e = cache.get(id);
      if (!e) { e = { tex: newTex(0, 0), key: null, w: 1, h: 1, ok: false }; cache.set(id, e); }
      e.seen = frameNo;
      return e;
    }
    let frameNo = 0;
    function gcCache() {
      for (const [id, e] of cache) if (frameNo - e.seen > 240) { gl.deleteTexture(e.tex); cache.delete(id); }
    }

    /* ---------- placeholder / missing art ---------- */
    function placeholderCanvas(label, sub, w, h, missing) {
      const c = U.canvas(w, h), x = c.getContext('2d');
      x.fillStyle = missing ? '#2a1214' : '#131D2E'; x.fillRect(0, 0, w, h);
      x.strokeStyle = missing ? '#F87171' : '#4a4a57'; x.lineWidth = Math.max(2, w / 160); x.setLineDash([w / 40, w / 60]);
      x.strokeRect(x.lineWidth, x.lineWidth, w - 2 * x.lineWidth, h - 2 * x.lineWidth);
      x.setLineDash([]);
      x.fillStyle = missing ? '#F87171' : '#22D3EE';
      const fs = Math.max(12, Math.min(w, h) / 12);
      x.font = `600 ${fs}px Poppins, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(label, w / 2, h / 2 - (sub ? fs * 0.7 : 0));
      if (sub) { x.fillStyle = '#B7C4D9'; x.font = `400 ${fs * 0.55}px Poppins, sans-serif`; wrapText(x, sub, w / 2, h / 2 + fs * 0.5, w * 0.8, fs * 0.75); }
      return c;
    }
    function wrapText(x, s, cx, y, maxW, lh) {
      const words = s.split(/\s+/); let line = ''; let n = 0;
      for (const w of words) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { x.fillText(line, cx, y + n * lh); line = w; n++; if (n > 3) return; } else line = t; }
      if (line) x.fillText(line, cx, y + n * lh);
    }

    /** source for a visual layer at local time → {tex(target-like), uv, rot, cw, ch} (cw/ch in project px) */
    function source(p, l, tl, env, scale) {
      const e = layerTex(l.id);
      const W = p.width, H = p.height;
      if (l.type === 'video' || l.type === 'image') {
        const meta = Media.cached(l.media);
        if (!meta) {
          const key = 'missing:' + l.media;
          if (e.key !== key) { const c = placeholderCanvas('Media missing', 'Relink', 640, Math.round(640 * H / W), true); uploadTo(e, c, c.width, c.height); e.key = key; }
          return { tex: { tex: e.tex, w: e.w, h: e.h }, uv: [0, 0, 1, 1], rot: 0, cw: W, ch: H };
        }
        const box = M.mediaBox(p, l, meta.w, meta.h);
        const c = l.crop || { l: 0, t: 0, r: 0, b: 0 };
        const uv = [c.l, c.t, 1 - c.r, 1 - c.b];
        if (l.type === 'image') {
          const bmp = Media.bitmapSync(l.media);
          if (bmp && e.key !== 'img:' + l.media) { uploadTo(e, bmp, bmp.width || bmp.naturalWidth, bmp.height || bmp.naturalHeight); e.key = 'img:' + l.media; }
          if (e.key !== 'img:' + l.media) return null;
          return { tex: { tex: e.tex, w: e.w, h: e.h }, uv, rot: 0, cw: box.w, ch: box.h };
        }
        const fr = env.frame ? env.frame(l, M.srcAt(l, tl)) : null;
        if (fr && fr.img) { uploadTo(e, fr.img, fr.w, fr.h); e.key = 'vid'; e.rot = fr.rot || 0; }
        if (!e.ok || e.key !== 'vid') return null;
        return { tex: { tex: e.tex, w: e.w, h: e.h }, uv, rot: e.rot || 0, cw: box.w, ch: box.h };
      }
      if (l.type === 'placeholder') {
        const full = l.fit !== 'fit';
        const cw = full ? W : W * 0.6, ch = full ? H : H * 0.6;
        const key = 'ph:' + l.ph.label + (l.ph.hint || '') + cw + 'x' + ch;
        if (e.key !== key) { const pw = 480, ph = Math.round(480 * ch / cw); const c = placeholderCanvas(l.ph.label || 'Slot', l.ph.hint || (l.ph.kind === 'image' ? 'Photo appears here' : 'Clip appears here'), pw, ph, false); uploadTo(e, c, pw, ph); e.key = key; }
        return { tex: { tex: e.tex, w: e.w, h: e.h }, uv: [0, 0, 1, 1], rot: 0, cw, ch };
      }
      if (l.type === 'solid') {
        const key = 'solid:' + l.solid.color;
        if (e.key !== key) { const c = U.canvas(4, 4), x = c.getContext('2d'); x.fillStyle = l.solid.color; x.fillRect(0, 0, 4, 4); uploadTo(e, c, 4, 4); e.key = key; }
        return { tex: { tex: e.tex, w: e.w, h: e.h }, uv: [0.25, 0.25, 0.75, 0.75], rot: 0, cw: W, ch: H };
      }
      if (l.type === 'text' || l.type === 'caption' || l.type === 'shape') {
        const r = l.type === 'shape' ? TextR.shape(l, scale) : TextR.raster(p, l, tl, scale);
        if (!r) return null;
        if (e.key !== r.key) { uploadTo(e, r.canvas, r.canvas.width, r.canvas.height); e.key = r.key; }
        return { tex: { tex: e.tex, w: e.w, h: e.h }, uv: [0, 0, 1, 1], rot: 0, cw: r.cw, ch: r.ch };
      }
      return null;
    }

    /* ---------- effects helpers ---------- */
    function blurTex(src, r) {
      let cur = src, owned = [], scale = 1;
      while (r / scale > 24 && cur.w > 32 && cur.h > 32) {
        const d = target(cur.w / 2, cur.h / 2); pass('blur', cur, d, { u_dir: [0, 0], u_r: 0 }); owned.push(d); cur = d; scale *= 2;
      }
      const a = target(cur.w, cur.h), b = target(cur.w, cur.h);
      pass('blur', cur, a, { u_dir: [1, 0], u_r: r / scale });
      pass('blur', a, b, { u_dir: [0, 1], u_r: r / scale });
      release(a); owned.forEach(release);
      return b;
    }
    function padTex(src, padX, padY) {
      const d = target(src.w + 2 * padX, src.h + 2 * padY);
      clear(d);
      quad(src, d, mul(T(padX, padY), S(src.w, src.h)), { blend: false });
      return d;
    }

    /** transform + opacity deltas from Move/Opacity effects and transitions */
    function fxState(p, l, tl, beats) {
      const s = { dx: 0, dy: 0, drot: 0, ds: 1, op: 1, flash: null, glitch: 0, mblur: null, blur: 0, flipX: 1, flipY: 1, sxF: 1, pack: 1 };
      const T0 = l.start + tl;
      const TAU = Math.PI * 2;
      const powerK = (f) => ({ subtle: 0.42, medium: 0.75, strong: 1.08 }[f.p.power || 'medium'] || 0.75);
      const easeOut = (x) => U.ease('out', x), easeIO = (x) => U.ease('inout', x);
      const pulse = (trigger, every, dur) => {
        let ts;
        if (trigger === 'once') ts = tl;
        else if (trigger === 'every') ts = tl % Math.max(0.05, every);
        else if (trigger === 'beats') { let last = -1; for (const b of beats) { if (b <= T0 + 1e-4) last = b; else break; } if (last < 0) return 0; ts = T0 - last; }
        else return 1;
        if (ts < 0 || ts > dur) return 0;
        const a = dur * 0.3;
        return ts < a ? easeOut(ts / a) : 1 - easeIO((ts - a) / (dur - a));
      };
      // Auto-cover: main-track clips stay full-frame during transform effects (no black edges).
      // coverBase is how much extra scale is needed right now to make this layer cover the canvas.
      const coverBase = (() => {
        if (!l || !p.main.includes(l)) return 0;
        if (l.type === 'placeholder') return l.fit === 'fit' ? 1.667 : 1;
        if (l.type !== 'video' && l.type !== 'image') return 0;
        const meta = l.media ? Media.cached(l.media) : null;
        if (!meta) return 0;
        const box = M.mediaBox(p, l, meta.w, meta.h);
        const covX = Math.abs(l.tr.sx || 1) * box.w / p.width;
        const covY = Math.abs(l.tr.sy || 1) * box.h / p.height;
        return Math.max(1 / Math.max(0.05, covX), 1 / Math.max(0.05, covY), 1);
      })();
      let coverReq = false;
      const pk = U.clamp(p.width / 1080, 0.55, 2.5); // pixel params scale with project resolution
      for (const f of l.fx || []) {
        const P = (k) => M.fxParam(f, k, tl);
        const coverOn = () => P('cover') !== false;
        switch (f.id) {
          case 'fx_shake': {
            const trig = P('trigger'), pkK = pk * powerK(f);
            const pulseK = trig === 'beats' ? pulse('beats', 0, P('pulse')) : 1;
            const amp = P('intensity') * 1.05 * pkK * pulseK;
            if (amp > 0.01) {
              const fr = P('frequency');
              s.dx += amp * U.noise1(tl * fr, 1); s.dy += amp * 0.82 * U.noise1(tl * fr, 2);
              s.drot += P('rotation') * 0.8 * pkK * U.noise1(tl * fr * 0.85, 3);
              // tiny breathing zoom keeps the frame natural like CapCut shake
              s.ds *= 1 + 0.012 * pkK * U.noise1(tl * fr * 0.5, 4);
              if (amp > 0.05 && coverOn()) coverReq = true;
            }
            break;
          }
          case 'fx_zoom_punch': s.ds *= 1 + (P('amount') / 100 - 1) * 1.45 * pulse(P('trigger'), P('every'), P('duration')); break;
          case 'fx_swing': { const a = P('angle') * Math.sin(TAU * P('speed') * tl); s.drot += a; if (Math.abs(a) > 0.05 && coverOn()) coverReq = true; break; }
          case 'fx_oscillate': { const w = TAU * P('speed') * tl, dist = P('distance'), ax = P('axis');
            const dd = dist * 1.6 * pk;
            if (ax === 'x') s.dx += dd * Math.sin(w); else if (ax === 'y') s.dy += dd * Math.sin(w); else { s.dx += dd * Math.sin(w); s.dy += dd * Math.cos(w); }
            if (dist > 0.2 && coverOn()) coverReq = true;
            break; }
          case 'fx_spin': { const r = P('speed') * tl; s.drot += r; if (Math.abs(P('speed')) > 0.1 && coverOn()) coverReq = true; break; }
          case 'fx_fade': { const fi = P('in'), fo = P('out'); if (fi > 0) s.op *= U.clamp(tl / fi, 0, 1); if (fo > 0) s.op *= U.clamp((l.dur - tl) / fo, 0, 1); break; }
          case 'fx_flicker': { const k = P('intensity') / 100; const n = 0.5 + 0.5 * U.noise1(tl * P('speed') * 2, 7); s.op *= 1 - k * (n > 0.55 ? 1 : n * 0.6); break; }
          case 'fx_flash': { const a = (P('amount') / 100) * pulse(P('trigger'), P('every'), P('duration')); if (a > 0.001) s.flash = { col: U.hexTo01(f.p.color || '#FFFFFF'), amt: a }; break; }

          /* ---------- InShot-style effect pack ---------- */
          case 'fx_ins_zoom': {
            const intv = Math.max(0.1, P('interval')), u = (tl % intv) / intv;
            const k = P('ease') === 'punch' ? Math.pow(0.5 - 0.5 * Math.cos(u * TAU), 2) : 0.5 - 0.5 * Math.cos(u * TAU);
            s.ds *= 1 + Math.min(0.85, (P('strength') / 100) * 1.35) * k;
            break;
          }
          case 'fx_ins_slow_zoom': {
            const u = U.clamp(tl / Math.max(0.01, l.dur), 0, 1);
            const e = P('curve') === 'linear' ? u : easeIO(u), str = Math.min(1.2, (P('strength') / 100) * 1.25);
            s.ds *= P('direction') === 'out' ? (1 + str - str * e) : (1 + str * e);
            break;
          }
          case 'fx_ins_jump_zoom': {
            const intv = Math.max(0.1, P('interval')), u = (tl % intv) / intv, bounce = !!f.p.bounce;
            let k;
            if (bounce) k = u < 0.22 ? easeOut(u / 0.22) : (u < 0.82 ? 1 : 1 - easeIO((u - 0.82) / 0.18));
            else k = u < 0.22 ? easeOut(u / 0.22) : 1;
            s.ds *= 1 + Math.min(0.9, (P('strength') / 100) * 1.3) * k;
            break;
          }
          case 'fx_ins_zoom_out': {
            const intv = Math.max(0.1, P('interval')), u = (tl % intv) / intv;
            const k = 0.5 - 0.5 * Math.cos(u * TAU);
            s.ds *= 1 + Math.min(0.85, (P('strength') / 100) * 1.3) * (1 - k);
            break;
          }
          case 'fx_ins_focus': {
            const intv = Math.max(0.1, P('interval')), u = (tl % intv) / intv;
            const k = Math.pow(0.5 - 0.5 * Math.cos(u * TAU), 2);
            s.blur = Math.max(s.blur, P('blur') * 1.3 * k);
            s.ds *= 1 + Math.min(0.5, (P('strength') / 100) * 1.3) * k;
            if (coverOn()) coverReq = true;
            break;
          }
          case 'fx_ins_cam_shake': {
            const fr = P('speed'), amp = P('intensity') * 1.05 * pk * powerK(f);
            if (amp > 0.05) { s.dx += amp * 0.72 * U.noise1(tl * fr, 31); s.dy += amp * 0.5 * U.noise1(tl * fr, 32); s.drot += P('rotation') * 0.8 * powerK(f) * U.noise1(tl * fr * 0.8, 33); if (coverOn()) coverReq = true; }
            break;
          }
          case 'fx_ins_tremble': {
            const fr = P('speed'), amp = P('intensity') * 1.0 * pk * powerK(f);
            if (amp > 0.05) { s.dx += amp * U.noise1(tl * fr, 41); s.dy += amp * U.noise1(tl * fr, 42); s.drot += P('rotation') * 0.7 * powerK(f) * U.noise1(tl * fr, 43); if (coverOn()) coverReq = true; }
            break;
          }
          case 'fx_ins_thrill': {
            const intv = Math.max(0.1, P('interval')), dur = Math.min(intv * 0.9, Math.max(0.03, P('duration'))), ph = tl % intv;
            if (ph < dur) { const k = Math.sin((ph / dur) * Math.PI); const str = P('strength') / 100; s.glitch = Math.max(s.glitch, k * str); s.ds *= 1 + 0.09 * k; s.drot += 2.2 * k * Math.sin(tl * 62); if (coverOn() && k > 0.03) coverReq = true; }
            break;
          }
          case 'fx_ins_glitch': {
            const intv = Math.max(0.1, P('interval')), dur = Math.min(intv * 0.9, Math.max(0.02, P('duration'))), ph = tl % intv;
            if (ph < dur) { const k = Math.sin((ph / dur) * Math.PI); s.glitch = Math.max(s.glitch, k * (P('strength') / 100)); }
            break;
          }
          case 'fx_ins_roll': {
            const intv = Math.max(0.1, P('interval')), ang = P('angle');
            if (P('mode') === 'spin') { s.drot += ang * (tl / intv); if (Math.abs(ang) > 0.1 && coverOn()) coverReq = true; }
            else {
              const u = (tl % intv) / intv, k = 0.5 - 0.5 * Math.cos(u * TAU);
              s.drot += ang * k; if (Math.abs(ang) > 0.1 && k > 0.01 && coverOn()) coverReq = true;
            }
            break;
          }
          case 'fx_ins_strobe': {
            const hz = Math.max(0.5, P('speed'));
            const k = Math.pow(0.5 + 0.5 * Math.sin(TAU * tl * hz), 5);
            if (k > 0.04) s.flash = { col: U.hexTo01(f.p.color || '#FFFFFF'), amt: U.clamp((P('amount') / 100) * k, 0, 1) };
            break;
          }
          case 'fx_ins_flow': {
            const w = TAU * P('speed') * tl, str = Math.min(0.5, (P('strength') / 100) * 1.4), sway = P('sway') * 1.45 * pk;
            s.ds *= 1 + str * (0.5 + 0.5 * Math.sin(w * 2));
            s.dx += sway * Math.sin(w); s.dy += sway * 0.5 * Math.cos(w * 1.3);
            s.drot += str * 2.3 * Math.sin(w);
            if (coverOn()) coverReq = true;
            break;
          }
          case 'fx_ins_flip': {
            const intv = Math.max(0.1, P('interval')), dur = Math.min(intv * 0.8, Math.max(0.05, P('duration'))), ph = tl % intv;
            if (ph < dur) { const p = ph / dur; const c = Math.cos(p * Math.PI); s.flipX *= c; s.ds *= 1 + 0.05 * Math.sin(p * Math.PI); }
            break;
          }
          case 'fx_ins_multi': {
            const intv = Math.max(0.1, P('interval')), u = (tl % intv) / intv, n = Math.max(1, Math.round(P('pulses')));
            const wave = 0.5 - 0.5 * Math.cos(u * TAU * n);
            const k = Math.pow(wave, 2);
            s.ds *= 1 + Math.min(0.8, (P('strength') / 100) * 1.4) * k;
            s.drot += 1.7 * Math.sin(u * TAU * n) * k;
            if (coverOn()) coverReq = true;
            break;
          }
          case 'fx_ins_node': {
            const w = TAU * P('speed') * tl;
            const orbit = P('orbit') * 1.7 * pk;
            s.dx += orbit * Math.cos(w); s.dy += orbit * 0.62 * Math.sin(w);
            s.drot += P('rotation') * 1.45 * Math.sin(w + 0.6);
            s.ds *= 1 + Math.min(0.5, (P('zoom') / 100) * 1.4) * (0.5 + 0.5 * Math.sin(w * 2));
            if (coverOn()) coverReq = true;
            break;
          }
          case 'fx_ins_whirl': {
            const w = TAU * P('speed') * tl, ang = P('angle') * Math.PI / 180;
            const rr = P('radius') * 1.8 * pk;
            s.dx += rr * Math.cos(w); s.dy += rr * Math.sin(w);
            s.drot += (P('angle') / 3.4) * Math.sin(w + ang * 0.2);
            if (coverOn()) coverReq = true;
            break;
          }
          case 'fx_ins_left': {
            const intv = Math.max(0.1, P('interval')), u = (tl % intv) / intv;
            s.dx -= P('distance') * 1.9 * pk * Math.sin(u * TAU);
            if (P('distance') > 0.2 && coverOn()) coverReq = true;
            break;
          }
          case 'fx_ins_flutter': {
            const w = TAU * P('speed') * tl;
            const fi = P('intensity') * 2.0 * pk;
            s.dx += fi * Math.sin(w); s.dy += fi * 0.5 * Math.sin(w * 1.7 + 1);
            s.ds *= 1 + Math.min(0.45, (P('zoom') / 100) * 1.5) * (0.5 + 0.5 * Math.sin(w * 2));
            s.drot += 1.15 * Math.sin(w);
            if (coverOn()) coverReq = true;
            break;
          }
          case 'fx_ins_bass': {
            const intv = Math.max(0.1, P('interval')), u = (tl % intv) / intv;
            const k = Math.pow(1 - u, 2.4);
            s.ds *= 1 + Math.min(0.75, (P('strength') / 100) * 1.35) * k; s.dy -= P('shake') * 1.8 * pk * k;
            if (coverOn() && k > 0.01) coverReq = true;
            break;
          }
          case 'fx_ins_leap': {
            const intv = Math.max(0.1, P('interval')), dur = Math.min(intv * 0.9, Math.max(0.05, P('duration'))), ph = tl % intv;
            if (ph < dur) { const k = Math.sin((ph / dur) * Math.PI); s.ds *= 1 + Math.min(0.8, (P('strength') / 100) * 1.3) * k; s.dy -= 34 * pk * k; if (coverOn() && k > 0.02) coverReq = true; }
            break;
          }
          /* ---------- Alight Motion-style motion effects (v3) ---------- */
          case 'am_fade': { const fi = Math.max(0, P('inTime')), fo = Math.max(0, P('outTime')); if (fi > 0) s.op *= U.clamp(tl / fi, 0, 1); if (fo > 0) s.op *= U.clamp((l.dur - tl) / fo, 0, 1); break; }
          case 'am_flicker2': { const k = P('mag') / 100, n = 0.5 + 0.5 * U.noise1(tl * P('freq'), 17); s.op *= 1 - k * (n > 0.5 ? 1 : n * 0.5); break; }
          case 'am_blink2': { const f = Math.max(0.2, P('freq') || 2); s.op *= 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(TAU * tl * f), 2); break; }
          case 'am_oscillate3': { const w = TAU * P('speed') * tl, dd = P('amp') * pk; s.dx += dd * Math.sin(w); s.dy += dd * 0.45 * Math.cos(w * 0.7); if (coverOn()) coverReq = true; break; }
          case 'am_magnifybg': { const k = P('zoom') / 100; s.ds *= 1 + k * 0.01 * (0.5 + 0.5 * Math.sin(TAU * tl * Math.max(0.1, P('speed') || 0.4))); if (coverOn()) coverReq = true; break; }
          case 'am_stretchsegment': { const k = P('amount') / 100 * 0.12; s.syV = (s.syV || 1) * (1 + k * Math.sin(TAU * tl * Math.max(0.2, P('speed') || 0.6))); break; }
          case 'am_rgbsep': { const k = (0.25 + 0.75 * Math.abs(U.noise1(tl * 9, 5))) * P('offset') * pk; s.rgbSep = Math.max(s.rgbSep || 0, k); break; }
          case 'am_wipe2': break; // shader pass
        }
      }
      /* ---------- v3 layer animations: In / Out / Loop / Combo ---------- */
      (function layerAnims() {
        const A = l.anim || {};
        const W = p.width, Hh = p.height;
        const inv = (a, vis) => {
          const id = a && a.id; if (!id) return; const u = U.clamp(vis, 0, 1), eo = U.ease('out', u), eio = U.ease('inout', u);
          const idn = id.replace(/^an_/, '');
          switch (idn) {
            case 'zoom_in': s.ds *= U.lerp(0.72, 1, eo); s.op *= u; break;
            case 'zoom_out': s.ds *= U.lerp(1.32, 1, eo); s.op *= u; break;
            case 'slide_l': s.dx -= (1 - eo) * W * 0.42; s.op *= Math.min(1, u * 1.6); break;
            case 'slide_r': s.dx += (1 - eo) * W * 0.42; s.op *= Math.min(1, u * 1.6); break;
            case 'slide_u': s.dy -= (1 - eo) * Hh * 0.32; s.op *= Math.min(1, u * 1.6); break;
            case 'slide_d': s.dy += (1 - eo) * Hh * 0.32; s.op *= Math.min(1, u * 1.6); break;
            case 'pop': { const b = u <= 0 ? 0 : 1 + (U.ease('back', u) - 1); s.ds *= U.lerp(0.2, 1, b); s.op *= Math.min(1, u * 2.4); break; }
            case 'bounce': s.dy -= (1 - U.ease('bounce', u)) * Hh * 0.28; s.op *= Math.min(1, u * 3); break;
            case 'rotate': s.drot += (1 - eo) * -110; s.ds *= U.lerp(0.62, 1, eo); s.op *= u; break;
            case 'shake': { const k = (1 - u) * (1 - u); s.dx += U.noise1(u * 22, 61) * 28 * pk * k; s.dy += U.noise1(u * 22, 62) * 22 * pk * k; s.drot += U.noise1(u * 18, 63) * 2.5 * k; s.op *= Math.min(1, u * 3); break; }
            case 'wobble': { const k = (1 - u) * (1 - u); s.drot += Math.sin(u * 26) * 9 * k; s.ds *= 1 + 0.06 * Math.sin(u * 20) * k; s.op *= Math.min(1, u * 3); break; }
            case 'fade': s.op *= u; break;
            case 'blur': s.blur = Math.max(s.blur, (1 - u) * 20 * pk); s.ds *= U.lerp(0.9, 1, eo); s.op *= u; break;
            case 'flip_x': s.sxF *= Math.max(0.02, Math.sin(u * Math.PI / 2)); s.op *= Math.min(1, u * 2.5); break;
            case 'flip_y': s.flipY *= Math.max(0.02, Math.sin(u * Math.PI / 2)); s.op *= Math.min(1, u * 2.5); break;
            case 'pulse': s.ds *= 1 + Math.sin(u * Math.PI) * 0.14; s.op *= Math.min(1, u * 3); break;
            case 'elastic': s.ds *= 1 + Math.sin(u * Math.PI * 3.5) * (1 - u) * 0.3; s.op *= Math.min(1, u * 3); break;
            case 'spring': s.dy += (1 - eo) * Hh * 0.16 + Math.sin(u * 18) * (1 - u) * 18 * pk; s.ds *= U.lerp(0.86, 1, eo); s.op *= Math.min(1, u * 2.2); break;
            case 'drop': s.dy -= (1 - U.ease('bounce', u)) * Hh * 0.34; s.op *= Math.min(1, u * 4); break;
            case 'swing': s.drot += Math.sin((1 - u) * Math.PI * 3) * (1 - u) * 24; s.op *= Math.min(1, u * 2); break;
            case 'glitch': { const k = (1 - u); s.glitch = Math.max(s.glitch, k * 0.9); s.dx += U.noise1(u * 30, 71) * 22 * pk * k; s.ds *= 1 + 0.04 * k; s.op *= Math.min(1, u * 2.5); break; }
            case 'scale_up': s.ds *= U.lerp(0.9, 1, eio); s.op *= u; break;
          }
        };
        if (A.in && A.in.id) { const d = Math.max(0.05, A.in.dur || 0.5); if (tl < d) inv(A.in, tl / d); }
        if (A.out && A.out.id) { const d = Math.max(0.05, A.out.dur || 0.5); const rem = l.dur - tl; if (rem < d) inv(A.out, rem / d); }
        if (A.loop && A.loop.id) {
          const idn = A.loop.id.replace(/^an_loop_/, '');
          if (idn === 'pulse') { s.ds *= 1 + 0.035 * Math.sin(TAU * tl * 1.6); }
          else if (idn === 'float') { s.dy += U.noise1(tl * 1.3, 81) * 8 * pk; s.dx += U.noise1(tl * 1.1, 82) * 5 * pk; }
          else if (idn === 'heartbeat') { const ph = (tl * 1.25) % 1; const a = ph < 0.12 ? Math.sin(Math.PI * ph / 0.12) : (ph > 0.2 && ph < 0.32 ? Math.sin(Math.PI * (ph - 0.2) / 0.12) : 0); s.ds *= 1 + 0.065 * a; }
          else if (idn === 'wobble') { s.drot += Math.sin(TAU * tl * 1.1) * 2.2; }
          else if (idn === 'breathe') { s.ds *= 1 + 0.03 * Math.sin(TAU * tl * 0.7); }
          else if (idn === 'spin') { s.drot += tl * 40; }
          else if (idn === 'floaty') { s.drot += Math.sin(TAU * tl * 0.8) * 1.2; s.ds *= 1 + 0.015 * Math.sin(TAU * tl * 0.8 + 1); }
        }
        if (A.combo && A.combo.id) {
          const u = U.clamp(tl / Math.max(0.01, l.dur), 0, 1), idn = A.combo.id;
          if (idn === 'cm_cinematic') { s.ds *= 1 + 0.07 * U.ease('inout', u); s.op *= Math.min(1, tl / 0.45) * Math.min(1, (l.dur - tl) / 0.45); coverReq = true; }
          else if (idn === 'cm_smooth') { const d = 0.45; const i = Math.min(1, tl / d), o2 = Math.min(1, (l.dur - tl) / d); s.op *= U.ease('out', i) * U.ease('out', o2); s.ds *= U.lerp(0.94, 1, U.ease('out', i)) * U.lerp(1.04, 1, U.ease('out', o2)); coverReq = true; }
          else if (idn === 'cm_punch') { const k = Math.sin(Math.min(1, tl / 0.35) * Math.PI); s.ds *= 1 + 0.12 * k; s.op *= Math.min(1, tl / 0.12 + 0.2); }
          else if (idn === 'cm_slide_pop') { const i = Math.min(1, tl / 0.4); s.dy += (1 - U.ease('back', i)) * 90 * pk; s.op *= Math.min(1, i * 2); }
        }
      })();
      // Auto-cover calculation: zoom around the canvas centre just enough to hide edges.
      if (coverReq && coverBase > 0) {
        const rad = Math.abs(s.drot * Math.PI / 180), cs = Math.cos(rad), sn = Math.sin(rad);
        const W = p.width, H = p.height;
        const req = Math.max((W * cs + H * sn) / W, (W * sn + H * cs) / H);
        const shift = 1 + (2 * Math.abs(s.dx)) / W + (2 * Math.abs(s.dy)) / H;
        s.pack = U.clamp(Math.max(1.02, coverBase * req * shift), 1.02, 3.2);
      }
      trans(p, l, tl, s);
      return s;
    }
    /** transitions: main-track tnext overlaps and Pro in/out */
    function trans(p, l, tl, s) {
      const W = p.width;
      const apply = (id, u, dir, isMain, opt) => {
        u = U.clamp(u, 0, 1); const e = U.ease('inout', u);
        const into = dir === 'in';
        const slideDir = (opt && opt.dir) || 'left';
        const sx = slideDir === 'right' ? -1 : 1, isV = slideDir === 'up' || slideDir === 'down', sy = slideDir === 'down' ? -1 : 1;
        switch (id) {
          case 'tr_crossfade': if (into) s.op *= e; else if (!isMain) s.op *= 1 - e; break;
          case 'tr_dip_black':
            if (into) { if (isMain && u < 0.5) s.op *= 0; s.flash = { col: [0, 0, 0], amt: isMain ? (u < 0.5 ? 1 : 2 * (1 - u)) : 1 - u }; }
            else s.flash = { col: [0, 0, 0], amt: isMain ? Math.min(1, u * 2) : u };
            break;
          case 'tr_slide': {
            const d = into ? (1 - e) : -e;
            if (isV) s.dy += d * p.height * sy; else s.dx += d * W * sx;
            break;
          }
          case 'tr_zoom_in': if (into) { s.ds *= 1.25 - 0.25 * e; s.op *= e; } else { s.ds *= 1 + 0.5 * e; if (!isMain) s.op *= 1 - e; } break;
          case 'tr_3d': if (into) { s.sxF *= Math.max(0.04, e); s.ds *= 1 + 0.15 * (1 - e); s.op *= Math.min(1, e * 2); } else { s.sxF *= Math.max(0.04, 1 - e); s.ds *= 1 + 0.15 * e; if (!isMain) s.op *= Math.min(1, (1 - e) * 2); } break;
          case 'tr_whip': { const d = into ? (1 - e) : -e; s.dx += d * W; s.mblur = { a: 0, len: Math.sin(Math.PI * u) * W * 0.12 }; break; }
          case 'tr_spin': if (into) { s.drot += (1 - e) * -180; s.ds *= 0.6 + 0.4 * e; s.op *= e; } else { s.drot += e * 180; s.ds *= 1 - 0.4 * e; if (!isMain) s.op *= 1 - e; } break;
          case 'tr_glitch': if (into) { s.glitch = Math.max(s.glitch, 1 - u); if (isMain && u < 0.5) s.op *= 0; else if (!isMain) s.op *= e; } else { s.glitch = Math.max(s.glitch, u); if (!isMain) s.op *= 1 - e; } break;
          case 'tr_flash':
            if (into) { if (isMain && u < 0.5) s.op *= 0; s.flash = { col: [1, 1, 1], amt: isMain ? (u < 0.5 ? 1 : 2 * (1 - u)) : 1 - u }; }
            else s.flash = { col: [1, 1, 1], amt: isMain ? Math.min(1, 2 * u) : u };
            break;
        }
      };
      const mi = p.main.indexOf(l);
      if (mi >= 0) {
        const prev = p.main[mi - 1];
        if (prev && prev.tnext && prev.tnext.id && prev._ov > 0 && tl < prev._ov) apply(prev.tnext.id, tl / prev._ov, 'in', true, prev.tnext);
        if (l.tnext && l.tnext.id && l._ov > 0 && tl > l.dur - l._ov) apply(l.tnext.id, (tl - (l.dur - l._ov)) / l._ov, 'out', true, l.tnext);
      } else {
        if (l.tin && l.tin.id && tl < l.tin.dur) apply(l.tin.id, tl / l.tin.dur, 'in', false, l.tin);
        if (l.tout && l.tout.id && tl > l.dur - l.tout.dur) apply(l.tout.id, (tl - (l.dur - l.tout.dur)) / l.tout.dur, 'out', false, l.tout);
      }
    }

    /** layer-space shader passes (colour, effects, transition glitch/flash) */
    function layerPasses(p, l, tl, src, s, k) {
      let cur = src, owned = [];
      const step = (name, u, extra) => { const d = target(cur.w, cur.h); pass(name, cur, d, Object.assign({ u_time: l.start + tl }, u), extra); if (owned.includes(cur)) release(cur); owned.push(d); cur = d; };
      const c = l.color || {};
      const flt = c.filter && Cat.FILTERS[c.filter];
      const hasLut = !!c.lut;
      if (c.bri || c.con || c.sat || c.exp || c.temp || c.tint || c.vib || c.sharp || flt || hasLut) {
        const F = flt || { sat: 0, con: 0, bri: 0, temp: 0, tint: 0, sh: [0, 0, 0], hi: [0, 0, 0], fade: 0, bw: 0 };
        step('color', { u_bri: c.bri || 0, u_con: c.con || 0, u_sat: c.sat || 0, u_exp: c.exp || 0, u_temp: c.temp || 0, u_tint: c.tint || 0, u_vib: c.vib || 0, u_sharp: c.sharp || 0,
          u_fsat: F.sat, u_fcon: F.con, u_fbri: F.bri, u_ftemp: F.temp, u_ftint: F.tint, u_fsh: F.sh, u_fhi: F.hi, u_ffade: F.fade, u_fbw: F.bw, u_fi: flt ? (c.fi === undefined ? 1 : c.fi) : 0 });
      }
      if (hasLut) {
        const lt = lutTex(c.lut);
        if (lt) step('lut', { u_lutSize: lt.size, u_lutAmt: c.luti === undefined ? 1 : c.luti }, { name: 'u_lut', tex: { tex: lt.tex } });
      }
      if (s.blur && s.blur * k > 0.35) { const b = blurTex(cur, s.blur * k); if (owned.includes(cur)) release(cur); owned.push(b); cur = b; }
      for (const f of l.fx || []) {
        const P = (key) => M.fxParam(f, key, tl);
        switch (f.id) {
          case 'fx_ins_film': step('film', { u_grain: P('grain') / 100, u_vig: P('vignette') / 100, u_flick: P('flicker') / 100, u_speed: P('speed') }); break;
          case 'fx_ins_glitch': if (s.glitch > 0.01) { s.glitchDone = true; step('glitch', { u_block: Math.max(1, P('block') * k), u_int: s.glitch, u_speed: 14 }); } break;
          case 'fx_ins_thrill': if (s.glitch > 0.01) { s.glitchDone = true; step('glitch', { u_block: Math.max(1, P('block') * k), u_int: s.glitch, u_speed: 16 }); } break;
          case 'fx_blur': { const r = P('radius') * k; if (r >= 0.5) { const b = blurTex(cur, r); if (owned.includes(cur)) release(cur); owned.push(b); cur = b; } break; }
          case 'fx_motion_blur': { const a = P('angle') * Math.PI / 180, len = P('length') * k; if (len > 0.5) step('mblur', { u_vec: [Math.cos(a) * len, Math.sin(a) * len] }); break; }
          case 'fx_glow': {
            const g1 = target(cur.w, cur.h);
            pass('thresh', cur, g1, { u_thr: P('threshold') / 100, u_tint: U.hexTo01(f.p.tint || '#FFFFFF') });
            const g2 = blurTex(g1, Math.max(1, P('radius') * k)); release(g1);
            step('addglow', { u_k: P('intensity') / 100 }, { name: 'u_g', tex: g2 }); release(g2);
            break;
          }
          case 'fx_zoom_blur': step('zblur', { u_c: [P('cx') / 100, P('cy') / 100], u_s: P('strength') / 100 }); break;
          case 'fx_rgb_split': {
            let off = P('offset') * k; let a = P('angle') * Math.PI / 180;
            if (f.p.jitter) { off *= 0.5 + U.hash1(Math.floor((l.start + tl) * 12)); a += U.hash1(Math.floor((l.start + tl) * 12) + 9) * 6.28; }
            if (off > 0.2) step('rgb', { u_off: [Math.cos(a) * off, Math.sin(a) * off] });
            break;
          }
          case 'fx_glitch': if (P('intensity') > 0) step('glitch', { u_block: Math.max(1, P('block') * k), u_int: P('intensity') / 100, u_speed: P('speed') }); break;
          case 'fx_vhs': step('vhs', { u_scan: P('scanlines') / 100, u_noise: P('noise') / 100, u_bleed: P('bleed') / 100 * Math.max(1, k), u_wob: P('wobble') / 100 }); break;
          case 'fx_grain': if (P('amount') > 0) step('grain', { u_amt: P('amount') / 100, u_gs: Math.max(1, P('size') * k) }); break;
          case 'fx_light_leak': {
            const pal = { warm: [[1, 0.55, 0.15], [1, 0.85, 0.4]], red: [[0.95, 0.1, 0.12], [1, 0.4, 0.2]], pink: [[1, 0.3, 0.6], [0.65, 0.3, 1]] }[f.p.color || 'warm'] || [[1, 0.55, 0.15], [1, 0.85, 0.4]];
            step('leak', { u_int: P('intensity') / 100, u_spd: P('speed'), u_c1: pal[0], u_c2: pal[1] }); break;
          }
          case 'fx_vignette': step('vignette', { u_amt: P('amount') / 100, u_soft: P('softness') / 100 }); break;
          case 'fx_chroma_key': step('chroma', { u_key: U.hexTo01(f.p.color || '#00FF00'), u_tol: P('tolerance') / 100, u_soft: P('softness') / 100, u_spill: P('spill') / 100 }); break;
          case 'fx_shape_mask': step('mask', { u_shape: { ellipse: 0, rect: 1, rrect: 2 }[f.p.shape] || 0, u_c: [P('x') / 100, P('y') / 100], u_hs: [P('w') / 200, P('h') / 200], u_fe: Math.max(0.001, P('feather') / 100), u_inv: f.p.invert ? 1 : 0 }); break;

          /* ---------- v3 Alight Motion-style effects ---------- */
          case 'am_lift': step('amgrade', { u_lift: [P('fill') * 0.01, P('fill') * 0.01, P('fill') * 0.01], u_gain: [1, 1, 1], u_exp: 0, u_con: 0, u_sat: 0, u_vib: 0, u_temp: 0, u_tint: 0, u_fade: 0, u_gamma: 1, u_bw: 0, u_sh: [0, 0, 0], u_hi: [0, 0, 0] }); break;
          case 'am_exposure': step('amgrade', { u_lift: [0, 0, 0], u_gain: [1, 1, 1], u_exp: P('exposure') / 100 + P('offset') / 100, u_con: 0, u_sat: 0, u_vib: 0, u_temp: 0, u_tint: 0, u_fade: 0, u_gamma: Math.max(0.2, P('gamma')), u_bw: 0, u_sh: [0, 0, 0], u_hi: [0, 0, 0] }); break;
          case 'am_brightcont2': step('amgrade', { u_lift: [0, 0, 0], u_gain: [1, 1, 1], u_exp: P('brightness') / 100, u_con: P('contrast') / 100 * 1.6, u_sat: 0, u_vib: 0, u_temp: 0, u_tint: 0, u_fade: 0, u_gamma: 1, u_bw: 0, u_sh: [0, 0, 0], u_hi: [0, 0, 0] }); break;
          case 'am_satvib': step('amgrade', { u_lift: [0, 0, 0], u_gain: [1, 1, 1], u_exp: 0, u_con: 0, u_sat: P('sat') / 100, u_vib: P('vib') / 100, u_temp: 0, u_tint: 0, u_fade: 0, u_gamma: 1, u_bw: 0, u_sh: [0, 0, 0], u_hi: [0, 0, 0] }); break;
          case 'am_channelmap': { const h = P('hue') / 180; step('amgrade', { u_lift: [0, 0, 0], u_gain: [1 + Math.max(0, h) * 0.2, 1, 1 + Math.max(0, -h) * 0.2], u_exp: 0, u_con: P('contrast') / 100 * 0.5, u_sat: P('sat') / 100, u_vib: 0, u_temp: h * 0.8, u_tint: 0, u_fade: 0, u_gamma: 1, u_bw: 0, u_sh: [0, 0, 0], u_hi: [0, 0, 0] }); break; }
          case 'am_highlightshadow': { const h = P('highlights') / 100, sh2 = P('shadows') / 100; step('amgrade', { u_lift: [0, 0, 0], u_gain: [1, 1, 1], u_exp: 0, u_con: 0, u_sat: 0, u_vib: 0, u_temp: P('tone') / 100 * 0.4, u_tint: 0, u_fade: 0, u_gamma: 1, u_bw: 0, u_sh: [sh2 * 0.25, sh2 * 0.25, sh2 * 0.25], u_hi: [h * 0.22, h * 0.22, h * 0.22] }); break; }
          case 'am_colortemperature': step('amgrade', { u_lift: [0, 0, 0], u_gain: [1, 1, 1], u_exp: 0, u_con: 0, u_sat: 0, u_vib: 0, u_temp: P('temp') / 100, u_tint: P('tint') / 100, u_fade: 0, u_gamma: 1, u_bw: 0, u_sh: [0, 0, 0], u_hi: [0, 0, 0] }); break;
          case 'am_threshold': step('spectralmap', { u_c1: U.hexTo01(f.p.color || '#FFFFFF'), u_c2: [1, 1, 1], u_thr: P('threshold') / 100, u_amt: P('amount') / 100, u_mode: 1 }); break;
          case 'am_spectralmap': step('spectralmap', { u_c1: U.hexTo01(f.p.color1 || '#1E3A8A'), u_c2: U.hexTo01(f.p.color2 || '#FDE68A'), u_thr: 0.5, u_amt: P('amount') / 100, u_mode: 0 }); break;
          case 'am_gradientoverlay2': step('gradient', { u_c1: U.hexTo01(f.p.color1 || '#FFFFFF'), u_c2: U.hexTo01(f.p.color2 || '#000000'), u_ang: P('angle') * Math.PI / 180, u_scale: Math.max(0.1, P('scale')), u_alpha: P('alpha') / 100, u_mode: { overlay: 0, screen: 1, multiply: 2 }[f.p.mode] || 0 }); break;
          case 'am_edgeglow': step('edgeglow', { u_col: U.hexTo01(f.p.color || '#FFFFFF'), u_amt: P('amount') / 100, u_width: Math.max(0, P('width') * 0.05 * k) }); break;
          case 'am_longshadow2': { const a = P('angle') * Math.PI / 180; step('longshadow', { u_dir: [Math.cos(a), Math.sin(a)], u_col: U.hexTo01(f.p.color || '#000000'), u_amt: P('amount') / 100, u_len: Math.max(1, P('length') * k) }); break; }
          case 'am_softglow': {
            const b = blurTex(cur, Math.max(1, P('radius') * k * 0.6));
            step('glowsoft', { u_k: Math.max(0, P('strength')), u_tint: U.hexTo01(f.p.tint || '#FFFFFF'), u_alpha: 1 }, { name: 'u_g', tex: b }); release(b); break;
          }
          case 'am_glow': {
            const g1 = target(cur.w, cur.h); pass('thresh', cur, g1, { u_thr: P('hardness') / 100, u_tint: U.hexTo01(f.p.color || '#FFFFFF') });
            const g2 = blurTex(g1, Math.max(1, P('radius') * k * 0.4)); release(g1);
            step('glowsoft', { u_k: P('alpha') * 2.2, u_tint: U.hexTo01(f.p.color || '#FFFFFF') }, { name: 'u_g', tex: g2 }); release(g2); break;
          }
          case 'am_gaussianblur': { const r = Math.abs(P('strength')) * k * 0.45; if (r >= 0.4) { const b = blurTex(cur, r); if (owned.includes(cur)) release(cur); owned.push(b); cur = b; } break; }
          case 'am_innerblur': { const r = Math.max(1, Math.abs(P('strength')) * k * 0.35); const b = blurTex(cur, r); step('mixtex', { u_k: 0.58 }, { name: 'u_g', tex: b }); release(b); break; }
          case 'am_dblur': { const r = Math.max(1, Math.abs(P('radius')) * k * 0.5); const b = blurTex(cur, r); const b2 = blurTex(b, r * 0.6); release(b); step('mixtex', { u_k: 0.85 }, { name: 'u_g', tex: b2 }); release(b2); break; }
          case 'am_zoomblur3': step('zblur', { u_c: [P('cx') / 100, P('cy') / 100], u_s: U.clamp(P('strength') / 100, 0, 1) }); break;
          case 'am_motionblur3': case 'am_motionblur': case 'am_motionblur2': case 'am_motionblur4': { const a = P('angle') * Math.PI / 180, len = Math.max(0, P('length')) * k; if (len > 0.5) step('mblur', { u_vec: [Math.cos(a) * len, Math.sin(a) * len] }); break; }
          case 'am_sharpen': { const amt = P('amount') / 100 * 2.0; if (amt > 0.01) step('color', { u_sharp: amt, u_bri: 0, u_con: 0, u_sat: 0, u_exp: 0, u_temp: 0, u_tint: 0, u_vib: 0, u_fi: 0 }); break; }
          case 'am_streaks': { const a = P('angle') * Math.PI / 180, len = Math.max(2, P('length') * k); step('mblur', { u_vec: [Math.cos(a) * len, Math.sin(a) * len] }); const b = blurTex(cur, Math.max(1, len * 0.18)); step('glowsoft', { u_k: P('amount') / 100 * 1.2, u_tint: U.hexTo01(f.p.tint || '#FFFFFF') }, { name: 'u_g', tex: b }); release(b); break; }
          case 'am_rays': { step('zblur', { u_c: [P('cx') / 100, P('cy') / 100], u_s: U.clamp(P('amount') / 100, 0, 1) }); break; }
          case 'am_tile': { const sc = Math.max(0.2, P('scale')); step('warp', { u_mode: 0, u_scale: sc, u_center: [0.5, 0.5], u_dir: [0, 0], u_amt: 0, u_freq: 1, u_speed: 0 }); break; }
          case 'am_randomdisplace': step('warp', { u_mode: 5, u_amt: P('mag'), u_freq: Math.max(0.5, P('scatter') * 8), u_speed: Math.max(0.05, P('speed') || 0.6), u_scale: 1, u_center: [0.5, 0.5], u_dir: [0, 0] }); break;
          case 'am_fractalwarp4': step('warp', { u_mode: 6, u_amt: P('mag') * 12, u_freq: Math.max(1, P('scale')), u_speed: Math.max(0.05, P('speed') || 0.4), u_scale: 1, u_center: [0.5, 0.5], u_dir: [0, 0] }); break;
          case 'am_wavewarp2': step('warp', { u_mode: 1, u_amt: P('amp'), u_freq: Math.max(0.5, P('freq')), u_speed: P('speed'), u_scale: 1, u_center: [0.5, 0.5], u_dir: [0, 0] }); break;
          case 'am_turbulentdisplace3': step('warp', { u_mode: 5, u_amt: P('amount') * 5, u_freq: Math.max(0.5, 100 / Math.max(5, P('size'))), u_speed: Math.max(0.05, P('speed')), u_scale: 1, u_center: [0.5, 0.5], u_dir: [0, 0] }); break;
          case 'am_circularripple': step('warp', { u_mode: 4, u_amt: P('strength'), u_freq: Math.max(1, P('freq')), u_speed: Math.max(0.05, P('speed')), u_scale: 1, u_center: [P('cx') / 100, P('cy') / 100], u_dir: [0, 0] }); break;
          case 'am_displacemaprad': step('warp', { u_mode: 7, u_amt: P('amount') * 8, u_freq: 6, u_speed: 0.5, u_scale: 1, u_center: [0.5, 0.5], u_dir: [P('dx') / 100, P('dy') / 100] }); break;
          case 'am_pinchbulge2': step('warp', { u_mode: 2, u_amt: P('amount'), u_freq: 1, u_speed: 0, u_scale: Math.max(0.1, P('radius') / 100), u_center: [P('cx') / 100, P('cy') / 100], u_dir: [0, 0] }); break;
          case 'am_pinchbulge': step('warp', { u_mode: 3, u_amt: P('amount'), u_freq: 1, u_speed: 0, u_scale: Math.max(0.1, P('radius') / 100), u_center: [P('cx') / 100, P('cy') / 100], u_dir: [0, 0] }); break;
          case 'am_wipe2': { const ang = P('angle') * Math.PI / 180; const prog = U.clamp(tl / Math.max(0.05, l.dur * Math.max(0.1, P('end') || 1)) , 0, 1.1); step('wipe', { u_prog: prog, u_soft: Math.max(0.01, P('softness') / 100), u_ang: ang }); break; }
          case 'am_stretchsegment': break; // geometry handled in fxState

          /* ---------- CapCut-style effects pack ---------- */
          case 'fx_cap_anime': {
            const sat = P('sat') / 100, temp = P('temp') / 100;
            step('amgrade', { u_lift: [0.01, 0.01, 0.01], u_gain: [1, 1, 1], u_exp: 0.04, u_con: 0.1, u_sat: sat, u_vib: 0.1, u_temp: temp, u_tint: 0, u_fade: 0, u_gamma: 1, u_bw: 0, u_sh: [0, 0, 0], u_hi: [0.02, 0.02, 0.03] });
            const b = blurTex(cur, Math.max(2, cur.w * 0.012)); step('glowsoft', { u_k: P('glow') / 100 * 1.4, u_tint: [0.7, 0.88, 1.0], u_alpha: 1 }, { name: 'u_g', tex: b }); release(b); break;
          }
          case 'fx_cap_fire': { const a = P('angle') * Math.PI / 180; step('gradient', { u_c1: U.hexTo01('#FF7A18'), u_c2: U.hexTo01('#7A0B0B'), u_ang: a, u_scale: 1.2, u_alpha: P('amount') / 100, u_mode: 1 }); break; }
          case 'fx_cap_cyber': { const sh2 = Math.max(1, P('shift') * k); step('gradient', { u_c1: U.hexTo01('#00F0FF'), u_c2: U.hexTo01('#FF2BD6'), u_ang: 0.8, u_scale: 1.3, u_alpha: P('amount') / 100 * 0.7, u_mode: 1 }); step('rgb', { u_off: [sh2 * 0.6, 0] }); break; }
          case 'fx_cap_vintage': { const a = P('amount') / 100; step('amgrade', { u_lift: [0.02 * a, 0.018 * a, 0.01 * a], u_gain: [1.03, 0.99, 0.94], u_exp: 0, u_con: 0.08 * a, u_sat: -0.1 * a, u_vib: 0, u_temp: 0.16 * a, u_tint: 0.03 * a, u_fade: 0.12 * a, u_gamma: 1, u_bw: 0, u_sh: [0.03 * a, 0.02 * a, 0], u_hi: [0.02 * a, 0.01 * a, -0.02 * a] }); step('grain', { u_amt: P('grain') / 100 * a, u_gs: 1.4 * k }); break; }
          case 'fx_cap_dream': { const b = blurTex(cur, Math.max(2, P('blur') * k)); step('mixtex', { u_k: 0.45 }, { name: 'u_g', tex: b }); const b2 = blurTex(cur, Math.max(2, P('blur') * k * 2.2)); step('glowsoft', { u_k: P('glow') / 100 * 1.2, u_tint: [1.0, 0.93, 0.86], u_alpha: 1 }, { name: 'u_g', tex: b2 }); release(b); release(b2); break; }
          case 'fx_cap_hdr': { step('amgrade', { u_lift: [0, 0, 0], u_gain: [1, 1, 1], u_exp: 0, u_con: P('contrast') / 100 * 1.4, u_sat: P('sat') / 100, u_vib: 0.08, u_temp: 0, u_tint: 0, u_fade: 0, u_gamma: 1, u_bw: 0, u_sh: [-0.02, 0.0, 0.02], u_hi: [0.03, 0.02, 0.02] }); if (P('sharp') > 0.5) step('color', { u_sharp: P('sharp') / 100 * 1.8, u_bri: 0, u_con: 0, u_sat: 0, u_exp: 0, u_temp: 0, u_tint: 0, u_vib: 0, u_fi: 0 }); break; }
          case 'fx_cap_noir': { step('amgrade', { u_lift: [0, 0, 0], u_gain: [1.02, 1.02, 1.02], u_exp: 0, u_con: P('contrast') / 100 * 1.3, u_sat: -1, u_vib: 0, u_temp: 0, u_tint: 0, u_fade: 0.02, u_gamma: 1, u_bw: 1, u_sh: [0, 0, 0], u_hi: [0.02, 0.02, 0.02] }); step('vignette', { u_amt: P('vignette') / 100, u_soft: 0.5 }); break; }
          case 'fx_cap_soft': { const b = blurTex(cur, Math.max(1.5, P('blur') * k)); step('mixtex', { u_k: 0.55 }, { name: 'u_g', tex: b }); release(b); step('amgrade', { u_lift: [0.01, 0.01, 0.01], u_gain: [1, 1, 1], u_exp: P('bright') / 100, u_con: -0.04, u_sat: 0.04, u_vib: 0, u_temp: 0.04, u_tint: 0.02, u_fade: 0.03, u_gamma: 1, u_bw: 0, u_sh: [0, 0, 0], u_hi: [0.02, 0.02, 0.02] }); break; }
        }
      }
      // rgb sep jitter & text/opacity effects
      if (s.rgbSep && s.rgbSep * k > 0.2) { const off = s.rgbSep * k; step('rgb', { u_off: [off, 0] }); }
      if (s.glitch > 0.01 && !s.glitchDone) step('glitch', { u_block: Math.max(2, 18 * k), u_int: s.glitch, u_speed: 14 });
      if (s.mblur && s.mblur.len * k > 0.5) step('mblur', { u_vec: [Math.cos(s.mblur.a) * s.mblur.len * k, Math.sin(s.mblur.a) * s.mblur.len * k] });
      // layer mask (v3): shape SDF + feather, expand, rotation + keyframes
      if (l.mask && l.mask.on) {
        const mk = l.mask, mval = (key) => { const arr = mk.kf && mk.kf[key]; return arr && arr.length ? M.kfVal(arr, tl) : (mk[key] === undefined ? 0 : mk[key]); };
        const shapeMap = { linear: 0, mirror: 1, rect: 2, round: 2, ellipse: 3, circle: 3, triangle: 4, star: 5, heart: 6, split: 7 };
        step('mask2', { u_shape: shapeMap[mk.shape] === undefined ? 2 : shapeMap[mk.shape], u_c: [mval('x'), mval('y')], u_hs: [Math.max(0.01, mval('w') / 2), Math.max(0.01, mval('h') / 2)], u_mrot: mval('rot') * Math.PI / 180, u_feather: Math.max(0.001, mval('feather')), u_round: mk.shape === 'round' ? 0.5 : Math.max(0, Math.min(0.9, mval('round'))), u_expand: mval('expand'), u_inv: mk.invert ? 1 : 0 });
      }
      if (s.flash && s.flash.amt > 0.001) step('flash', { u_col: s.flash.col, u_amt: U.clamp(s.flash.amt, 0, 1) });
      return { tex: cur, owned };
    }

    /* ---------- main render ---------- */
    /**
     * env: { frame(layer, srcTime) -> {img,w,h,rot}|null, beats:[], maxTex }
     */
    function render(p, t, env = {}) {
      frameNo++;
      const W = canvas.width, H = canvas.height;
      const sc = W / p.width; // canvas px per project px
      const bg = U.hexTo01(p.bgColor || '#000000');
      let acc = target(W, H);
      clear(acc, bg[0], bg[1], bg[2], 1);
      M.layoutMain(p);
      const beats = env.beats || M.beats(p);
      const stack = p.main.concat(p.layers.filter(l => l.type !== 'audio'));
      const eps = 0.5 / p.fps;
      const D = M.duration(p);
      const atEnd = t >= D - eps;
      for (const l of stack) {
        if (l.hidden) continue;
        const le = l.start + l.dur;
        if (t < l.start - 1e-6) continue;
        if (t >= le && !(atEnd && le >= D - eps)) continue;
        const tl = Math.min(l.dur - 1e-4, Math.max(0, t - l.start));
        let src;
        try { src = source(p, l, tl, env, sc); } catch (e) { console.warn('source', e); src = null; }
        if (!src) continue;
        const s = fxState(p, l, tl, beats);
        const op = U.clamp(M.prop(l, 'op', tl), 0, 1) * s.op;
        if (op <= 0.001) continue;
        // texture-px per project-px for effect radii
        const texScale = src.tex.w / Math.max(1, src.cw);
        let work = src.tex, ownedAll = [];
        let uv = src.uv, rot = src.rot;
        // un-rotate / crop into a working target when effects need it
        const needsPasses = (l.fx && l.fx.some(f => Cat.EFFECTS[f.id].kind === 'shader')) || s.glitch > 0.01 || s.mblur || s.flash || (l.color && (l.color.filter || l.color.lut || l.color.bri || l.color.con || l.color.sat || l.color.exp || l.color.temp || l.color.tint || l.color.vib || l.color.sharp));
        const needsAlpha = (l.shadow && l.shadow.on) || (l.border && l.border.w > 0);
        if (needsPasses || needsAlpha || rot) {
          const maxT = env.maxTex || 2048;
          let tw = Math.min(maxT, Math.max(2, Math.round(src.cw * sc))), th = Math.max(2, Math.round(tw * src.ch / src.cw));
          if (th > maxT) { th = maxT; tw = Math.max(2, Math.round(th * src.cw / src.ch)); }
          const d = target(tw, th); clear(d);
          quad(src.tex, d, S(tw, th), { uv, rot, blend: false });
          work = d; ownedAll.push(d); uv = [0, 0, 1, 1]; rot = 0;
        }
        const kfx = work.w / Math.max(1, src.cw);
        if (needsPasses) { const r = layerPasses(p, l, tl, work, s, kfx); work = r.tex; ownedAll.push(...r.owned); }
        // geometry
        let cw = src.cw, ch = src.ch, ax = l.tr.ax, ay = l.tr.ay;
        let padPx = 0;
        if (needsAlpha) {
          padPx = Math.ceil(((l.shadow && l.shadow.on) ? (l.shadow.blur + l.shadow.dist) : 0) + ((l.border && l.border.w) || 0) + 2) * kfx;
          padPx = Math.min(padPx, 256);
          const padded = padTex(work, padPx, padPx); ownedAll.push(padded); work = padded;
          const padP = padPx / kfx;
          ax = (ax * cw + padP) / (cw + 2 * padP); ay = (ay * ch + padP) / (ch + 2 * padP);
          cw += 2 * padP; ch += 2 * padP;
        }
        const pack = s.pack || 1;
        const pcx = p.width / 2, pcy = p.height / 2;
        const x = pcx + ((M.prop(l, 'x', tl) + s.dx) - pcx) * pack;
        const y = pcy + ((M.prop(l, 'y', tl) + s.dy) - pcy) * pack;
        const sx = M.prop(l, 'sx', tl) * s.ds * pack * (s.flipX === undefined ? 1 : s.flipX) * (s.sxF === undefined ? 1 : s.sxF);
        const sy = M.prop(l, 'sy', tl) * s.ds * pack * (s.flipY === undefined ? 1 : s.flipY) * (s.syV || 1);
        const rdeg = M.prop(l, 'rot', tl) + s.drot;
        const m = mul(mul(mul(mul(mul(T(x * sc, y * sc), R(rdeg)), K(M.prop(l, 'skx', tl), M.prop(l, 'sky', tl))), S(sx, sy)), T(-ax * cw * sc, -ay * ch * sc)), S(cw * sc, ch * sc));
        const blendMode = Cat.BLEND_ID[l.blend || 'normal'] || 0;
        const direct = blendMode === 0;
        let dst = acc, L = null;
        if (!direct) { L = target(W, H); clear(L); dst = L; }
        /* Change BG (v3): draw replacement background behind cutout layers */
        if (l.changeBg && l.changeBg.type && l.changeBg.type !== 'none') {
          const bgT = target(W, H); clear(bgT);
          if (l.changeBg.type === 'color') {
            const col = U.hexTo01(l.changeBg.color || '#FFFFFF');
            pass('solid', work, bgT, { u_col: [col[0], col[1], col[2], 1] });
          } else if (l.changeBg.type === 'blur') {
            const r = Math.max(2, (l.changeBg.blur || 18) * sc * 0.5);
            const b = blurTex(src.tex, r);
            quad({ tex: b.tex, w: b.w, h: b.h }, bgT, S(W, H), { blend: false, uv: [0, 0, 1, 1] });
            release(b);
          } else if (l.changeBg.type === 'image' && l.changeBg.media) {
            const bmp = Media.bitmapSync(l.changeBg.media);
            const be = layerTex(l.id + ':bg');
            const kk = 'bg:' + l.changeBg.media;
            if (bmp && be.key !== kk) { uploadTo(be, bmp, bmp.width || bmp.naturalWidth || W, bmp.height || bmp.naturalHeight || H); be.key = kk; }
            if (be.key === kk) {
              const iw = be.w || W, ih = be.h || H, k = Math.max(W / iw, H / ih), dw = iw * k, dh = ih * k;
              quad(be, bgT, mul(T((W - dw) / 2, (H - dh) / 2), S(dw, dh)), { blend: false, uv: [0, 0, 1, 1] });
            }
          }
          quad({ tex: bgT.tex, w: W, h: H }, dst, S(W, H), { blend: true, op: 1 });
          release(bgT);
        }
        if (needsAlpha && l.shadow && l.shadow.on) {
          const sb = blurTex(work, Math.max(0.5, l.shadow.blur * kfx));
          const a = (l.shadow.angle || 135) * Math.PI / 180, dist = (l.shadow.dist || 0) * sc;
          const ms = mul(T(Math.cos(a) * dist, Math.sin(a) * dist), m);
          const col = U.hexTo01(l.shadow.color || '#000000');
          quad(sb, dst, ms, { mode: 1, tint: [col[0], col[1], col[2], l.shadow.op === undefined ? 0.6 : l.shadow.op], op });
          release(sb);
        }
        if (needsAlpha && l.border && l.border.w > 0) {
          const r = l.border.w * kfx;
          const d1 = target(work.w, work.h), d2 = target(work.w, work.h);
          pass('dilate', work, d1, { u_dir: [1, 0], u_r: r }); pass('dilate', d1, d2, { u_dir: [0, 1], u_r: r }); release(d1);
          const col = U.hexTo01(l.border.color || '#FFFFFF');
          quad(d2, dst, m, { mode: 1, tint: [col[0], col[1], col[2], 1], op });
          release(d2);
        }
        quad(work, dst, m, { uv, rot, op });
        if (!direct) {
          const out = target(W, H);
          pass('comp', acc, out, { u_mode: blendMode }, { name: 'u_src', tex: L });
          release(L); release(acc); acc = out;
        }
        ownedAll.forEach(release);
      }
      // present (flip to screen)
      pass('present', acc, null, { u_flip: 1 });
      release(acc);
      if (frameNo % 120 === 0) gcCache();
    }
    function resize(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } }
    function invalidate(id) { if (id) { const e = cache.get(id); if (e) e.key = null; } else cache.forEach(e => { e.key = null; }); }
    function dispose() { cache.forEach(e => gl.deleteTexture(e.tex)); cache.clear(); lutGl.forEach(e => gl.deleteTexture(e.tex)); lutGl.clear(); pool.forEach(t => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }); pool.length = 0; const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
    return { gl, render, resize, invalidate, dispose, canvas };
  }
  return { create };
})();

/* ---- 31_text.js ---- */
/* =====================================================================
   FONTS + TEXT / SHAPE RASTERIZER
   Text is laid out per grapheme cluster (Devanagari conjuncts stay whole)
   so letter/word animations can move each unit.
   ===================================================================== */
const Fonts = (() => {
  const RANGES = {
    latin: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    devanagari: 'U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20A8, U+20B9, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF',
  };
  const BUNDLED = {
    poppins: [['latin', 400], ['latin', 500], ['latin', 600], ['latin', 700], ['devanagari', 400], ['devanagari', 700]],
    mukta: [['latin', 700], ['devanagari', 700]],
    anton: [['latin', 400]],
    'jetbrains-mono': [['latin', 500]],
  };
  const FAMILY = { 'jetbrains-mono': 'JetBrains Mono' };
  const state = new Map(); // id -> 'ready' | 'loading' | 'cloud' | 'error'
  let version = 0;
  const ev = U.emitter();

  function famName(id) { return FAMILY[id] || (Cat.FONTS[id] && Cat.FONTS[id].family) || 'Poppins'; }
  function family(id) { return `"${famName(id)}", "Poppins", "Noto Sans Devanagari", "Noto Sans", sans-serif`; }
  function asset(name) { const el = document.getElementById('asset-' + name); return el ? el.textContent.trim() : null; }
  async function addFace(fam, bytes, weight, subset) {
    const f = new FontFace(fam, bytes, { weight: String(weight), style: 'normal', unicodeRange: RANGES[subset], display: 'swap' });
    await f.load();
    document.fonts.add(f);
  }
  async function loadBundled() {
    const jobs = [];
    for (const id in BUNDLED) {
      for (const [subset, w] of BUNDLED[id]) {
        const b64 = asset(`font-${id}-${subset}-${w}`);
        if (!b64) continue;
        jobs.push(addFace(famName(id), U.b64ToBytes(b64), w, subset).catch(e => console.warn('font', id, e)));
      }
      state.set(id, 'ready');
    }
    await Promise.all(jobs);
    version++; ev.emit('loaded');
  }
  function files(id) {
    const f = Cat.FONTS[id]; if (!f || f.group === 'bundled') return [];
    const out = [];
    for (const s of f.subsets || ['latin']) for (const w of f.weights) out.push({ subset: s, w, key: `font:${id}:${s}:${w}`, url: `${CONFIG.FONT_CDN}${id}@5/files/${id}-${s}-${w}-normal.woff2` });
    return out;
  }
  async function cachedStatus(id) {
    const st0 = state.get(id); if (st0 === 'ready') return 'ready'; if (st0 && st0.then) return 'loading';
    const fs = files(id);
    if (!fs.length) return 'ready';
    const keys = await DB.keys('lib', `font:${id}:`);
    return keys.length >= fs.length ? 'cached' : 'cloud';
  }
  /** make a font usable (from cache, or download when online). Resolves true when ready. */
  async function ensure(id) {
    if (!Cat.FONTS[id] || BUNDLED[id]) return true;
    const st = state.get(id);
    if (st === 'ready') return true;
    if (st && st.then) return st;
    const job = (async () => {
      const fs = files(id);
      try {
        for (const f of fs) {
          let rec = await DB.get('lib', f.key);
          if (!rec) {
            if (!U.online()) throw new Error('offline');
            const r = await fetch(f.url, { mode: 'cors' });
            if (!r.ok) throw new Error('download ' + r.status);
            rec = { bytes: new Uint8Array(await r.arrayBuffer()) };
            await DB.put('lib', f.key, rec).catch(() => { });
          }
          await addFace(famName(id), rec.bytes, f.w, f.subset);
        }
        state.set(id, 'ready'); version++; ev.emit('loaded', id);
        return true;
      } catch (e) {
        state.set(id, 'error');
        return false;
      }
    })();
    state.set(id, job);
    return job;
  }
  const isReady = (id) => !Cat.FONTS[id] || !!BUNDLED[id] || state.get(id) === 'ready';
  function weightFor(id, w) {
    const f = Cat.FONTS[id]; if (!f) return w;
    let best = f.weights[0];
    for (const x of f.weights) if (Math.abs(x - w) < Math.abs(best - w)) best = x;
    return best;
  }
  return { loadBundled, ensure, isReady, family, famName, weightFor, cachedStatus, version: () => version, on: ev.on };
})();

const TextR = (() => {
  const mctx = U.canvas(8, 8).getContext('2d');
  const layouts = new Map();
  const RAND = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#$%&@';

  function numberInfo(str) {
    const m = str.match(/-?\d[\d,]*(\.\d+)?/);
    if (!m) return null;
    const raw = m[0];
    return { raw, index: m.index, val: parseFloat(raw.replace(/,/g, '')), dec: m[1] ? m[1].length - 1 : 0, commas: raw.includes(',') };
  }
  function fmtNum(v, info) {
    let s = v.toFixed(info.dec);
    if (info.commas) { const [a, b] = s.split('.'); s = a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : ''); }
    return s;
  }

  function layout(p, t, str, scale) {
    const w = Fonts.weightFor(t.font, t.weight || 700);
    const size = Math.max(4, t.size * scale);
    const key = [str, t.font, w, size.toFixed(2), t.ls, t.lh, t.maxW, p.width, Fonts.version()].join('|');
    if (layouts.has(key)) return layouts.get(key);
    mctx.font = `${w} ${size}px ${Fonts.family(t.font)}`;
    const ls = (t.ls || 0) * scale;
    const maxW = Math.max(size * 2, (t.maxW || 0.86) * p.width * scale);
    const spaceW = mctx.measureText(' ').width + ls;
    const lines = [], wordsArr = [];
    let wordIdx = 0, gIdx = 0;
    for (const para of String(str).split('\n')) {
      const words = para.split(/ +/).filter((x, i, a) => x.length || a.length === 1);
      let line = { units: [], w: 0 };
      const pushLine = () => { lines.push(line); line = { units: [], w: 0 }; };
      for (const word of words) {
        const gs = U.graphemes(word).map(g => ({ g, w: mctx.measureText(g).width + ls }));
        const ww = gs.reduce((a, b) => a + b.w, 0);
        if (line.units.length && line.w + spaceW + ww > maxW) pushLine();
        if (line.units.length) line.w += spaceW;
        if (ww > maxW) {
          for (const g of gs) {
            if (line.w + g.w > maxW && line.units.length) pushLine();
            line.units.push({ g: g.g, w: g.w, x: line.w, word: wordIdx, idx: gIdx++ }); line.w += g.w;
          }
        } else {
          for (const g of gs) { line.units.push({ g: g.g, w: g.w, x: line.w, word: wordIdx, idx: gIdx++ }); line.w += g.w; }
        }
        wordsArr.push(word);
        wordIdx++;
      }
      pushLine();
    }
    const lineH = size * (t.lh || 1.15);
    const L = { lines, words: wordsArr, W: Math.max(1, ...lines.map(l => l.w)), H: lines.length * lineH, lineH, size, nG: gIdx, nW: wordIdx, weight: w };
    if (layouts.size > 300) layouts.clear();
    layouts.set(key, L);
    return L;
  }

  function wordTimes(l, nW) {
    if (l.cap && l.cap.words && l.cap.words.length) return l.cap.words;
    const out = []; const d = l.dur / Math.max(1, nW);
    for (let i = 0; i < nW; i++) out.push({ s: i * d, e: (i + 1) * d });
    return out;
  }

  /** text/caption layer → canvas raster */
  function raster(p, l, tl, scale) {
    const t = l.text;
    if (!Fonts.isReady(t.font)) Fonts.ensure(t.font);
    const A = t.anim || {};
    const pIn = A.in && A.in.id ? U.clamp(tl / Math.max(0.01, A.in.dur || 0.5), 0, 1) : 1;
    const pOut = A.out && A.out.id ? U.clamp((tl - (l.dur - (A.out.dur || 0.5))) / Math.max(0.01, A.out.dur || 0.5), 0, 1) : 0;
    const hasLoop = !!(A.loop && A.loop.id);
    const animating = pIn < 1 || pOut > 0 || hasLoop;
    let str = t.str || '';
    const num = (A.in && A.in.id === 'ta_count') ? numberInfo(str) : null;
    if (num && pIn < 1) str = str.slice(0, num.index) + fmtNum(num.val * U.ease('out', pIn), num) + str.slice(num.index + num.raw.length);
    // keep raster below GPU limits
    let sc = scale;
    for (let i = 0; i < 4; i++) {
      const Lp = layout(p, t, str, sc);
      const pad = (t.stroke ? t.stroke.w : 0) * sc + (t.box && t.box.on ? t.box.pad * sc : 0) + Lp.size * 0.45;
      if (Lp.W + 2 * pad <= 4096 && Lp.H + 2 * pad <= 4096) break;
      sc *= 0.7;
    }
    const L = layout(p, t, str, sc);
    const frameKey = animating ? Math.round(tl * (p.fps || 30)) : 's';
    const key = U.hashStr(JSON.stringify(t) + '|' + str + '|' + sc.toFixed(3) + '|' + Fonts.version() + '|' + frameKey + '|' + (l.cap ? l.cap.words.length : 0) + '|' + l.dur);
    const stroke = (t.stroke && t.stroke.w ? t.stroke.w : 0) * sc;
    const boxPad = t.box && t.box.on ? (t.box.pad || 16) * sc : 0;
    const pad = Math.ceil(stroke + boxPad + L.size * 0.45);
    const cw = L.W + 2 * pad, ch = L.H + 2 * pad;
    const cached = raster._c && raster._c.get(l.id);
    if (cached && cached.key === key) return cached;
    const canvas = (cached && cached.canvas) || U.canvas(2, 2);
    if (canvas.width !== Math.ceil(cw) || canvas.height !== Math.ceil(ch)) { canvas.width = Math.ceil(cw); canvas.height = Math.ceil(ch); }
    const x = canvas.getContext('2d');
    x.clearRect(0, 0, canvas.width, canvas.height);
    x.font = `${L.weight} ${L.size}px ${Fonts.family(t.font)}`;
    x.textBaseline = 'middle'; x.textAlign = 'left'; x.lineJoin = 'round'; x.miterLimit = 2;

    // animation state per unit
    const wt = (hasLoop && A.loop.id === 'ta_word_highlight') ? wordTimes(l, L.nW) : null;
    let curWord = -1;
    if (wt) { for (let i = 0; i < wt.length; i++) if (tl >= wt[i].s && tl < wt[i].e) { curWord = i; break; } if (curWord < 0 && wt.length && tl >= wt[wt.length - 1].e) curWord = wt.length - 1; }
    const nG = Math.max(1, L.nG), nW = Math.max(1, L.nW);
    const center = (nG - 1) / 2;
    function apply(id, P, u, st) {
      const q = (i, n, k = 0.35) => U.clamp(P * (n * k + 1) - i * k, 0, 1);
      switch (id) {
        case 'ta_typewriter': if (u.idx >= Math.floor(P * nG + 1e-6)) st.a = 0; break;
        case 'ta_randomizer': { const settle = 0.25 + 0.75 * (u.idx / nG); if (P < settle) { st.a *= P > (u.idx / nG) * 0.4 ? 1 : 0; if (u.g.trim()) st.g = RAND[Math.floor(U.hash1(u.idx * 13.7 + Math.floor(tl * 20)) * RAND.length)]; } break; }
        case 'ta_letter_spacing': { const e = U.ease('out', P); st.dx += (u.idx - center) * (1 - e) * L.size * 0.5; st.a *= e; break; }
        case 'ta_pop': { const k = q(u.word, nW); st.s *= U.ease('back', k); st.a *= U.clamp(k * 3, 0, 1); break; }
        case 'ta_slide_up': { const k = q(u.word, nW); st.dy += (1 - U.ease('out', k)) * L.size * 0.9; st.a *= k; break; }
        case 'ta_fade_words': { st.a *= q(u.word, nW); break; }
        case 'ta_bounce': { const k = U.clamp(P * (nG * 0.08 + 1) - u.idx * 0.08, 0, 1); st.dy -= (1 - U.ease('bounce', k)) * L.size * 1.1; st.a *= U.clamp(k * 4, 0, 1); break; }
        case 'ta_count': break;
      }
    }
    const states = [];
    const norm = (w) => String(w || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    const hlSet = new Set((t.hlWords || []).map(norm).filter(Boolean));
    for (const line of L.lines) for (const u of line.units) {
      const st = { a: 1, dx: 0, dy: 0, s: 1, g: u.g, hl: hlSet.size > 0 && hlSet.has(norm(L.words[u.word])), hlBox: false };
      if (pIn < 1 && A.in && A.in.id) apply(A.in.id, pIn, u, st);
      if (pOut > 0 && A.out && A.out.id) apply(A.out.id, 1 - pOut, u, st);
      if (hasLoop) {
        if (A.loop.id === 'ta_wave') st.dy += Math.sin(tl * 6 - u.idx * 0.6) * L.size * 0.12;
        if (A.loop.id === 'ta_word_highlight' && curWord >= 0) {
          if (t.karaoke) st.hl = u.word <= curWord;
          else if (u.word === curWord) { st.hlBox = true; st.s *= 1.06; }
        }
      }
      states.push(st);
    }
    // boxes
    let k = 0;
    const lineX = (line) => pad + (t.align === 'left' ? 0 : t.align === 'right' ? L.W - line.w : (L.W - line.w) / 2);
    if (t.box && t.box.on) {
      x.fillStyle = t.box.color || '#000'; x.globalAlpha = t.box.op === undefined ? 1 : t.box.op;
      L.lines.forEach((line, i) => {
        if (!line.units.length) return;
        const vis = line.units.some((u, j) => states[k + j] && states[k + j].a > 0.01);
        k += line.units.length;
        if (!vis) return;
        const y0 = pad + i * L.lineH + (L.lineH - L.size * 1.2) / 2;
        roundRect(x, lineX(line) - boxPad, y0 - boxPad * 0.5, line.w + boxPad * 2, L.size * 1.2 + boxPad, (t.box.r || 12) * sc);
        x.fill();
      });
      x.globalAlpha = 1;
    }
    // word highlight boxes
    k = 0;
    L.lines.forEach((line, i) => {
      const base = pad + i * L.lineH + L.lineH / 2;
      const lx = lineX(line);
      let minX = Infinity, maxX = -Infinity;
      line.units.forEach((u, j) => { if (states[k + j].hlBox) { minX = Math.min(minX, lx + u.x); maxX = Math.max(maxX, lx + u.x + u.w); } });
      if (maxX > minX) { x.fillStyle = t.hl || '#2563EB'; roundRect(x, minX - L.size * 0.15, base - L.size * 0.62, maxX - minX + L.size * 0.3, L.size * 1.24, L.size * 0.2); x.fill(); }
      k += line.units.length;
    });
    // two passes: strokes, then fills
    for (const passKind of stroke > 0 ? ['stroke', 'fill'] : ['fill']) {
      k = 0;
      L.lines.forEach((line, i) => {
        const base = pad + i * L.lineH + L.lineH / 2;
        const lx = lineX(line);
        for (const u of line.units) {
          const st = states[k++];
          if (st.a <= 0.01 || !st.g.trim()) continue;
          x.save();
          x.globalAlpha = U.clamp(st.a, 0, 1);
          x.translate(lx + u.x + u.w / 2 + st.dx, base + st.dy);
          if (st.s !== 1) x.scale(st.s, st.s);
          if (passKind === 'stroke') { x.strokeStyle = t.stroke.color || '#000'; x.lineWidth = stroke * 2; x.strokeText(st.g, -u.w / 2, 0); }
          else { x.fillStyle = st.hl ? (t.hl || '#FBBF24') : (t.color || '#FFF'); x.fillText(st.g, -u.w / 2, 0); }
          x.restore();
        }
      });
    }
    const out = { canvas, cw: cw / sc, ch: ch / sc, key };
    raster._c = raster._c || new Map();
    raster._c.set(l.id, out);
    if (raster._c.size > 200) raster._c.clear();
    return out;
  }
  function roundRect(x, X, Y, W, H, r) {
    r = Math.max(0, Math.min(r, W / 2, H / 2));
    x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath();
  }
  /** measure (project px) without drawing — for selection boxes */
  function measure(p, l) {
    const t = l.text;
    const L = layout(p, t, t.str || '', 1);
    const pad = (t.stroke ? t.stroke.w : 0) + (t.box && t.box.on ? t.box.pad : 0) + L.size * 0.45;
    return { w: L.W + 2 * pad, h: L.H + 2 * pad };
  }

  const shapeCache = new Map();
  function shape(l, scale) {
    const sh = l.shape;
    const sw = sh.stroke && sh.stroke.w ? sh.stroke.w : 0;
    const key = U.hashStr(JSON.stringify(sh) + scale.toFixed(3));
    const c0 = shapeCache.get(l.id);
    if (c0 && c0.key === key) return c0;
    let sc = scale;
    while ((sh.w + 2 * sw + 4) * sc > 4096 || (sh.h + 2 * sw + 4) * sc > 4096) sc *= 0.8;
    const pad = sw + 2;
    const W = (sh.w + 2 * pad) * sc, H = (sh.h + 2 * pad) * sc;
    const canvas = (c0 && c0.canvas) || U.canvas(2, 2);
    canvas.width = Math.max(2, Math.ceil(W)); canvas.height = Math.max(2, Math.ceil(H));
    const x = canvas.getContext('2d');
    x.clearRect(0, 0, canvas.width, canvas.height);
    const X = pad * sc, Y = pad * sc, w = sh.w * sc, h = sh.h * sc;
    x.beginPath();
    switch (sh.kind) {
      case 'rrect': roundRect(x, X, Y, w, h, (sh.r || 24) * sc); break;
      case 'ellipse': x.ellipse(X + w / 2, Y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); break;
      case 'triangle': x.moveTo(X + w / 2, Y); x.lineTo(X + w, Y + h); x.lineTo(X, Y + h); x.closePath(); break;
      case 'star': {
        const cx = X + w / 2, cy = Y + h / 2;
        for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.45 : 1; const a = -Math.PI / 2 + i * Math.PI / 5; const px = cx + Math.cos(a) * r * w / 2, py = cy + Math.sin(a) * r * h / 2; i ? x.lineTo(px, py) : x.moveTo(px, py); }
        x.closePath(); break;
      }
      case 'line': { const th = Math.max(2, h); x.lineCap = 'round'; x.lineWidth = th; x.strokeStyle = sh.fill; x.moveTo(X + th / 2, Y + h / 2); x.lineTo(X + w - th / 2, Y + h / 2); x.stroke(); break; }
      case 'arrow': {
        const th = Math.max(2, h * 0.28), hy = Y + h / 2, head = Math.min(w * 0.35, h);
        x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = th; x.strokeStyle = sh.fill;
        x.moveTo(X + th / 2, hy); x.lineTo(X + w - th, hy); x.stroke();
        x.beginPath(); x.moveTo(X + w - head, Y + th / 2); x.lineTo(X + w - th / 2, hy); x.lineTo(X + w - head, Y + h - th / 2); x.stroke();
        break;
      }
      default: x.rect(X, Y, w, h);
    }
    if (sh.kind !== 'line' && sh.kind !== 'arrow') {
      x.fillStyle = sh.fill || '#2563EB'; x.fill();
      if (sw > 0) { x.lineWidth = sw * sc; x.strokeStyle = sh.stroke.color || '#FFF'; x.lineJoin = 'round'; x.stroke(); }
    }
    const out = { canvas, cw: sh.w + 2 * pad, ch: sh.h + 2 * pad, key };
    shapeCache.set(l.id, out);
    return out;
  }
  return { raster, measure, shape, layout, numberInfo };
})();

/* ---- 32_playback.js ---- */
/* =====================================================================
   PLAYER — preview clock, <video>/<audio> sync, Web Audio mix, rendering.
   ===================================================================== */
const Player = (() => {
  let p = null, R = null, canvas = null;
  let t = 0, playing = false, raf = 0, wall0 = 0, t0 = 0, renderQueued = false;
  const ev = U.emitter();
  const pool = new Map();   // layerId -> {kind, el, url, media, proxy, node, gain, aud:{el,node,gain}, lastUsed}
  let actx = null, master = null, limiter = null;
  let lowQ = false, stageW = 0, stageH = 0;
  let lastFrameMsg = '';
  let volume = 1;
  function setVolume(v) { volume = v; if (master) master.gain.value = v; }

  const tierLimit = () => ({ low: 2, mid: 4, high: 6 }[Settings.get('deviceTier') || U.deviceTier()] || 4);

  function attach(cv, project) {
    canvas = cv;
    R = Renderer.create(cv);
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); });
    cv.addEventListener('webglcontextrestored', () => { try { R = Renderer.create(cv); requestRender(); } catch (e) { } });
    lowQ = !!Settings.get('lowQualityPreview') || Settings.get('smoothMode') === 'always' && (Settings.get('deviceTier') || U.deviceTier()) === 'low';
    setProject(project);
  }
  function detach() {
    pause();
    for (const [id] of pool) dropEntry(id);
    pool.clear();
    if (R) R.dispose();
    R = null; canvas = null; p = null;
  }
  function setProject(project) {
    p = project;
    M.layoutMain(p);
    sizeCanvas();
    syncPool();
    requestRender();
  }
  function setLowQuality(v) { lowQ = !!v; sizeCanvas(); requestRender(); }
  function setStage(w, h) { stageW = w; stageH = h; sizeCanvas(); requestRender(); }
  function sizeCanvas() {
    if (!canvas || !p || !stageW) return;
    const ar = p.width / p.height;
    let cw = stageW, ch = stageW / ar;
    if (ch > stageH) { ch = stageH; cw = stageH * ar; }
    canvas.style.width = Math.round(cw) + 'px'; canvas.style.height = Math.round(ch) + 'px';
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const tier = Settings.get('deviceTier') || U.deviceTier();
    const cap = tier === 'low' ? 900 : tier === 'high' ? 1600 : 1280;
    let s = Math.min(cw * dpr / p.width, cap / Math.max(p.width, p.height), 1);
    if (lowQ) s *= 0.5;
    R && R.resize(Math.max(2, Math.round(p.width * s)), Math.max(2, Math.round(p.height * s)));
  }
  const displaySize = () => canvas ? { w: parseFloat(canvas.style.width) || 0, h: parseFloat(canvas.style.height) || 0 } : { w: 0, h: 0 };

  /* ---------- audio graph ---------- */
  function ensureAudio() {
    try {
      if (!actx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        actx = new AC({ latencyHint: 'interactive' });
        limiter = actx.createDynamicsCompressor();
        limiter.threshold.value = -2; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.003; limiter.release.value = 0.2;
        master = actx.createGain(); master.gain.value = volume; master.connect(limiter); limiter.connect(actx.destination);
        for (const [, e] of pool) connect(e);
      }
      if (actx.state === 'suspended') actx.resume();
    } catch (e) { console.warn('audio', e); }
  }
  function connect(e) {
    if (!actx) return;
    const hook = (obj) => {
      if (!obj || obj.node || !obj.el) return;
      try { obj.node = actx.createMediaElementSource(obj.el); obj.gain = actx.createGain(); obj.gain.gain.value = 0; obj.node.connect(obj.gain); obj.gain.connect(master); } catch (err) { /* already connected */ }
    };
    hook(e); if (e.aud) hook(e.aud);
  }

  /* ---------- media pool ---------- */
  function mk(kind) {
    const el = document.createElement(kind);
    el.preload = 'auto'; el.playsInline = true; el.setAttribute('playsinline', '');
    el.crossOrigin = 'anonymous';
    el.addEventListener('seeked', () => { if (!playing) requestRender(); });
    el.addEventListener('loadeddata', () => { if (!playing) requestRender(); });
    return el;
  }
  function dropEntry(id) {
    const e = pool.get(id);
    if (!e) return;
    const kill = (o) => { if (!o || !o.el) return; try { o.el.pause(); o.el.removeAttribute('src'); o.el.load(); } catch (er) { } try { o.gain && o.gain.disconnect(); o.node && o.node.disconnect(); } catch (er) { } };
    kill(e); kill(e.aud);
    pool.delete(id);
  }
  function useProxy(media) {
    if (Settings.get('smoothMode') === 'off') return false;
    return Proxies.statusSync(media) === 'ready';
  }
  async function loadEntry(l) {
    let e = pool.get(l.id);
    const wantProxy = l.type === 'video' && useProxy(l.media);
    if (e && e.media === l.media && e.proxy === wantProxy) return e;
    if (e) dropEntry(l.id);
    e = { kind: l.type, media: l.media, proxy: wantProxy, lastUsed: performance.now(), loading: true };
    pool.set(l.id, e);
    const orig = await Media.url(l.media);
    if (!pool.has(l.id) || pool.get(l.id) !== e) return null;
    if (!orig) { e.loading = false; e.missing = true; return e; }
    if (l.type === 'video') {
      e.el = mk('video');
      const purl = wantProxy ? await Media.proxyUrl(l.media) : null;
      e.el.src = purl || orig;
      if (purl) { e.el.muted = true; const meta = Media.cached(l.media); if (!meta || meta.hasAudio !== false) { e.aud = { el: mk('audio') }; e.aud.el.src = orig; } }
    } else {
      e.el = mk('audio'); e.el.src = orig;
    }
    connect(e);
    e.loading = false;
    return e;
  }
  function syncPool() {
    if (!p) return;
    const ids = new Set();
    for (const l of M.all(p)) {
      if ((l.type === 'video' || l.type === 'audio') && l.media) ids.add(l.id);
    }
    for (const id of Array.from(pool.keys())) if (!ids.has(id)) dropEntry(id);
    for (const l of M.all(p)) {
      if (!ids.has(l.id)) continue;
      const e = pool.get(l.id);
      const near = t >= l.start - 6 && t <= l.start + l.dur + 2;
      if (near && (!e || e.media !== l.media || (l.type === 'video' && e.proxy !== useProxy(l.media)))) loadEntry(l);
    }
    // release far-away elements beyond budget
    const loaded = Array.from(pool.entries()).filter(([, e]) => e.el);
    if (loaded.length > 10) {
      loaded.sort((a, b) => a[1].lastUsed - b[1].lastUsed);
      for (const [id] of loaded.slice(0, loaded.length - 10)) {
        const f = M.find(p, id);
        if (f && t >= f.l.start - 1 && t <= f.l.start + f.l.dur) continue;
        dropEntry(id);
      }
    }
  }

  function gainFor(l, tl) {
    if (typeof AudioMix !== 'undefined') return AudioMix.envAt(p, l, tl);
    if (l.muted || l.hidden) return 0;
    if (l.curve && !l.curveAudio) return 0;
    let g = l.vol === undefined ? 1 : l.vol;
    if (l.fadeIn > 0) g *= U.clamp(tl / l.fadeIn, 0, 1);
    if (l.fadeOut > 0) g *= U.clamp((l.dur - tl) / l.fadeOut, 0, 1);
    return g;
  }
  function syncMedia(play) {
    if (!p) return;
    const limit = tierLimit();
    let activeVideos = 0;
    let busy = false;
    const now = performance.now();
    for (const l of M.all(p)) {
      if (l.type !== 'video' && l.type !== 'audio') continue;
      const e = pool.get(l.id);
      if (!e || !e.el) continue;
      const active = !l.hidden && t >= l.start && t < l.start + l.dur;
      const objs = [e, e.aud].filter(Boolean);
      if (!active) { objs.forEach(o => { if (!o.el.paused) o.el.pause(); if (o.gain) o.gain.gain.setTargetAtTime(0, actx.currentTime, 0.01); }); continue; }
      e.lastUsed = now;
      const tl = t - l.start;
      const src = M.srcAt(l, tl);
      const rate = U.clamp(M.speedAt(l, tl), 0.0625, 16);
      let allowed = true;
      if (l.type === 'video') { activeVideos++; if (activeVideos > limit) allowed = false; }
      const g = gainFor(l, tl);
      for (const o of objs) {
        const isAudioOnly = o !== e || l.type === 'audio';
        const el = o.el;
        if (el.readyState < 1) { busy = true; continue; }
        if (play && (allowed || isAudioOnly)) {
          if (Math.abs(el.playbackRate - rate) > 0.01) el.playbackRate = rate;
          try { el.preservesPitch = l.keepPitch !== false; } catch (er) { }
          const drift = Math.abs(el.currentTime - src);
          if (drift > 0.3) el.currentTime = src;
          if (el.paused) { const pr = el.play(); if (pr && pr.catch) pr.catch(() => { }); }
        } else {
          if (!el.paused) el.pause();
          if (Math.abs(el.currentTime - src) > 0.5 / (p.fps || 30)) { el.currentTime = Math.max(0, src); busy = true; }
        }
        if (o.gain && actx) {
          const vg = (o === e && e.proxy) ? 0 : (o === e && l.type === 'video' && e.aud ? 0 : g);
          o.gain.gain.setTargetAtTime(play ? vg : 0, actx.currentTime, 0.015);
        } else if (!actx) {
          el.volume = U.clamp(o === e && e.proxy ? 0 : g, 0, 1);
          el.muted = (o === e && e.proxy) || g <= 0;
        }
      }
    }
    const msg = activeVideos > limit ? 'Smooth Mode: some layers are still in preview, but the export will be perfect.' : '';
    if (msg !== lastFrameMsg) { lastFrameMsg = msg; ev.emit('limit', msg); }
    return busy;
  }

  /* ---------- rendering ---------- */
  function frameFor(l) {
    const e = pool.get(l.id);
    if (!e || !e.el || e.el.readyState < 2) return null;
    return { img: e.el, w: e.el.videoWidth, h: e.el.videoHeight, rot: 0 };
  }
  function renderNow() {
    renderQueued = false;
    if (!R || !p) return;
    try { R.render(p, t, { frame: frameFor, maxTex: 1600 }); }
    catch (e) { console.error('render', e); }
  }
  function requestRender() {
    if (renderQueued || playing) return;
    renderQueued = true;
    requestAnimationFrame(renderNow);
  }
  function loop() {
    if (!playing) return;
    const D = M.duration(p);
    t = t0 + (performance.now() - wall0) / 1000;
    if (t >= D) { t = D; pause(); ev.emit('time', t); ev.emit('end'); return; }
    syncPool();
    syncMedia(true);
    renderNow();
    ev.emit('time', t);
    raf = requestAnimationFrame(loop);
  }
  function play() {
    if (!p || playing) return;
    const D = M.duration(p);
    if (D <= 0) return;
    if (t >= D - 0.02) t = 0;
    ensureAudio();
    playing = true;
    t0 = t; wall0 = performance.now();
    syncPool();
    syncMedia(true);
    ev.emit('state', true);
    raf = requestAnimationFrame(loop);
  }
  function pause() {
    if (!playing) return;
    playing = false;
    cancelAnimationFrame(raf);
    syncMedia(false);
    ev.emit('state', false);
    requestRender();
  }
  const toggle = () => (playing ? pause() : play());
  function seek(nt, opts = {}) {
    if (!p) return;
    t = U.clamp(nt, 0, Math.max(0, M.duration(p)));
    if (playing) { t0 = t; wall0 = performance.now(); syncMedia(true); }
    else { syncPool(); syncMedia(false); requestRender(); }
    if (!opts.silent) ev.emit('time', t);
  }
  function invalidate(id) { R && R.invalidate(id); requestRender(); }

  Proxies.on('change', () => { if (p) { syncPool(); requestRender(); } });
  Media.on('bitmap', () => requestRender());
  Fonts.on('loaded', () => { if (R) R.invalidate(); requestRender(); });

  return {
    attach, detach, setProject, setStage, setLowQuality, play, pause, toggle, seek, invalidate, requestRender, renderNow,
    time: () => t, isPlaying: () => playing, displaySize, on: ev.on, ensureAudio, setVolume,
    renderer: () => R,
  };
})();

/* ---- 33_export.js ---- */
/* =====================================================================
   EXPORT — offline frame-by-frame render with the same Renderer,
   WebCodecs H.264 + AAC/Opus, MP4 muxer. Audio mixed in OfflineAudioContext.
   ===================================================================== */
const Exporter = (() => {
  function outDims(p, res) { return M.dims({ w: p.width, h: p.height }, res); }
  function bitrate(res, fps, quality) {
    const row = Cat.BITRATES[res] || Cat.BITRATES[1080];
    return Math.round(row[U.clamp(quality, 0, 2)] * 1e6 * (fps > 30 ? 1.5 : 1));
  }
  const audioBitrate = () => (Settings.get('audioQuality') === 'high' ? 192000 : 128000);
  function estimateBytes(p, res, fps, quality) {
    return Math.round(((bitrate(res, fps, quality) + audioBitrate()) * M.duration(p)) / 8);
  }
  function fileName(p) {
    const d = new Date(), z = (n) => String(n).padStart(2, '0');
    const base = (p.name || 'MemiCut').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '_') || 'MemiCut';
    return `${base}_${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}.mp4`;
  }
  function audioLayers(p) {
    return M.all(p).filter(l => (l.type === 'audio' || l.type === 'video') && l.media && !l.muted && !l.hidden && !(l.curve && !l.curveAudio))
      .filter(l => { const m = Media.cached(l.media); return m && (m.kind === 'audio' || m.hasAudio !== false); });
  }

  /** mix every audible layer into one stereo AudioBuffer */
  async function mixAudio(p, sr, signal) {
    const D = M.duration(p);
    const layers = audioLayers(p);
    if (!layers.length || D <= 0) return null;
    const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil(D * sr)), sr);
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    lim.connect(ctx.destination);
    let any = false;
    for (const l of layers) {
      if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
      let buf;
      try { buf = await Media.audioBuffer(l.media, sr); } catch (e) { console.warn('audio decode failed', e); continue; }
      if (!buf) continue;
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      const vol = l.vol === undefined ? 1 : l.vol;
      const speed = l.speed || 1;
      let offset = l.srcIn, len = l.srcDur;
      if (!l.curve && l.keepPitch !== false && Math.abs(speed - 1) > 0.01) {
        const a = Math.floor(l.srcIn * sr), b = Math.min(buf.length, Math.floor((l.srcIn + l.srcDur) * sr));
        const outs = [];
        for (let c = 0; c < buf.numberOfChannels; c++) outs.push(Codec.stretch(buf.getChannelData(c).subarray(a, b), sr, speed));
        const nb = ctx.createBuffer(buf.numberOfChannels, outs[0].length || 1, sr);
        outs.forEach((d, c) => nb.copyToChannel(d, c));
        src.buffer = nb; offset = 0; len = nb.duration;
      } else {
        src.buffer = buf;
        if (l.curve) {
          const n = 64, vals = new Float32Array(n);
          for (let i = 0; i < n; i++) vals[i] = U.clamp(M.speedAt(l, (i / (n - 1)) * l.dur), 0.0625, 16);
          src.playbackRate.setValueCurveAtTime(vals, l.start, Math.max(0.01, l.dur));
        } else src.playbackRate.value = speed;
      }
      // envelope (fade in/out + volume keyframes + auto-ducking under voiceover)
      g.gain.setValueAtTime(0, 0);
      const s0 = l.start, s1 = l.start + l.dur;
      if (typeof AudioMix !== 'undefined') {
        const curve = AudioMix.envelope(p, l, Math.max(2, Math.min(4000, Math.ceil(l.dur * 20))));
        g.gain.setValueAtTime(curve[0], s0);
        try { g.gain.setValueCurveAtTime(curve, s0, Math.max(0.01, l.dur)); } catch (e) { g.gain.setValueAtTime(vol, s0); }
      } else {
        g.gain.setValueAtTime(l.fadeIn > 0 ? 0 : vol, s0);
        if (l.fadeIn > 0) g.gain.linearRampToValueAtTime(vol, s0 + Math.min(l.fadeIn, l.dur / 2));
        if (l.fadeOut > 0) { g.gain.setValueAtTime(vol, Math.max(s0, s1 - Math.min(l.fadeOut, l.dur / 2))); g.gain.linearRampToValueAtTime(0, s1); }
      }
      src.connect(g); g.connect(lim);
      try { src.start(s0, Math.max(0, offset), Math.max(0.01, l.curve ? l.srcDur : len)); src.stop(s1); any = true; } catch (e) { console.warn(e); }
    }
    if (!any) return null;
    return await ctx.startRendering();
  }

  /**
   * Smart passthrough: a single untouched video can be copied as-is (no re-encode) — seconds instead of minutes.
   * Returns original blob info or null.
   */
  function canPassthrough(p, res, fps) {
    try {
      if (!p || p.main.length !== 1) return null;
      const l = p.main[0];
      if (!l || l.type !== 'video' || !l.media || l.hidden) return null;
      if (p.layers && p.layers.some(x => !x.hidden || (x.type === 'audio' && !x.muted))) return null;
      if (l.tin || l.tout || l.tnext || l.curve || (l.speed || 1) !== 1 || l.srcIn > 0.01) return null;
      if ((l.fx || []).length || (l.border && l.border.w > 0) || (l.shadow && l.shadow.on) || (l.blend && l.blend !== 'normal')) return null;
      if (l.mask && l.mask.on) return null;
      if (l.anim && (l.anim.in || l.anim.out || l.anim.loop || l.anim.combo)) return null;
      if (l.kf && Object.keys(l.kf).length) return null;
      const c = l.color || {};
      if (c.bri || c.con || c.sat || c.exp || c.temp || c.tint || c.vib || c.sharp || c.filter || c.lut) return null;
      if (l.fit !== 'fill' || (l.crop && (l.crop.l || l.crop.t || l.crop.r || l.crop.b))) return null;
      const meta = Media.cached(l.media); if (!meta || !meta.mp4) return null;
      if (Math.abs((meta.dur || 0) - l.srcDur) > 0.12) return null;
      const d = outDims(p, res);
      if (Math.abs((meta.w || 0) - d.w) > 2 || Math.abs((meta.h || 0) - d.h) > 2) return null;
      const mfps = Math.round(meta.fps || 30);
      if (Math.abs(mfps - fps) > 1) return null;
      // output canvas aspect must match source aspect
      if (Math.abs((p.width / p.height) - (d.w / d.h)) > 0.01) return null;
      return { media: l.media, meta };
    } catch (e) { return null; }
  }
  async function passthroughRun(p, onProgress, signal) {
    const info = canPassthrough(p, p._ptRes || 0, p._ptFps || 30);
    if (!info) return null;
    onProgress(0.05, 0, 'fast');
    const blob = await Media.blob(info.media);
    if (!blob) return null;
    if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
    onProgress(1, 0, 'done');
    return { blob, name: fileName(p), passthrough: true };
  }

  /**
   * opts: {res, fps, quality, fast, onProgress(frac, etaSec, stage), signal}
   * returns {blob, name, passthrough?}
   */
  async function run(p, opts) {
    const { res, fps, quality, onProgress = () => { }, signal, fast } = opts;
    if (!Codec.has.venc || !Codec.has.frame) throw Object.assign(new Error('This phone\'s browser doesn\'t support video export. Update Chrome/WebView.'), { fatal: true });
    const D = M.duration(p);
    if (D <= 0) throw Object.assign(new Error('This project is empty. Add something first.'), { fatal: true });
    // Smart passthrough — untouched single video, same size/fps
    if (fast !== false) {
      const pt = canPassthrough(p, res, fps);
      if (pt) {
        const blob = await Media.blob(pt.media);
        if (blob) { if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError'); onProgress(1, 0, 'done'); return { blob, name: fileName(p), passthrough: true }; }
      }
    }
    const { w, h } = outDims(p, res);
    const vbr = bitrate(res, fps, quality);
    const vcfg = await Codec.videoConfig(w, h, fps, vbr, fast);
    if (!vcfg) throw new Error(`${res}p @ ${fps}fps can't be exported on this phone.`);
    const needAudio = audioLayers(p).length > 0;
    const acfg = needAudio ? await Codec.audioConfig(48000, 2, audioBitrate()) : null;
    const t0 = performance.now();
    onProgress(0, null, 'audio');
    await (window.__fontsReady || Promise.resolve());
    // ---- audio
    let mixed = null;
    if (needAudio) {
      mixed = await mixAudio(p, acfg && acfg.kind === 'opus' ? 48000 : 48000, signal);
    }
    if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
    // ---- video setup
    const canvas = U.canvas(w, h);
    const R = Renderer.create(canvas, { preserve: true });
    const mux = new MP4.Muxer({ video: { width: w, height: h, fps }, audio: mixed && acfg ? { codec: acfg.kind, sampleRate: acfg.sampleRate || 48000, channels: 2, bitrate: audioBitrate() } : null });
    let encErr = null;
    const venc = new VideoEncoder({ output: (c, m) => mux.addVideo(c, m), error: (e) => { encErr = e; } });
    venc.configure(vcfg);
    const sources = new Map();
    const frames = new Map();
    const beats = M.beats(p);
    // preload images used in the project
    for (const l of M.all(p)) if (l.type === 'image' && l.media) await Media.bitmap(l.media);
    for (const l of M.all(p)) if ((l.type === 'text' || l.type === 'caption') && l.text) await Fonts.ensure(l.text.font);
    const total = Math.max(1, Math.round(D * fps));
    const kfEvery = Math.max(1, fps * 2);
    try {
      for (let i = 0; i < total; i++) {
        if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
        if (encErr) throw encErr;
        const t = Math.min(i / fps, D - 1e-4);
        frames.clear();
        for (const l of M.all(p)) {
          if (l.type !== 'video' || l.hidden || !l.media) continue;
          if (t < l.start || t >= l.start + l.dur) { const s = sources.get(l.id); if (s && t >= l.start + l.dur) { s.close(); sources.delete(l.id); } continue; }
          let s = sources.get(l.id);
          if (!s) { s = await Codec.openSource(l.media).catch(() => null); if (!s) continue; sources.set(l.id, s); }
          const fr = await s.frameAt(M.srcAt(l, t - l.start));
          if (fr) frames.set(l.id, { img: fr, w: fr.displayWidth || fr.videoWidth, h: fr.displayHeight || fr.videoHeight, rot: Math.round((s.rotation || 0) / 90) % 4 });
        }
        R.render(p, t, { frame: (l) => frames.get(l.id) || null, beats, maxTex: 4096 });
        const vf = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
        venc.encode(vf, { keyFrame: i % kfEvery === 0 });
        vf.close();
        while (venc.encodeQueueSize > 6) { await U.backoff(2); if (encErr) throw encErr; if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError'); }
        if (i % 8 === 0) {
          const frac = (i + 1) / total;
          const el = (performance.now() - t0) / 1000;
          onProgress(0.05 + frac * 0.9, frac > 0.02 ? el / frac * (1 - frac) : null, 'video');
          await U.tick();
        }
      }
      await venc.flush();
      if (encErr) throw encErr;
      // ---- audio encode
      if (mixed && acfg) {
        onProgress(0.96, null, 'audio');
        let aerr = null;
        const aenc = new AudioEncoder({ output: (c, m) => mux.addAudio(c, m), error: (e) => { aerr = e; } });
        const cfg = Object.assign({}, acfg); delete cfg.kind;
        aenc.configure(cfg);
        const sr = mixed.sampleRate, n = mixed.length, CH = 1024 * 4;
        const L = mixed.getChannelData(0), Rr = mixed.numberOfChannels > 1 ? mixed.getChannelData(1) : mixed.getChannelData(0);
        for (let o = 0; o < n; o += CH) {
          if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
          const m = Math.min(CH, n - o);
          const data = new Float32Array(m * 2);
          data.set(L.subarray(o, o + m), 0); data.set(Rr.subarray(o, o + m), m);
          const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round(o / sr * 1e6), data });
          aenc.encode(ad); ad.close();
          while (aenc.encodeQueueSize > 8) await U.backoff(2);
          if (aerr) throw aerr;
        }
        await aenc.flush();
        aenc.close();
      }
    } finally {
      try { venc.state !== 'closed' && venc.close(); } catch (e) { }
      sources.forEach(s => s.close());
      R.dispose();
      Media.releaseBuffers();
    }
    onProgress(1, 0, 'done');
    return { blob: mux.finalize(), name: fileName(p) };
  }

  /** render the current frame at project size → PNG blob */
  async function framePng(p, t) {
    const c = U.canvas(p.width, p.height);
    const R = Renderer.create(c, { preserve: true });
    const sources = new Map(), frames = new Map();
    try {
      for (const l of M.all(p)) if (l.type === 'image' && l.media) await Media.bitmap(l.media);
      for (const l of M.all(p)) {
        if (l.type !== 'video' || l.hidden || t < l.start || t >= l.start + l.dur) continue;
        const s = await Codec.openSource(l.media).catch(() => null);
        if (!s) continue;
        sources.set(l.id, s);
        const fr = await s.frameAt(M.srcAt(l, t - l.start));
        if (fr) frames.set(l.id, { img: fr, w: fr.displayWidth || fr.videoWidth, h: fr.displayHeight || fr.videoHeight, rot: Math.round((s.rotation || 0) / 90) % 4 });
      }
      R.render(p, t, { frame: (l) => frames.get(l.id) || null, maxTex: 4096 });
      return await U.canvasToBlob(c, 'image/png');
    } finally { sources.forEach(s => s.close()); R.dispose(); }
  }

  return { run, framePng, outDims, bitrate, estimateBytes, fileName, audioLayers, canPassthrough };
})();

/* ---- 40_ai.js ---- */
/* =====================================================================
   AI (online) — Gemini API with the user's own free key.
   Idea Finder (script → edit plan → project) and Hinglish Auto-Captions.
   ===================================================================== */
const AI = (() => {
  const SECRET = 'secret:gemini';
  function salt() { let s = KV.get('salt'); if (!s) { s = U.uid('s'); KV.set('salt', s); } return s; }
  const xor = (str, k) => Array.from(str).map((c, i) => String.fromCharCode(c.charCodeAt(0) ^ k.charCodeAt(i % k.length))).join('');
  let keyCache = null;
  async function getKey() {
    if (keyCache !== null) return keyCache;
    const r = await DB.get('lib', SECRET);
    keyCache = r && r.v ? xor(atob(r.v), salt()) : '';
    return keyCache;
  }
  async function setKey(k) { keyCache = k; await DB.put('lib', SECRET, { v: btoa(xor(k, salt())) }); }
  async function removeKey() { keyCache = ''; await DB.del('lib', SECRET); }
  async function activeKey() { const own = await getKey(); return own || CONFIG.GEMINI.SHARED_KEY || ''; }
  async function hasOwnKey() { return !!(await getKey()); }

  /* ---------- daily usage (only limits the shared key) ---------- */
  const today = () => new Date().toLocaleDateString('en-CA');
  function usage() {
    let u = KV.get('aiUsage', null);
    if (!u || u.date !== today()) { u = { date: today(), idea: 0, captions: 0 }; KV.set('aiUsage', u); }
    return u;
  }
  function count(kind) { const u = usage(); u[kind] = (u[kind] || 0) + 1; KV.set('aiUsage', u); }
  async function check(kind) {
    if (!U.online()) return { ok: false, reason: 'offline' };
    const own = await hasOwnKey();
    if (!own && !CONFIG.GEMINI.SHARED_KEY) return { ok: false, reason: 'nokey' };
    if (!own) {
      const lim = kind === 'idea' ? CONFIG.GEMINI.DAILY_LIMIT_IDEA : CONFIG.GEMINI.DAILY_LIMIT_CAPTIONS;
      if (usage()[kind] >= lim) return { ok: false, reason: 'limit' };
    }
    return { ok: true };
  }
  function model() { return Settings.get('geminiModel') || CONFIG.GEMINI.MODEL_TEXT; }

  class AIError extends Error { constructor(msg, code) { super(msg); this.code = code; } }
  function parseJSON(txt) {
    let s = String(txt || '').trim();
    s = s.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a >= 0 && b > a) s = s.slice(a, b + 1);
    return JSON.parse(s);
  }
  async function call({ system, parts, schema, signal, mdl }) {
    const key = await activeKey();
    if (!key) throw new AIError('Gemini key missing. Add your free key in Settings → AI.', 'nokey');
    const url = CONFIG.GEMINI.ENDPOINT + encodeURIComponent(mdl || model()) + ':generateContent';
    let useSchema = !!schema, badJson = 0;
    const waits = [2000, 4000, 8000];
    for (let attempt = 0; attempt < 6; attempt++) {
      if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
      const body = { contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json' } };
      if (system) body.systemInstruction = { parts: [{ text: system }] };
      if (useSchema) body.generationConfig.responseSchema = schema;
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), CONFIG.GEMINI.TIMEOUT_MS);
      const onAbort = () => ctl.abort();
      signal && signal.addEventListener('abort', onAbort);
      let res, data;
      try {
        res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: ctl.signal });
        data = await res.json().catch(() => ({}));
      } catch (e) {
        clearTimeout(to); signal && signal.removeEventListener('abort', onAbort);
        if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
        if (!U.online()) throw new AIError('No internet. Idea Finder needs a connection; the rest of the editor works offline.', 'offline');
        if (attempt < waits.length) { await U.sleep(waits[attempt]); continue; }
        throw new AIError('Couldn\'t connect to AI. Try again in a little while.', 'network');
      }
      clearTimeout(to); signal && signal.removeEventListener('abort', onAbort);
      if (res.ok) {
        const txt = (((data.candidates || [])[0] || {}).content || {}).parts;
        const text = (txt || []).map(p => p.text || '').join('');
        try { return parseJSON(text); }
        catch (e) { if (badJson++ < 1) continue; throw new AIError('Couldn\'t understand the AI response. Try again.', 'json'); }
      }
      const msg = (data.error && data.error.message) || '';
      if (res.status === 400 && useSchema && /schema|responseSchema|response_schema/i.test(msg)) { useSchema = false; continue; }
      if (res.status === 400 && /API key|API_KEY/i.test(msg)) throw new AIError('The Gemini key looks incorrect. Check it in Settings → AI.', 'badkey');
      if (res.status === 401 || res.status === 403) throw new AIError(/ACCESS_TOKEN_TYPE|SERVICE_BLOCKED|API_KEY_SERVICE_BLOCKED/i.test(msg) ? 'Google rejected this key type. Create a fresh auth key in AI Studio and paste the full key.' : 'The Gemini key isn\'t working. Add a new key in Settings → AI.', 'badkey');
      if (res.status === 404) throw new AIError('AI model not found. Check the model name in Settings → AI.', 'model');
      if ((res.status === 429 || res.status >= 500) && attempt < waits.length) { await U.sleep(waits[attempt]); continue; }
      if (res.status === 429) throw new AIError('AI is busy right now. Try again in 1 minute.', 'busy');
      throw new AIError('AI returned an error (' + res.status + '). Try again in a little while.', 'http');
    }
    throw new AIError('AI is busy right now. Try again in 1 minute.', 'busy');
  }
  async function testKey(k) {
    const prev = keyCache; keyCache = k;
    const cur = Settings.get('geminiModel') || CONFIG.GEMINI.MODEL_TEXT;
    const models = Array.from(new Set([cur, 'gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash-lite']));
    let lastErr = null;
    try {
      for (const mdl of models) {
        try {
          const r = await call({ parts: [{ text: 'Return exactly this JSON: {"ok": true}' }], mdl });
          if (r && r.ok) { if (mdl !== cur) Settings.set('geminiModel', mdl); return true; }
        } catch (e) {
          lastErr = e;
          // only keep trying other models if the model itself was not found
          if (!(e && (e.code === 'model' || /model|not found|404/i.test(e.message || '')))) throw e;
        }
      }
      if (lastErr) throw lastErr;
      return false;
    } finally { keyCache = prev; }
  }

  /* ---------- Idea Finder ---------- */
  const IN_ANIMS = Object.keys(Cat.TEXT_ANIMS).filter(k => Cat.TEXT_ANIMS[k].modes.includes('in'));
  const VIS_FX = ['fx_zoom_punch', 'fx_shake', 'fx_swing', 'fx_oscillate', 'fx_flash', 'fx_glow', 'fx_rgb_split', 'fx_glitch', 'fx_vhs', 'fx_grain', 'fx_light_leak', 'fx_vignette', 'fx_zoom_blur', 'fx_motion_blur', 'fx_blur', 'fx_fade'];
  const enumOf = (o, keys) => keys.map(k => `${k} (${o[k].name})`).join(', ');
  function planSchema() {
    return {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        language: { type: 'STRING', enum: ['hinglish', 'hindi', 'english'] },
        hook: { type: 'OBJECT', properties: { idea: { type: 'STRING' }, onScreenText: { type: 'STRING' }, effectId: { type: 'STRING', enum: VIS_FX.concat('none') }, sfxId: { type: 'STRING', enum: Object.keys(Cat.SFX).concat('none') } }, required: ['idea', 'onScreenText', 'effectId', 'sfxId'] },
        scenes: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
          index: { type: 'INTEGER' }, line: { type: 'STRING' }, visual: { type: 'STRING' }, bRoll: { type: 'STRING' },
          textAnimationId: { type: 'STRING', enum: IN_ANIMS }, effectId: { type: 'STRING', enum: VIS_FX.concat('none') },
          sfxId: { type: 'STRING', enum: Object.keys(Cat.SFX).concat('none') }, transitionId: { type: 'STRING', enum: Object.keys(Cat.TRANSITIONS).concat('none') },
          highlightWords: { type: 'ARRAY', items: { type: 'STRING' } } },
          required: ['index', 'line', 'visual', 'bRoll', 'textAnimationId', 'effectId', 'sfxId', 'transitionId', 'highlightWords'] } },
        musicMood: { type: 'STRING' },
        tips: { type: 'ARRAY', items: { type: 'STRING' } },
      },
      required: ['title', 'language', 'hook', 'scenes', 'musicMood', 'tips'],
    };
  }
  function systemPrompt(o) {
    return [
      'You are an expert short-form video editor for Indian creators (Reels, Shorts, YouTube).',
      'Read the script and plan HOW to edit it. Split it into scenes: exactly one scene per script line or sentence, in order, maximum ' + CONFIG.LIMITS.maxScenes + ' scenes.',
      '"line" must be copied exactly from the script. Every idea ("visual", "bRoll", hook "idea") must be at most 15 words, concrete and filmable on a phone.',
      'Use ONLY these IDs. Text animations: ' + enumOf(Cat.TEXT_ANIMS, IN_ANIMS) + '. Effects: ' + enumOf(Cat.EFFECTS, VIS_FX) + ', or none. Transitions: ' + enumOf(Cat.TRANSITIONS, Object.keys(Cat.TRANSITIONS)) + ', or none. SFX: ' + enumOf(Cat.SFX, Object.keys(Cat.SFX)) + ', or none.',
      'Write all ideas in the same language and script as the input script. Roman-script Hinglish stays Roman Hinglish (e.g. "kya", "nahi"); Devanagari stays Devanagari.',
      'highlightWords: 1-3 key words from that line to highlight in captions (copied exactly).',
      `Video format: ${o.format}. Editing style: ${o.style}.` + (o.goal ? ` Goal of the video: ${o.goal}.` : ''),
      'tips: 2-4 short practical editing tips for this video. title: a short project title (max 5 words).',
    ].join('\n');
  }
  async function ideaPlan(o, signal) {
    const lang = o.language === 'auto' ? 'Detect from the script.' : o.language;
    const parts = [{ text: `Language: ${lang}\nScript:\n"""\n${o.script}\n"""` }];
    const r = await call({ system: systemPrompt(o), parts, schema: planSchema(), signal });
    count('idea');
    return sanitizePlan(r, o);
  }
  async function regenScene(plan, index, o, signal) {
    const sc = plan.scenes[index];
    const schema = planSchema().properties.scenes.items;
    const parts = [{ text: `Give a DIFFERENT, fresh edit idea for scene ${index + 1} only. Keep "line" exactly: "${sc.line}". Previous idea was: ${sc.visual}. Full script for context:\n"""\n${o.script}\n"""` }];
    const r = await call({ system: systemPrompt(o), parts, schema, signal });
    count('idea');
    const fixed = sanitizeScene(r, index);
    fixed.line = sc.line;
    return fixed;
  }
  const pick = (v, list, def) => (list.includes(v) ? v : def);
  function sanitizeScene(s, i) {
    s = s || {};
    const trim = (x, n = 140) => String(x || '').trim().slice(0, n);
    return {
      index: i, line: trim(s.line, 400), visual: trim(s.visual), bRoll: trim(s.bRoll),
      textAnimationId: pick(s.textAnimationId, IN_ANIMS, 'ta_pop'),
      effectId: pick(s.effectId, VIS_FX.concat('none'), 'none'),
      sfxId: pick(s.sfxId, Object.keys(Cat.SFX).concat('none'), 'none'),
      transitionId: pick(s.transitionId, Object.keys(Cat.TRANSITIONS).concat('none'), 'none'),
      highlightWords: Array.isArray(s.highlightWords) ? s.highlightWords.slice(0, 3).map(w => String(w).slice(0, 30)) : [],
    };
  }
  function sanitizePlan(r, o) {
    r = r || {};
    const scenes = (Array.isArray(r.scenes) ? r.scenes : []).slice(0, CONFIG.LIMITS.maxScenes).map((s, i) => sanitizeScene(s, i)).filter(s => s.line);
    if (!scenes.length) throw new AIError('The AI didn\'t return scenes. Make the script a little longer and try again.', 'empty');
    const h = r.hook || {};
    return {
      title: String(r.title || 'Script Plan').slice(0, 60),
      language: pick(r.language, ['hinglish', 'hindi', 'english'], 'hinglish'),
      hook: { idea: String(h.idea || '').slice(0, 160), onScreenText: String(h.onScreenText || '').slice(0, 80), effectId: pick(h.effectId, VIS_FX.concat('none'), 'fx_zoom_punch'), sfxId: pick(h.sfxId, Object.keys(Cat.SFX).concat('none'), 'sfx_whoosh_1') },
      scenes, musicMood: String(r.musicMood || '').slice(0, 80), tips: (Array.isArray(r.tips) ? r.tips : []).slice(0, 4).map(t => String(t).slice(0, 160)),
      input: { format: o.format, style: o.style, language: o.language, goal: o.goal || '' },
    };
  }
  /** Edit Plan → editable project (blueprint F27) */
  async function buildProject(plan, opt) {
    await SFX.ensureAll();
    const p = M.newProject({ ratio: opt.ratio || plan.input.format || '9:16', res: opt.res || 1080, fps: opt.fps || 30, name: plan.title, mode: 'simple' });
    const W = p.width, H = p.height, short = Math.min(W, H);
    const isDeva = U.hasDevanagari(plan.scenes.map(s => s.line).join(' '));
    let t = 0;
    plan.scenes.forEach((sc, i) => {
      const dur = M.frame(p, U.clamp(U.wordCount(sc.line) / 2.7, 1.2, 8));
      const clip = M.newLayer(p, 'placeholder', { ph: { slot: 's' + (i + 1), kind: 'video', label: 'Scene ' + (i + 1), hint: sc.visual.slice(0, 70) }, dur });
      clip.name = 'Scene ' + (i + 1);
      if (sc.effectId !== 'none' && Cat.EFFECTS[sc.effectId]) clip.fx.push(M.newFx(sc.effectId));
      const last = i === plan.scenes.length - 1;
      if (opt.transitions && !last && sc.transitionId !== 'none') clip.tnext = { id: sc.transitionId, dur: 0.3 };
      p.main.push(clip);
      M.layoutMain(p);
      t = clip.start;
      const tx = M.newLayer(p, 'text', { start: t, dur, name: 'Line ' + (i + 1), text: {
        str: sc.line, font: isDeva ? 'mukta' : 'poppins', weight: 700, size: Math.round(short * 0.062), color: '#FFFFFF',
        stroke: { w: Math.round(short * 0.006), color: '#000000' }, maxW: 0.84, hl: '#FBBF24', hlWords: sc.highlightWords,
        anim: { in: { id: sc.textAnimationId, dur: 0.35 }, out: null, loop: null } } });
      tx.tr.y = H * (W < H ? 0.70 : 0.78);
      p.layers.push(tx);
      if (opt.sfx && sc.sfxId !== 'none' && SFX.meta(sc.sfxId)) {
        const m = SFX.meta(sc.sfxId);
        const a = M.newLayer(p, 'audio', { media: sc.sfxId, srcDur: m.dur, start: t, name: Cat.SFX[sc.sfxId].name });
        a.vol = 0.8; p.layers.push(a);
      }
      p.markers.push({ id: U.uid('mk'), t, color: '#FBBF24', label: 'Scene ' + (i + 1), note: sc.bRoll });
    });
    if (plan.hook && plan.hook.onScreenText) {
      const hk = M.newLayer(p, 'text', { start: 0, dur: Math.min(2.5, M.duration(p)), name: 'Hook', text: {
        str: plan.hook.onScreenText, font: U.hasDevanagari(plan.hook.onScreenText) ? 'mukta' : 'poppins', weight: 700, size: Math.round(short * 0.08), color: '#FFFFFF',
        box: { on: true, color: '#2563EB', op: 1, pad: Math.round(short * 0.02), r: Math.round(short * 0.015) }, stroke: { w: 0, color: '#000' }, maxW: 0.8,
        anim: { in: { id: 'ta_pop', dur: 0.3 }, out: { id: 'ta_fade_words', dur: 0.25 }, loop: null } } });
      hk.tr.y = H * 0.24;
      p.layers.push(hk);
      if (p.main[0] && plan.hook.effectId !== 'none' && !p.main[0].fx.some(f => f.id === plan.hook.effectId)) p.main[0].fx.unshift(M.newFx(plan.hook.effectId));
      if (opt.sfx && plan.hook.sfxId !== 'none' && SFX.meta(plan.hook.sfxId)) {
        const m = SFX.meta(plan.hook.sfxId);
        const a = M.newLayer(p, 'audio', { media: plan.hook.sfxId, srcDur: m.dur, start: 0, name: 'Hook SFX' }); a.vol = 0.8; p.layers.push(a);
      }
    }
    // caption style lives on the text layers; keep audio layers at the end
    p.layers.sort((a, b) => (a.type === 'audio') - (b.type === 'audio'));
    M.layoutMain(p);
    return p;
  }

  /* ---------- Auto-Captions ---------- */
  function capSchema() { return { type: 'OBJECT', properties: { segments: { type: 'ARRAY', items: { type: 'OBJECT', properties: { start: { type: 'NUMBER' }, end: { type: 'NUMBER' }, text: { type: 'STRING' } }, required: ['start', 'end', 'text'] } } }, required: ['segments'] }; }
  function langRule(lang) {
    switch (lang) {
      case 'hinglish': return 'Write Hindi/Hinglish speech in Roman script exactly as Indians type it (e.g. "kya", "nahi", "bhai", "hai"). English words stay English.';
      case 'hindi': return 'Write in Hindi using Devanagari script. Common English words may stay in English.';
      case 'english': return 'Write in English.';
      default: return 'Detect the language. Hindi or Hinglish speech → Roman-script Hinglish as commonly typed (e.g. "kya", "nahi"). English → English.';
    }
  }
  async function mixMono16k(p, layers, signal) {
    const sr = 16000, D = M.duration(p);
    const ctx = new OfflineAudioContext(1, Math.max(1, Math.ceil(D * sr)), sr);
    let any = false;
    for (const l of layers) {
      if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
      const buf = await Media.audioBuffer(l.media, sr).catch(() => null);
      if (!buf) continue;
      const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = l.curve ? 1 : (l.speed || 1);
      const g = ctx.createGain(); g.gain.value = l.vol === undefined ? 1 : Math.min(1.5, l.vol);
      s.connect(g); g.connect(ctx.destination);
      s.start(l.start, l.srcIn, l.srcDur); s.stop(l.start + l.dur); any = true;
    }
    if (!any) return null;
    return await ctx.startRendering();
  }
  async function captions(p, o, onProgress, signal) {
    let layers;
    if (o.source === 'selected') layers = [o.layer].filter(Boolean);
    else if (o.source === 'voiceover') layers = p.layers.filter(l => l.type === 'audio' && /voice/i.test(l.name));
    else layers = Exporter.audioLayers(p);
    layers = layers.filter(l => l && l.media && (l.type === 'audio' || l.type === 'video'));
    if (!layers.length) throw new AIError(o.source === 'voiceover' ? 'No voiceover found. Record a voiceover first.' : 'No speech found in this project.', 'noaudio');
    const D = M.duration(p);
    if (D > CONFIG.LIMITS.maxCaptionAudio) throw new AIError('Captions can be generated for up to 10 minutes at a time.', 'long');
    onProgress && onProgress(0.05, 'Preparing audio…');
    const buf = await mixMono16k(p, layers, signal);
    if (!buf) throw new AIError('Couldn\'t decode the audio.', 'decode');
    const data = buf.getChannelData(0), sr = buf.sampleRate;
    const CH = 120, n = Math.ceil(buf.duration / CH);
    const segs = [];
    for (let i = 0; i < n; i++) {
      if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
      const a = Math.floor(i * CH * sr), b = Math.min(data.length, Math.floor((i + 1) * CH * sr));
      const chunk = data.subarray(a, b);
      let rms = 0; for (let k = 0; k < chunk.length; k += 16) rms += chunk[k] * chunk[k]; rms = Math.sqrt(rms / Math.max(1, chunk.length / 16));
      if (rms < 0.004) continue;
      onProgress && onProgress(0.1 + 0.85 * (i / n), `Listening… (${i + 1}/${n})`);
      const wavB = Codec.wav([chunk], sr);
      const b64 = await U.blobToB64(wavB);
      const r = await call({
        system: 'You transcribe speech for short-video captions. Return precise timestamps in seconds from the start of this audio clip (0.1 s precision). ' + langRule(o.lang) + ` Keep each segment at most ${Math.max(1, o.maxWords || 4)} words. No punctuation except ? and !. Skip music-only parts.`,
        parts: [{ inlineData: { mimeType: 'audio/wav', data: b64 } }, { text: 'Transcribe this audio into caption segments.' }],
        schema: capSchema(), signal, mdl: CONFIG.GEMINI.MODEL_AUDIO === CONFIG.GEMINI.MODEL_TEXT ? model() : CONFIG.GEMINI.MODEL_AUDIO,
      });
      const off = i * CH;
      for (const s of (r.segments || [])) {
        const st = +s.start, en = +s.end, tx = String(s.text || '').trim();
        if (!tx || !isFinite(st) || !isFinite(en)) continue;
        segs.push({ s: off + Math.max(0, st), e: off + Math.max(st + 0.2, en), text: tx });
      }
    }
    count('captions');
    segs.sort((x, y) => x.s - y.s);
    // split long segments to max words
    const out = [];
    const mw = Math.max(1, o.maxWords || 4);
    for (const sg of segs) {
      const words = sg.text.split(/\s+/).filter(Boolean);
      if (words.length <= mw) { out.push(sg); continue; }
      const chunks = []; for (let i = 0; i < words.length; i += mw) chunks.push(words.slice(i, i + mw));
      const total = words.join('').length || 1; let cur = sg.s;
      for (const c of chunks) { const d = (sg.e - sg.s) * (c.join('').length / total); out.push({ s: cur, e: cur + d, text: c.join(' ') }); cur += d; }
    }
    for (let i = 0; i < out.length - 1; i++) if (out[i].e > out[i + 1].s) out[i].e = out[i + 1].s;
    onProgress && onProgress(1, 'Done');
    return out.filter(s => s.e - s.s >= 0.15);
  }
  /** turn caption segments into caption layers (blueprint F28) */
  function captionLayers(p, segs, o) {
    const style = Cat.CAPTION_STYLES[o.style] || Cat.CAPTION_STYLES.cap_bold_pop;
    const short = Math.min(p.width, p.height);
    const y = { bottom: p.height * (p.width < p.height ? 0.70 : 0.80), middle: p.height * 0.5, top: p.height * 0.22 }[o.pos || 'bottom'];
    const group = U.uid('cg');
    return segs.map(sg => {
      const dur = Math.max(0.2, sg.e - sg.s);
      const words = sg.text.split(/\s+/).filter(Boolean);
      const total = words.join('').length || 1;
      let c = 0;
      const wt = words.map(w => { const s = c; c += dur * (w.length / total); return { w, s, e: c }; });
      const st = U.clone(style.text);
      if (st.stroke) st.stroke.w = Math.round(st.stroke.w * short / 1080);
      if (st.box && st.box.pad) { st.box.pad = Math.round(st.box.pad * short / 1080); st.box.r = Math.round((st.box.r || 12) * short / 1080); }
      const l = M.newLayer(p, 'caption', { start: M.frame(p, sg.s), dur: M.frame(p, dur) || dur, group, style: o.style, words: wt, text: Object.assign(st, {
        str: sg.text, font: U.hasDevanagari(sg.text) ? (st.font === 'anton' ? 'mukta' : st.font === 'poppins' ? 'poppins' : 'mukta') : st.font,
        size: Math.round(short * (o.style === 'cap_minimal' ? 0.05 : 0.066)), maxW: 0.84, anim: U.clone(style.anim) }) });
      if (style.shadow) l.shadow = { on: true, color: '#000000', op: 0.7, blur: 10, dist: 4, angle: 90 };
      l.tr.y = y; l.cap.auto = true;
      l.text.anim = Object.assign({ in: null, out: null, loop: null }, style.anim);
      return l;
    });
  }

  return { getKey, setKey, removeKey, hasOwnKey, usage, check, call, testKey, ideaPlan, regenScene, buildProject, captions, captionLayers, AIError, IN_ANIMS };
})();

/* ---- 41_beats.js ---- */
/* =====================================================================
   BEATS — offline beat detection (spectral-flux onsets + tempo grid)
   ===================================================================== */
const Beats = (() => {
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let j = 0; j < len / 2; j++) {
          const a = i + j, b = a + len / 2;
          const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
        }
      }
    }
  }
  /** returns beat times in SOURCE seconds of the audio media */
  async function detect(hash, sensitivity = 'med', onProgress) {
    const buf = await Media.audioBuffer(hash, 11025);
    if (!buf) throw new Error('Couldn\'t decode the audio.');
    const sr = buf.sampleRate;
    const limit = Math.min(buf.length, Math.floor(600 * sr));
    const mono = new Float32Array(limit);
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < limit; i++) mono[i] += d[i] / buf.numberOfChannels; }
    const N = 1024, hop = 256;
    const frames = Math.max(0, Math.floor((limit - N) / hop));
    const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
    const re = new Float32Array(N), im = new Float32Array(N);
    let prev = new Float32Array(N / 2), cur = new Float32Array(N / 2);
    const env = new Float32Array(frames);
    const maxBin = Math.floor(N / 2 * (4000 / (sr / 2)));
    for (let f = 0; f < frames; f++) {
      const o = f * hop;
      for (let i = 0; i < N; i++) { re[i] = mono[o + i] * win[i]; im[i] = 0; }
      fft(re, im);
      let flux = 0;
      for (let k = 1; k < maxBin; k++) {
        const m = Math.log1p(Math.sqrt(re[k] * re[k] + im[k] * im[k]) * 10);
        cur[k] = m;
        const d = m - prev[k];
        if (d > 0) flux += d * (k < maxBin / 4 ? 1.5 : 1);
      }
      env[f] = flux;
      const tmp = prev; prev = cur; cur = tmp;
      if (onProgress && f % 2000 === 0) { onProgress(f / frames * 0.7); await new Promise(r => setTimeout(r, 0)); }
    }
    // normalise + smooth
    let mx = 0; for (const v of env) mx = Math.max(mx, v);
    if (mx > 0) for (let i = 0; i < env.length; i++) env[i] /= mx;
    const fps = sr / hop;
    // onset peaks with adaptive threshold
    const k = { low: 1.6, med: 1.3, high: 1.05 }[sensitivity] || 1.3;
    const W = Math.round(fps * 0.25);
    const peaks = [];
    for (let i = 1; i < env.length - 1; i++) {
      let s = 0, c = 0;
      for (let j = Math.max(0, i - W); j < Math.min(env.length, i + W); j++) { s += env[j]; c++; }
      const thr = (s / c) * k + 0.04;
      if (env[i] > thr && env[i] >= env[i - 1] && env[i] >= env[i + 1]) {
        if (peaks.length && i - peaks[peaks.length - 1] < fps * 0.18) { if (env[i] > env[peaks[peaks.length - 1]]) peaks[peaks.length - 1] = i; }
        else peaks.push(i);
      }
    }
    if (onProgress) onProgress(0.8);
    // tempo via autocorrelation (60-180 BPM)
    const minLag = Math.round(fps * 60 / 180), maxLag = Math.round(fps * 60 / 60);
    let bestLag = 0, best = -1;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let s = 0; for (let i = 0; i + lag < env.length; i++) s += env[i] * env[i + lag];
      const bpm = 60 * fps / lag;
      s *= Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 1.4, 2)); // prefer ~120 BPM
      if (s > best) { best = s; bestLag = lag; }
    }
    let beats;
    if (bestLag > 0 && peaks.length > 4) {
      // best phase
      let bp = 0, bs = -1;
      for (let ph = 0; ph < bestLag; ph++) { let s = 0; for (let i = ph; i < env.length; i += bestLag) s += env[i]; if (s > bs) { bs = s; bp = ph; } }
      beats = [];
      for (let i = bp; i < env.length; i += bestLag) {
        // snap to nearest onset peak within a quarter beat
        let snapped = i, d = bestLag / 4;
        for (const pk of peaks) { const dd = Math.abs(pk - i); if (dd < d) { d = dd; snapped = pk; } }
        beats.push(snapped);
      }
      if (sensitivity === 'low') beats = beats.filter((_, i) => i % 2 === 0);
      if (sensitivity === 'high') { const set = new Set(beats); peaks.forEach(pk => { if (env[pk] > 0.5 && ![...set].some(b => Math.abs(b - pk) < bestLag / 3)) set.add(pk); }); beats = Array.from(set).sort((a, b) => a - b); }
    } else beats = peaks;
    if (onProgress) onProgress(1);
    const lat = (N / 2) / sr;
    return beats.map(i => +(i / fps + lat * 0.5).toFixed(3)).filter(t => t >= 0 && t < buf.duration);
  }
  return { detect };
})();

/* ---- 42_tools.js ---- */
/* =====================================================================
   TOOLS (offline AI) — loads the embedded TF.js engine and models on
   first use. Background remover (U²-Netp) and photo upscaler (ESRGAN).
   ===================================================================== */
const Tools = (() => {
  let tfP = null, u2P = null;
  const upP = {};
  const asset = (id) => { const el = document.getElementById('asset-' + id); return el ? el.textContent.trim() : null; };

  function loadTF() {
    if (tfP) return tfP;
    tfP = (async () => {
      if (!window.tf) {
        const code = asset('tfjs');
        if (!code) throw new Error('AI engine not found in this file.');
        const s = document.createElement('script');
        s.textContent = code;
        document.head.appendChild(s);
        await U.nextFrame();
      }
      const tf = window.tf;
      if (!tf) throw new Error('AI engine didn\'t load.');
      try { tf.env().set('WEBGL_DELETE_TEXTURE_THRESHOLD', 0); } catch (e) { }
      let ok = false;
      for (const b of ['webgl', 'cpu']) {
        try { if (await tf.setBackend(b)) { await tf.ready(); ok = true; break; } } catch (e) { console.warn('tf backend', b, e); }
      }
      if (!ok) throw new Error('AI engine didn\'t start.');
      return tf;
    })();
    tfP.catch(() => { tfP = null; });
    return tfP;
  }
  const backend = () => (window.tf && window.tf.getBackend && window.tf.getBackend()) || '';

  function loadU2() {
    if (u2P) return u2P;
    u2P = (async () => {
      const tf = await loadTF();
      const g = JSON.parse(asset('u2net-graph') || 'null');
      const b = asset('u2net-weights');
      if (!g || !b) throw new Error('Background model not found in the file.');
      return Nets.prepareU2Net(tf, g, U.b64ToBytes(b));
    })();
    u2P.catch(() => { u2P = null; });
    return u2P;
  }
  function loadUpscaler(scale) {
    const k = 'x' + scale;
    if (upP[k]) return upP[k];
    upP[k] = (async () => {
      const tf = await loadTF();
      const mj = JSON.parse(asset('esrgan-' + k + '-model') || 'null');
      const w = asset('esrgan-' + k + '-weights');
      if (!mj || !w) throw new Error('Upscale model not found in the file.');
      const bytes = U.b64ToBytes(w);
      return tf.loadLayersModel(tf.io.fromMemory({ modelTopology: mj.modelTopology, weightSpecs: mj.weightsManifest[0].weights, weightData: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) }));
    })();
    upP[k].catch(() => { delete upP[k]; });
    return upP[k];
  }

  /** draw a bitmap/image into a canvas no larger than maxSide */
  function fitCanvas(src, maxSide) {
    const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
    const s = Math.min(1, maxSide / Math.max(sw, sh));
    const c = U.canvas(Math.round(sw * s), Math.round(sh * s));
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  function hasAlpha(c) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < d.length; i += 16) if (d[i] < 250) return true;
    return false;
  }

  /** returns a canvas (white, alpha = mask) at the size of `img` */
  async function removeBg(img, onStage) {
    onStage && onStage('engine');
    const tf = await loadTF();
    onStage && onStage('model');
    const model = await loadU2();
    onStage && onStage('run');
    await U.nextFrame();
    const inp = Nets.u2Input(tf, img);
    let m;
    try { m = Nets.runU2Net(tf, model, inp); } finally { inp.dispose(); }
    const data = await m.data();
    m.dispose();
    // 320x320 mask → soft alpha canvas
    const small = U.canvas(320, 320), sx = small.getContext('2d');
    const id = sx.createImageData(320, 320);
    for (let i = 0; i < 320 * 320; i++) {
      let a = data[i];
      a = U.clamp((a - 0.08) / 0.84, 0, 1); a = a * a * (3 - 2 * a);  // smoothstep: crisper edges
      id.data[i * 4] = 255; id.data[i * 4 + 1] = 255; id.data[i * 4 + 2] = 255; id.data[i * 4 + 3] = Math.round(a * 255);
    }
    sx.putImageData(id, 0, 0);
    const W = img.width, H = img.height;
    const mask = U.canvas(W, H), mx = mask.getContext('2d');
    mx.imageSmoothingEnabled = true; mx.imageSmoothingQuality = 'high';
    mx.drawImage(small, 0, 0, W, H);
    onStage && onStage('done');
    return mask;
  }

  /** flood-fill region of similar colour (for Magic Eraser). Returns a canvas of the region (alpha) at work size. */
  function magicRegion(img, px, py, tol) {
    const maxS = 900;
    const s = Math.min(1, maxS / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * s)), h = Math.max(1, Math.round(img.height * s));
    const c = U.canvas(w, h), x = c.getContext('2d');
    x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    const sx = U.clamp(Math.round(px * s), 0, w - 1), sy = U.clamp(Math.round(py * s), 0, h - 1);
    const i0 = (sy * w + sx) * 4;
    const r0 = d[i0], g0 = d[i0 + 1], b0 = d[i0 + 2];
    const T = tol * tol * 3;
    const seen = new Uint8Array(w * h);
    const out = x.createImageData(w, h);
    const stack = [sy * w + sx];
    seen[sy * w + sx] = 1;
    let count = 0;
    while (stack.length) {
      const p = stack.pop();
      const i = p * 4;
      const dr = d[i] - r0, dg = d[i + 1] - g0, db = d[i + 2] - b0;
      if (dr * dr + dg * dg + db * db > T) continue;
      out.data[i + 3] = 255; count++;
      const px2 = p % w, py2 = (p / w) | 0;
      if (px2 > 0 && !seen[p - 1]) { seen[p - 1] = 1; stack.push(p - 1); }
      if (px2 < w - 1 && !seen[p + 1]) { seen[p + 1] = 1; stack.push(p + 1); }
      if (py2 > 0 && !seen[p - w]) { seen[p - w] = 1; stack.push(p - w); }
      if (py2 < h - 1 && !seen[p + w]) { seen[p + w] = 1; stack.push(p + w); }
    }
    x.clearRect(0, 0, w, h);
    x.putImageData(out, 0, 0);
    return { canvas: c, count, frac: count / (w * h) };
  }

  /** upscale a canvas 2x/4x; keeps transparency */
  async function upscale(src, scale, onProgress, signal) {
    const tf = await loadTF();
    const model = await loadUpscaler(scale);
    const alpha = hasAlpha(src);
    const out = await Nets.upscaleTiled(tf, model, scale, src, { tile: backend() === 'webgl' ? 128 : 96, overlap: 12, onProgress, signal });
    if (alpha) {
      const x = out.getContext('2d');
      x.globalCompositeOperation = 'destination-in';
      x.imageSmoothingQuality = 'high';
      x.drawImage(src, 0, 0, out.width, out.height);
      x.globalCompositeOperation = 'source-over';
    }
    return out;
  }

  /** save a canvas as image into Media (so it can be used in projects) */
  async function toMedia(canvas, name, type = 'image/png') {
    const blob = await U.canvasToBlob(canvas, type, 0.95);
    if (!blob) throw new Error('Couldn\'t save the image.');
    const file = new File([blob], name, { type });
    return Media.importFile(file, { kind: 'image' });
  }

  return { loadTF, backend, loadU2, loadUpscaler, fitCanvas, hasAlpha, removeBg, magicRegion, upscale, toMedia };
})();

/* ---- 45_nets.js ---- */
/* =====================================================================
   NETS — tiny neural-net runners on top of TF.js
   - U2Net: background removal (any subject). Graph exported from
     U²-Netp (Apache-2.0) as JSON + float16 weights, executed op by op.
   - ESRGAN-slim (UpscalerJS, MIT): x2 / x4 photo upscaling.
   Pure functions: they receive `tf` so they also run in Node tests.
   ===================================================================== */
const Nets = (() => {
  /** float16 -> float32 */
  function f16ToF32(u16) {
    const out = new Float32Array(u16.length);
    for (let i = 0; i < u16.length; i++) {
      const h = u16[i];
      const s = (h & 0x8000) >> 15, e = (h & 0x7c00) >> 10, f = h & 0x03ff;
      let v;
      if (e === 0) v = (f / 1024) * Math.pow(2, -14);
      else if (e === 31) v = f ? NaN : Infinity;
      else v = (1 + f / 1024) * Math.pow(2, e - 15);
      out[i] = s ? -v : v;
    }
    return out;
  }

  /** Prepare constant tensors (filters pre-transposed to TF layout). */
  function prepareU2Net(tf, graph, bytes) {
    const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const consts = {};
    const convW = new Set(), convB = new Set();
    for (const n of graph.nodes) if (n.op === 'Conv') { convW.add(n.in[1]); if (n.in[2]) convB.add(n.in[2]); }
    for (const [name, t] of Object.entries(graph.tensors)) {
      if (t.length === 0) { consts[name] = { raw: [] }; continue; }
      if (t.dtype === 'i32') {
        consts[name] = { raw: Array.from(new Int32Array(buf, t.offset, t.length / 4)) };
        continue;
      }
      const data = f16ToF32(new Uint16Array(buf, t.offset, t.length / 2));
      if (convW.has(name)) {
        const [o, i, kh, kw] = t.shape;
        consts[name] = { t: tf.tidy(() => tf.tensor4d(data, [o, i, kh, kw]).transpose([2, 3, 1, 0])) };
      } else if (convB.has(name)) {
        consts[name] = { t: tf.tensor1d(data) };
      } else {
        consts[name] = { t: tf.tensor(data, t.shape) };
      }
    }
    // last use of every value, so intermediates can be freed early
    const lastUse = {};
    graph.nodes.forEach((n, idx) => n.in.forEach(i => { lastUse[i] = idx; }));
    return { graph, consts, lastUse };
  }

  /** Run the graph. input: tf.Tensor4D NHWC [1,320,320,3] (normalised). Returns Tensor [320,320] in 0..1 */
  function runU2Net(tf, model, input) {
    const { graph, consts, lastUse } = model;
    const vals = { [graph.input]: input };
    const get = (name) => (vals[name] !== undefined ? vals[name] : (consts[name] && consts[name].t));
    graph.nodes.forEach((n, idx) => {
      const a = n.attrs;
      let y;
      switch (n.op) {
        case 'Conv': {
          let x = get(n.in[0]);
          const pad = (a.pads && a.pads[0]) || 0;
          const dil = (a.dilations && a.dilations[0]) || 1;
          const xp = pad ? tf.pad(x, [[0, 0], [pad, pad], [pad, pad], [0, 0]]) : x;
          y = tf.conv2d(xp, get(n.in[1]), 1, 'valid', 'NHWC', dil);
          if (pad) xp.dispose();
          if (n.in[2]) { const yb = tf.add(y, get(n.in[2])); y.dispose(); y = yb; }
          break;
        }
        case 'Relu': y = tf.relu(get(n.in[0])); break;
        case 'Sigmoid': y = tf.sigmoid(get(n.in[0])); break;
        case 'Add': y = tf.add(get(n.in[0]), get(n.in[1])); break;
        case 'Concat': y = tf.concat(n.in.map(get), 3); break;
        case 'MaxPool': y = tf.maxPool(get(n.in[0]), 2, 2, 'same'); break;
        case 'Resize': {
          const sizes = consts[n.in[3]].raw; // [n,c,h,w]
          y = tf.image.resizeBilinear(get(n.in[0]), [sizes[2], sizes[3]], false, true);
          break;
        }
        default: throw new Error('Unsupported op ' + n.op);
      }
      vals[n.out[0]] = y;
      // free inputs that are not needed anymore (never free constants or the graph input)
      n.in.forEach(i => {
        if (lastUse[i] === idx && vals[i] && i !== graph.input && !consts[i]) { vals[i].dispose(); delete vals[i]; }
      });
    });
    const out = vals[graph.output];
    // dispose any leftover intermediates (side outputs)
    Object.keys(vals).forEach(k => { if (k !== graph.output && k !== graph.input) { vals[k].dispose(); } });
    const r = tf.tidy(() => {
      const m = out.squeeze();
      const mn = m.min(), mx = m.max();
      return m.sub(mn).div(mx.sub(mn).add(1e-8));
    });
    out.dispose();
    return r;
  }

  /** RGB(A) pixels -> normalised NHWC tensor for U²-Net */
  function u2Input(tf, pixelsSource) {
    return tf.tidy(() => {
      let img = tf.browser ? tf.browser.fromPixels(pixelsSource, 3) : pixelsSource;
      img = tf.image.resizeBilinear(img.toFloat(), [320, 320], false, true);
      const mx = img.max().maximum(1e-6);
      const x = img.div(mx);
      const mean = tf.tensor1d([0.485, 0.456, 0.406]);
      const std = tf.tensor1d([0.229, 0.224, 0.225]);
      return x.sub(mean).div(std).expandDims(0);
    });
  }

  /**
   * Upscale with an ESRGAN-slim layers model (input/output range 0..255),
   * processed in tiles with overlap so memory stays small on phones.
   */
  async function upscaleTiled(tf, model, scale, srcCanvas, opts = {}) {
    const tile = opts.tile || 128, overlap = opts.overlap || 16;
    const W = srcCanvas.width, H = srcCanvas.height;
    const out = document.createElement('canvas');
    out.width = W * scale; out.height = H * scale;
    const octx = out.getContext('2d');
    const full = tf.browser.fromPixels(srcCanvas, 3);
    const step = tile - overlap * 2;
    const cols = Math.max(1, Math.ceil(W / step)), rows = Math.max(1, Math.ceil(H / step));
    const total = cols * rows;
    let done = 0;
    try {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (opts.signal && opts.signal.aborted) throw new DOMException('Aborted', 'AbortError');
          const x0 = c * step, y0 = r * step;
          const sx = Math.max(0, x0 - overlap), sy = Math.max(0, y0 - overlap);
          const ex = Math.min(W, x0 + step + overlap), ey = Math.min(H, y0 + step + overlap);
          const pred = tf.tidy(() => {
            const patch = full.slice([sy, sx, 0], [ey - sy, ex - sx, 3]).toFloat().expandDims(0);
            return model.predict(patch).squeeze().clipByValue(0, 255);
          });
          // crop away the overlap margins (in output space)
          const cx0 = (x0 - sx) * scale, cy0 = (y0 - sy) * scale;
          const cw = Math.min(step, W - x0) * scale, ch = Math.min(step, H - y0) * scale;
          const cropped = tf.tidy(() => pred.slice([cy0, cx0, 0], [ch, cw, 3]).div(255));
          pred.dispose();
          const tmp = document.createElement('canvas');
          tmp.width = cw; tmp.height = ch;
          await tf.browser.toPixels(cropped, tmp);
          cropped.dispose();
          octx.drawImage(tmp, x0 * scale, y0 * scale);
          done++;
          if (opts.onProgress) opts.onProgress(done / total);
          await new Promise(res => setTimeout(res, 0));
        }
      }
    } finally {
      full.dispose();
    }
    return out;
  }

  return { f16ToF32, prepareU2Net, runU2Net, u2Input, upscaleTiled };
})();


/* ---- 50_templates.js ---- */
/* =====================================================================
   TEMPLATES — 20 built-in templates (built in code, so they cost almost
   no app size), user templates ("Mine"), demo art for previews, slot fill.
   ===================================================================== */
const Templates = (() => {
  const VERSION = 4; // bump when built-in templates change (thumb cache)
  const CATS = [
    { id: 'all', name: 'All' }, { id: 'trending', name: 'Trending' }, { id: 'intro', name: 'Intro' }, { id: 'beat', name: 'Beat' },
    { id: 'text', name: 'Text' }, { id: 'vlog', name: 'Vlog' }, { id: 'hindi', name: 'Hindi' }, { id: 'promo', name: 'Promo' },
    { id: 'story', name: 'Story' }, { id: 'mine', name: 'Mine' },
  ];

  /* ---------- builder helpers ---------- */
  function B(p) {
    const W = p.width, H = p.height, S = Math.min(W, H);
    let n = 0;
    const applyFx = (l, list) => (list || []).forEach(([id, prm]) => { const f = M.newFx(id); Object.assign(f.p, prm || {}); l.fx.push(f); });
    return {
      W, H, S,
      slot(label, hint, dur, o = {}) {
        const l = M.newLayer(p, 'placeholder', { ph: { slot: 's' + (++n), kind: o.kind || 'video', label, hint }, dur, name: label });
        if (o.tr) Object.assign(l.tr, o.tr);
        if (o.filter) l.color.filter = o.filter;
        if (o.t) l.tnext = { id: o.t[0], dur: o.t[1] || 0.3, dir: o.t[2] };
        applyFx(l, o.fx);
        p.main.push(l); M.layoutMain(p);
        return l;
      },
      over(label, hint, start, dur, o = {}) {
        const l = M.newLayer(p, 'placeholder', { ph: { slot: 's' + (++n), kind: o.kind || 'video', label, hint }, dur, start, name: label });
        if (o.tr) Object.assign(l.tr, o.tr);
        if (o.fit) l.fit = o.fit;
        if (o.tin) l.tin = { id: o.tin, dur: 0.35 };
        if (o.border) l.border = { w: o.border, color: o.borderColor || '#FFFFFF' };
        applyFx(l, o.fx);
        p.layers.push(l);
        return l;
      },
      bg(color, dur, o = {}) {
        const l = M.newLayer(p, 'solid', { color, dur, name: 'Background' });
        if (o.t) l.tnext = { id: o.t[0], dur: o.t[1] || 0.3 };
        applyFx(l, o.fx);
        p.main.push(l); M.layoutMain(p);
        return l;
      },
      txt(str, start, dur, o = {}) {
        const l = M.newLayer(p, 'text', { start, dur, text: {
          str, font: o.font || (U.hasDevanagari(str) ? 'mukta' : 'poppins'), weight: o.weight || 700,
          size: Math.round(S * (o.size || 0.08)), color: o.color || '#FFFFFF',
          stroke: { w: o.stroke ? Math.round(S * o.stroke) : 0, color: o.strokeColor || '#000000' },
          box: o.box ? { on: true, color: o.box, op: o.boxOp === undefined ? 1 : o.boxOp, pad: Math.round(S * 0.024), r: Math.round(S * 0.018) } : { on: false, color: '#2563EB', op: 1, pad: 16, r: 12 },
          align: o.align || 'center', ls: o.ls || 0, lh: o.lh || 1.15, maxW: o.maxW || 0.86,
          anim: { in: o.in ? { id: o.in, dur: o.inDur || 0.35 } : null, out: o.out ? { id: o.out, dur: o.outDur || 0.3 } : null, loop: o.loop ? { id: o.loop } : null },
          hl: o.hl || '#2563EB', hlWords: o.hlWords || [], karaoke: false,
        } });
        l.name = o.name || str.replace(/\s+/g, ' ').slice(0, 20);
        l.tr.x = W * (o.x === undefined ? 0.5 : o.x); l.tr.y = H * (o.y === undefined ? 0.5 : o.y);
        if (o.rot) l.tr.rot = o.rot;
        if (o.shadow) l.shadow = { on: true, color: '#000000', op: 0.6, blur: 12, dist: 6, angle: 90 };
        applyFx(l, o.fx);
        p.layers.push(l);
        return l;
      },
      shape(kind, start, dur, o = {}) {
        const l = M.newLayer(p, 'shape', { start, dur, shape: { kind, w: Math.round(o.w || S * 0.4), h: Math.round(o.h || S * 0.4), fill: o.fill || '#2563EB', stroke: { w: o.sw || 0, color: o.sc || '#FFFFFF' }, r: o.r || Math.round(S * 0.03) } });
        l.name = o.name || 'Shape';
        l.tr.x = W * (o.x === undefined ? 0.5 : o.x); l.tr.y = H * (o.y === undefined ? 0.5 : o.y);
        if (o.op !== undefined) l.tr.op = o.op;
        applyFx(l, o.fx);
        p.layers.push(l);
        return l;
      },
      sfx(id, t, vol = 0.8) {
        const l = M.newLayer(p, 'audio', { media: id, srcDur: SFX.durOf(id), start: Math.max(0, t), name: Cat.SFX[id].name });
        l.vol = vol;
        p.layers.push(l);
        return l;
      },
    };
  }

  /* ---------- the 20 built-in templates ---------- */
  const DEFS = [
    { id: 't_zoom_intro', name: 'Zoom Punch Intro', cat: 'intro', ratio: '9:16', desc: '3 fast clips with zoom punch and flash, plus a big title.',
      build(p, b) {
        b.slot('Clip 1', 'Your most exciting shot', 1.2, { fx: [['fx_zoom_punch', { amount: 118 }]], t: ['tr_flash', 0.25] });
        b.slot('Clip 2', 'Action or reaction shot', 1.2, { fx: [['fx_zoom_punch', { amount: 118 }]], t: ['tr_flash', 0.25] });
        b.slot('Clip 3', 'Final shot — the title sits over this', 2.6, { fx: [['fx_zoom_punch', { amount: 112 }], ['fx_vignette', { amount: 45 }]] });
        const D = M.duration(p);
        b.txt('YOUR TITLE', D - 2.4, 2.4, { font: 'anton', weight: 400, size: 0.15, y: 0.5, in: 'ta_pop', stroke: 0.008, fx: [['fx_shake', { intensity: 6, frequency: 10, rotation: 1 }]] });
        b.sfx('sfx_whoosh_1', 0.95); b.sfx('sfx_whoosh_1', 2.05); b.sfx('sfx_boom_1', D - 2.4, 0.9);
      } },
    { id: 't_beat_cuts', name: 'Beat Cuts x6', cat: 'beat', ratio: '9:16', desc: '6 quick cuts with shake + RGB split and a whoosh on every cut.',
      build(p, b) {
        for (let i = 0; i < 6; i++) b.slot('Clip ' + (i + 1), i === 0 ? 'Opening shot' : 'Quick cut', 0.6, { fx: [['fx_shake', { intensity: 10, frequency: 14 }], ['fx_rgb_split', { offset: 5, jitter: true }]], t: i < 5 ? ['tr_glitch', 0.15] : null });
        let t = 0; p.main.forEach((c, i) => { if (i) b.sfx('sfx_whoosh_2', t - 0.08, 0.6); t = c.start + c.dur; });
        b.sfx('sfx_boom_2', 0, 0.7);
      } },
    { id: 't_glitch_title', name: 'Glitch Title', cat: 'text', ratio: '9:16', desc: 'A glitchy title over one background clip.',
      build(p, b) {
        b.slot('Background', 'Any moody clip', 4, { fx: [['fx_vhs', { scanlines: 30, noise: 20, bleed: 30, wobble: 20 }]], filter: 'flt_moody' });
        b.txt('GLITCH', 0.2, 3.6, { font: 'anton', weight: 400, size: 0.19, in: 'ta_randomizer', inDur: 0.6, fx: [['fx_glitch', { block: 22, intensity: 55, speed: 12 }], ['fx_rgb_split', { offset: 8, jitter: true }]] });
        b.txt('your subtitle here', 0.6, 3.2, { size: 0.045, weight: 500, y: 0.6, in: 'ta_typewriter', inDur: 0.8, color: '#B7C4D9' });
        b.sfx('sfx_riser_1', 0, 0.5); b.sfx('sfx_click_2', 0.6, 0.8);
      } },
    { id: 't_before_after', name: 'Before / After', cat: 'trending', ratio: '9:16', desc: 'Transformation reel: before and after.',
      build(p, b) {
        b.slot('Before', 'Before clip/photo', 2.5, { t: ['tr_slide', 0.35] });
        b.slot('After', 'After clip/photo', 3, { fx: [['fx_glow', { radius: 18, intensity: 50, threshold: 65 }]] });
        b.txt('BEFORE', 0.1, 2.3, { size: 0.07, y: 0.16, box: '#05070C', boxOp: 0.8, in: 'ta_slide_up' });
        b.txt('AFTER', 2.3, 3.1, { size: 0.07, y: 0.16, box: '#2563EB', in: 'ta_pop' });
        b.sfx('sfx_whoosh_1', 2.0); b.sfx('sfx_ding_1', 2.35, 0.7);
      } },
    { id: 't_vlog_open', name: 'Vlog Opener', cat: 'vlog', ratio: '9:16', desc: 'Day-in-my-life style soft opener.',
      build(p, b) {
        for (let i = 0; i < 4; i++) b.slot('Clip ' + (i + 1), ['Morning shot', 'Chai / coffee', 'Outdoor view', 'Your face'][i], 1.6, { t: i < 3 ? ['tr_crossfade', 0.4] : null, filter: 'flt_warm', fx: [['fx_light_leak', { color: 'warm', intensity: 35, speed: 0.5 }]] });
        b.txt('a day in my life', 0.3, 2.6, { font: 'poppins', weight: 600, size: 0.065, in: 'ta_typewriter', inDur: 1.0, out: 'ta_fade_words', shadow: true });
        b.txt('VLOG #01', 3.4, 2.2, { size: 0.05, weight: 600, y: 0.62, box: '#2563EB', in: 'ta_pop' });
        b.sfx('sfx_click_1', 0.3, 0.5);
      } },
    { id: 't_hindi_quote', name: 'Hindi Quote', cat: 'hindi', ratio: '9:16', desc: 'A beautiful line over a photo with words fading in slowly.',
      build(p, b) {
        b.slot('Photo', 'Calm photo or clip', 5, { kind: 'image', fx: [['fx_blur', { radius: 6 }], ['fx_vignette', { amount: 60 }]], filter: 'flt_moody' });
        b.txt('Hard work never goes to waste', 0.3, 4.5, { font: 'mukta', size: 0.085, in: 'ta_fade_words', inDur: 1.4, shadow: true, hlWords: ['Hard work'], hl: '#FBBF24' });
        b.txt('— MemiCut', 1.6, 3.2, { size: 0.035, weight: 500, y: 0.62, color: '#B7C4D9', in: 'ta_slide_up' });
      } },
    { id: 't_product_promo', name: 'Product Promo', cat: 'promo', ratio: '9:16', desc: '3 product photos with a price tag and zoom transitions.',
      build(p, b) {
        for (let i = 0; i < 3; i++) b.slot('Photo ' + (i + 1), ['Product front', 'Detail shot', 'In use'][i], 1.8, { kind: 'image', t: i < 2 ? ['tr_zoom_in', 0.35] : null, fx: [['fx_zoom_punch', { amount: 106, duration: 0.4 }]] });
        const D = M.duration(p);
        b.shape('rrect', 0.4, D - 0.4, { w: b.S * 0.46, h: b.S * 0.15, x: 0.5, y: 0.8, fill: '#2563EB', r: b.S * 0.03, name: 'Price tag' });
        b.txt('₹499 ONLY', 0.4, D - 0.4, { size: 0.07, y: 0.8, in: 'ta_pop' });
        b.txt('NEW DROP', 0.2, 2, { font: 'anton', weight: 400, size: 0.11, y: 0.15, in: 'ta_letter_spacing' });
        b.sfx('sfx_pop_1', 0.4); b.sfx('sfx_whoosh_2', 1.5); b.sfx('sfx_whoosh_2', 2.95);
      } },
    { id: 't_countdown', name: 'Countdown 3-2-1', cat: 'intro', ratio: '9:16', desc: '3-2-1 countdown, then your clip.',
      build(p, b) {
        b.bg('#05070C', 3, { t: ['tr_flash', 0.3] });
        b.slot('Main clip', 'Shot after the countdown', 3, { fx: [['fx_zoom_punch', { amount: 120 }]] });
        ['3', '2', '1'].forEach((s, i) => { b.txt(s, i, 1, { font: 'anton', weight: 400, size: 0.32, color: i === 2 ? '#2563EB' : '#FFFFFF', in: 'ta_pop', inDur: 0.25 }); b.sfx('sfx_click_1', i, 0.8); });
        b.shape('ellipse', 0, 3, { w: b.S * 0.62, h: b.S * 0.62, fill: '#0D1420', sw: Math.round(b.S * 0.012), sc: '#2563EB', name: 'Ring' });
        p.layers.unshift(p.layers.pop());
        b.sfx('sfx_boom_1', 2.85, 0.9);
      } },
    { id: 't_cinematic_bars', name: 'Cinematic Bars', cat: 'story', ratio: '9:16', desc: 'Black bars, cinematic colour and slow text.',
      build(p, b) {
        for (let i = 0; i < 3; i++) b.slot('Scene ' + (i + 1), 'Wide / slow shot', 2.4, { filter: 'flt_cinematic', t: i < 2 ? ['tr_dip_black', 0.5] : null, fx: [['fx_grain', { amount: 18 }]] });
        const D = M.duration(p);
        b.shape('rect', 0, D, { w: b.W, h: b.H * 0.13, x: 0.5, y: 0.065, fill: '#000000', r: 0, name: 'Bar top' });
        b.shape('rect', 0, D, { w: b.W, h: b.H * 0.13, x: 0.5, y: 0.935, fill: '#000000', r: 0, name: 'Bar bottom' });
        b.txt('Every story starts somewhere', 0.5, 3, { weight: 500, size: 0.045, y: 0.935, in: 'ta_fade_words', inDur: 1, color: '#F8FAFC' });
      } },
    { id: 't_reel_hook', name: 'Reel Hook', cat: 'trending', ratio: '9:16', desc: 'Hook in the first 2 seconds, zoom punch at the end.',
      build(p, b) {
        b.slot('Clip', 'Your main video', 6, { fx: [['fx_zoom_punch', { amount: 116, trigger: 'every', every: 2 }]] });
        b.txt('WAIT FOR IT…', 0, 2.2, { size: 0.075, y: 0.2, box: '#2563EB', in: 'ta_pop', out: 'ta_pop', fx: [['fx_shake', { intensity: 4, frequency: 8, rotation: 1 }]] });
        b.txt('Follow for more', 4.4, 1.6, { size: 0.05, weight: 600, y: 0.82, box: '#05070C', boxOp: 0.85, in: 'ta_slide_up' });
        b.sfx('sfx_riser_2', 0, 0.45); b.sfx('sfx_boom_2', 2.0, 0.8);
      } },
    { id: 't_photo_dump', name: 'Photo Dump', cat: 'vlog', ratio: '9:16', desc: '8 photos with flash cuts and film grain.',
      build(p, b) {
        for (let i = 0; i < 8; i++) b.slot('Photo ' + (i + 1), 'Any photo', 0.55, { kind: 'image', t: i < 7 ? ['tr_flash', 0.12] : null, fx: [['fx_grain', { amount: 28 }]] });
        b.txt('photo dump', 0.1, 1.6, { font: 'poppins', weight: 600, size: 0.07, y: 0.85, in: 'ta_typewriter', inDur: 0.6, shadow: true });
        p.main.forEach((c, i) => { if (i) b.sfx('sfx_click_2', c.start, 0.6); });
      } },
    { id: 't_vhs_memories', name: 'VHS Memories', cat: 'story', ratio: '9:16', desc: 'Old memories with a VHS tape look.',
      build(p, b) {
        for (let i = 0; i < 3; i++) b.slot('Memory ' + (i + 1), 'Old clip or photo', 2.2, { filter: 'flt_vintage', t: i < 2 ? ['tr_glitch', 0.25] : null, fx: [['fx_vhs', { scanlines: 45, noise: 35, bleed: 45, wobble: 35 }]] });
        b.txt('MEMORIES', 0.3, 5.5, { font: 'anton', weight: 400, size: 0.09, y: 0.14, x: 0.5, color: '#F8FAFC', in: 'ta_typewriter', inDur: 0.8, fx: [['fx_rgb_split', { offset: 3 }]] });
        b.txt('REC ●', 0, M.duration(p), { font: 'poppins', weight: 600, size: 0.04, x: 0.82, y: 0.07, color: '#22D3EE', fx: [['fx_flicker', { intensity: 70, speed: 2 }]] });
      } },
    { id: 't_split_screen', name: 'Split Screen', cat: 'trending', ratio: '9:16', desc: 'Two clips together, top and bottom.',
      build(p, b) {
        b.over('Top clip', 'Top clip', 0, 5, { fx: [['fx_shape_mask', { shape: 'rect', w: 100, h: 50, x: 50, y: 50, feather: 0 }]], tr: { y: b.H * 0.25 } });
        b.over('Bottom clip', 'Bottom clip', 0, 5, { fx: [['fx_shape_mask', { shape: 'rect', w: 100, h: 50, x: 50, y: 50, feather: 0 }]], tr: { y: b.H * 0.75 } });
        b.bg('#05070C', 5);
        b.shape('rect', 0, 5, { w: b.W, h: b.S * 0.012, x: 0.5, y: 0.5, fill: '#FFFFFF', r: 0, name: 'Divider' });
        b.txt('VS', 0.2, 4.8, { font: 'anton', weight: 400, size: 0.1, box: '#2563EB', in: 'ta_pop' });
        b.sfx('sfx_pop_2', 0.2);
      } },
    { id: 't_typewriter_story', name: 'Typewriter Story', cat: 'text', ratio: '9:16', desc: 'Text only: a line-by-line story.',
      build(p, b) {
        b.bg('#05070C', 7.5);
        b.txt('Once upon a time…', 0.3, 2.4, { font: 'poppins', weight: 500, size: 0.06, y: 0.42, in: 'ta_typewriter', inDur: 1.2, out: 'ta_fade_words' });
        b.txt('…when I started editing.', 2.8, 2.4, { font: 'poppins', weight: 500, size: 0.06, y: 0.5, in: 'ta_typewriter', inDur: 1.2, out: 'ta_fade_words' });
        b.txt('And then everything changed.', 5.3, 2.2, { font: 'poppins', weight: 700, size: 0.07, y: 0.5, color: '#22D3EE', in: 'ta_pop' });
        [0.3, 2.8].forEach(t => b.sfx('sfx_click_1', t, 0.4)); b.sfx('sfx_ding_2', 5.3, 0.6);
      } },
    { id: 't_neon_title', name: 'Neon Glow Title', cat: 'text', ratio: '9:16', desc: 'Glowing neon text over a dark clip.',
      build(p, b) {
        b.slot('Background', 'Night or dark clip', 4.5, { fx: [['fx_vignette', { amount: 70 }]], filter: 'flt_moody' });
        b.txt('NEON NIGHTS', 0.2, 4.2, { font: 'poppins', weight: 700, size: 0.1, color: '#22D3EE', in: 'ta_letter_spacing', inDur: 0.8, fx: [['fx_glow', { radius: 26, intensity: 150, threshold: 20, tint: '#22D3EE' }], ['fx_flicker', { intensity: 25, speed: 6 }]] });
        b.sfx('sfx_riser_1', 0, 0.4);
      } },
    { id: 't_fast_montage', name: 'Fast Montage', cat: 'beat', ratio: '9:16', desc: '5 clips, whip transitions, motion blur.',
      build(p, b) {
        for (let i = 0; i < 5; i++) b.slot('Clip ' + (i + 1), 'Shot with movement', 1, { t: i < 4 ? ['tr_whip', 0.3] : null, fx: [['fx_zoom_punch', { amount: 110, trigger: 'every', every: 0.5 }]] });
        p.main.forEach((c, i) => { if (i) b.sfx('sfx_whoosh_1', c.start - 0.15, 0.6); });
        b.txt('MONTAGE', 0, 1.6, { font: 'anton', weight: 400, size: 0.13, in: 'ta_pop', out: 'ta_pop', fx: [['fx_motion_blur', { length: 12 }]] });
      } },
    { id: 't_shayari', name: 'Shayari Card', cat: 'hindi', ratio: '9:16', desc: 'Two lines of poetry over a blurry photo, with a box.',
      build(p, b) {
        b.slot('Photo', 'Aesthetic photo', 6, { kind: 'image', fx: [['fx_blur', { radius: 14 }]], filter: 'flt_warm' });
        b.shape('rrect', 0.2, 5.8, { w: b.S * 0.86, h: b.S * 0.62, fill: '#05070C', op: 0.72, r: b.S * 0.05, name: 'Card' });
        b.txt('Some things are better left unsaid\n', 0.5, 5.5, { font: 'mukta', size: 0.075, lh: 1.35, in: 'ta_fade_words', inDur: 1.6 });
        b.txt('@yourname', 1.6, 4.4, { size: 0.035, weight: 500, y: 0.64, color: '#B7C4D9', in: 'ta_slide_up' });
      } },
    { id: 't_sale', name: 'Big Sale', cat: 'promo', ratio: '9:16', desc: 'Red background, bouncing sale text, product photo.',
      build(p, b) {
        b.bg('#2563EB', 2.4, { t: ['tr_zoom_in', 0.35] });
        b.slot('Product', 'Product photo', 3, { kind: 'image', fx: [['fx_zoom_punch', { amount: 108 }]] });
        b.txt('BIG SALE', 0.1, 2.2, { font: 'anton', weight: 400, size: 0.17, y: 0.44, in: 'ta_bounce', inDur: 0.6 });
        b.txt('50% OFF', 0.5, 1.8, { size: 0.08, y: 0.58, color: '#FBBF24', in: 'ta_count', inDur: 0.9 });
        b.txt('Shop now', 2.6, 2.4, { size: 0.06, y: 0.82, box: '#2563EB', in: 'ta_pop' });
        b.sfx('sfx_boom_2', 0.1, 0.7); b.sfx('sfx_ding_1', 0.5, 0.5); b.sfx('sfx_whoosh_2', 2.05);
      } },
    { id: 't_travel', name: 'Travel Reel', cat: 'vlog', ratio: '9:16', desc: '5 travel clips, whip + slide, location text.',
      build(p, b) {
        for (let i = 0; i < 5; i++) b.slot('Spot ' + (i + 1), ['Arrival', 'Food', 'View', 'Street', 'Sunset'][i], 1.4, { filter: 'flt_teal_orange', t: i < 4 ? [i % 2 ? 'tr_slide' : 'tr_whip', 0.3] : null });
        b.txt("LET'S GO", 0, 1.5, { font: 'anton', weight: 400, size: 0.13, in: 'ta_pop', out: 'ta_pop' });
        b.txt('Location, India', 1.4, 5, { size: 0.042, weight: 600, y: 0.88, box: '#05070C', boxOp: 0.75, in: 'ta_slide_up' });
        p.main.forEach((c, i) => { if (i) b.sfx('sfx_whoosh_2', c.start - 0.12, 0.55); });
      } },
    { id: 't_subscribe', name: 'Subscribe End Card', cat: 'promo', ratio: '16:9', desc: 'YouTube end card: logo, subscribe button, ding.',
      build(p, b) {
        b.bg('#05070C', 5);
        b.over('Channel logo', 'Your logo / photo', 0.2, 4.8, { kind: 'image', fit: 'fit', tin: 'tr_zoom_in', tr: { x: b.W * 0.3, y: b.H * 0.5, sx: 0.55, sy: 0.55 }, fx: [['fx_shape_mask', { shape: 'ellipse', w: 100, h: 100, x: 50, y: 50, feather: 1 }]] });
        b.shape('rrect', 0.8, 4.2, { w: b.S * 0.62, h: b.S * 0.16, x: 0.68, y: 0.5, fill: '#2563EB', r: b.S * 0.03, name: 'Button', fx: [['fx_zoom_punch', { amount: 108, trigger: 'every', every: 1.2 }]] });
        b.txt('SUBSCRIBE', 0.8, 4.2, { size: 0.075, x: 0.68, y: 0.5, in: 'ta_pop' });
        b.txt('New videos every week', 1.2, 3.8, { size: 0.04, weight: 500, x: 0.68, y: 0.64, color: '#B7C4D9', in: 'ta_fade_words' });
        b.sfx('sfx_pop_1', 0.8); b.sfx('sfx_ding_2', 1.3, 0.6);
      } },
  ];

  function build(def, ratio) {
    const p = M.newProject({ ratio: ratio || def.ratio, res: 1080, fps: 30, name: def.name, mode: 'simple', bg: '#000000' });
    p.safeZone = 'none';
    def.build(p, B(p));
    M.layoutMain(p);
    p.tplId = def.id;
    return p;
  }
  const builtIn = () => DEFS.map(d => ({ id: d.id, name: d.name, cat: d.cat, ratio: d.ratio, desc: d.desc, builtIn: true }));
  const find = (id) => DEFS.find(d => d.id === id);

  /* ---------- user templates ("Mine") ---------- */
  async function userList() { return (await DB.list('lib', 'tpl:')).map(x => x.value).filter(v => v && v.project).sort((a, b) => b.createdAt - a.createdAt); }
  async function saveUser(name, project, opts = {}) {
    const p = U.clone(project);
    p.id = U.uid('p'); p.name = name;
    if (opts.slots) {
      // turn every media clip into an empty slot
      let n = 0;
      const conv = (arr) => arr.forEach((l, i) => {
        if (l.type !== 'video' && l.type !== 'image') return;
        const ph = M.newLayer(p, 'placeholder', { ph: { slot: 's' + (++n), kind: l.type, label: l.name || ('Clip ' + n), hint: '' }, dur: l.dur, start: l.start });
        ['id', 'name', 'start', 'tr', 'link', 'kf', 'fx', 'blend', 'border', 'shadow', 'color', 'tin', 'tout', 'fit', 'crop', 'tnext', 'fadeIn', 'fadeOut'].forEach(k => { if (l[k] !== undefined) ph[k] = U.clone(l[k]); });
        arr[i] = ph;
      });
      conv(p.main); conv(p.layers);
    }
    const id = U.uid('tpl');
    const rec = { id, name, cat: 'mine', ratio: M.ratioOf(p), createdAt: Date.now(), project: p };
    await DB.put('lib', 'tpl:' + id, rec);
    return rec;
  }
  async function removeUser(id) { await DB.del('lib', 'tpl:' + id); thumbs.delete(id); setTimeout(() => Media.gc().catch(() => { }), 300); }
  async function getProject(id) {
    const d = find(id);
    if (d) { await SFX.ensureAll(); return build(d); }
    const rec = await DB.get('lib', 'tpl:' + id);
    if (!rec) return null;
    return M.normalize(U.clone(rec.project));
  }
  async function info(id) {
    const d = find(id);
    if (d) return { id, name: d.name, cat: d.cat, ratio: d.ratio, desc: d.desc, builtIn: true };
    const rec = await DB.get('lib', 'tpl:' + id);
    return rec ? { id, name: rec.name, cat: 'mine', ratio: rec.ratio, desc: 'Your template', builtIn: false } : null;
  }

  /* ---------- slots ---------- */
  function slots(p) {
    return M.all(p).filter(l => l.type === 'placeholder').sort((a, b) => (a.start - b.start) || ((p.main.includes(a) ? 0 : 1) - (p.main.includes(b) ? 0 : 1)));
  }
  /** replace a placeholder with a media layer; returns {layer, note} */
  function fillSlot(p, ph, meta) {
    const type = meta.kind === 'video' ? 'video' : 'image';
    const l = M.newLayer(p, type, { media: meta.hash, srcDur: meta.dur || ph.dur });
    ['id', 'start', 'tr', 'link', 'kf', 'fx', 'blend', 'border', 'shadow', 'color', 'tin', 'tout', 'fit', 'crop', 'tnext', 'hidden', 'locked', 'fadeIn', 'fadeOut'].forEach(k => { if (ph[k] !== undefined && ph[k] !== null) l[k] = U.clone(ph[k]); });
    l.name = ph.ph && ph.ph.label ? ph.ph.label : l.name;
    let note = null;
    const need = ph.dur;
    if (type === 'video') {
      l.srcIn = 0;
      if (meta.dur >= need - 0.01) { l.srcDur = need; l.speed = 1; l.dur = need; }
      else if (meta.dur >= need * 0.5) { l.srcDur = meta.dur; l.speed = meta.dur / need; l.dur = need; note = 'slow'; }
      else { l.srcDur = meta.dur; l.speed = 1; l.dur = meta.dur; note = 'short'; }
    } else l.dur = need;
    const f = M.find(p, ph.id);
    if (f) f.arr[f.i] = l;
    M.layoutMain(p);
    return { layer: l, note };
  }
  function removeSlot(p, ph) {
    const f = M.find(p, ph.id);
    if (f) f.arr.splice(f.i, 1);
    M.layoutMain(p);
  }

  /* ---------- demo art (for previews/thumbnails only) ---------- */
  let demoP = null;
  function drawDemo(i) {
    const W = 720, H = 1280, c = U.canvas(W, H), x = c.getContext('2d');
    const lg = (stops) => { const g = x.createLinearGradient(0, 0, 0, H); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
    const r = U.mulberry32(99 + i);
    switch (i) {
      case 1: // sunset
        x.fillStyle = lg([[0, '#2b1055'], [0.55, '#d53369'], [1, '#ffb347']]); x.fillRect(0, 0, W, H);
        x.fillStyle = 'rgba(255,214,120,.95)'; x.beginPath(); x.arc(W / 2, H * 0.58, 150, 0, 7); x.fill();
        x.fillStyle = '#1c0b2b'; x.beginPath(); x.moveTo(0, H); x.lineTo(0, H * 0.7); x.lineTo(W * 0.3, H * 0.6); x.lineTo(W * 0.55, H * 0.72); x.lineTo(W * 0.8, H * 0.62); x.lineTo(W, H * 0.7); x.lineTo(W, H); x.fill();
        break;
      case 2: // city
        x.fillStyle = lg([[0, '#05060f'], [1, '#1b2a4a']]); x.fillRect(0, 0, W, H);
        for (let b = 0; b < 9; b++) {
          const bw = 70 + r() * 60, bx = b * 82 - 10, bh = 380 + r() * 520;
          x.fillStyle = '#0b1020'; x.fillRect(bx, H - bh, bw, bh);
          for (let yy = H - bh + 20; yy < H - 20; yy += 34) for (let xx = bx + 10; xx < bx + bw - 12; xx += 22) if (r() > 0.55) { x.fillStyle = r() > 0.8 ? '#ffd27a' : '#ffb347'; x.fillRect(xx, yy, 10, 16); }
        }
        break;
      case 3: // ocean
        x.fillStyle = lg([[0, '#9ad7ff'], [0.45, '#e8f6ff'], [0.46, '#1e6fa8'], [1, '#062b4f']]); x.fillRect(0, 0, W, H);
        x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 4;
        for (let k = 0; k < 14; k++) { const yy = H * 0.5 + k * 48; x.beginPath(); for (let xx = 0; xx <= W; xx += 20) x.lineTo(xx, yy + Math.sin(xx / 60 + k) * 8); x.stroke(); }
        break;
      case 4: // portrait silhouette
        x.fillStyle = lg([[0, '#2563EB'], [1, '#05070C']]); x.fillRect(0, 0, W, H);
        x.fillStyle = '#05070C'; x.beginPath(); x.arc(W / 2, H * 0.42, 130, 0, 7); x.fill();
        x.beginPath(); x.ellipse(W / 2, H * 0.86, 300, 260, 0, Math.PI, 0); x.fill(); x.fillRect(W / 2 - 300, H * 0.86, 600, H);
        break;
      case 5: // neon grid
        x.fillStyle = lg([[0, '#12002b'], [0.5, '#5b0b6e'], [1, '#12002b']]); x.fillRect(0, 0, W, H);
        x.fillStyle = '#ff4d8d'; x.beginPath(); x.arc(W / 2, H * 0.45, 190, Math.PI, 0); x.fill();
        x.fillStyle = '#12002b'; for (let k = 0; k < 5; k++) x.fillRect(W / 2 - 200, H * 0.45 - 30 - k * 34, 400, 6 + k * 2);
        x.strokeStyle = 'rgba(255,77,212,.7)'; x.lineWidth = 3;
        for (let k = 0; k < 12; k++) { const yy = H * 0.5 + Math.pow(k / 11, 2) * H * 0.5; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); }
        for (let k = -8; k <= 8; k++) { x.beginPath(); x.moveTo(W / 2 + k * 30, H * 0.5); x.lineTo(W / 2 + k * 180, H); x.stroke(); }
        break;
      default: // forest
        x.fillStyle = lg([[0, '#cfe8d0'], [0.5, '#3f7d4e'], [1, '#0d2416']]); x.fillRect(0, 0, W, H);
        for (let k = 0; k < 16; k++) {
          const tx = r() * W, ty = H * (0.55 + r() * 0.4), s = 80 + r() * 120;
          x.fillStyle = k % 2 ? '#123b22' : '#0b2a17';
          x.beginPath(); x.moveTo(tx, ty - s * 2.2); x.lineTo(tx + s * 0.7, ty); x.lineTo(tx - s * 0.7, ty); x.fill();
        }
        x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, H * 0.62, W, 80);
    }
    return c;
  }
  function ensureDemo() {
    if (demoP) return demoP;
    demoP = (async () => {
      for (let i = 1; i <= 6; i++) {
        const id = 'demo_' + i;
        if (await Media.get(id)) continue;
        const b = await U.canvasToBlob(drawDemo(i), 'image/jpeg', 0.82);
        await Media.importFile(new File([b], 'demo' + i + '.jpg', { type: 'image/jpeg' }), { kind: 'image', hash: id });
      }
      return true;
    })();
    demoP.catch(() => { demoP = null; });
    return demoP;
  }
  /** a copy of the template with demo art in every slot (for preview) */
  async function demoProject(id) {
    const p = await getProject(id);
    if (!p) return null;
    await ensureDemo();
    let k = 0;
    for (const ph of slots(p)) {
      const meta = await Media.get('demo_' + ((k++ % 6) + 1));
      if (meta) fillSlot(p, ph, meta);
    }
    return p;
  }

  /* ---------- thumbnails (shared offscreen renderer) ---------- */
  const thumbs = new Map();
  async function thumb(id) {
    if (thumbs.has(id)) return thumbs.get(id);
    const job = (async () => {
      const key = 'tplthumb:' + id + ':' + VERSION;
      const c = await DB.get('cache', key);
      if (c && c.blob) return URL.createObjectURL(c.blob);
      const p = await demoProject(id);
      if (!p) return null;
      let tt = M.duration(p) * 0.45;
      if (p.main.length) { const lg = p.main.reduce((a, b) => (b.dur > a.dur ? b : a), p.main[0]); tt = lg.start + lg.dur * 0.6; }
      const canvas = await Thumbs.render(p, Math.min(tt, M.duration(p) - 0.05), 360);
      if (!canvas) return null;
      const blob = await U.canvasToBlob(canvas, 'image/jpeg', 0.8);
      if (!blob) return null;
      DB.put('cache', key, { blob }).catch(() => { });
      return URL.createObjectURL(blob);
    })();
    thumbs.set(id, job);
    job.catch(() => thumbs.delete(id));
    return job;
  }

  return { CATS, DEFS, builtIn, find, build, userList, saveUser, removeUser, getProject, info, slots, fillSlot, removeSlot, ensureDemo, demoProject, thumb };
})();

/* ---- 51_crea.js ---- */
/* =====================================================================
   .crea FILES — share/import projects, templates and presets.
   A .crea file is a normal ZIP (stored) with manifest.json + JSON + media.
   ===================================================================== */
const Zip = (() => {
  const T = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  function crc(u8, c = 0xFFFFFFFF) { for (let i = 0; i < u8.length; i++) c = T[(c ^ u8[i]) & 255] ^ (c >>> 8); return c; }
  async function crcBlob(b) { let c = 0xFFFFFFFF; const CH = 4 << 20; for (let o = 0; o < b.size; o += CH) c = crc(new Uint8Array(await b.slice(o, o + CH).arrayBuffer()), c); return (c ^ 0xFFFFFFFF) >>> 0; }
  /** files: [{name, data: Blob|Uint8Array|string}] → Blob */
  async function build(files, onProgress) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let off = 0, i = 0;
    for (const f of files) {
      const blob = f.data instanceof Blob ? f.data : new Blob([typeof f.data === 'string' ? enc.encode(f.data) : f.data]);
      const nameB = enc.encode(f.name);
      const c = await crcBlob(blob), size = blob.size;
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true); lh.setUint32(14, c, true); lh.setUint32(18, size, true); lh.setUint32(22, size, true);
      lh.setUint16(26, nameB.length, true); lh.setUint16(28, 0, true);
      parts.push(lh.buffer, nameB, blob);
      central.push({ nameB, c, size, off });
      off += 30 + nameB.length + size;
      if (onProgress) onProgress(++i / files.length);
    }
    let cdSize = 0;
    const cd = [];
    for (const e of central) {
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true); ch.setUint32(16, e.c, true);
      ch.setUint32(20, e.size, true); ch.setUint32(24, e.size, true); ch.setUint16(28, e.nameB.length, true);
      ch.setUint32(42, e.off, true);
      cd.push(ch.buffer, e.nameB); cdSize += 46 + e.nameB.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, central.length, true); end.setUint16(10, central.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...cd, end.buffer], { type: 'application/zip' });
  }
  async function read(blob) {
    const tailLen = Math.min(blob.size, 65557);
    if (tailLen < 22) throw new Error('bad zip');
    const tail = new DataView(await blob.slice(blob.size - tailLen).arrayBuffer());
    let eocd = -1;
    for (let i = tailLen - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('bad zip');
    const n = tail.getUint16(eocd + 10, true), cdSize = tail.getUint32(eocd + 12, true), cdOff = tail.getUint32(eocd + 16, true);
    if (cdOff + cdSize > blob.size) throw new Error('bad zip');
    const cd = new DataView(await blob.slice(cdOff, cdOff + cdSize).arrayBuffer());
    const dec = new TextDecoder();
    const map = new Map();
    let p = 0;
    for (let i = 0; i < n; i++) {
      if (cd.getUint32(p, true) !== 0x02014b50) throw new Error('bad zip');
      const method = cd.getUint16(p + 10, true), csize = cd.getUint32(p + 20, true), usize = cd.getUint32(p + 24, true);
      const nl = cd.getUint16(p + 28, true), el = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true), lo = cd.getUint32(p + 42, true);
      const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nl));
      map.set(name, { name, method, csize, usize, lo });
      p += 46 + nl + el + cl;
    }
    async function data(name) {
      const e = map.get(name);
      if (!e) throw new Error('missing ' + name);
      const lh = new DataView(await blob.slice(e.lo, e.lo + 30).arrayBuffer());
      if (lh.getUint32(0, true) !== 0x04034b50) throw new Error('bad zip');
      const start = e.lo + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
      const raw = blob.slice(start, start + e.csize);
      if (e.method === 0) return raw;
      if (e.method === 8 && typeof DecompressionStream !== 'undefined') return await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
      throw new Error('compression');
    }
    return { names: () => Array.from(map.keys()), has: (nm) => map.has(nm), size: (nm) => (map.get(nm) || {}).usize || 0, blob: data, text: async (nm) => (await data(nm)).text() };
  }
  return { build, read, crc };
})();

/* ---------- presets (effect stacks, text styles, colour grades) ---------- */
const Presets = (() => {
  const KINDS = { fx: 'Effects', text: 'Text style', color: 'Colour' };
  async function list(kind) { return (await DB.list('lib', 'preset:')).map(x => x.value).filter(v => v && (!kind || v.kind === kind)).sort((a, b) => b.at - a.at); }
  async function add(kind, name, data) {
    const rec = { id: U.uid('pr'), kind, name: String(name || KINDS[kind]).slice(0, 40), data: U.clone(data), at: Date.now() };
    await DB.put('lib', 'preset:' + rec.id, rec);
    return rec;
  }
  async function remove(id) { await DB.del('lib', 'preset:' + id); }
  function fromLayer(kind, l) {
    if (kind === 'fx') return (l.fx || []).map(f => ({ id: f.id, p: U.clone(f.p) }));
    if (kind === 'color') return U.clone(l.color);
    if (kind === 'text' && l.text) { const t = l.text; return { font: t.font, weight: t.weight, size: t.size, color: t.color, stroke: U.clone(t.stroke), box: U.clone(t.box), align: t.align, ls: t.ls, lh: t.lh, anim: U.clone(t.anim), hl: t.hl, shadow: U.clone(l.shadow) }; }
    return null;
  }
  function apply(rec, l) {
    if (rec.kind === 'fx') {
      const add2 = (rec.data || []).filter(f => Cat.EFFECTS[f.id]).map(f => { const n = M.newFx(f.id); Object.assign(n.p, f.p || {}); return n; });
      l.fx = (l.fx || []).concat(add2).slice(0, CONFIG.LIMITS.maxEffectsPerLayer);
    } else if (rec.kind === 'color') l.color = Object.assign({}, l.color, rec.data || {});
    else if (rec.kind === 'text' && l.text) {
      const d = rec.data || {};
      ['font', 'weight', 'size', 'color', 'align', 'ls', 'lh', 'hl'].forEach(k => { if (d[k] !== undefined) l.text[k] = d[k]; });
      ['stroke', 'box', 'anim'].forEach(k => { if (d[k]) l.text[k] = U.clone(d[k]); });
      if (d.shadow) l.shadow = U.clone(d.shadow);
    }
  }
  function valid(rec) {
    if (!rec || !KINDS[rec.kind]) return false;
    if (rec.kind === 'fx') return Array.isArray(rec.data);
    return rec.data && typeof rec.data === 'object';
  }
  return { KINDS, list, add, remove, fromLayer, apply, valid };
})();

const Crea = (() => {
  const VER = 1;
  const EXT = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg' };
  const safeName = (s) => String(s || 'Crea').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 60) || 'Crea';
  const isBuiltinMedia = (h) => /^(sfx_|demo_)/.test(h);
  function clean(p) { return JSON.parse(JSON.stringify(p, (k, v) => (k.startsWith('_') ? undefined : v))); }

  async function packProject(p, kind, onProgress) {
    const hashes = Array.from(new Set(M.all(p).map(l => l.media).filter(h => h && !isBuiltinMedia(h))));
    const manifest = { format: 'crea', version: VER, kind, app: CONFIG.APP_NAME, appVersion: CONFIG.VERSION_NAME, createdAt: Date.now(), name: p.name, media: [] };
    const files = [];
    let total = 0;
    for (const h of hashes) {
      const rec = await DB.get('media', h);
      if (!rec || !rec.blob) continue;
      const ext = EXT[rec.type] || (rec.name || '').split('.').pop() || 'bin';
      const path = 'media/' + h + '.' + ext;
      manifest.media.push({ hash: h, name: rec.name, kind: rec.kind, type: rec.type, path, size: rec.blob.size });
      files.push({ name: path, data: rec.blob });
      total += rec.blob.size;
    }
    if (kind === 'template' && total > CONFIG.LIMITS.maxCreaAssets) throw new Error('Template media is ' + U.bytes(total) + ' (limit 20 MB). Turn clips into slots before sharing.');
    if (total > CONFIG.LIMITS.maxCreaImport) throw new Error('Project is too large (' + U.bytes(total) + '). You can share up to 200 MB.');
    files.unshift({ name: 'manifest.json', data: JSON.stringify(manifest) }, { name: kind + '.json', data: JSON.stringify(clean(p)) });
    const blob = await Zip.build(files, onProgress);
    return { blob: new Blob([blob], { type: 'application/octet-stream' }), name: safeName(p.name) + '.crea' };
  }
  const exportProject = (p, onProgress) => packProject(p, 'project', onProgress);
  const exportTemplate = (p, onProgress) => packProject(p, 'template', onProgress);
  async function exportPreset(rec) {
    const manifest = { format: 'crea', version: VER, kind: 'preset', app: CONFIG.APP_NAME, appVersion: CONFIG.VERSION_NAME, createdAt: Date.now(), name: rec.name, media: [] };
    const blob = await Zip.build([{ name: 'manifest.json', data: JSON.stringify(manifest) }, { name: 'preset.json', data: JSON.stringify({ kind: rec.kind, name: rec.name, data: rec.data }) }]);
    return { blob: new Blob([blob], { type: 'application/octet-stream' }), name: safeName(rec.name) + '.crea' };
  }

  /** import a .crea file → {kind, id?, preset?, name} */
  async function importFile(file, onProgress) {
    if (!file) throw new Error('No file selected.');
    if (file.size > CONFIG.LIMITS.maxCreaImport) throw new Error('This file is larger than 200 MB and can\'t be imported.');
    let z, man;
    try { z = await Zip.read(file); man = JSON.parse(await z.text('manifest.json')); }
    catch (e) { throw new Error('This .crea file is damaged or isn\'t from MemiCut.'); }
    if (!man || man.format !== 'crea' || !['project', 'template', 'preset'].includes(man.kind)) throw new Error('This .crea file is damaged or isn\'t from MemiCut.');
    if ((man.version || 1) > VER) throw new Error('This file is from a newer MemiCut version. Update the app.');
    if (man.kind === 'preset') {
      let pr;
      try { pr = JSON.parse(await z.text('preset.json')); } catch (e) { throw new Error('The preset file is damaged.'); }
      if (!Presets.valid(pr)) throw new Error('The preset file is damaged.');
      const rec = await Presets.add(pr.kind, pr.name, pr.data);
      return { kind: 'preset', preset: rec, name: rec.name };
    }
    let raw;
    try { raw = JSON.parse(await z.text(man.kind + '.json')); } catch (e) { throw new Error('The project data is damaged.'); }
    const list = Array.isArray(man.media) ? man.media.slice(0, 300) : [];
    const remap = {};
    let assetBytes = 0;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!m || typeof m.path !== 'string' || !z.has(m.path)) continue;
      assetBytes += z.size(m.path);
      if (man.kind === 'template' && assetBytes > CONFIG.LIMITS.maxCreaAssets * 1.05) throw new Error('Template media is over 20 MB.');
      const b = await z.blob(m.path);
      const kind = ['video', 'image', 'audio'].includes(m.kind) ? m.kind : undefined;
      const f = new File([b], String(m.name || 'media').slice(0, 80), { type: String(m.type || '') });
      try { const meta = await Media.importFile(f, { kind }); remap[m.hash] = meta.hash; }
      catch (e) { console.warn('media import', e); }
      if (onProgress) onProgress((i + 1) / (list.length + 1));
    }
    let p;
    try { p = M.normalize(raw); } catch (e) { throw new Error('The project data is damaged.'); }
    M.all(p).forEach(l => { if (l.media && remap[l.media]) l.media = remap[l.media]; });
    if (M.all(p).some(l => l.media && /^sfx_/.test(l.media))) await SFX.ensureAll().catch(() => { });
    p.id = U.uid('p');
    p.name = String(man.name || p.name || 'Imported').slice(0, 60);
    p.createdAt = p.updatedAt = Date.now();
    if (man.kind === 'template') {
      const rec = await Templates.saveUser(p.name, p, {});
      return { kind: 'template', id: rec.id, name: rec.name };
    }
    await Projects.save(p);
    return { kind: 'project', id: p.id, name: p.name };
  }
  return { exportProject, exportTemplate, exportPreset, importFile, safeName };
})();

/* ---- 52_sfx.js ---- */
/* =====================================================================
   SFX — 12 built-in sound effects, synthesised offline on first use
   (no audio files needed), stored as WAV media with hash = sfx id.
   Plus the user's own sounds ("My sounds").
   ===================================================================== */
const SFX = (() => {
  const SR = 44100;
  const DUR = { whoosh: [0.7, 1.0], pop: [0.18, 0.24], click: [0.06, 0.16], riser: [2.0, 3.0], boom: [1.6, 2.2], ding: [1.3, 1.7] };
  const durOf = (id) => { const s = Cat.SFX[id]; return s ? DUR[s.kind][s.v] : 1; };
  let readyP = null;

  function noise(ctx, dur, seed) {
    const b = ctx.createBuffer(1, Math.max(1, Math.ceil(dur * ctx.sampleRate)), ctx.sampleRate);
    const d = b.getChannelData(0), r = U.mulberry32(seed || 7);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = b; return s;
  }
  function env(ctx, g, a, peak, d, end) {
    g.gain.setValueAtTime(0.0001, 0);
    g.gain.exponentialRampToValueAtTime(peak, Math.max(0.002, a));
    g.gain.exponentialRampToValueAtTime(0.0001, Math.max(a + 0.01, d));
    if (end) g.gain.setValueAtTime(0, end);
  }
  async function synth(id) {
    const s = Cat.SFX[id], d = durOf(id);
    const ctx = new OfflineAudioContext(1, Math.ceil(d * SR), SR);
    const out = ctx.createGain(); out.connect(ctx.destination);
    const v = s.v;
    switch (s.kind) {
      case 'whoosh': {
        const n = noise(ctx, d, 11 + v);
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = v ? 1.1 : 1.8;
        const f0 = v ? 2600 : 280, f1 = v ? 240 : 3600;
        bp.frequency.setValueAtTime(f0, 0); bp.frequency.exponentialRampToValueAtTime(f1, d * 0.92);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, 0);
        g.gain.exponentialRampToValueAtTime(1, d * (v ? 0.35 : 0.55)); g.gain.exponentialRampToValueAtTime(0.0001, d);
        n.connect(bp); bp.connect(g); g.connect(out); n.start(0);
        break;
      }
      case 'pop': {
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(v ? 1500 : 950, 0); o.frequency.exponentialRampToValueAtTime(v ? 420 : 170, d * 0.6);
        const g = ctx.createGain(); env(ctx, g, 0.004, 1, d);
        o.connect(g); g.connect(out); o.start(0); o.stop(d);
        const n = noise(ctx, 0.02, 3); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000;
        const gn = ctx.createGain(); env(ctx, gn, 0.001, 0.35, 0.02); n.connect(hp); hp.connect(gn); gn.connect(out); n.start(0);
        break;
      }
      case 'click': {
        const hit = (t, f) => {
          const n = noise(ctx, 0.01, 5 + t * 100); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
          const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.001); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.01);
          n.connect(hp); hp.connect(g); g.connect(out); n.start(t);
          const o = ctx.createOscillator(); o.frequency.value = f; const go = ctx.createGain();
          go.gain.setValueAtTime(0.0001, t); go.gain.exponentialRampToValueAtTime(0.5, t + 0.001); go.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
          o.connect(go); go.connect(out); o.start(t); o.stop(t + 0.04);
        };
        hit(0, 2400); if (v) hit(0.09, 1900);
        break;
      }
      case 'riser': {
        const n = noise(ctx, d, 21 + v);
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2;
        bp.frequency.setValueAtTime(200, 0); bp.frequency.exponentialRampToValueAtTime(7000, d);
        const o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(110, 0); o.frequency.exponentialRampToValueAtTime(v ? 1320 : 880, d);
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, 0); lp.frequency.exponentialRampToValueAtTime(5000, d);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, 0); g.gain.exponentialRampToValueAtTime(0.9, d * 0.97); g.gain.linearRampToValueAtTime(0, d);
        const go = ctx.createGain(); go.gain.value = 0.25;
        n.connect(bp); bp.connect(g); o.connect(lp); lp.connect(go); go.connect(g);
        if (v) { const lfo = ctx.createOscillator(); lfo.frequency.setValueAtTime(4, 0); lfo.frequency.exponentialRampToValueAtTime(18, d); const lg = ctx.createGain(); lg.gain.value = 0.35; lfo.connect(lg); const trem = ctx.createGain(); trem.gain.value = 0.65; lg.connect(trem.gain); g.connect(trem); trem.connect(out); lfo.start(0); }
        else g.connect(out);
        n.start(0); o.start(0); o.stop(d);
        break;
      }
      case 'boom': {
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(v ? 120 : 90, 0); o.frequency.exponentialRampToValueAtTime(32, d * 0.7);
        const g = ctx.createGain(); env(ctx, g, 0.005, 1, d);
        if (v) {
          const ws = ctx.createWaveShaper(); const c = new Float32Array(1024);
          for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(x * 3); }
          ws.curve = c; o.connect(ws); ws.connect(g);
        } else o.connect(g);
        g.connect(out); o.start(0); o.stop(d);
        const n = noise(ctx, 0.25, 31); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
        const gn = ctx.createGain(); env(ctx, gn, 0.003, 0.9, 0.25); n.connect(lp); lp.connect(gn); gn.connect(out); n.start(0);
        break;
      }
      case 'ding': {
        const bell = (t, f0, amp) => {
          [[1, 1], [2.76, 0.45], [5.4, 0.22], [8.93, 0.1]].forEach(([m, a]) => {
            const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f0 * m;
            const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a * amp, t + 0.004);
            g.gain.exponentialRampToValueAtTime(0.0001, t + (d - t) / (0.6 + m * 0.25));
            o.connect(g); g.connect(out); o.start(t); o.stop(d);
          });
        };
        if (v) { bell(0, 880, 0.7); bell(0.16, 1318.5, 0.7); } else bell(0, 1046.5, 0.9);
        break;
      }
    }
    const buf = await ctx.startRendering();
    const data = buf.getChannelData(0);
    let mx = 0; for (let i = 0; i < data.length; i++) mx = Math.max(mx, Math.abs(data[i]));
    if (mx > 0) { const k = 0.89 / mx; for (let i = 0; i < data.length; i++) data[i] *= k; }
    return Codec.wav([data], SR);
  }
  /** make sure all built-in SFX exist as media (fast after the first time) */
  function ensureAll() {
    if (readyP) return readyP;
    readyP = (async () => {
      for (const id of Object.keys(Cat.SFX)) {
        if (await Media.get(id)) continue;
        const wav = await synth(id);
        await Media.importFile(new File([wav], Cat.SFX[id].name + '.wav', { type: 'audio/wav' }), { kind: 'audio', hash: id });
      }
      return true;
    })();
    readyP.catch(() => { readyP = null; });
    return readyP;
  }
  const meta = (id) => Media.cached(id);

  /* user sounds */
  async function userList() { return (await DB.list('lib', 'usersfx:')).map(x => x.value).filter(Boolean).sort((a, b) => b.at - a.at); }
  async function addUser(file) {
    const m = await Media.importFile(file, { kind: 'audio' });
    if (m.dur > 60) throw new Error('Sound must be under 60 seconds. Add longer audio using Music.');
    await DB.put('lib', 'usersfx:' + m.hash, { hash: m.hash, name: (file.name || 'Sound').replace(/\.[^.]+$/, '').slice(0, 40), dur: m.dur, at: Date.now() });
    return m;
  }
  async function removeUser(hash) { await DB.del('lib', 'usersfx:' + hash); }

  /* tiny preview player */
  let prev = null;
  async function preview(hash) {
    try {
      if (prev) { prev.pause(); prev = null; }
      const u = await Media.url(hash);
      if (!u) return;
      prev = new Audio(u); prev.play().catch(() => { });
    } catch (e) { }
  }
  function stopPreview() { if (prev) { prev.pause(); prev = null; } }

  return { ensureAll, meta, durOf, userList, addUser, removeUser, preview, stopPreview, synth };
})();

/* ---- 60_projects.js ---- */
/* =====================================================================
   PROJECTS — save/load/list (IndexedDB), autosave journal for crash
   recovery, rolling backups, thumbnails.
   ===================================================================== */
const Projects = (() => {
  const ev = U.emitter();
  const ik = (id) => 'pidx:' + id;
  const clean = (p) => JSON.parse(JSON.stringify(p, (k, v) => (k.startsWith('_') ? undefined : v)));
  function indexOf(p, thumb) {
    return { id: p.id, name: p.name, createdAt: p.createdAt, updatedAt: p.updatedAt, dur: M.duration(p), w: p.width, h: p.height, fps: p.fps, mode: p.mode, layers: M.all(p).length, thumb: thumb || null, tplId: p.tplId || null };
  }
  async function list() {
    const all = (await DB.list('lib', 'pidx:')).map(x => x.value).filter(Boolean);
    // Self-heal: if a project exists in the main store but its index entry is missing (interrupted save/update), rebuild it.
    try {
      const have = new Set(all.map(x => x.id));
      const rawKeys = await DB.keys('projects');
      for (const id of rawKeys) {
        if (have.has(id)) continue;
        const raw = await DB.get('projects', id);
        if (!raw) continue;
        try {
          const p = M.normalize(raw);
          let cover = null; try { cover = await DB.get('lib', 'cover:' + id); } catch (e) { }
          const idx = indexOf(p, cover); idx.hidden = undefined;
          await DB.put('lib', ik(id), idx);
          all.push(idx);
        } catch (e) { console.warn('project index repair failed', id, e); }
      }
    } catch (e) { console.warn('project list repair', e); }
    return all.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }
  async function save(p, opts = {}) {
    if (!p.createdAt) p.createdAt = Date.now();
    if (!p.updatedAt || opts.touch) p.updatedAt = Date.now();
    await DB.put('projects', p.id, clean(p));
    const prev = await DB.get('lib', ik(p.id));
    let cover = null; try { cover = await DB.get('lib', 'cover:' + p.id); } catch (e) { }
    await DB.put('lib', ik(p.id), indexOf(p, cover || (opts.thumb !== undefined ? opts.thumb : prev && prev.thumb)));
    const j = KV.get('journal', null);
    if (j && j.id === p.id && j.at <= p.updatedAt) KV.del('journal');
    ev.emit('change', p.id);
  }
  async function load(id) {
    const raw = await DB.get('projects', id);
    if (!raw) return null;
    try { return M.normalize(raw); } catch (e) {
      console.warn('project normalize failed', id, e);
      // Never lose a project silently: try the newest automatic safety backup if the main copy can't be read.
      try {
        const bks = await backups(id);
        for (const b of bks) { try { return M.normalize(b.p); } catch (e2) { } }
      } catch (e2) { }
      return null;
    }
  }
  async function nextName() {
    const names = new Set((await list()).map(x => x.name));
    let n = names.size + 1;
    while (names.has('Project ' + n)) n++;
    return 'Project ' + n;
  }
  async function create(o = {}) {
    const p = M.newProject(o);
    p.name = (o.name && o.name.trim()) || await nextName();
    await save(p, { touch: true });
    return p;
  }
  async function rename(id, name) {
    const p = await load(id); if (!p) return;
    p.name = name; await save(p, { touch: true });
    if (Session.p && Session.p.id === id) Session.p.name = name;
  }
  async function duplicate(id) {
    const p = await load(id); if (!p) return null;
    const idx = await DB.get('lib', ik(id));
    const c = U.clone(p);
    c.id = U.uid('p'); c.name = (p.name + ' copy').slice(0, 60); c.createdAt = c.updatedAt = Date.now();
    try { const cover = await DB.get('lib', 'cover:' + id); if (cover) await DB.put('lib', 'cover:' + c.id, cover); } catch (e) { }
    await save(c, { thumb: idx && idx.thumb });
    return c;
  }
  async function remove(ids) {
    for (const id of [].concat(ids)) {
      await DB.del('projects', id); await DB.del('lib', ik(id)); try { await DB.del('lib', 'cover:' + id); } catch (e) { }
      for (const k of await DB.keys('lib', 'backup:' + id + ':')) await DB.del('lib', k);
      try {
        KV.del('resume:' + id);
        const le = KV.get('lastEditing', null); if (le && le.id === id) KV.del('lastEditing');
        const jj = KV.get('journal', null); if (jj && jj.id === id) KV.del('journal');
      } catch (e) { }
      if (Session.p && Session.p.id === id) Session.p = null;
    }
    ev.emit('change');
    setTimeout(() => Media.gc().catch(() => { }), 400);
  }
  async function setThumb(id, thumb) {
    const idx = await DB.get('lib', ik(id));
    if (idx) { let cover = null; try { cover = await DB.get('lib', 'cover:' + id); } catch (e) { } idx.thumb = cover || thumb; await DB.put('lib', ik(id), idx); ev.emit('change', id); }
  }
  async function exists(id) { return !!(await DB.get('lib', ik(id))); }

  /* rolling backups (every 5 min / before leaving app, keep 5) */
  async function backup(p) {
    try {
      await DB.put('lib', 'backup:' + p.id + ':' + String(Date.now()).padStart(15, '0'), clean(p));
      const ks = (await DB.keys('lib', 'backup:' + p.id + ':')).sort();
      while (ks.length > 5) await DB.del('lib', ks.shift());
    } catch (e) { console.warn('backup', e); }
  }
  async function backups(id) {
    const ks = (await DB.keys('lib', 'backup:' + id + ':')).sort().reverse();
    const out = [];
    for (const k of ks) { const v = await DB.get('lib', k); if (v) out.push({ key: k, at: +k.split(':').pop(), p: v }); }
    return out;
  }

  /* journal: last edited state in localStorage, so a crash/update loses nothing */
  function journalNow(p) {
    if (!p || !p.id) return;
    try { KV.set('journal', { id: p.id, at: p.updatedAt || Date.now(), p: clean(p), savedAt: Date.now() }); } catch (e) { }
  }
  const journal = U.throttle(journalNow, 250);
  async function pendingRecovery() {
    const j = KV.get('journal', null);
    if (!j || !j.p || !j.id) return null;
    const cur = await DB.get('projects', j.id);
    if (cur && (cur.updatedAt || 0) >= (j.at || 0)) { KV.del('journal'); return null; }
    return j;
  }
  async function recover(j) {
    const p = M.normalize(j.p);
    await save(p, { touch: true });
    KV.del('journal');
    return p;
  }
  const dropJournal = () => KV.del('journal');

  /* Called once when the app version changes: never deletes anything — repairs indexes and keeps a safety backup of every project. */
  async function safetyCheck(prevVer) {
    const out = { projects: 0, backups: 0, repaired: 0 };
    try {
      const rawKeys = await DB.keys('projects');
      const have = new Set((await DB.keys('lib', 'pidx:')).map(k => String(k).slice(5)));
      for (const id of rawKeys) {
        const raw = await DB.get('projects', id);
        if (!raw) continue;
        let p; try { p = M.normalize(raw); } catch (e) { console.warn('safetyCheck normalize', id, e); continue; }
        out.projects++;
        try {
          const prev = await DB.get('lib', ik(id));
          let cover = null; try { cover = await DB.get('lib', 'cover:' + id); } catch (e) { }
          if (!have.has(id) || !prev || (prev.updatedAt || 0) !== (p.updatedAt || 0) || prev.name !== p.name) {
            await DB.put('lib', ik(id), indexOf(p, cover || (prev && prev.thumb)));
            out.repaired++;
          }
        } catch (e) { console.warn('safetyCheck index', id, e); }
        try { await backup(p); out.backups++; } catch (e) { }
      }
      try { Diag.add('upgrade', 'Upgrade safety check ' + (prevVer || 'previous') + ' → ' + CONFIG.VERSION_NAME, 'projects=' + out.projects + ' backups=' + out.backups + ' repaired=' + out.repaired); } catch (e) { }
    } catch (e) { console.warn('safetyCheck failed', e); }
    return out;
  }

  return { list, save, load, create, rename, duplicate, remove, setThumb, exists, backup, backups, journal, journalNow, pendingRecovery, recover, dropJournal, nextName, safetyCheck, on: ev.on, emit: ev.emit, indexOf };
})();

/* the project currently open in the editor (kept in memory across screens) */
const Session = { p: null, plan: null, tool: null };

/* ---------- shared offscreen renderer for thumbnails (one WebGL context) ---------- */
const Thumbs = (() => {
  let R = null, cv = null, busy = Promise.resolve();
  function get() {
    if (!R) { cv = U.canvas(4, 4); R = Renderer.create(cv, { preserve: true }); cv.addEventListener('webglcontextlost', () => { R = null; }); }
    return R;
  }
  /** render project p at time t into a new 2D canvas (max side px). Images/text/shapes only. */
  function render(p, t, maxSide = 360) {
    const job = busy.then(async () => {
      await (window.__fontsReady || Promise.resolve());
      for (const l of M.all(p)) if (l.type === 'image' && l.media) await Media.bitmap(l.media).catch(() => null);
      const r = get();
      const s = maxSide / Math.max(p.width, p.height);
      const w = Math.max(2, Math.round(p.width * s)), h = Math.max(2, Math.round(p.height * s));
      r.resize(w, h);
      r.render(p, Math.max(0, t), { frame: () => null, maxTex: 1024 });
      const out = U.canvas(w, h);
      out.getContext('2d').drawImage(cv, 0, 0);
      return out;
    });
    busy = job.catch(() => { });
    return job;
  }
  return { render };
})();

/* ---- 70_shell.js ---- */
/* =====================================================================
   SHELL SCREENS — bottom nav, Home, Projects, New project, Templates,
   Template preview, Slot fill, .crea import.
   ===================================================================== */
const Shell = (() => {
  const { h } = U;
  const RLABEL = { '9:16': 'Reels', '16:9': 'YouTube', '1:1': 'Post', '4:5': 'Insta', '4:3': 'Classic' };

  function bottomNav(active) {
    const item = (id, icon, label) => h('button', { class: active === id ? 'on' : '', 'aria-label': label, 'aria-current': active === id ? 'page' : null, onclick: () => Nav.tab(id) }, ic(icon), h('span', { text: label }));
    return h('nav', { class: 'bottomnav' },
      item('home', 'home', 'Home'), item('templates', 'layout', 'Templates'),
      h('div', { class: 'fabwrap' }, h('button', { class: 'fab', 'aria-label': 'New project', onclick: () => newProjectSheet() }, ic('plus'))),
      item('ai', 'sparkles', 'AI'), item('projects', 'folder', 'Projects'));
  }

  /* ---------- blocking progress overlay ---------- */
  function busy(title, opts = {}) {
    const ring = UI.ring(0);
    const spin = h('div', { class: 'spin', 'aria-hidden': 'true' });
    const txt = h('p', { class: 'muted', style: 'margin:0', text: opts.text || '' });
    const cancel = opts.onCancel ? h('button', { class: 'btn secondary block', onclick: () => opts.onCancel() }, opts.cancelLabel || 'Cancel') : null;
    const scrim = h('div', { class: 'scrim', style: 'z-index:60' });
    const wrap = h('div', { class: 'dialog-wrap', style: 'z-index:61', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'dialog', style: 'text-align:center' }, h('h3', { text: title }),
        h('div', { class: 'col', style: 'align-items:center;gap:12px;margin:12px 0' }, opts.progress ? ring : spin, txt), cancel));
    document.body.append(scrim, wrap);
    let closed = false, tok;
    const arm = () => { tok = Nav.pushOverlay(() => { if (closed) return; if (opts.onCancel) opts.onCancel(); else arm(); }); };
    arm();
    return {
      set(v, text) { if (typeof v === 'number') { if (!opts.progress) { opts.progress = true; spin.replaceWith(ring); } ring.set(v); } if (text !== undefined) txt.textContent = text; },
      text(t) { txt.textContent = t; },
      close() { if (closed) return; closed = true; scrim.remove(); wrap.remove(); Nav.closeOverlay(tok); },
    };
  }

  function ago(ts) {
    if (!ts) return '';
    const d = (Date.now() - ts) / 1000;
    if (d < 60) return 'just now';
    if (d < 3600) return Math.floor(d / 60) + ' min ago';
    if (d < 86400) return Math.floor(d / 3600) + ' hr ago';
    if (d < 172800) return 'kal';
    return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  function ratioLabel(w, h2) {
    for (const k in Cat.RATIOS) { const [a, b] = Cat.RATIOS[k]; if (Math.abs(w / h2 - a / b) < 0.01) return k; }
    return w + '×' + h2;
  }
  function openProject(id, params = {}) { Nav.go('editor', Object.assign({ id }, params)); }

  /* ---------- importing media from the phone ---------- */
  async function pickMedia(accept, multiple, opts = {}) {
    const files = await U.pickFiles(accept, multiple);
    if (!files.length) return [];
    const out = [];
    const big = files.some(f => f.size > 25 * 1048576) || files.length > 2;
    const b = big ? busy(files.length > 1 ? 'Importing media' : 'Importing', { progress: files.length > 1, text: 'Copying to phone storage…' }) : null;
    let i = 0;
    for (const f of files) {
      try {
        const kind = Media.kindOf(f);
        if (opts.kinds && !opts.kinds.includes(kind)) throw new Error(kind ? 'Here we need ' + opts.kinds.join('/') + '.' : 'This file type isn\'t supported.');
        const meta = await Media.importFile(f);
        if (meta.kind === 'video' && meta.dur > CONFIG.LIMITS.maxDuration) UI.toast('This is a long video — editing may be a little slower.', { type: 'warn' });
        out.push(meta);
      } catch (e) {
        UI.toast((f.name ? f.name.slice(0, 24) + ': ' : '') + e.message, { type: 'err', ms: 4000 });
        if (/Storage full/.test(e.message)) break;
      }
      i++;
      if (b) b.set(i / files.length, i + '/' + files.length);
    }
    if (b) b.close();
    return out;
  }

  /* ---------- .crea import ---------- */
  async function importCrea() {
    const files = await U.pickFiles('*/*', false);
    if (!files.length) return;
    const f = files[0];
    if (!/\.(crea|zip)$/i.test(f.name || '')) { UI.alert('Not a .crea file', 'Choose a .crea file shared from MemiCut.', 'alert', 'warn'); return; }
    const b = busy('Importing', { progress: true });
    try {
      const r = await Crea.importFile(f, (x) => b.set(x));
      b.close();
      if (r.kind === 'project') { UI.toast('Project imported', { type: 'ok' }); openProject(r.id); }
      else if (r.kind === 'template') { UI.toast('Template added to "Mine"', { type: 'ok' }); Nav.go('tpl', { id: r.id }); }
      else UI.toast('Preset added: ' + r.name, { type: 'ok' });
    } catch (e) { b.close(); UI.alert('Import failed', e.message, 'alert', 'err'); }
  }
  async function shareBlob(blob, name, title) {
    const r = await U.shareFile(blob, name, title);
    if (r === 'downloaded' || r === 'saved') UI.toast(U.isApp() ? 'File saved: Download/MemiCut/' + name : 'File saved: ' + name, { type: 'ok' });
    else if (r === 'failed') UI.toast(/\.crea$/.test(name) ? 'Can\'t save a .crea file here — try inside the app.' : 'Couldn\'t save the file.', { type: 'err' });
  }
  async function shareProject(id) {
    const p = (Session.p && Session.p.id === id) ? Session.p : await Projects.load(id);
    if (!p) return;
    const b = busy('Packing project', { progress: true });
    try { const r = await Crea.exportProject(p, (x) => b.set(x)); b.close(); await shareBlob(r.blob, r.name, p.name); }
    catch (e) { b.close(); UI.alert('Sharing failed', e.message, 'alert', 'err'); }
  }

  /* ---------- project card + menu ---------- */
  function projectMenu(anchor, e, after) {
    UI.menu(anchor, [
      { label: 'Open', icon: 'edit', fn: () => openProject(e.id) },
      { label: 'Rename', icon: 'text', fn: async () => { const n = await UI.prompt('Rename project', e.name, { maxLength: 60 }); if (n) { await Projects.rename(e.id, n); after && after(); } } },
      { label: 'Duplicate', icon: 'dup', fn: async () => { await Projects.duplicate(e.id); UI.toast('Copy created', { type: 'ok' }); after && after(); } },
      { label: 'Share (.crea)', icon: 'share', fn: () => shareProject(e.id) },
      { label: 'Export video', icon: 'export', fn: () => openProject(e.id, { tool: 'export' }) },
      { label: 'Delete', icon: 'trash', danger: true, fn: async () => { if (await UI.confirm('Delete project?', '"' + e.name + '" will be deleted permanently.', 'Delete', true)) { await Projects.remove(e.id); UI.toast('Deleted'); after && after(); } } },
    ]);
  }
  function projectCard(e, opts = {}) {
    const th = h('div', { class: 'pthumb' }, e.thumb ? h('img', { src: e.thumb, alt: '' }) : ic('film'), h('span', { class: 'dur', text: U.dur(e.dur) }));
    const more = h('button', { class: 'ibtn sm', 'aria-label': 'Options: ' + e.name, onclick: (ev) => { ev.stopPropagation(); projectMenu(more, e, opts.onChange); } }, ic('morev'));
    const card = h('div', { class: 'card pcard' + (opts.selected ? ' selected' : ''), role: 'button', tabindex: '0', 'aria-label': 'Open ' + e.name },
      th,
      h('div', { class: 'grow', style: 'min-width:0' },
        h('div', { class: 'li-t ell', text: e.name }),
        h('div', { class: 'pmeta' },
          h('span', null, ic('ratio', 'xs'), ratioLabel(e.w, e.h)), h('span', null, ic('clock', 'xs'), ago(e.updatedAt)),
          h('span', null, ic('layers', 'xs'), (e.layers || 0) + ' layers'), h('span', { class: e.mode === 'motion' ? 'mode-badge-motion badge' : '' }, e.mode === 'motion' ? 'Motion' : e.mode === 'pro' ? 'Pro' : 'Simple'))),
      opts.select ? h('div', { class: 'sel' }, ic('check', 'xs')) : more);
    let lp = null, sx = 0, sy = 0, long = false;
    card.addEventListener('pointerdown', (ev) => { long = false; sx = ev.clientX; sy = ev.clientY; if (opts.onLong) lp = setTimeout(() => { long = true; U.haptic(15); opts.onLong(e); }, 500); });
    const cancel = () => { clearTimeout(lp); lp = null; };
    card.addEventListener('pointermove', (ev) => { if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 10) cancel(); });
    card.addEventListener('pointerup', cancel); card.addEventListener('pointercancel', cancel);
    card.addEventListener('click', () => { if (long) return; if (opts.onTap) opts.onTap(e); else openProject(e.id); });
    card.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); card.click(); } });
    return card;
  }

  /* ---------- new project sheet ---------- */
  function ratioChips(value, onChange) {
    const wrap = h('div', { class: 'ratio-chips', role: 'radiogroup', 'aria-label': 'Aspect ratio' });
    const render = (v) => {
      wrap.innerHTML = '';
      Object.keys(Cat.RATIOS).forEach(k => {
        const [a, b] = Cat.RATIOS[k], s = 34 / Math.max(a, b);
        wrap.appendChild(h('button', { class: 'rchip' + (k === v ? ' on' : ''), role: 'radio', 'aria-checked': String(k === v), onclick: () => { render(k); onChange(k); } },
          h('div', { class: 'rbox', style: { width: Math.round(a * s) + 'px', height: Math.round(b * s) + 'px' } }), h('span', { text: k }), h('span', { class: 't-cap', text: RLABEL[k] })));
      });
    };
    render(value);
    wrap.set = render;
    return wrap;
  }
  function newProjectSheet(preset = {}) {
    const d = Settings.get('defaultProject');
    let ratio = preset.ratio || d.ratio, res = d.res, fps = d.fps, bg = d.bg, mode = Settings.get('defaultMode');
    const name = h('input', { class: 'input', maxlength: 60, placeholder: 'Project name', 'aria-label': 'Project name' });
    Projects.nextName().then(n => { name.placeholder = n; });
    const tierWarn = h('div', { class: 'err-text hidden', text: '4K editing may be slow on this phone. 1080p is recommended.' });
    const resSeg = UI.seg([{ value: 720, label: '720p' }, { value: 1080, label: '1080p' }, { value: 1440, label: '2K' }, { value: 2160, label: '4K' }], res, (v) => { res = v; tierWarn.classList.toggle('hidden', !(v >= 2160 && (Settings.get('deviceTier') || U.deviceTier()) !== 'high')); });
    const body = h('div', { class: 'col', style: 'gap:16px' },
      UI.field('Name', name),
      UI.field('Size', ratioChips(ratio, (v) => { ratio = v; })),
      UI.field('Resolution', h('div', { class: 'col' }, resSeg, tierWarn)),
      UI.field('Frame rate', UI.chips(Cat.FPS.map(f => ({ value: f, label: f + ' fps' })), fps, (v) => { fps = v; }, { style: 'padding:2px 0' })),
      UI.field('Background', UI.colorRow(bg, (v) => { bg = v; }, Cat.BG_SWATCHES)),
      IS_LITE ? null : UI.field('Mode', h('div', { class: 'col' }, UI.seg([{ value: 'simple', label: 'Simple' }, { value: 'pro', label: 'Pro' }, { value: 'motion', label: 'Motion' }], mode === 'motion' ? 'motion' : mode, (v) => { mode = v; }),
        h('div', { class: 't-cap muted', text: 'Simple: fewer buttons, fast edits. Pro: keyframes, blending, curves — the works. Motion: everything plus Motion Lab, XML/CC and 16-effect stacks.' }))));
    let creating = false;
    const go = h('button', { class: 'btn primary block', onclick: async () => {
      if (creating) return; creating = true;
      try {
        const p = await Projects.create({ name: name.value.trim() || name.placeholder, ratio, res, fps, bg, mode });
        sh.close();
        setTimeout(() => openProject(p.id, { fresh: true }), 40);
      } catch (e) { creating = false; UI.toast('Couldn\'t create project: ' + e.message, { type: 'err' }); }
    } }, ic('plus'), 'Create project');
    const sh = UI.sheet({ title: 'New project', body, footer: go });
    return sh;
  }

  /* =================================================================
     HOME
     ================================================================= */
  Nav.register('home', () => {
    const scroll = h('div', { class: 'scroll' });
    const el = h('div', null,
      h('div', { class: 'topbar' },
        h('div', { class: 'brand' }, logo(32), h('div', { class: 'wordmark', html: 'Memi<b>Cut</b>' })),
        h('button', { class: 'ibtn', 'aria-label': 'Settings', onclick: () => Nav.go('settings') }, ic('settings'))),
      scroll, bottomNav('home'));
    const banners = h('div');
    const recent = h('div');
    const bubbles = h('div', { class: 'bubbles' });
    const tile = (icon, label, fn, hl) => h('button', { class: 'qtile' + (hl ? ' hl' : ''), onclick: fn }, h('div', { class: 'q-ic' }, ic(icon)), h('div', { class: 'q-t', text: label }));
    U.append(scroll, [
      banners,
      h('button', { class: 'create-card', style: 'margin-top:8px', onclick: () => newProjectSheet() }, h('span', { class: 'plus' }, ic('plus')), 'New Project'),
      h('div', { class: 'quick' },
        tile('layout', 'Templates', () => Nav.tab('templates')),
        tile('bulb', 'Idea Finder', () => Nav.go('idea'), true),
        tile('captions', 'Auto Captions', () => AIScreens.captionsFromHub()),
        IS_LITE ? null : tile('wand', 'BG Remover', () => Nav.go('bgremove')),
        IS_LITE ? null : tile('upscale', 'Upscaler', () => Nav.go('upscale')),
        tile('fileimp', 'Import .crea', () => importCrea())),
      h('div', { class: 'section-h' }, h('h2', { text: 'Trending templates' }), h('button', { class: 'link', onclick: () => Nav.tab('templates') }, 'See all')),
      bubbles,
      h('div', { class: 'section-h' }, h('h2', { text: 'Recent projects' }), h('button', { class: 'link', onclick: () => Nav.tab('projects') }, 'See all')),
      recent,
      h('div', { style: 'height:16px' }),
    ]);
    function renderBanners() {
      banners.innerHTML = '';
      if (DB.isMemory()) banners.appendChild(UI.banner('err', 'alert', 'Storage isn\'t available — projects won\'t be saved when the app closes.'));
      if (!U.online()) banners.appendChild(UI.banner('warn', 'offline', 'You\'re offline. Editor, templates and offline AI tools still work; Idea Finder and Captions need internet.'));
    }
    async function renderRecent() {
      const list = (await Projects.list()).slice(0, 5);
      recent.innerHTML = '';
      if (!list.length) { recent.appendChild(UI.empty('film', 'No projects yet. Make your first video — from a template or a blank project.', h('button', { class: 'btn primary', onclick: () => newProjectSheet() }, ic('plus'), 'New project'))); return; }
      list.forEach(e => recent.appendChild(projectCard(e, { onChange: renderRecent })));
    }
    async function renderBubbles() {
      const tr = Templates.builtIn().filter(t => ['trending', 'intro', 'beat'].includes(t.cat)).slice(0, 8);
      bubbles.innerHTML = '';
      tr.forEach(t => {
        const inner = h('div', { class: 'b-in' }, ic('layout'));
        bubbles.appendChild(h('button', { class: 'bubble', 'aria-label': 'Template ' + t.name, onclick: () => Nav.go('tpl', { id: t.id }) }, h('div', { class: 'b-ring' }, inner), h('span', { text: t.name })));
        Templates.thumb(t.id).then(u => { if (u) { inner.innerHTML = ''; inner.appendChild(h('img', { src: u, alt: '' })); } }).catch(() => { });
      });
    }
    const offs = [];
    return {
      el,
      mount() {
        renderBanners(); renderRecent(); renderBubbles();
        offs.push(Projects.on('change', U.debounce(renderRecent, 200)));
        const on = () => renderBanners();
        window.addEventListener('online', on); window.addEventListener('offline', on);
        offs.push(() => { window.removeEventListener('online', on); window.removeEventListener('offline', on); });
      },
      unmount() { offs.forEach(f => f()); },
    };
  });

  /* =================================================================
     PROJECTS
     ================================================================= */
  Nav.register('projects', () => {
    let entries = [], query = '', sort = KV.get('projSort', 'recent'), selecting = false;
    const selected = new Set();
    const listEl = h('div', { style: 'padding-top:8px' });
    const search = h('input', { class: 'input', type: 'search', placeholder: 'Project dhundo…', 'aria-label': 'Search projects' });
    const searchRow = h('div', { class: 'pad hidden', style: 'padding-bottom:8px' }, search);
    const selBar = h('div', { class: 'row hidden', style: 'flex:none;height:56px;padding:0 8px 0 16px;background:var(--surface);border-top:1px solid var(--border)' });
    const sortBtn = h('button', { class: 'ibtn', 'aria-label': 'Sort', onclick: () => UI.menu(sortBtn, [
      { label: 'Recent first', icon: 'clock', fn: () => setSort('recent') }, { label: 'Name (A-Z)', icon: 'sort', fn: () => setSort('name') }, { label: 'Longest first', icon: 'film', fn: () => setSort('dur') }]) }, ic('sort'));
    const el = h('div', null,
      h('div', { class: 'topbar' }, h('div', { class: 'title', text: 'Projects' }),
        h('button', { class: 'ibtn', 'aria-label': 'Search', onclick: () => { searchRow.classList.toggle('hidden'); if (!searchRow.classList.contains('hidden')) search.focus(); else { search.value = ''; query = ''; render(); } } }, ic('search')),
        h('button', { class: 'ibtn', 'aria-label': 'Import .crea', onclick: importCrea }, ic('fileimp')), sortBtn),
      searchRow, h('div', { class: 'scroll' }, listEl), selBar, bottomNav('projects'));
    search.addEventListener('input', U.debounce(() => { query = search.value.trim().toLowerCase(); render(); }, 150));
    function setSort(s) { sort = s; KV.set('projSort', s); render(); }
    function renderSel() {
      selBar.classList.toggle('hidden', !selecting);
      selBar.innerHTML = '';
      if (!selecting) return;
      U.append(selBar, [h('div', { class: 'grow t-head', text: selected.size + ' selected' }),
        h('button', { class: 'btn ghost sm', onclick: () => { selecting = false; selected.clear(); render(); } }, 'Cancel'),
        h('button', { class: 'btn danger sm', disabled: !selected.size, onclick: async () => {
          if (!selected.size) return;
          if (await UI.confirm(selected.size + ' projects — delete?', 'These will be deleted permanently.', 'Delete', true)) { await Projects.remove(Array.from(selected)); selected.clear(); selecting = false; load(); }
        } }, ic('trash', 'sm'), 'Delete')]);
    }
    function render() {
      let list = entries.filter(e => !query || (e.name || '').toLowerCase().includes(query));
      if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
      else if (sort === 'dur') list.sort((a, b) => b.dur - a.dur);
      listEl.innerHTML = '';
      if (!entries.length) listEl.appendChild(UI.empty('folder', 'No projects. Create one or import a .crea file.', h('div', { class: 'row', style: 'justify-content:center;flex-wrap:wrap' },
        h('button', { class: 'btn primary', onclick: () => newProjectSheet() }, ic('plus'), 'New project'), h('button', { class: 'btn secondary', onclick: importCrea }, ic('fileimp'), 'Import'))));
      else if (!list.length) listEl.appendChild(UI.empty('search', 'No project found with that name.'));
      list.forEach(e => listEl.appendChild(projectCard(e, {
        select: selecting, selected: selected.has(e.id), onChange: load,
        onTap: selecting ? (x) => { selected.has(x.id) ? selected.delete(x.id) : selected.add(x.id); render(); } : null,
        onLong: (x) => { if (!selecting) { selecting = true; selected.add(x.id); render(); } },
      })));
      renderSel();
    }
    async function load() { entries = await Projects.list(); render(); }
    let off = null;
    return {
      el,
      mount() { load(); off = Projects.on('change', U.debounce(load, 200)); },
      unmount() { off && off(); },
      onBack() { if (selecting) { selecting = false; selected.clear(); render(); return false; } },
    };
  });

  /* =================================================================
     TEMPLATES
     ================================================================= */
  const tplMeta = new Map();
  function metaOf(id) {
    if (tplMeta.has(id)) return tplMeta.get(id);
    const d = Templates.find(id);
    if (!d) return null;
    try { const p = Templates.build(d); const m = { dur: M.duration(p), slots: Templates.slots(p).length, ratio: d.ratio }; tplMeta.set(id, m); return m; } catch (e) { return null; }
  }
  function tplCard(t) {
    const m = t.builtIn ? metaOf(t.id) : { dur: t.dur || 0, slots: t.slots || 0, ratio: t.ratio };
    const tt = h('div', { class: 'tt skel' });
    const card = h('button', { class: 'tcard', 'aria-label': 'Template ' + t.name, onclick: () => Nav.go('tpl', { id: t.id }) },
      tt, h('div', { class: 'tn ell', text: t.name }), h('div', { class: 'tm', text: m ? `${m.slots} ${m.slots === 1 ? 'slot' : 'slots'} · ${U.dur(m.dur)} · ${m.ratio}` : t.ratio || '' }));
    Templates.thumb(t.id).then(u => { tt.classList.remove('skel'); tt.innerHTML = ''; if (u) tt.appendChild(h('img', { src: u, alt: '' })); else tt.appendChild(h('div', { class: 'empty', style: 'padding:20px' }, ic('layout'))); if (t.cat === 'mine') tt.appendChild(h('span', { class: 'badge accent' }, 'Mine')); })
      .catch(() => { tt.classList.remove('skel'); });
    return card;
  }
  Nav.register('templates', () => {
    let cat = KV.get('tplCat', 'all');
    const grid = h('div', { class: 'tgrid' });
    const el = h('div', null,
      h('div', { class: 'topbar' }, h('div', { class: 'title', text: 'Templates' }), h('button', { class: 'ibtn', 'aria-label': 'Import .crea template', onclick: importCrea }, ic('fileimp'))),
      UI.chips(Templates.CATS.map(c => ({ value: c.id, label: c.name })), cat, (v) => { cat = v; KV.set('tplCat', v); render(); }, { style: 'padding-bottom:12px' }),
      h('div', { class: 'scroll' }, grid), bottomNav('templates'));
    async function render() {
      grid.innerHTML = '';
      let list = [];
      const mine = (await Templates.userList()).map(r => {
        const p = r.project;
        return { id: r.id, name: r.name, cat: 'mine', ratio: r.ratio, builtIn: false, dur: p ? M.duration(M.normalize(U.clone(p))) : 0, slots: p ? M.all(p).filter(l => l.type === 'placeholder').length : 0 };
      });
      if (cat === 'mine') list = mine;
      else list = Templates.builtIn().filter(t => cat === 'all' || t.cat === cat).concat(cat === 'all' ? mine : []);
      if (!list.length) {
        grid.style.display = 'block';
        grid.appendChild(UI.empty('layout', cat === 'mine' ? 'You don\'t have any templates yet. Use "Save as template" in the editor or import a .crea file.' : 'No templates in this category.',
          cat === 'mine' ? h('button', { class: 'btn secondary', onclick: importCrea }, ic('fileimp'), 'Import .crea') : null));
        return;
      }
      grid.style.display = '';
      list.forEach(t => grid.appendChild(tplCard(t)));
    }
    return { el, mount: render };
  });

  /* ---------- template preview ---------- */
  Nav.register('tpl', ({ id }) => {
    const canvas = h('canvas', { class: 'view', 'aria-label': 'Template preview, tap to play or pause' });
    const stage = h('div', { class: 'tpreview' }, canvas);
    const titleEl = h('div', { class: 'title ell', text: 'Template' });
    const info = h('div', { class: 'col pad', style: 'gap:10px' });
    const shareBtn = h('button', { class: 'ibtn hidden', 'aria-label': 'Share template' }, ic('share'));
    const delBtn = h('button', { class: 'ibtn hidden', 'aria-label': 'Delete template' }, ic('trash'));
    const useBtn = h('button', { class: 'btn primary block', disabled: true, onclick: () => Nav.go('slotfill', { id }) }, ic('check'), 'Use template');
    const el = h('div', null,
      h('div', { class: 'topbar' }, h('button', { class: 'ibtn', 'aria-label': 'Back', onclick: () => Nav.back() }, ic('back')), titleEl, shareBtn, delBtn),
      h('div', { class: 'scroll' }, stage, info),
      h('div', { class: 'pad', style: 'flex:none;padding-top:8px;padding-bottom:calc(12px + var(--sab))' }, useBtn));
    const offs = [];
    return {
      el,
      async mount() {
        const inf = await Templates.info(id);
        if (!inf) { UI.toast('Template not found', { type: 'err' }); Nav.back(); return; }
        titleEl.textContent = inf.name;
        const [a, b] = Cat.RATIOS[inf.ratio] || [9, 16];
        const maxW = Math.min(window.innerWidth - 32, 420), maxH = window.innerHeight * 0.52;
        let w = maxW, hh = w * b / a; if (hh > maxH) { hh = maxH; w = hh * a / b; }
        stage.style.width = Math.round(w) + 'px'; stage.style.height = Math.round(hh) + 'px';
        info.appendChild(UI.banner('', 'info', 'This preview uses demo art — your clips will fill the slots.'));
        const p = await Templates.demoProject(id).catch(() => null);
        if (!p) { info.appendChild(UI.banner('err', 'alert', 'Template didn\'t load.')); return; }
        const m = Templates.slots(await Templates.getProject(id)).length;
        info.prepend(h('div', { class: 'row', style: 'flex-wrap:wrap' }, h('span', { class: 'badge red' }, m + (m === 1 ? ' slot' : ' slots')), h('span', { class: 'badge dim' }, U.dur(M.duration(p))), h('span', { class: 'badge dim' }, inf.ratio), inf.builtIn ? null : h('span', { class: 'badge accent' }, 'Mine')),
          h('p', { style: 'margin:0', text: inf.desc || '' }));
        useBtn.disabled = false;
        if (!inf.builtIn) {
          shareBtn.classList.remove('hidden'); delBtn.classList.remove('hidden');
          shareBtn.onclick = async () => { const tp = await Templates.getProject(id); const bz = busy('Packing template', { progress: true }); try { const r = await Crea.exportTemplate(tp, (x) => bz.set(x)); bz.close(); shareBlob(r.blob, r.name, inf.name); } catch (e) { bz.close(); UI.alert('Sharing failed', e.message, 'alert', 'err'); } };
          delBtn.onclick = async () => { if (await UI.confirm('Delete template?', '"' + inf.name + '" will be deleted.', 'Delete', true)) { await Templates.removeUser(id); Nav.back(); } };
        }
        Player.attach(canvas, p);
        Player.setStage(stage.clientWidth, stage.clientHeight);
        offs.push(Player.on('end', () => { Player.seek(0); setTimeout(() => Player.play(), 300); }));
        canvas.addEventListener('click', () => Player.toggle());
        Player.play();
      },
      unmount() { offs.forEach(f => f()); Player.detach(); },
    };
  });

  /* ---------- slot fill ---------- */
  Nav.register('slotfill', ({ id }) => {
    let p = null, slots = [], name = 'Template';
    const chosen = new Map();
    const list = h('div', { class: 'list' });
    const status = h('div', { class: 't-label muted', style: 'text-align:center;margin-bottom:8px' });
    const createBtn = h('button', { class: 'btn primary block', disabled: true, onclick: () => create() }, ic('film'), 'Create video');
    const el = h('div', null,
      UI.topbar('Choose clips', { right: h('button', { class: 'btn ghost sm', onclick: () => autoFill() }, ic('upload', 'sm'), 'Choose together') }),
      UI.banner('', 'info', 'Add one video or photo to each slot. Longer clips are trimmed to fit.'),
      h('div', { class: 'scroll' }, list),
      h('div', { class: 'pad', style: 'flex:none;padding-top:8px;padding-bottom:calc(12px + var(--sab))' }, status, createBtn));
    function render() {
      list.innerHTML = '';
      slots.forEach((s, i) => {
        const meta = chosen.get(s.id);
        const th = h('div', { class: 's-th' }, ic(s.ph.kind === 'image' ? 'image' : 'video', 'sm'));
        if (meta) Media.thumb(meta.hash, 96).then(u => { if (u) { th.innerHTML = ''; th.appendChild(h('img', { src: u, alt: '' })); } }).catch(() => { });
        list.appendChild(h('div', { class: 'slot' + (meta ? ' done' : '') }, th,
          h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: (i + 1) + '. ' + (s.ph.label || 'Slot') }),
            h('div', { class: 'li-s ell', text: (meta ? meta.name : (s.ph.hint || (s.ph.kind === 'image' ? 'Photo' : 'Clip'))) + ' · ' + s.dur.toFixed(1) + 's' })),
          h('button', { class: 'btn ' + (meta ? 'secondary' : 'primary') + ' sm', onclick: () => pickFor(s) }, meta ? 'Change' : 'Add')));
      });
      const n = chosen.size;
      status.textContent = n + '/' + slots.length + ' slots filled';
      createBtn.disabled = n === 0;
    }
    async function pickFor(s) {
      const r = await pickMedia('video/*,image/*', false, { kinds: ['video', 'image'] });
      if (r[0]) { chosen.set(s.id, r[0]); render(); }
    }
    async function autoFill() {
      const r = await pickMedia('video/*,image/*', true, { kinds: ['video', 'image'] });
      let k = 0;
      for (const s of slots) { if (k >= r.length) break; if (!chosen.has(s.id)) chosen.set(s.id, r[k++]); }
      render();
      if (r.length > k) UI.toast((r.length - k) + ' extra files weren\'t used.');
    }
    async function create() {
      const empty = slots.filter(s => !chosen.has(s.id));
      if (empty.length) {
        const v = await UI.dialog({ title: empty.length + ' slots are empty', text: 'Empty slots will appear as placeholders in the video. Remove them or go back and fill them?', icon: 'alert', iconType: 'warn',
          actions: [{ label: 'Go back', kind: 'secondary', value: 'back' }, { label: 'Remove empty', kind: 'primary', value: 'drop' }], cancelValue: 'back' });
        if (v !== 'drop') return;
      }
      const b = busy('Creating video');
      try {
        let slow = 0, short = 0;
        for (const s of slots) {
          const meta = chosen.get(s.id);
          if (meta) { const r = Templates.fillSlot(p, s, meta); if (r.note === 'slow') slow++; if (r.note === 'short') short++; }
          else Templates.removeSlot(p, s);
        }
        p.id = U.uid('p'); p.name = name; p.createdAt = p.updatedAt = Date.now();
        await Projects.save(p);
        b.close();
        if (short) UI.toast(short + ' clips were shorter than their slots — the video got a little shorter.', { type: 'warn', ms: 4000 });
        else if (slow) UI.toast(slow + ' clips were slowed down to fit.', { ms: 3500 });
        Nav.go('editor', { id: p.id }, { replace: true });
      } catch (e) { b.close(); UI.alert('Video creation failed', e.message, 'alert', 'err'); }
    }
    return {
      el,
      async mount() {
        p = await Templates.getProject(id);
        const inf = await Templates.info(id);
        if (!p) { UI.toast('Template not found', { type: 'err' }); Nav.back(); return; }
        name = inf ? inf.name : 'Template';
        slots = Templates.slots(p);
        if (!slots.length) { // nothing to fill: open directly
          p.id = U.uid('p'); p.name = name; await Projects.save(p);
          Nav.go('editor', { id: p.id }, { replace: true }); return;
        }
        render();
      },
    };
  });

  return { bottomNav, busy, newProjectSheet, projectCard, pickMedia, importCrea, shareBlob, shareProject, openProject, ratioChips, ago, RLABEL };
})();

/* ---- 72_ai_screens.js ---- */
/* =====================================================================
   AI SCREENS — AI hub, Idea Finder, Edit Plan, Auto-Captions flow,
   Gemini key sheet, Background Remover, Image Upscaler.
   ===================================================================== */
const AIScreens = (() => {
  const { h } = U;

  /* ---------- key + readiness ---------- */
  function keySheet(after) {
    const inp = h('input', { class: 'input', type: 'password', placeholder: 'Paste AQ.… or AIza… key', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Gemini API key' });
    const err = h('div', { class: 'err-text hidden' });
    const show = h('button', { class: 'ibtn sm', 'aria-label': 'Show key', onclick: () => { inp.type = inp.type === 'password' ? 'text' : 'password'; } }, ic('eye', 'sm'));
    const status = h('div', { class: 't-cap muted' });
    AI.hasOwnKey().then(has => { status.textContent = has ? 'A key is already saved. Adding a new one replaces it.' : 'No key is saved yet.'; });
    const save = h('button', { class: 'btn primary block', onclick: async () => {
      const k = inp.value.trim();
      err.classList.add('hidden');
      if (k.length < 20 || /\s/.test(k) || !/^[\x21-\x7E]+$/.test(k)) { err.textContent = 'That key doesn\'t look right. Copy the full key from AI Studio.'; err.classList.remove('hidden'); return; }
      if (!U.online()) { err.textContent = 'Internet is needed to test the key.'; err.classList.remove('hidden'); return; }
      save.disabled = true; save.textContent = 'Testing…';
      try {
        const ok = await AI.testKey(k);
        if (!ok) throw new Error('The key didn\'t respond.');
        await AI.setKey(k);
        sh.close(); UI.toast('Key saved. AI tools are ready!', { type: 'ok' });
        after && after();
      } catch (e) { err.textContent = e.message; err.classList.remove('hidden'); save.disabled = false; save.textContent = 'Test and save'; }
    } }, 'Test and save');
    const removeBtn = h('button', { class: 'btn ghost block', onclick: async () => { if (await UI.confirm('Remove key?', 'Idea Finder and Captions won\'t work without a key.', 'Remove', true)) { await AI.removeKey(); sh.close(); UI.toast('Key removed'); } } }, ic('trash', 'sm'), 'Remove saved key');
    const body = h('div', { class: 'col', style: 'gap:14px' },
      h('p', { style: 'margin:0', text: 'Idea Finder and Auto-Captions run on Google Gemini. You can get a free Gemini key in about 2 minutes:' }),
      h('ol', { style: 'margin:0;padding-left:20px;line-height:24px' }, h('li', { text: 'Tap "Open AI Studio" below' }), h('li', { text: 'Sign in with your Google account' }), h('li', { text: 'Tap "Create API key" and copy the key' }), h('li', { text: 'Paste it here and save' })),
      h('button', { class: 'btn secondary block', onclick: () => U.openLink(CONFIG.GEMINI.KEY_GUIDE_URL) }, ic('link', 'sm'), 'Open AI Studio'),
      UI.field('Gemini API key', h('div', { class: 'row' }, h('div', { class: 'grow' }, inp), show)), err, status,
      UI.banner('', 'shield', 'Your key is saved only on this phone. Your script/audio goes straight to Google Gemini — MemiCut never receives it.'),
      removeBtn);
    AI.hasOwnKey().then(has => { if (!has) removeBtn.remove(); });
    const sh = UI.sheet({ title: 'Gemini key (free)', body, footer: save });
    return sh;
  }
  async function ensureReady(kind) {
    const r = await AI.check(kind);
    if (r.ok) return true;
    if (r.reason === 'offline') { await UI.alert('No internet', 'This feature works online. Turn on internet and try again. The rest of the editor stays offline.', 'offline', 'warn'); return false; }
    if (r.reason === 'nokey') {
      const v = await UI.dialog({ title: 'Free Gemini key needed', text: 'Add your free key once (2 minutes). After that, Idea Finder and Captions will work.', icon: 'key', actions: [{ label: 'Later', kind: 'secondary', value: false }, { label: 'Add key', kind: 'primary', value: true }], cancelValue: false });
      if (v) keySheet();
      return false;
    }
    if (r.reason === 'limit') { await UI.alert('Today\'s free limit is used up', 'Try again tomorrow, or add your own free Gemini key in Settings → AI — then there\'s no app limit.', 'clock', 'warn'); return false; }
    return false;
  }
  function saved(r, okMsg) {
    if (r === 'declined') return;
    if (r === 'failed') UI.toast('Couldn\'t save the file. Try again.', { type: 'err' });
    else UI.toast(okMsg, { type: 'ok' });
  }
  function errText(e) { return (e && e.name === 'AbortError') ? null : (e && e.message) || 'Something went wrong. Try again.'; }

  /* ---------- choose a project (for tools started from the hub) ---------- */
  async function chooseProject(title, tool) {
    const list = await Projects.list();
    const body = h('div', { class: 'col', style: 'gap:0;margin:0 -16px' });
    const sh = UI.sheet({ title, body });
    if (!list.length) {
      body.appendChild(UI.empty('film', 'First create a project with a video or voiceover.', h('button', { class: 'btn primary', onclick: () => { sh.close(); setTimeout(() => Shell.newProjectSheet(), 60); } }, ic('plus'), 'New project')));
      return;
    }
    list.slice(0, 20).forEach(e => body.appendChild(Shell.projectCard(e, { onTap: () => { sh.close(); setTimeout(() => Shell.openProject(e.id, { tool }), 60); } })));
  }
  const captionsFromHub = () => chooseProject('Captions for which project?', 'captions');
  const beatsFromHub = () => chooseProject('Beat sync for which project?', 'beats');

  /* =================================================================
     AI HUB
     ================================================================= */
  Nav.register('ai', () => {
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, h('div', { class: 'topbar' }, h('div', { class: 'title', text: 'AI Tools' }),
      h('button', { class: 'ibtn', 'aria-label': 'Gemini key', onclick: () => keySheet(render) }, ic('key'))), body, Shell.bottomNav('ai'));
    const card = (icon, title, badge, sub, fn) => h('button', { class: 'card aicard', onclick: fn },
      h('div', { class: 'ai-ic' }, ic(icon)), h('div', { class: 'grow' }, h('div', { class: 'ai-t' }, title, h('span', { class: 'badge ' + (badge === 'Online' ? 'dim' : 'ok') }, badge === 'Online' ? 'Online' : 'Offline')), h('div', { class: 'ai-s', text: sub })), ic('chevr', 'sm'));
    async function render() {
      body.innerHTML = '';
      if (!U.online()) body.appendChild(UI.banner('warn', 'offline', IS_LITE ? 'You\'re offline. Beat Sync still works; Idea Finder and Captions need internet.' : 'You\'re offline. BG Remover, Upscaler and Beat Sync still work.'));
      const own = await AI.hasOwnKey();
      if (!own && !CONFIG.GEMINI.SHARED_KEY) body.appendChild(UI.banner('', 'key', h('span', null, 'Add a free Gemini key for Idea Finder and Captions. ', h('button', { class: 'link', style: 'min-height:0;padding:0', onclick: () => keySheet(render) }, 'Add key'))));
      const hubCards = [
        card('bulb', 'Idea Finder', 'Online', 'Paste your script → get an edit idea, effect, SFX and a ready project for every line.', () => Nav.go('idea')),
        card('captions', 'Auto Captions', 'Online', 'Captions in Hinglish, Hindi or English — word timing and 6 styles.', captionsFromHub),
        card('wand', 'Background Remover', 'Offline', 'Remove a photo\'s background in one tap. Fine-tune with the brush.', () => Nav.go('bgremove')),
        ...(IS_LITE ? [] : [
          card('upscale', 'Image Upscaler', 'Offline', 'Make photos 2× or 4× sharper and bigger.', () => Nav.go('upscale')),
        ]),
        card('beat', 'Beat Sync', 'Offline', 'Find music beats, then auto-cut and add effects on the beat.', beatsFromHub),
      ];
      U.append(body, [h('div', { style: 'height:8px' }), ...hubCards]);
      const u = AI.usage();
      const usage = h('div', { class: 'card usage' },
        h('div', { class: 't-label', text: 'Today\'s AI usage' }),
        own ? h('div', { class: 'muted', style: 'font-size:13px;margin-top:4px', text: 'Your own key is active — use it up to Google\'s free limits. (Ideas: ' + u.idea + ', Captions: ' + u.captions + ')' })
          : CONFIG.GEMINI.SHARED_KEY ? h('div', { class: 'muted', style: 'font-size:13px;margin-top:4px', text: `Idea Finder ${u.idea}/${CONFIG.GEMINI.DAILY_LIMIT_IDEA} · Captions ${u.captions}/${CONFIG.GEMINI.DAILY_LIMIT_CAPTIONS}` })
            : h('div', { class: 'muted', style: 'font-size:13px;margin-top:4px', text: 'Your usage count appears here once a key is added.' }));
      body.appendChild(usage);
    }
    const on = () => render();
    return { el, mount() { render(); window.addEventListener('online', on); window.addEventListener('offline', on); }, unmount() { window.removeEventListener('online', on); window.removeEventListener('offline', on); } };
  });

  /* =================================================================
     IDEA FINDER
     ================================================================= */
  const STYLES = [{ value: 'fast and energetic', label: 'Energetic' }, { value: 'cinematic', label: 'Cinematic' }, { value: 'funny', label: 'Funny' }, { value: 'informative', label: 'Informative' }, { value: 'storytelling', label: 'Story' }, { value: 'clean and minimal', label: 'Minimal' }];
  const SAMPLE = 'Did you know 90% of people make this editing mistake?\nThey waste the first 3 seconds of their video.\nOnly a strong hook keeps people watching.\nSo from today, lead with your most interesting point.\nAnd don\'t forget to ask them to follow at the end!';
  async function savePlan(plan, script) {
    const id = U.uid('plan');
    plan.id = id; plan.script = script; plan.at = Date.now();
    await DB.put('lib', 'plan:' + id, plan);
    const ks = (await DB.keys('lib', 'plan:')).sort();
    if (ks.length > 12) { const all = await DB.list('lib', 'plan:'); all.sort((a, b) => a.value.at - b.value.at); for (const x of all.slice(0, all.length - 12)) await DB.del('lib', x.key); }
    return id;
  }
  Nav.register('idea', () => {
    const d = KV.get('ideaForm', {});
    let format = d.format || '9:16', style = d.style || 'fast and energetic', lang = d.lang || 'auto';
    const ta = h('textarea', { class: 'input', rows: 8, maxlength: CONFIG.LIMITS.maxScript, placeholder: 'Paste your script here… (each line = one scene)', 'aria-label': 'Script' });
    ta.value = KV.get('ideaDraft', '');
    const counter = h('div', { class: 'counter' });
    const err = h('div', { class: 'err-text hidden' });
    const goal = h('input', { class: 'input', maxlength: 120, placeholder: 'Goal (optional) — e.g. grow followers', 'aria-label': 'Goal' });
    goal.value = d.goal || '';
    const updCount = () => { counter.textContent = ta.value.length + ' / ' + CONFIG.LIMITS.maxScript; KV.set('ideaDraft', ta.value); };
    ta.addEventListener('input', () => { updCount(); err.classList.add('hidden'); });
    updCount();
    const recent = h('div');
    const btn = h('button', { class: 'btn primary block', onclick: run }, ic('sparkles'), 'Generate ideas');
    const form = h('div', { class: 'col pad', style: 'gap:16px;padding-top:4px' },
      UI.field('Script', h('div', { class: 'col', style: 'gap:6px' }, ta, h('div', { class: 'row' },
        h('button', { class: 'btn ghost sm', onclick: async () => { try { const t = await navigator.clipboard.readText(); if (t) { ta.value = t.slice(0, CONFIG.LIMITS.maxScript); updCount(); } } catch (e) { UI.toast('Clipboard permission was denied — long-press and paste.'); } } }, ic('paste', 'sm'), 'Paste'),
        h('button', { class: 'btn ghost sm', onclick: () => { ta.value = SAMPLE; updCount(); } }, ic('book', 'sm'), 'Example'),
        h('div', { class: 'grow' }), counter), err)),
      UI.field('Format', UI.chips([{ value: '9:16', label: '9:16 Reels/Shorts' }, { value: '16:9', label: '16:9 YouTube' }, { value: '1:1', label: '1:1 Post' }], format, (v) => { format = v; }, { style: 'padding:2px 0' })),
      UI.field('Style', UI.chips(STYLES, style, (v) => { style = v; }, { style: 'padding:2px 0' })),
      UI.field('Language', UI.chips([{ value: 'auto', label: 'Auto' }, { value: 'hinglish', label: 'Hinglish' }, { value: 'hindi', label: 'Hindi' }, { value: 'english', label: 'English' }], lang, (v) => { lang = v; }, { style: 'padding:2px 0' })),
      UI.field('Goal', goal), btn, recent);
    const loading = h('div', { class: 'col pad hidden', style: 'gap:12px;padding-top:12px' });
    const el = h('div', null, UI.topbar('Idea Finder'), h('div', { class: 'scroll' }, form, loading));
    let ctl = null;
    async function run() {
      const script = ta.value.trim();
      if (script.length < 20) { err.textContent = 'Write a slightly longer script (at least 20 characters).'; err.classList.remove('hidden'); ta.focus(); return; }
      KV.set('ideaForm', { format, style, lang, goal: goal.value.trim() });
      if (!(await ensureReady('idea'))) return;
      ctl = new AbortController();
      form.classList.add('hidden'); loading.classList.remove('hidden');
      loading.innerHTML = '';
      U.append(loading, [h('div', { class: 'row' }, h('div', { class: 'spin' }), h('div', { class: 'grow', text: 'AI is reading your script… (10–30 sec)' })),
        h('div', { class: 'skel', style: 'height:120px' }), h('div', { class: 'skel', style: 'height:120px' }), h('div', { class: 'skel', style: 'height:120px' }),
        h('button', { class: 'btn secondary block', onclick: () => ctl && ctl.abort() }, 'Cancel')]);
      try {
        const plan = await AI.ideaPlan({ script, format, style, language: lang, goal: goal.value.trim() }, ctl.signal);
        const id = await savePlan(plan, script);
        Nav.go('plan', { id });
      } catch (e) {
        const m = errText(e);
        if (m) UI.alert('No ideas returned', m, 'alert', 'err');
        form.classList.remove('hidden'); loading.classList.add('hidden');
      } finally { ctl = null; }
    }
    async function renderRecent() {
      const all = (await DB.list('lib', 'plan:')).map(x => x.value).filter(Boolean).sort((a, b) => b.at - a.at).slice(0, 5);
      recent.innerHTML = '';
      if (!all.length) return;
      recent.appendChild(h('div', { class: 'lbl', style: 'margin:8px 0' }, 'Pichle plans'));
      const list = h('div', { class: 'card list' });
      all.forEach(pl => list.appendChild(h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: () => Nav.go('plan', { id: pl.id }) },
        h('div', { class: 'li-ic' }, ic('list', 'sm')), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: pl.title }), h('div', { class: 'li-s', text: pl.scenes.length + ' scenes · ' + Shell.ago(pl.at) })), ic('chevr', 'sm'))));
      recent.appendChild(list);
    }
    return { el, mount: renderRecent, onBack() { if (ctl) { ctl.abort(); return false; } } };
  });

  /* =================================================================
     EDIT PLAN
     ================================================================= */
  const nameOf = (o, id) => (id && id !== 'none' && o[id] ? o[id].name : '—');
  function planText(pl) {
    const lines = [pl.title, '', 'HOOK: ' + pl.hook.idea, 'On-screen: ' + pl.hook.onScreenText, ''];
    pl.scenes.forEach((s, i) => { lines.push(`${i + 1}. "${s.line}"`, `   Visual: ${s.visual}`, `   B-roll: ${s.bRoll}`, `   Text: ${nameOf(Cat.TEXT_ANIMS, s.textAnimationId)} | Effect: ${nameOf(Cat.EFFECTS, s.effectId)} | SFX: ${nameOf(Cat.SFX, s.sfxId)} | Transition: ${nameOf(Cat.TRANSITIONS, s.transitionId)}`, ''); });
    if (pl.musicMood) lines.push('Music: ' + pl.musicMood);
    pl.tips.forEach(t => lines.push('• ' + t));
    return lines.join('\n');
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); UI.toast('Copied', { type: 'ok' }); }
    catch (e) { const ta = h('textarea', { style: 'position:fixed;left:-999px' }); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); UI.toast('Copied', { type: 'ok' }); } catch (e2) { UI.toast('Copy failed', { type: 'err' }); } ta.remove(); }
  }
  Nav.register('plan', ({ id }) => {
    let pl = null;
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Edit Plan', { right: h('button', { class: 'ibtn', 'aria-label': 'Copy plan', onclick: () => pl && copyText(planText(pl)) }, ic('copy')) }), body,
      h('div', { class: 'pad', style: 'flex:none;padding-top:8px;padding-bottom:calc(12px + var(--sab))' }, h('button', { class: 'btn primary block', onclick: () => pl && buildSheet() }, ic('film'), 'Build project from this plan')));
    function dl(rows) { const d = h('dl'); rows.forEach(([k, v]) => { if (v) d.append(h('dt', { text: k }), h('dd', { text: v })); }); return d; }
    function sceneCard(s, i) {
      const c = h('div', { class: 'card scard' },
        h('div', { class: 'sc-h' }, h('div', { class: 'sc-n', text: String(i + 1) }), h('div', { class: 'sc-line', text: '"' + s.line + '"' })),
        dl([['Visual', s.visual], ['B-roll', s.bRoll], ['Text anim', nameOf(Cat.TEXT_ANIMS, s.textAnimationId)], ['Effect', nameOf(Cat.EFFECTS, s.effectId)], ['SFX', nameOf(Cat.SFX, s.sfxId)], ['Transition', nameOf(Cat.TRANSITIONS, s.transitionId)], ['Highlight', s.highlightWords.join(', ')]]));
      const regen = h('button', { class: 'btn secondary sm', onclick: async () => {
        if (!(await ensureReady('idea'))) return;
        regen.disabled = true; regen.textContent = 'Thinking…';
        try {
          const ns = await AI.regenScene(pl, i, Object.assign({ script: pl.script }, pl.input));
          pl.scenes[i] = ns; await DB.put('lib', 'plan:' + pl.id, pl);
          c.replaceWith(sceneCard(ns, i)); UI.toast('New idea ready', { type: 'ok' });
        } catch (e) { const m = errText(e); if (m) UI.toast(m, { type: 'err' }); regen.disabled = false; regen.textContent = 'New idea'; }
      } }, ic('refresh', 'sm'), 'New idea');
      c.appendChild(h('div', { class: 'sc-act' }, regen, h('button', { class: 'btn ghost sm', onclick: () => copyText(`"${s.line}"\nVisual: ${s.visual}\nB-roll: ${s.bRoll}`) }, ic('copy', 'sm'), 'Copy')));
      return c;
    }
    function render() {
      body.innerHTML = '';
      U.append(body, [
        h('div', { class: 'pad', style: 'padding-top:4px;padding-bottom:12px' }, h('div', { class: 't-title', text: pl.title }), h('div', { class: 'muted', style: 'font-size:13px', text: pl.scenes.length + ' scenes · ' + (pl.input.format || '') + ' · ' + (pl.language || '') })),
        h('div', { class: 'card scard hook' }, h('div', { class: 'sc-h' }, h('span', { class: 'badge red' }, ic('zap', 'xs'), 'HOOK'), h('div', { class: 'sc-line', text: pl.hook.onScreenText })),
          dl([['Idea', pl.hook.idea], ['Effect', nameOf(Cat.EFFECTS, pl.hook.effectId)], ['SFX', nameOf(Cat.SFX, pl.hook.sfxId)]])),
        pl.scenes.map(sceneCard),
        (pl.musicMood || pl.tips.length) ? h('div', { class: 'card scard' }, h('div', { class: 'sc-h' }, ic('music', 'sm'), h('div', { class: 'sc-line', text: 'Music & tips' })),
          pl.musicMood ? h('p', { style: 'margin:0 0 8px', text: 'Music mood: ' + pl.musicMood }) : null,
          h('ul', { style: 'margin:0;padding-left:18px;line-height:20px' }, pl.tips.map(t => h('li', { text: t })))) : null,
        h('div', { style: 'height:12px' }),
      ]);
    }
    function buildSheet() {
      let ratio = Cat.RATIOS[pl.input.format] ? pl.input.format : '9:16', withSfx = true, withTr = true;
      const go = h('button', { class: 'btn primary block', onclick: async () => {
        go.disabled = true;
        try {
          const p = await AI.buildProject(pl, { ratio, sfx: withSfx, transitions: withTr });
          await Projects.save(p, { touch: true });
          sh.close();
          setTimeout(() => Shell.openProject(p.id), 50);
          UI.toast('Project ready! Add your clip to each scene\'s slot.', { type: 'ok', ms: 3500 });
        } catch (e) { go.disabled = false; UI.toast(e.message, { type: 'err' }); }
      } }, ic('check'), 'Build project');
      const sh = UI.sheet({ title: 'Build project', footer: go, body: h('div', { class: 'col', style: 'gap:14px' },
        h('p', { style: 'margin:0', class: 'muted', text: 'Each scene becomes a slot (with its idea written on it) and the line appears above it with a text animation. B-roll notes are added as markers.' }),
        UI.field('Size', Shell.ratioChips(ratio, (v) => { ratio = v; })),
        h('div', { class: 'row' }, h('div', { class: 'grow', text: 'Add SFX' }), UI.switch(withSfx, (v) => { withSfx = v; }, 'Add SFX')),
        h('div', { class: 'row' }, h('div', { class: 'grow', text: 'Add transitions' }), UI.switch(withTr, (v) => { withTr = v; }, 'Add transitions'))) });
    }
    return {
      el,
      async mount() {
        pl = await DB.get('lib', 'plan:' + id);
        if (!pl) { UI.toast('Plan not found', { type: 'err' }); Nav.back(); return; }
        render();
      },
    };
  });

  /* =================================================================
     AUTO-CAPTIONS (opened from the editor)
     ctx: { p, sel (layer|null), apply(segs, opts) }
     ================================================================= */
  async function captionsFlow(ctx) {
    if (!(await ensureReady('captions'))) return;
    const has = Exporter.audioLayers(ctx.p).length > 0;
    if (!has) { UI.alert('No speech found', 'Captions need a video with sound, a voiceover or an audio layer in the project.', 'mic', 'warn'); return; }
    const o = Object.assign({ source: 'all', lang: 'auto', style: 'cap_bold_pop', maxWords: 3, pos: 'bottom' }, KV.get('capOpts', {}));
    const selOk = ctx.sel && (ctx.sel.type === 'video' || ctx.sel.type === 'audio') && ctx.sel.media;
    if (o.source === 'selected' && !selOk) o.source = 'all';
    const hasVo = ctx.p.layers.some(l => l.type === 'audio' && /voice/i.test(l.name));
    const srcOpts = [{ value: 'all', label: 'All audio' }].concat(selOk ? [{ value: 'selected', label: 'Selected clip' }] : []).concat(hasVo ? [{ value: 'voiceover', label: 'Voiceover only' }] : []);
    const go = h('button', { class: 'btn primary block' }, ic('captions'), 'Generate captions');
    const body = h('div', { class: 'col', style: 'gap:14px' },
      UI.field('Kiski awaaz?', UI.chips(srcOpts, o.source, (v) => { o.source = v; }, { style: 'padding:2px 0' })),
      UI.field('Language', UI.chips([{ value: 'auto', label: 'Auto' }, { value: 'hinglish', label: 'Hinglish (Roman)' }, { value: 'hindi', label: 'Hindi' }, { value: 'english', label: 'English' }], o.lang, (v) => { o.lang = v; }, { style: 'padding:2px 0' })),
      UI.field('Style', UI.chips(Object.keys(Cat.CAPTION_STYLES).map(k => ({ value: k, label: Cat.CAPTION_STYLES[k].name })), o.style, (v) => { o.style = v; }, { style: 'padding:2px 0' })),
      UI.field('Words per caption', UI.seg([1, 2, 3, 4, 6].map(n => ({ value: n, label: String(n) })), o.maxWords, (v) => { o.maxWords = v; })),
      UI.field('Position', UI.seg([{ value: 'top', label: 'Top' }, { value: 'middle', label: 'Middle' }, { value: 'bottom', label: 'Bottom' }], o.pos, (v) => { o.pos = v; })),
      h('div', { class: 't-cap muted', text: 'Only the audio is sent to Google Gemini to generate captions. Works up to 10 minutes.' }));
    const sh = UI.sheet({ title: 'Auto Captions', body, footer: go });
    go.onclick = async () => {
      KV.set('capOpts', o);
      const ctl = new AbortController();
      body.innerHTML = '';
      const bar = h('div', { class: 'bar' }, h('i', { style: 'width:4%' }));
      const msg = h('div', { class: 'muted', text: 'Starting…' });
      U.append(body, [h('div', { class: 'prog-wrap', style: 'padding:24px 8px' }, h('div', { class: 'spin' }), msg, h('div', { style: 'width:100%' }, bar))]);
      go.textContent = 'Cancel'; go.className = 'btn secondary block'; go.onclick = () => ctl.abort();
      try {
        const segs = await AI.captions(ctx.p, Object.assign({}, o, { layer: ctx.sel }), (f, t) => { bar.firstChild.style.width = Math.round(f * 100) + '%'; if (t) msg.textContent = t; }, ctl.signal);
        sh.close();
        if (!segs.length) { UI.alert('No speech found', 'No spoken words were found in the audio. Check the volume or choose another source.', 'mic', 'warn'); return; }
        reviewCaptions(segs, o, ctx);
      } catch (e) {
        sh.close();
        const m = errText(e); if (m) UI.alert('Captions failed', m, 'alert', 'err');
      }
    };
  }
  function reviewCaptions(segs, o, ctx) {
    const list = h('div', { class: 'caplist' });
    const render = () => {
      list.innerHTML = '';
      segs.forEach((s, i) => {
        const ta = h('textarea', { class: 'input', rows: 1, maxlength: 120, 'aria-label': 'Caption ' + (i + 1) });
        ta.value = s.text;
        ta.addEventListener('input', () => { s.text = ta.value; });
        list.appendChild(h('div', { class: 'cap' }, h('div', { class: 'cap-t', text: U.dur(s.s) + '.' + String(Math.floor((s.s % 1) * 10)) }), ta,
          h('button', { class: 'ibtn sm', 'aria-label': 'Delete caption', onclick: () => { segs.splice(i, 1); render(); } }, ic('trash', 'sm'))));
      });
    };
    render();
    const add = h('button', { class: 'btn primary block', onclick: () => {
      const clean = segs.filter(s => s.text.trim());
      if (!clean.length) { UI.toast('No captions left', { type: 'warn' }); return; }
      clean.forEach(s => { s.text = s.text.trim().replace(/\s+/g, ' '); });
      sh.close();
      ctx.apply(clean, o);
    } }, ic('check'), 'Add to video (' + segs.length + ')');
    const sh = UI.sheet({ title: 'Review captions', body: h('div', null, h('p', { class: 'muted', style: 'margin:0 0 8px;font-size:13px', text: 'Fix any wrong words here. You can also tap a caption later to edit it.' }), list), footer: add });
  }

  /* =================================================================
     BACKGROUND REMOVER
     params: { hash?, layerId? } — from the editor, Apply replaces the layer's photo
     ================================================================= */
  function stageZoom(stage, target, onTap, onStroke) {
    // pinch-zoom/pan of `target` inside `stage`; single-finger strokes forwarded
    let z = 1, tx = 0, ty = 0;
    const pts = new Map();
    let pinch = null, stroke = false, downAt = 0, moved = false, sx = 0, sy = 0;
    const apply = () => { target.style.transform = `translate(${tx}px,${ty}px) scale(${z})`; };
    const reset = () => { z = 1; tx = 0; ty = 0; apply(); };
    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button,a,input')) return;
      stage.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        if (stroke) { onStroke && onStroke('cancel'); stroke = false; }
        const [a, b] = Array.from(pts.values());
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, z, tx, ty };
      } else if (pts.size === 1) {
        downAt = performance.now(); moved = false; sx = e.clientX; sy = e.clientY;
        if (onStroke && onStroke('can')) { stroke = true; onStroke('start', e); }
      }
    });
    stage.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size >= 2) {
        const [a, b] = Array.from(pts.values());
        const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        z = U.clamp(pinch.z * d / Math.max(1, pinch.d), 1, 8);
        tx = pinch.tx + (cx - pinch.cx); ty = pinch.ty + (cy - pinch.cy);
        apply();
      } else if (stroke) onStroke('move', e);
      if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 8) moved = true;
    });
    const up = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (stroke && pts.size === 0) { stroke = false; onStroke('end', e); }
      else if (!moved && pts.size === 0 && performance.now() - downAt < 400 && onTap) onTap(e);
    };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('dblclick', reset);
    return { reset, get z() { return z; } };
  }
  /** map client coords to canvas pixel coords */
  function toCanvas(cv, e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; }
  async function pickImage() {
    const files = await U.pickFiles('image/*', false);
    if (!files.length) return null;
    const f = files[0];
    if (Media.kindOf(f) !== 'image') { UI.toast('Choose a photo (JPG/PNG).', { type: 'err' }); return null; }
    try { return await createImageBitmap(f); }
    catch (e) { try { return await U.loadImage(URL.createObjectURL(f)); } catch (e2) { UI.toast('This photo won\'t open.', { type: 'err' }); return null; } }
  }
  function applyToLayer(params, meta, label) {
    const p = Session.p;
    const f = p && params.layerId ? M.find(p, params.layerId) : null;
    if (!f) return false;
    Hist.begin(p);
    f.l.media = meta.hash;
    f.l.crop = { l: 0, t: 0, r: 0, b: 0 };
    Hist.commit(p);
    p.updatedAt = Date.now();
    Projects.save(p).catch(() => { });
    UI.toast(label, { type: 'ok' });
    return true;
  }

  Nav.register('bgremove', (params = {}) => {
    let src = null, full = null, mask = null, cut = null, view = null;
    let tool = 'none', brush = 40, tol = 32, compare = false;
    let bg = { type: 'none', color: '#FFFFFF', blur: 16, img: null };
    const undo = [];
    const stage = h('div', { class: 'toolstage checker' });
    const holder = h('div', { style: 'transform-origin:center center;display:flex' });
    stage.appendChild(holder);
    const controls = h('div', { class: 'col', style: 'gap:12px;padding:0 16px 12px' });
    const undoBtn = h('button', { class: 'ibtn', 'aria-label': 'Undo', disabled: true, onclick: () => doUndo() }, ic('undo'));
    const el = h('div', null, UI.topbar('BG Remover', { right: undoBtn }), h('div', { class: 'scroll' }, stage, controls),
      h('div', { class: 'row pad', style: 'flex:none;padding-top:8px;padding-bottom:calc(12px + var(--sab))' },
        h('button', { class: 'btn secondary grow bg-act', disabled: true, onclick: () => save() }, ic('download', 'sm'), 'Save PNG'),
        params.layerId ? h('button', { class: 'btn primary grow bg-act', disabled: true, onclick: () => apply() }, ic('check', 'sm'), 'Apply') : null));
    const setActs = (on) => el.querySelectorAll('.bg-act').forEach(b => { b.disabled = !on; });
    const vctx = () => view.getContext('2d');
    function composite(target, W, H, srcC, maskC) {
      const x = target.getContext('2d');
      x.clearRect(0, 0, W, H);
      if (compare) { x.drawImage(srcC, 0, 0, W, H); return; }
      if (bg.type === 'color') { x.fillStyle = bg.color; x.fillRect(0, 0, W, H); }
      else if (bg.type === 'blur') { const m = bg.blur * 2 * W / srcC.width; x.filter = `blur(${Math.round(bg.blur * W / srcC.width)}px)`; x.drawImage(srcC, -m, -m, W + 2 * m, H + 2 * m); x.filter = 'none'; }
      else if (bg.type === 'image' && bg.img) Media.drawCover(x, bg.img, 0, 0, W, H);
      if (tool === 'restore' && target === view) { x.globalAlpha = 0.3; x.drawImage(srcC, 0, 0, W, H); x.globalAlpha = 1; }
      const c = U.canvas(W, H), cx = c.getContext('2d');
      cx.drawImage(srcC, 0, 0, W, H);
      cx.globalCompositeOperation = 'destination-in';
      cx.imageSmoothingQuality = 'high';
      cx.drawImage(maskC, 0, 0, W, H);
      x.drawImage(c, 0, 0);
    }
    const draw = () => { if (view) composite(view, view.width, view.height, src, mask); };
    async function snapshot() { try { undo.push(await createImageBitmap(mask)); if (undo.length > 8) { const b = undo.shift(); b.close && b.close(); } } catch (e) { } undoBtn.disabled = !undo.length; }
    function doUndo() { const b = undo.pop(); if (!b) return; const x = mask.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(b, 0, 0); x.globalCompositeOperation = 'source-over'; undoBtn.disabled = !undo.length; draw(); }
    // brush
    let last = null, pre = null;
    function dab(p) {
      const x = mask.getContext('2d');
      const r = brush * (src.width / view.getBoundingClientRect().width);
      const g = x.createRadialGradient(p.x, p.y, r * 0.55, p.x, p.y, r);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.globalCompositeOperation = tool === 'erase' ? 'destination-out' : 'source-over';
      x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fill();
      x.globalCompositeOperation = 'source-over';
    }
    function strokeTo(p) {
      if (!last) { dab(p); last = p; return; }
      const r = brush * (src.width / view.getBoundingClientRect().width);
      const d = Math.hypot(p.x - last.x, p.y - last.y), step = Math.max(1, r / 4);
      for (let s = step; s <= d; s += step) dab({ x: last.x + (p.x - last.x) * s / d, y: last.y + (p.y - last.y) * s / d });
      last = p;
    }
    const drawT = U.throttle(draw, 30);
    stageZoom(stage, holder, async (e) => {
      if (!view || tool !== 'magic') return;
      const pt = toCanvas(view, e);
      await snapshot();
      const r = Tools.magicRegion(src, pt.x, pt.y, tol);
      if (r.frac > 0.9) { UI.toast('Area is too large — lower the tolerance.', { type: 'warn' }); undo.pop(); undoBtn.disabled = !undo.length; return; }
      const x = mask.getContext('2d');
      x.globalCompositeOperation = 'destination-out'; x.imageSmoothingQuality = 'high';
      x.drawImage(r.canvas, 0, 0, mask.width, mask.height);
      x.globalCompositeOperation = 'source-over';
      draw();
    }, (phase, e) => {
      if (phase === 'can') return !!view && (tool === 'erase' || tool === 'restore');
      if (phase === 'start') { pre = null; createImageBitmap(mask).then(b => { pre = b; }).catch(() => { }); last = null; strokeTo(toCanvas(view, e)); drawT(); }
      else if (phase === 'move') { strokeTo(toCanvas(view, e)); drawT(); }
      else if (phase === 'end') { if (pre) { undo.push(pre); if (undo.length > 8) undo.shift(); undoBtn.disabled = false; } last = null; draw(); }
      else if (phase === 'cancel') { if (pre) { const x = mask.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(pre, 0, 0); x.globalCompositeOperation = 'source-over'; } last = null; draw(); }
    });
    function renderControls() {
      controls.innerHTML = '';
      if (!src) return;
      const toolChips = UI.chips([{ value: 'none', label: 'View', icon: 'hand' }, { value: 'erase', label: 'Erase', icon: 'eraser' }, { value: 'restore', label: 'Restore', icon: 'brush' }, { value: 'magic', label: 'Magic', icon: 'wand' }], tool, (v) => { tool = v; renderControls(); draw(); }, { style: 'padding:2px 0' });
      const cmp = h('button', { class: 'btn secondary sm' }, ic('eye', 'sm'), 'Hold: original');
      cmp.addEventListener('pointerdown', () => { compare = true; draw(); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => cmp.addEventListener(ev, () => { if (compare) { compare = false; draw(); } }));
      U.append(controls, [toolChips,
        tool === 'erase' || tool === 'restore' ? UI.slider({ name: 'Brush', min: 8, max: 120, value: brush, unit: 'px', onInput: (v) => { brush = v; } }) : null,
        tool === 'magic' ? UI.slider({ name: 'Tolerance', min: 5, max: 90, value: tol, onInput: (v) => { tol = v; } }) : null,
        tool === 'magic' ? h('div', { class: 't-cap muted', text: 'Tap the colour area you want to remove.' }) : tool === 'none' ? h('div', { class: 't-cap muted', text: 'Zoom with two fingers. Fix edges with Erase/Restore.' }) : null,
        h('div', { class: 'row' }, cmp, h('button', { class: 'btn ghost sm', onclick: () => runAuto() }, ic('refresh', 'sm'), 'Auto again'), h('button', { class: 'btn ghost sm', onclick: () => pick() }, ic('image', 'sm'), 'Dusri photo')),
        UI.field('Background', UI.chips([{ value: 'none', label: 'Transparent' }, { value: 'color', label: 'Colour' }, { value: 'blur', label: 'Blur' }, { value: 'image', label: 'Photo' }], bg.type, async (v) => {
          if (v === 'image') { const im = await pickImage(); if (!im) { renderControls(); return; } bg.img = im; }
          bg.type = v; renderControls(); draw();
        }, { style: 'padding:2px 0' })),
        bg.type === 'color' ? UI.colorRow(bg.color, (v) => { bg.color = v; draw(); }, Cat.BG_SWATCHES) : null,
        bg.type === 'blur' ? UI.slider({ name: 'Blur', min: 2, max: 60, value: bg.blur, onInput: (v) => { bg.blur = v; drawT(); } }) : null,
      ]);
    }
    async function runAuto() {
      setActs(false);
      const prog = h('div', { class: 'prog-wrap' }, h('div', { class: 'spin' }), h('div', { class: 'muted', id: 'bgmsg', text: 'Starting…' }));
      holder.innerHTML = ''; holder.appendChild(prog);
      const msg = prog.querySelector('#bgmsg');
      try {
        mask = await Tools.removeBg(src, (s) => { msg.textContent = { engine: 'Loading AI engine…', model: 'Preparing model… (first time takes 10–30 sec)', run: 'Removing background…', done: 'Done!' }[s] || ''; });
        holder.innerHTML = '';
        view = U.canvas(src.width, src.height);
        holder.appendChild(view);
        undo.length = 0; undoBtn.disabled = true;
        draw(); renderControls(); setActs(true);
      } catch (e) {
        holder.innerHTML = '';
        holder.appendChild(UI.empty('alert', 'Couldn\'t remove background: ' + e.message, h('button', { class: 'btn primary', onclick: () => runAuto() }, 'Try again')));
      }
    }
    async function load(img) {
      full = img;
      src = Tools.fitCanvas(img, 1600);
      bg = { type: 'none', color: '#FFFFFF', blur: 16, img: null }; tool = 'none';
      await runAuto();
    }
    async function pick() { const im = await pickImage(); if (im) load(im); }
    async function finalCanvas() {
      const S = Math.min(1, 4096 / Math.max(full.width, full.height));
      const W = Math.round(full.width * S), H = Math.round(full.height * S);
      const big = U.canvas(W, H);
      big.getContext('2d').drawImage(full, 0, 0, W, H);
      const out = U.canvas(W, H);
      const was = compare; compare = false;
      composite(out, W, H, big, mask);
      compare = was;
      return out;
    }
    async function save() {
      if (!mask) return;
      const c = await finalCanvas();
      const b = await U.canvasToBlob(c, 'image/png');
      saved(await U.download(b, 'MemiCut_bg_' + Date.now() + '.png'), U.isApp() ? 'PNG saved to gallery (Pictures/MemiCut)' : 'PNG saved');
    }
    async function apply() {
      if (!mask) return;
      const bz = Shell.busy('Applying');
      try { const c = await finalCanvas(); const meta = await Tools.toMedia(c, 'bg-removed.png'); bz.close(); if (applyToLayer(params, meta, 'Background removed')) Nav.back(); }
      catch (e) { bz.close(); UI.alert('Couldn\'t apply', e.message, 'alert', 'err'); }
    }
    return {
      el,
      async mount() {
        if (params.hash) { const im = await Media.bitmap(params.hash); if (im) { load(im); return; } }
        holder.appendChild(UI.empty('wand', 'Choose a photo — AI finds the subject and removes the background. No internet needed.', h('button', { class: 'btn primary', onclick: pick }, ic('image'), 'Choose photo')));
      },
    };
  });

  /* =================================================================
     IMAGE UPSCALER
     ================================================================= */
  Nav.register('upscale', (params = {}) => {
    let src = null, out = null, scale = 2, ctl = null, split = 0.5;
    const stage = h('div', { class: 'toolstage checker' });
    const view = U.canvas(2, 2);
    const line = h('div', { class: 'ba-line hidden' }), knob = h('div', { class: 'ba-knob hidden' }, ic('moreh', 'sm'));
    const controls = h('div', { class: 'col', style: 'gap:12px;padding:0 16px 12px' });
    const footer = h('div', { class: 'row pad', style: 'flex:none;padding-top:8px;padding-bottom:calc(12px + var(--sab))' });
    const el = h('div', null, UI.topbar('Image Upscaler'), h('div', { class: 'scroll' }, stage, controls), footer);
    function drawCompare() {
      if (!out) return;
      const x = view.getContext('2d');
      x.clearRect(0, 0, view.width, view.height);
      x.drawImage(out, 0, 0, view.width, view.height);
      const sx = Math.round(view.width * split);
      x.save(); x.beginPath(); x.rect(0, 0, sx, view.height); x.clip();
      x.imageSmoothingEnabled = false;
      x.drawImage(src, 0, 0, view.width, view.height);
      x.restore();
      const r = view.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const px = r.left - sr.left + r.width * split;
      line.style.left = px + 'px'; knob.style.left = px + 'px';
    }
    let dragging = false;
    stage.addEventListener('pointerdown', (e) => { if (!out) return; dragging = true; stage.setPointerCapture(e.pointerId); move(e); });
    stage.addEventListener('pointermove', (e) => { if (dragging) move(e); });
    stage.addEventListener('pointerup', () => { dragging = false; });
    function move(e) { const r = view.getBoundingClientRect(); split = U.clamp((e.clientX - r.left) / r.width, 0, 1); drawCompare(); }
    function showSrc() {
      stage.innerHTML = '';
      view.width = src.width; view.height = src.height;
      view.getContext('2d').drawImage(src, 0, 0);
      stage.append(view, line, knob);
      line.classList.add('hidden'); knob.classList.add('hidden');
    }
    function renderControls() {
      controls.innerHTML = ''; footer.innerHTML = '';
      if (!src) return;
      if (!out) {
        const lim = Math.floor(4096 / scale);
        const inW = Math.min(src.width, Math.round(src.width * Math.min(1, lim / Math.max(src.width, src.height))));
        const inH = Math.round(inW * src.height / src.width);
        U.append(controls, [
          UI.field('How much bigger?', UI.seg([{ value: 2, label: '2× (fast)' }, { value: 4, label: '4× (best detail)' }], scale, (v) => { scale = v; renderControls(); })),
          h('div', { class: 'card', style: 'padding:12px 16px;font-size:13px' }, h('div', { text: `Input: ${src.width} × ${src.height}` }), h('div', { style: 'color:var(--secondary)', text: `Output: ${inW * scale} × ${inH * scale}` }),
            (inW < src.width) ? h('div', { class: 'muted', text: 'Photo is large; first it will shrink to ' + inW + 'px (max output 4096px).' }) : null),
          Tools.backend() === 'cpu' ? UI.banner('warn', 'clock', 'No GPU found on this phone — upscaling may take a few minutes.') : null,
        ]);
        U.append(footer, [h('button', { class: 'btn secondary', onclick: pick }, ic('image', 'sm'), 'Change'), h('button', { class: 'btn primary grow', onclick: run }, ic('upscale', 'sm'), 'Upscale')]);
      } else {
        U.append(controls, [h('div', { class: 't-cap muted', style: 'text-align:center', text: 'Left: original · Right: upscaled — slide the divider' }),
          h('div', { class: 'card', style: 'padding:12px 16px;font-size:13px', text: `Result: ${out.width} × ${out.height}` })]);
        U.append(footer, [h('button', { class: 'btn secondary grow', onclick: save }, ic('download', 'sm'), 'Save'),
          params.layerId ? h('button', { class: 'btn primary grow', onclick: apply }, ic('check', 'sm'), 'Apply') : h('button', { class: 'btn ghost', onclick: () => { out = null; showSrc(); renderControls(); } }, ic('refresh', 'sm'), 'Again')]);
      }
    }
    async function run() {
      const lim = Math.floor(4096 / scale);
      const input = Tools.fitCanvas(src, Math.min(lim, Math.max(src.width, src.height)));
      ctl = new AbortController();
      const ring = UI.ring(0), msg = h('div', { class: 'muted', text: 'Loading AI engine…' });
      controls.innerHTML = ''; footer.innerHTML = '';
      U.append(controls, [h('div', { class: 'prog-wrap', style: 'padding:16px' }, ring, msg)]);
      footer.appendChild(h('button', { class: 'btn secondary block', onclick: () => ctl && ctl.abort() }, 'Cancel'));
      const t0 = performance.now();
      try {
        await U.keepAwake(true);
        out = await Tools.upscale(input, scale, (f) => {
          ring.set(f);
          const el2 = (performance.now() - t0) / 1000;
          msg.textContent = f > 0.05 ? 'Time left: ~' + U.dur(el2 / f * (1 - f)) : 'Upscaling…';
        }, ctl.signal);
        stage.innerHTML = '';
        view.width = out.width; view.height = out.height;
        stage.append(view, line, knob);
        line.classList.remove('hidden'); knob.classList.remove('hidden');
        split = 0.5; await U.nextFrame(); drawCompare();
      } catch (e) {
        out = null;
        const m = errText(e);
        if (m) UI.alert('Upscale failed', /memory|allocate|context/i.test(m) ? 'The phone ran low on memory. Try 2× or a smaller photo.' : m, 'alert', 'err');
      } finally { ctl = null; U.keepAwake(false); renderControls(); }
    }
    async function save() {
      const b = await U.canvasToBlob(out, 'image/png');
      saved(await U.download(b, 'MemiCut_upscaled_' + scale + 'x_' + Date.now() + '.png'), U.isApp() ? 'Photo saved to gallery (Pictures/MemiCut)' : 'Photo saved');
    }
    async function apply() {
      const bz = Shell.busy('Applying');
      try { const meta = await Tools.toMedia(out, 'upscaled.png'); bz.close(); if (applyToLayer(params, meta, 'Photo upscaled')) Nav.back(); }
      catch (e) { bz.close(); UI.alert('Couldn\'t apply', e.message, 'alert', 'err'); }
    }
    async function load(img) { src = Tools.fitCanvas(img, Math.max(img.width, img.height)); out = null; showSrc(); renderControls(); }
    async function pick() { const im = await pickImage(); if (im) load(im); }
    return {
      el,
      async mount() {
        if (IS_LITE) {
          stage.style.display = 'none'; footer.innerHTML = ''; controls.innerHTML = '';
          controls.appendChild(UI.empty('sparkles', 'Image Upscaler (offline AI) is included in Memi Motion. MemiCut Lite skips the 3.5 MB AI models so the app stays small and fast.', h('button', { class: 'btn secondary', onclick: () => Nav.back() }, 'Back')));
          return;
        }
        if (params.hash) { const im = await Media.bitmap(params.hash); if (im) { load(im); return; } }
        stage.appendChild(UI.empty('upscale', 'Choose a photo — AI makes it 2× or 4× sharper. No internet needed.', h('button', { class: 'btn primary', onclick: pick }, ic('image'), 'Choose photo')));
      },
      onBack() { if (ctl) { ctl.abort(); return false; } },
    };
  });

  /* =================================================================
     REMOVE TEXT / SPEECH BUBBLE — offline brush-select + smart fill (both editions)
     ================================================================= */
  Nav.register('removetext', (params = {}) => {
    let W = 0, H = 0, work = null, sel = null, tinted = null, undoStack = [], drawing = false, lastPt = null, brush = 46;
    const stage = h('div', { class: 'toolstage checker' });
    const holder = h('div', { style: 'display:flex;max-width:100%' });
    stage.appendChild(holder);
    const view = h('canvas', { 'aria-label': 'Remove text canvas', style: 'max-width:100%;max-height:46vh;width:auto;height:auto;display:block;border-radius:12px;touch-action:none;box-shadow:0 10px 30px rgba(0,0,0,.35)' });
    const controls = h('div', { class: 'col', style: 'gap:12px;padding:0 16px 12px' });
    const pickBtn = h('button', { class: 'btn secondary', onclick: () => pick() }, ic('image', 'sm'), 'Choose panel');
    const saveBtn = h('button', { class: 'btn secondary grow', onclick: () => save() }, ic('download', 'sm'), 'Save PNG');
    const applyBtn = params.layerId ? h('button', { class: 'btn primary grow', onclick: () => apply() }, ic('check', 'sm'), 'Apply') : null;
    const footer = h('div', { class: 'row pad', style: 'flex:none;padding-top:8px;padding-bottom:calc(12px + var(--sab))' }, pickBtn, saveBtn, applyBtn);
    const el = h('div', null, UI.topbar('Remove Text / Bubble'), h('div', { class: 'scroll' }, stage, controls), footer);

    async function pick() {
      const fs = await U.pickFiles('image/*', false); if (!fs.length) return;
      const url = URL.createObjectURL(fs[0]);
      try { const img = await U.loadImage(url); setImage(img); }
      catch (e) { UI.alert('Could not open photo', e.message || 'Try JPG or PNG.', 'alert', 'err'); }
      finally { URL.revokeObjectURL(url); }
    }
    function setImage(img) {
      const maxSide = 1800;
      const sc = Math.min(1, maxSide / Math.max(img.width || img.naturalWidth || 1, img.height || img.naturalHeight || 1));
      W = Math.max(2, Math.round((img.width || img.naturalWidth || 1) * sc));
      H = Math.max(2, Math.round((img.height || img.naturalHeight || 1) * sc));
      work = U.canvas(W, H); work.getContext('2d').drawImage(img, 0, 0, W, H);
      sel = U.canvas(W, H); tinted = U.canvas(W, H);
      view.width = W; view.height = H;
      undoStack = [];
      holder.innerHTML = ''; holder.appendChild(view);
      bindPointer(); renderControls(); updateTint(); draw();
    }
    function updateTint() {
      if (!tinted || !sel) return;
      const x = tinted.getContext('2d');
      x.clearRect(0, 0, W, H); x.drawImage(sel, 0, 0);
      x.globalCompositeOperation = 'source-in'; x.fillStyle = '#FF4D6D'; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'source-over';
    }
    function draw() {
      if (!work) return;
      const x = view.getContext('2d');
      x.clearRect(0, 0, W, H); x.drawImage(work, 0, 0);
      x.globalAlpha = 0.48; x.drawImage(tinted, 0, 0); x.globalAlpha = 1;
    }
    function toImg(e) {
      const r = view.getBoundingClientRect();
      return { x: (e.clientX - r.left) / Math.max(1, r.width) * W, y: (e.clientY - r.top) / Math.max(1, r.height) * H, scale: W / Math.max(1, r.width) };
    }
    let pointerBound = false;
    function bindPointer() {
      if (pointerBound) return; pointerBound = true;
      view.addEventListener('pointerdown', (e) => {
        if (!work) return;
        drawing = true; try { view.setPointerCapture(e.pointerId); } catch (er) { }
        const p = toImg(e); lastPt = p; paint(p, p);
      });
      view.addEventListener('pointermove', (e) => {
        if (!drawing || !work) return;
        const p = toImg(e); paint(lastPt || p, p); lastPt = p;
      });
      const end = () => { drawing = false; lastPt = null; };
      view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
    }
    function paint(a, b) {
      const x = sel.getContext('2d');
      const lw = Math.max(2, brush * (b.scale || 1));
      x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke();
      x.beginPath(); x.arc(b.x, b.y, lw / 2, 0, Math.PI * 2); x.fill();
      updateTint(); draw();
    }
    function snapshotWork() {
      if (!work) return;
      const c = U.canvas(W, H); c.getContext('2d').drawImage(work, 0, 0);
      undoStack.push(c); if (undoStack.length > 4) undoStack.shift();
    }
    function clearSel() { if (!sel) return; sel.getContext('2d').clearRect(0, 0, W, H); updateTint(); draw(); }
    function undo() {
      if (!undoStack.length) { clearSel(); return; }
      const c = undoStack.pop();
      work.getContext('2d').clearRect(0, 0, W, H);
      work.getContext('2d').drawImage(c, 0, 0);
      clearSel(); draw(); UI.toast('Undone', { ms: 900 });
    }
    function autoDetectBubbles() {
      if (!work) return;
      const s = Math.min(1, 900 / Math.max(W, H));
      const sw = Math.max(1, Math.round(W * s)), sh = Math.max(1, Math.round(H * s));
      const sm = U.canvas(sw, sh), sx = sm.getContext('2d', { willReadFrequently: true });
      sx.drawImage(work, 0, 0, sw, sh);
      const sd = sx.getImageData(0, 0, sw, sh).data;
      const white = new Uint8Array(sw * sh);
      for (let i = 0; i < sw * sh; i++) {
        const r = sd[i * 4], g = sd[i * 4 + 1], b = sd[i * 4 + 2];
        if (r > 218 && g > 218 && b > 218 && Math.max(r, g, b) - Math.min(r, g, b) < 34) white[i] = 1;
      }
      const vis = new Uint8Array(sw * sh), maskSmall = new Uint8Array(sw * sh);
      let bubbles = 0;
      const stack = [];
      for (let start = 0; start < sw * sh; start++) {
        if (!white[start] || vis[start]) continue;
        stack.length = 0; stack.push(start); vis[start] = 1;
        const pix = []; let minx = sw, maxx = 0, miny = sh, maxy = 0, touch = false;
        while (stack.length) {
          const p = stack.pop(); pix.push(p);
          const x = p % sw, y = (p - x) / sw;
          if (x < 3 || y < 3 || x > sw - 4 || y > sh - 4) touch = true;
          if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y;
          if (x > 0 && white[p - 1] && !vis[p - 1]) { vis[p - 1] = 1; stack.push(p - 1); }
          if (x < sw - 1 && white[p + 1] && !vis[p + 1]) { vis[p + 1] = 1; stack.push(p + 1); }
          if (y > 0 && white[p - sw] && !vis[p - sw]) { vis[p - sw] = 1; stack.push(p - sw); }
          if (y < sh - 1 && white[p + sw] && !vis[p + sw]) { vis[p + sw] = 1; stack.push(p + sw); }
        }
        const area = sw * sh;
        const cnt = pix.length;
        if (touch || cnt < area * 0.00035 || cnt > area * 0.20) continue;
        // need dark ink/border pixels inside bounding box
        let dark = 0;
        for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
          const q = y * sw + x;
          if (white[q]) continue;
          const lum = 0.299 * sd[q * 4] + 0.587 * sd[q * 4 + 1] + 0.114 * sd[q * 4 + 2];
          if (lum < 135) dark++;
        }
        if (dark < 6) continue;
        const bw = maxx - minx + 1, bh = maxy - miny + 1;
        if (bw < 8 || bh < 8) continue;
        // Select the whole bubble area (ellipse + small margin) so text, outline & tail are removed together
        const cx = (minx + maxx) / 2, cy = (miny + maxy) / 2;
        const rx = Math.max(3, (maxx - minx + 1) / 2 * 1.12 + 2), ry = Math.max(3, (maxy - miny + 1) / 2 * 1.12 + 2);
        const yA = Math.max(0, Math.floor(cy - ry)), yB = Math.min(sh - 1, Math.ceil(cy + ry));
        const xA = Math.max(0, Math.floor(cx - rx)), xB = Math.min(sw - 1, Math.ceil(cx + rx));
        for (let yy = yA; yy <= yB; yy++) for (let xx = xA; xx <= xB; xx++) {
          const dxn = (xx - cx) / rx, dyn = (yy - cy) / ry;
          if (dxn * dxn + dyn * dyn <= 1) maskSmall[yy * sw + xx] = 1;
        }
        bubbles++;
      }
      if (!bubbles) { UI.toast('No white bubbles auto-detected — brush over the dialogue/bubble manually.', { type: 'warn', ms: 2800 }); return; }
      const mc = U.canvas(sw, sh), mx = mc.getContext('2d');
      const id = mx.createImageData(sw, sh);
      for (let i = 0; i < sw * sh; i++) if (maskSmall[i]) { id.data[i * 4] = 255; id.data[i * 4 + 1] = 255; id.data[i * 4 + 2] = 255; id.data[i * 4 + 3] = 255; }
      mx.putImageData(id, 0, 0);
      const sx2 = sel.getContext('2d'); sx2.imageSmoothingEnabled = true; sx2.imageSmoothingQuality = 'high';
      sx2.drawImage(mc, 0, 0, W, H);
      updateTint(); draw();
      UI.toast(bubbles + ' bubble' + (bubbles > 1 ? 's' : '') + ' selected — brush to adjust, then “Erase selected”.', { type: 'ok', ms: 2800 });
    }
    function eraseSelected() {
      if (!work) return;
      const sd = sel.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
      const mask = new Uint8Array(W * H); let count = 0;
      for (let i = 0; i < W * H; i++) if (sd[i * 4 + 3] > 25) { mask[i] = 1; count++; }
      if (!count) { UI.toast('Select the dialogue text or bubble first (brush or Auto-detect).', { type: 'warn' }); return; }
      snapshotWork();
      const wctx = work.getContext('2d', { willReadFrequently: true });
      const img = wctx.getImageData(0, 0, W, H), d = img.data;
      const orig = new Uint8ClampedArray(d);
      const hFilled = new Uint8Array(W * H);
      // horizontal interpolation per run
      for (let y = 0; y < H; y++) {
        let x = 0;
        while (x < W) {
          if (!mask[y * W + x]) { x++; continue; }
          const x0 = x; while (x < W && mask[y * W + x]) x++;
          const x1 = x; // [x0,x1)
          const hasL = x0 > 0, hasR = x1 < W;
          if (!hasL && !hasR) continue;
          const li = (y * W + x0 - 1) * 4, ri = (y * W + x1) * 4;
          for (let xx = x0; xx < x1; xx++) {
            const t = (xx - x0 + 1) / (x1 - x0 + 1);
            const idx = (y * W + xx) * 4;
            for (let c = 0; c < 3; c++) {
              const lc = hasL ? orig[li + c] : orig[ri + c];
              const rc = hasR ? orig[ri + c] : orig[li + c];
              d[idx + c] = lc + (rc - lc) * t;
            }
            hFilled[y * W + xx] = 1;
          }
        }
      }
      // vertical interpolation per run + merge
      for (let x = 0; x < W; x++) {
        let y = 0;
        while (y < H) {
          if (!mask[y * W + x]) { y++; continue; }
          const y0 = y; while (y < H && mask[y * W + x]) y++;
          const y1 = y;
          const hasU = y0 > 0, hasD = y1 < H;
          if (!hasU && !hasD) continue;
          const ui = ((y0 - 1) * W + x) * 4, di = (y1 * W + x) * 4;
          for (let yy = y0; yy < y1; yy++) {
            const t = (yy - y0 + 1) / (y1 - y0 + 1);
            const idx = (yy * W + x) * 4;
            for (let c = 0; c < 3; c++) {
              const uc = hasU ? orig[ui + c] : orig[di + c];
              const dc = hasD ? orig[di + c] : orig[ui + c];
              const v = uc + (dc - uc) * t;
              d[idx + c] = hFilled[yy * W + x] ? Math.round((d[idx + c] + v) / 2) : Math.round(v);
            }
          }
        }
      }
      // smooth seams inside masked region (2 passes)
      for (let pass = 0; pass < 2; pass++) {
        const tmp = new Uint8ClampedArray(d);
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
          if (!mask[y * W + x]) continue;
          const idx = (y * W + x) * 4;
          for (let c = 0; c < 3; c++) {
            const a = tmp[idx - 4 + c], b = tmp[idx + 4 + c], u = tmp[idx - W * 4 + c], v = tmp[idx + W * 4 + c];
            d[idx + c] = Math.round((tmp[idx + c] * 2 + a + b + u + v) / 6);
          }
        }
      }
      wctx.putImageData(img, 0, 0);
      clearSel(); draw();
      UI.toast('Dialogue / bubble removed ✓', { type: 'ok', ms: 1800 });
    }
    function renderControls() {
      controls.innerHTML = '';
      if (!work) return;
      const brushS = UI.slider({ name: 'Brush size', min: 8, max: 120, step: 2, value: brush, unit: 'px', onInput: (v) => { brush = +v; } });
      const row1 = h('div', { class: 'row', style: 'flex-wrap:wrap;gap:8px' },
        h('button', { class: 'btn secondary sm', onclick: () => autoDetectBubbles() }, ic('wand', 'sm'), 'Auto-detect bubbles'),
        h('button', { class: 'btn ghost sm', onclick: () => clearSel() }, ic('refresh', 'sm'), 'Clear'),
        h('button', { class: 'btn ghost sm', onclick: () => undo() }, ic('undo', 'sm'), 'Undo'));
      const erase = h('button', { class: 'btn primary block', onclick: () => eraseSelected() }, ic('brush', 'sm'), 'Erase selected');
      controls.append(h('div', { class: 't-cap muted', style: 'line-height:17px', text: 'Brush over the dialogue text or whole speech bubble (painted red). Auto-detect finds white bubbles with text; brush to add/expand. “Erase selected” fills the area with surrounding art — works offline.' }), brushS, row1, erase);
    }
    async function save() {
      if (!work) return;
      try {
        const blob = await U.canvasToBlob(work, 'image/png');
        saved(await U.download(blob, 'cleaned-panel_' + Date.now() + '.png'), U.isApp() ? 'PNG saved to gallery (Pictures/MemiCut)' : 'Cleaned PNG saved');
      } catch (e) { UI.alert('Save failed', e.message || 'Could not save PNG.', 'alert', 'err'); }
    }
    async function apply() {
      if (!work) return;
      const b = Shell.busy('Applying cleaned panel…');
      try {
        const blob = await U.canvasToBlob(work, 'image/png');
        const meta = await Media.importFile(new File([blob], 'text-removed.png', { type: 'image/png' }), { kind: 'image' });
        b.close();
        if (params.layerId && Ed.p) {
          const f = M.find(Ed.p, params.layerId);
          if (f && f.l) {
            Ed.edit(() => { f.l.media = meta.hash; if (f.l.crop) f.l.crop = { l: 0, t: 0, r: 0, b: 0 }; });
            Ed.save.flush();
            UI.toast('Text/bubble removed from layer ✓', { type: 'ok' });
            Nav.back(); return;
          }
        }
        saved(await U.download(blob, 'cleaned-panel_' + Date.now() + '.png'), U.isApp() ? 'PNG saved to gallery (Pictures/MemiCut)' : 'Cleaned PNG saved');
      } catch (e) { b.close(); UI.alert('Apply failed', e.message || 'Could not apply cleaned image.', 'alert', 'err'); }
    }
    return {
      el,
      async mount() {
        renderControls();
        const intro = UI.empty('text', 'Remove manhwa dialogue text & speech bubbles. Choose a panel or select an image layer → More → Remove text.', h('button', { class: 'btn primary', onclick: pick }, ic('image', 'sm'), 'Choose panel'));
        if (params.hash) {
          try {
            const blob = await Media.blob(params.hash);
            if (blob) { const url = URL.createObjectURL(blob); const img = await U.loadImage(url); URL.revokeObjectURL(url); setImage(img); return; }
          } catch (e) { console.warn('removetext load', e); }
        }
        holder.appendChild(intro);
      },
    };
  });

  return { keySheet, ensureReady, captionsFlow, captionsFromHub, beatsFromHub, copyText, saved };
})();

/* ---- 74_settings.js ---- */
/* =====================================================================
   SETTINGS, ABOUT & LICENCES, ERROR LOG, ONBOARDING
   ===================================================================== */
(() => {
  const { h } = U;
  const li = (icon, title, sub, right, fn) => {
    const wide = right && right.classList && right.classList.contains('seg');
    return h(fn ? 'button' : 'div', { class: 'li', style: (fn ? 'width:100%;text-align:left;' : '') + (wide ? 'align-items:flex-start;padding-top:12px;padding-bottom:12px' : ''), onclick: fn || null },
      h('div', { class: 'li-ic' }, ic(icon, 'sm')),
      h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t', text: title }), sub ? h('div', { class: 'li-s', text: sub }) : null, wide ? h('div', { style: 'margin-top:8px' }, right) : null),
      wide ? null : (right || (fn ? ic('chevr', 'sm') : null)));
  };
  const group = (title, items) => [h('div', { class: 'group-h', text: title }), h('div', { class: 'card group list' }, items.filter(Boolean))];

  Nav.register('settings', () => {
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Settings'), body);
    async function render() {
      body.innerHTML = '';
      const S = Settings;
      const set = (k, v) => S.set(k, v);
      const dp = S.get('defaultProject');
      const tier = S.get('deviceTier') || 'auto';
      const own = await AI.hasOwnKey();
      const est = await DB.estimate();
      const fonts = (await DB.keys('lib', 'font:')).length;
      const u = AI.usage();
      U.append(body, [
        ...group('Editing', [
          li('globe', 'App language', 'Interface language — English or Hinglish', UI.seg([{ value: 'english', label: 'English' }, { value: 'hinglish', label: 'Hinglish' }], S.get('language') || 'english', (v) => { set('language', v); I18N.set(v); })),
          IS_LITE ? li('sliders', 'Editing mode', 'Basic mode — simple, fast editing for manhwa recap & everyday cuts')
            : li('sliders', 'Default mode', 'Mode for new projects', UI.seg([{ value: 'simple', label: 'Simple' }, { value: 'pro', label: 'Pro' }, { value: 'motion', label: 'Motion' }], S.get('defaultMode'), (v) => set('defaultMode', v === 'motion' && IS_LITE ? 'pro' : v), 'sm')),
          li('ratio', 'Default project', `${dp.ratio} · ${dp.res}p · ${dp.fps}fps`, null, () => defaultsSheet(render)),
          li('clock', 'Default layer duration', S.get('defaultLayerDur') + ' second (photo/text)', null, () => durSheet(render)),
          li('phone', 'Safe zone (new projects)', '', UI.seg([{ value: 'none', label: 'Off' }, { value: 'reels', label: 'Reels' }, { value: 'shorts', label: 'Shorts' }], S.get('safeZoneDefault'), (v) => set('safeZoneDefault', v))),
          li('hand', 'Haptic feedback', 'Light vibration on snaps and buttons', UI.switch(S.get('haptics'), (v) => set('haptics', v), 'Haptics')),
          li('rotate', 'Pinch to rotate', 'On = two-finger pinch zooms and rotates like InShot; the layer stays where you leave it', UI.switch(S.get('pinchRotate') !== false, (v) => set('pinchRotate', v), 'Pinch to rotate')),
          li('zap', 'Reduce motion', 'Turn off screen transitions', UI.switch(!!KV.get('reduceMotion'), (v) => { KV.set('reduceMotion', v); document.body.classList.toggle('reduce-motion', v); }, 'Reduce motion')),
        ]),
        ...group('Performance (lag-free)', [
          li('film', 'Smooth Mode', 'Builds lightweight proxy copies for short 4K/high-fps clips in the background. Long videos use the originals directly. Export always uses originals.', UI.seg([{ value: 'auto', label: 'Auto' }, { value: 'always', label: 'Always' }, { value: 'off', label: 'Off' }], S.get('smoothMode'), (v) => set('smoothMode', v))),
          li('eye', 'Low quality preview', 'Faster preview on older phones', UI.switch(S.get('lowQualityPreview'), (v) => { set('lowQualityPreview', v); Player.setLowQuality(v); }, 'Low quality preview')),
          li('db', 'Device power', 'Auto = based on phone RAM (' + U.deviceTier() + ')', UI.seg([{ value: 'auto', label: 'Auto' }, { value: 'low', label: 'Low' }, { value: 'mid', label: 'Mid' }, { value: 'high', label: 'High' }], tier, (v) => set('deviceTier', v === 'auto' ? null : v))),
          li('trash', 'Clean Smooth Mode files', 'Proxies will be rebuilt when needed', null, async () => { await Proxies.clearAll(); UI.toast('Proxy files removed', { type: 'ok' }); }),
        ]),
        ...group('Export', [
          li('volume', 'Audio quality', 'Standard 128 kbps · High 192 kbps', UI.seg([{ value: 'standard', label: 'Standard' }, { value: 'high', label: 'High' }], S.get('audioQuality'), (v) => set('audioQuality', v))),
        ]),
        ...group('AI (Gemini)', [
          li('key', 'Gemini API key', own ? 'Saved ✓ — Idea Finder & Captions ready' : 'Add a free key (2 minutes)', null, () => AIScreens.keySheet(render)),
          li('sparkles', 'AI model', S.get('geminiModel'), null, async () => { const v = await UI.prompt('Gemini model', S.get('geminiModel'), { maxLength: 60, text: 'Default "gemini-flash-latest" always uses the latest Flash model.' }); if (v) { set('geminiModel', v); render(); } }),
          li('list', 'Today\'s usage', `Idea Finder ${u.idea} · Captions ${u.captions}`),
          li('shield', 'Privacy', 'Only scripts and audio go to Google Gemini. Videos are never uploaded. No account or login needed.'),
        ]),
        ...group('Community & Admin', [
          li('globe', 'Community library', 'Official sounds, effects, filters, LUTs & templates' + (Community.lastSyncAt() ? ' · synced ' + Shell.ago(Community.lastSyncAt()) : ''), null, () => Nav.go('community')),
          li('alert', 'Report content / copyright', 'Report a community item — reviewed by admin', null, () => { if (window.V3 && V3.openReportFlow) V3.openReportFlow(); }),
          li('shield', Community.isAdmin() ? 'Admin panel' : 'Admin sign in', Community.isAdmin() ? 'Signed in as admin — review & publish' : 'Review submissions and publish official content', null, () => Nav.go('community', { tab: 'admin' })),
          li('send', 'Telegram — Updates channel', '@MemiCutUpdates · releases, APKs & news', null, () => U.openLink(CONFIG.LINKS.telegram)),
          CONFIG.LINKS.telegramChat ? li('send', 'Telegram — Community group', 'Beta testing, bugs & feedback', null, () => U.openLink(CONFIG.LINKS.telegramChat)) : null,
          li('send', 'Report a problem on Discord', 'Join our Discord server for help & bug reports', null, () => U.openLink(CONFIG.LINKS.discord)),
        ]),
        ...group('Data Management', [
          li('db', 'Cache Manager', 'Calculate and clear app caches', null, () => Nav.go('cache')),
          li('cloud', 'Backup & Restore', 'Export or import settings, presets, templates and projects', null, () => Nav.go('backup')),
          li('fileimp', 'Import & Export', '.crea files, captions (.srt/.vtt) and settings', null, () => Nav.go('dataio')),
          li('download', 'Updates', 'Current version ' + CONFIG.VERSION_NAME + ' · check for updates', null, () => Nav.go('updates')),
        ]),
        ...group('Creator Tools', [
          li('brush', 'Photo Editor', 'Photo studio, BG remover, filters, text, retouch, collage', null, () => Nav.go('photo')),
          li('sparkles', 'AI Thumbnail Maker', 'Prompt Builder + direct Gemini image generation', null, () => Nav.go('thumb')),
          li('layers', 'CC / XML Library', 'Apply CC presets or import Alight Motion XML', null, () => Nav.go('cc')),
          li('download', 'Effect & Filter Store', 'Download or delete Alight Motion / CapCut style packs', null, () => Nav.go('packs')),
          li('scissors', 'Smart Scene Cut', 'Auto-detect scenes and create clips', null, () => Nav.go('scenecut')),
          li('zap', 'Quick Styles', 'Anime Edit, Manhwa Recap, Hook Intro, Suspense', null, () => Nav.go('quickstyle')),
          li('export', 'Export Queue', 'Queue multiple exports with ETA', null, () => Nav.go('exportqueue')),
          li('shield', 'Privacy, Copyright & Guidelines', 'Legal pages for both apps', null, () => Nav.go('legal', { doc: 'privacy' })),
        ]),
        ...group('Storage', [
          li('db', 'Storage use', est ? `${U.bytes(est.usage || 0)} use · ${U.bytes(est.quota || 0)} available` : 'Couldn\'t determine', null),
          li('trash', 'Remove unused media', 'Clips that aren\'t used in any project', null, async () => { const b = Shell.busy('Cleaning up'); try { await Media.gc(); } finally { b.close(); } UI.toast('Unused media removed', { type: 'ok' }); render(); }),
          li('refresh', 'Clear cache', 'Thumbnails and waveforms (they\'ll be rebuilt)', null, async () => { await DB.clear('cache'); UI.toast('Cache cleared', { type: 'ok' }); render(); }),
          li('text', 'Downloaded fonts', fonts ? fonts + ' files offline saved' : 'None', fonts ? h('button', { class: 'btn ghost sm', onclick: async (e) => { e.stopPropagation(); for (const k of await DB.keys('lib', 'font:')) await DB.del('lib', k); UI.toast('Fonts removed (after restart)'); render(); } }, 'Remove') : null),
          li('shield', 'Protect storage', 'Stop the phone deleting app data when storage is low', null, async () => { const ok = await DB.persist(); UI.toast(ok ? 'Storage protected ✓' : 'This option isn\'t available on this phone', { type: ok ? 'ok' : 'warn' }); }),
        ]),
        ...group('Help', [
          li('youtube', 'Tutorials', 'How to use MemiCut', null, () => U.openLink(CONFIG.TUTORIAL_URL)),
          li('book', 'Replay intro', '', null, () => Nav.go('onboarding', { replay: true })),
          li('download', 'Download app (APK)', 'Memi Motion full or MemiCut Lite — direct download', null, () => { if (window.NextFeatures && NextFeatures.openDownloadSheet) NextFeatures.openDownloadSheet(); }),
          li('refresh', 'Check for updates', 'Current version ' + CONFIG.VERSION_NAME, null, () => Nav.go('updates')),
        ]),
        ...group('About', [
          li('info', 'About ' + CONFIG.APP_NAME, (IS_LITE ? 'MemiCut Lite' : 'Memi Motion') + ' · Version ' + CONFIG.VERSION_NAME + ' · links, OTA updates, troubleshooting', null, () => Nav.go('about')),
          li('bug', 'Error log', 'Errors are saved only on this phone (crash reports)', UI.switch(S.get('crashReports'), (v) => set('crashReports', v), 'Crash reports')),
          li('list', 'View error log', ErrLog.list().length + ' entries', null, () => Nav.go('errlog')),
        ]),
        h('div', { style: 'height:24px' }),
      ]);
    }
    return { el, mount: render };
  });
  function defaultsSheet(after) {
    const d = Object.assign({}, Settings.get('defaultProject'));
    const save = h('button', { class: 'btn primary block', onclick: () => { Settings.set('defaultProject', d); sh.close(); after && after(); } }, 'Save');
    const sh = UI.sheet({ title: 'Default project', footer: save, body: h('div', { class: 'col', style: 'gap:14px' },
      UI.field('Size', Shell.ratioChips(d.ratio, (v) => { d.ratio = v; })),
      UI.field('Resolution', UI.seg([720, 1080, 1440, 2160].map(r => ({ value: r, label: r === 2160 ? '4K' : r === 1440 ? '2K' : r + 'p' })), d.res, (v) => { d.res = v; })),
      UI.field('Frame rate', UI.chips(Cat.FPS.map(f => ({ value: f, label: f + ' fps' })), d.fps, (v) => { d.fps = v; }, { style: 'padding:2px 0' })),
      UI.field('Background', UI.colorRow(d.bg, (v) => { d.bg = v; }, Cat.BG_SWATCHES))) });
  }
  function durSheet(after) {
    let v = Settings.get('defaultLayerDur');
    const save = h('button', { class: 'btn primary block', onclick: () => { Settings.set('defaultLayerDur', v); sh.close(); after && after(); } }, 'Save');
    const sh = UI.sheet({ title: 'Default duration', footer: save, body: UI.slider({ name: 'Seconds', min: 1, max: 10, step: 0.5, value: v, unit: 's', onInput: (x) => { v = x; } }) });
  }
  /* simple update check: UPDATE_URL returns JSON {versionCode, versionName, url, notes} */
  async function checkUpdate(manual) {
    if (!CONFIG.UPDATE_URL || !U.online()) { if (manual) UI.toast('Internet is needed to check for updates'); return; }
    try {
      const r = await fetch(CONFIG.UPDATE_URL, { cache: 'no-store' });
      const j = await r.json();
      Settings.set('lastUpdateCheck', Date.now());
      if (j && j.versionCode > CONFIG.VERSION_CODE) {
        const v = await UI.dialog({ title: 'New version: ' + (j.versionName || ''), text: j.notes || 'New features and fixes.', icon: 'refresh', actions: [{ label: 'Later', kind: 'secondary', value: false }, { label: 'Update', kind: 'primary', value: true }], cancelValue: false });
        if (v && j.url) U.openLink(j.url);
      } else if (manual) UI.toast('You\'re on the latest version ✓', { type: 'ok' });
    } catch (e) { if (manual) UI.toast('Update check failed', { type: 'err' }); }
  }
  window.CreaUpdate = { check: checkUpdate };

  Nav.register('about', () => {
    const lic = [
      ['TensorFlow.js 4.22', 'Apache-2.0', 'Google — on-device AI engine'],
      ['U²-Net / U²-Netp model', 'Apache-2.0', 'Xuebin Qin et al. — background remover'],
      ['ESRGAN-slim models (UpscalerJS)', 'MIT', 'Kevin Scott — image upscaler'],
      ['Poppins, Mukta, Anton, JetBrains Mono', 'SIL Open Font License 1.1', 'Bundled fonts (via Fontsource)'],
      ['Downloadable Google Fonts', 'SIL OFL 1.1 / Apache-2.0', 'Bebas Neue, Montserrat, Oswald, Teko, Baloo 2, Hind, Rozha One, Yatra One, Kalam, Rajdhani, Archivo Black, Bangers, Lobster, Pacifico'],
      ['Icons', 'MIT', 'Feather-style line icons'],
    ].filter(x => !(CONFIG.IS_LITE && /TensorFlow|U²-Net|ESRGAN/.test(x[0])));
    const el = h('div', null, UI.topbar('About'), h('div', { class: 'scroll' },
      h('div', { class: 'col', style: 'align-items:center;padding:24px 16px 8px;gap:8px;text-align:center' }, logo(84, '#0D1420'), h('div', { class: 'wordmark', style: 'font-size:24px', html: 'Memi<b>Cut</b>' }),
        h('div', { class: 'muted', text: 'Offline, lag-free video editor for creators.' }), h('span', { class: 'badge dim' }, 'Version ' + CONFIG.VERSION_NAME + ' (' + CONFIG.VERSION_CODE + ')')),
      h('div', { class: 'group-h', text: 'MemiCut' }),
      h('div', { class: 'card group list' },
        li('globe', 'Community library', 'Official sounds, effects, filters and LUTs', null, () => Nav.go('community')),
        li('book', 'Quick start guide', 'Replay the intro and mode tips', null, () => Nav.go('onboarding', { replay: true })),
        li('youtube', 'Tutorials', 'Video editing guides', null, () => U.openLink(CONFIG.TUTORIAL_URL))),
      h('div', { class: 'group-h', text: 'Open-source licences' }),
      h('div', { class: 'card group list' }, lic.map(([n, l, s]) => h('div', { class: 'li' }, h('div', { class: 'grow' }, h('div', { class: 'li-t', text: n }), h('div', { class: 'li-s', text: s })), h('span', { class: 'badge dim' }, l)))),
      h('p', { class: 'muted pad', style: 'font-size:12px;line-height:18px', text: 'Your videos and photos stay only on your phone. MemiCut doesn\'t use an account, login or tracking. Idea Finder and Captions run online through Google Gemini using your own key.' }),
      h('div', { style: 'height:24px' })));
    return { el };
  });

  Nav.register('errlog', () => {
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Error log', { right: h('button', { class: 'ibtn', 'aria-label': 'Copy log', onclick: () => AIScreens.copyText(JSON.stringify(ErrLog.list(), null, 1)) }, ic('copy')) }), body);
    const render = () => {
      body.innerHTML = '';
      const list = ErrLog.list().slice().reverse();
      if (!list.length) { body.appendChild(UI.empty('ok', 'No errors. Everything is running smoothly!')); return; }
      body.appendChild(h('div', { class: 'card group list', style: 'margin-top:8px' }, list.map(e => h('div', { class: 'li', style: 'align-items:flex-start' }, h('div', { class: 'grow', style: 'min-width:0' },
        h('div', { class: 'li-t', style: 'word-break:break-word', text: e.msg }), h('div', { class: 'li-s mono', text: e.t.replace('T', ' ').slice(0, 19) + ' · ' + e.kind + ' · v' + e.v }))))));
      body.appendChild(h('div', { class: 'pad', style: 'margin:12px 0 24px' }, h('button', { class: 'btn secondary block', onclick: () => { ErrLog.clear(); render(); } }, ic('trash', 'sm'), 'Clear log')));
    };
    return { el, mount: render };
  });

  /* ---------- onboarding ---------- */
  Nav.register('onboarding', (params = {}) => {
    let mode = Settings.get('defaultMode') || 'simple';
    let lang = Settings.get('language') || 'english';
    const langOpt = (v, icon, title, sub) => h('button', { class: 'modeopt' + (lang === v ? ' on' : ''), dataset: { lang: v }, onclick: () => { lang = v; Settings.set('language', v); I18N.set(v); track.querySelectorAll('.modeopt[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === v)); } },
      h('div', { class: 'li-ic', style: 'width:44px;height:44px' }, ic(icon)), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: title }), h('div', { class: 'li-s', text: sub })));
    const art = (icons, big) => h('div', { class: 'onb-art' }, big || h('div', { class: 'row', style: 'gap:18px' }, icons.map(n => h('div', { class: 'q-ic', style: 'width:64px;height:64px;border-radius:18px;background:var(--primary-tint);color:var(--secondary);display:flex;align-items:center;justify-content:center' }, ic(n)))));
    const modeOpt = (v, icon, title, sub) => h('button', { class: 'modeopt' + (mode === v ? ' on' : ''), dataset: { v }, onclick: () => { mode = v; track.querySelectorAll('.modeopt').forEach(b => b.classList.toggle('on', b.dataset.v === v)); } },
      h('div', { class: 'li-ic', style: 'width:44px;height:44px' }, ic(icon)), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: title }), h('div', { class: 'li-s', text: sub })));
    const cards = [
      h('div', { class: 'onb-card lang-card' }, art(['globe', 'text']), h('h2', { text: 'Choose your app language' }), h('p', { text: 'Use English or Hinglish. You can change this anytime in Settings.' }),
        h('div', { class: 'modepick' }, langOpt('english', 'text', 'English', 'Full interface in English'), langOpt('hinglish', 'globe', 'Hinglish', 'English letters, Hindi-style wording'))),
      h('div', { class: 'onb-card' }, art(null, logo(150)), h('h2', { text: 'Welcome to ' + CONFIG.APP_NAME }), h('p', { text: CONFIG.APP_TAGLINE + ' Full editing works offline without internet.' })),
      h('div', { class: 'onb-card' }, art(['layout', 'effects', 'diamond']), h('h2', { text: 'Templates, effects, keyframes' }), h('p', { text: '20 ready templates, 20 effects, 8 transitions, text animations, speed curves and beat sync.' })),
      h('div', { class: 'onb-card' }, art(['bulb', 'captions', 'wand']), h('h2', { text: 'AI + Photo tools' }), h('p', { text: IS_LITE ? 'Idea Finder, Auto Captions, AI Thumbnail Maker, Photo Editor, Smart Scene Cut and Beat Sync.' : 'Idea Finder, Auto Captions, AI Thumbnail Maker, Photo Editor, BG Remover, Upscaler and Smart Scene Cut.' })),
      h('div', { class: 'onb-card' }, h('h2', { text: 'How do you want to edit?' }), h('p', { text: 'You can switch anytime in Settings or the editor.' }),
        h('div', { class: 'modepick' }, modeOpt('simple', 'zap', IS_LITE ? 'Basic editing' : 'Simple', IS_LITE ? 'Simple, fast editing with recap styles, captions, effects & export' : 'Fewer buttons, fast edits — for new editors'), IS_LITE ? null : modeOpt('pro', 'sliders', 'Pro', 'Keyframes, blending, curves — the works'), IS_LITE ? null : modeOpt('motion', 'sparkles', 'Motion', 'Everything in Pro plus Motion Lab combos, XML/CC and 16-effect stacks'))),
    ];
    const track = h('div', { class: 'onb-track' }, cards);
    const dots = h('div', { class: 'dots' }, cards.map((_, i) => h('i', { class: i === 0 ? 'on' : '' })));
    const next = h('button', { class: 'btn primary block' }, 'Next');
    const skip = h('button', { class: 'btn ghost', onclick: () => finish() }, 'Skip');
    const el = h('div', null, h('div', { class: 'onb' }, h('div', { class: 'topbar' }, h('div', { class: 'grow' }), skip), track, dots,
      h('div', { class: 'pad', style: 'padding-bottom:calc(16px + var(--sab))' }, next)));
    let idx = 0;
    const go = (i) => { idx = U.clamp(i, 0, cards.length - 1); track.scrollTo({ left: idx * track.clientWidth, behavior: KV.get('reduceMotion') ? 'auto' : 'smooth' }); upd(); };
    const upd = () => { dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === idx)); next.textContent = idx === cards.length - 1 ? 'Get started' : 'Next'; skip.classList.toggle('hidden', idx === cards.length - 1); };
    track.addEventListener('scroll', U.debounce(() => { idx = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); upd(); }, 60), { passive: true });
    next.onclick = () => (idx === cards.length - 1 ? finish() : go(idx + 1));
    function finish() {
      Settings.set('defaultMode', IS_LITE ? 'simple' : mode);
      Settings.set('onboardingDone', true);
      if (params.replay) Nav.back(); else Nav.go('home', {}, { replace: true });
    }
    return { el };
  });
})();

/* ---- 80_editor.js ---- */
/* =====================================================================
   EDITOR — shell, state, stage gestures, transport, toolbars, add sheet.
   Timeline (81), panels (82) and export UI (83) attach to `Ed`.
   ===================================================================== */
const Ed = (() => {
  const { h } = U;
  const E = { p: null, sel: null, view: { z: 1, x: 0, y: 0 }, grid: false, panel: null, screen: null };
  const TR_GROUPS = { move: ['x', 'y'], scale: ['sx', 'sy'], rotate: ['rot'], skew: ['skx', 'sky'], opacity: ['op'] };
  E.TR_GROUPS = TR_GROUPS;

  /* ---------- basics ---------- */
  E.layer = () => (E.p && E.sel ? (M.find(E.p, E.sel) || {}).l || null : null);
  E.isMain = (l) => !!(E.p && l && E.p.main.includes(l));
  E.isPro = () => !!E.p && (E.p.mode === 'pro' || E.p.mode === 'motion');
  E.isMotion = () => !!E.p && E.p.mode === 'motion';
  E.maxEffects = () => (E.isMotion() ? 16 : CONFIG.LIMITS.maxEffectsPerLayer);
  E.time = () => Player.time();
  E.tl = (l) => { l = l || E.layer(); return l ? U.clamp(Player.time() - l.start, 0, Math.max(0, l.dur - 1e-4)) : 0; };
  E.active = (l) => { const t = Player.time(), D = M.duration(E.p); return t >= l.start - 1e-6 && (t < l.start + l.dur || (t >= D - 1e-3 && l.start + l.dur >= D - 1e-3)); };
  E.kfTol = () => 0.5 / (E.p ? E.p.fps : 30);

  E.begin = () => Hist.begin(E.p);
  E.commit = () => Hist.commit(E.p);
  let rafPending = false, pendStructure = false, pendToolbar = false;
  /** call after any change to the project */
  E.changed = (o = {}) => {
    const p = E.p; if (!p) return;
    p.updatedAt = Date.now();
    M.layoutMain(p);
    if (o.structure) pendStructure = true;
    if (o.toolbar) pendToolbar = true;
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        if (!E.p) return;
        if (pendStructure) { Player.setProject(E.p); pendStructure = false; } else Player.requestRender();
        E.timeline && E.timeline.render();
        E.updateOverlay();
        if (pendToolbar) { E.renderToolbar(); pendToolbar = false; }
        E.updateTransport();
        E.panelSync && E.panelSync();
      });
    }
    Projects.journal(p);
    markEditing(p);
    E.save();
  };
  E.edit = (fn, o) => { Hist.begin(E.p); const r = fn(); Hist.commit(E.p); E.changed(o); return r; };
  async function saveNow() {
    if (!E.p) return;
    try { await Projects.save(E.p); }
    catch (e) { UI.toast(/quota/i.test(e && e.message || '') || (e && e.name === 'QuotaExceededError') ? 'Storage is full — project not saved. Free up some space.' : 'Save failed: ' + (e.message || e), { type: 'err', ms: 5000 }); }
  }
  E.save = U.debounce(saveNow, 1000);
  let lastBackupAt = 0;
  /** Synchronous journal + resume point, async save, optional safety backup. Called before leaving app / updating. */
  E.flushSafety = (opts = {}) => {
    if (!E.p) return;
    try { Projects.journalNow(E.p); } catch (e) { }
    try {
      const tt = (typeof Player !== 'undefined' && Player.time) ? Player.time() : 0;
      KV.set('resume:' + E.p.id, { t: tt || 0, at: Date.now() });
      KV.set('lastEditing', { id: E.p.id, at: Date.now() });
    } catch (e) { }
    try { E.save.flush(); } catch (e) { }
    if (opts.backup || Date.now() - lastBackupAt > 60000) {
      lastBackupAt = Date.now();
      try { Projects.backup(E.p).catch(() => { }); } catch (e) { }
    }
  };
  const markEditing = U.throttle((p) => { try { KV.set('lastEditing', { id: p.id, at: Date.now() }); } catch (e) { } }, 1500);

  E.replaceProject = (raw) => {
    const p = M.normalize(raw);
    Session.p = E.p = p;
    if (E.sel && !M.find(p, E.sel)) E.sel = null;
    E.closePanel();
    Player.setProject(p);
    E.timeline.render(); E.renderToolbar(); E.updateOverlay(); E.updateTop(); E.updateTransport(); E.updateOverlays();
    Projects.journal(p);
    try { KV.set('resume:' + p.id, { t: E.time() || 0, at: Date.now() }); KV.set('lastEditing', { id: p.id, at: Date.now() }); } catch (e) { }
    E.save();
  };
  E.undo = () => { const r = Hist.undo(E.p); if (r) { E.replaceProject(r); UI.toast('Undo', { ms: 900 }); } };
  E.redo = () => { const r = Hist.redo(E.p); if (r) { E.replaceProject(r); UI.toast('Redo', { ms: 900 }); } };

  E.select = (id, o = {}) => {
    if (E.sel === id) return;
    E.sel = id;
    if (!o.keepPanel) E.closePanel();
    E.timeline && E.timeline.render();
    E.renderToolbar(); E.updateOverlay(); E.updateTransport();
    if (id) U.haptic(6);
  };
  E.seek = (t, src) => {
    if (!E.p) return;
    Player.seek(t, { silent: src === 'timeline' });
    if (src !== 'timeline') E.timeline && E.timeline.scrollTo(Player.time());
    E.timeline && E.timeline.setTime(Player.time());
    E.updateOverlay(); E.updateTransport();
    E.panelSync && E.panelSync();
  };

  /* ---------- content size (project px) for selection & hit tests ---------- */
  E.layerSize = (l) => {
    const p = E.p, W = p.width, H = p.height;
    switch (l.type) {
      case 'video': case 'image': { const m = Media.cached(l.media); return m ? M.mediaBox(p, l, m.w, m.h) : { w: W, h: H }; }
      case 'placeholder': return l.fit === 'fit' ? { w: W * 0.6, h: H * 0.6 } : { w: W, h: H };
      case 'solid': return { w: W, h: H };
      case 'shape': { const sw = l.shape.stroke && l.shape.stroke.w ? l.shape.stroke.w : 0; return { w: l.shape.w + 2 * (sw + 2), h: l.shape.h + 2 * (sw + 2) }; }
      case 'text': case 'caption': try { return TextR.measure(p, l); } catch (e) { return { w: W * 0.5, h: H * 0.1 }; }
    }
    return { w: W, h: H };
  };
  /** project → layer-local (relative to anchor point, unscaled) */
  function toLocal(l, tl, px, py) {
    const x = M.prop(l, 'x', tl), y = M.prop(l, 'y', tl), sx = M.prop(l, 'sx', tl) || 1e-4, sy = M.prop(l, 'sy', tl) || 1e-4, r = -M.prop(l, 'rot', tl) * Math.PI / 180;
    const dx = px - x, dy = py - y;
    return { x: (dx * Math.cos(r) - dy * Math.sin(r)) / sx, y: (dx * Math.sin(r) + dy * Math.cos(r)) / sy };
  }
  function hitLayer(px, py) {
    const p = E.p, t = Player.time();
    const stack = p.main.concat(p.layers.filter(l => l.type !== 'audio'));
    for (let i = stack.length - 1; i >= 0; i--) {
      const l = stack[i];
      if (l.hidden || !E.active(l)) continue;
      const tl = U.clamp(t - l.start, 0, l.dur);
      const s = E.layerSize(l), q = toLocal(l, tl, px, py);
      if (q.x >= -l.tr.ax * s.w && q.x <= (1 - l.tr.ax) * s.w && q.y >= -l.tr.ay * s.h && q.y <= (1 - l.tr.ay) * s.h) return l;
    }
    return null;
  }

  /* ---------- transform edits (keyframe aware) ---------- */
  /** snapshot used for gesture edits (always applied from the original, so nothing drifts) */
  E.trSnap = (l) => ({ tr: U.clone(l.tr), kf: U.clone(l.kf || {}), tl: E.tl(l) });
  E.applyTr = (l, snap, vals) => {
    const tl = snap.tl, pro = E.isPro();
    for (const k in vals) {
      let v = vals[k];
      if (k === 'sx' || k === 'sy') v = U.clamp(v, -20, 20);
      const ok = snap.kf[k];
      if (ok && ok.length) {
        if (pro) { l.kf[k] = U.clone(ok); M.upsertKf(l.kf[k], tl, v, E.kfTol()); }
        else {
          const v0 = M.kfVal(ok, tl);
          const mult = (k === 'sx' || k === 'sy') && Math.abs(v0) > 1e-4;
          l.kf[k] = ok.map(x => Object.assign({}, x, { v: mult ? x.v * (v / v0) : x.v + (v - v0) }));
        }
      } else l.tr[k] = v;
    }
  };
  E.setTr = (l, vals) => E.applyTr(l, E.trSnap(l), vals);

  /* ---------- editing operations ---------- */
  E.addLayer = (l, o = {}) => {
    E.edit(() => {
      if (o.main) {
        let idx = E.p.main.length;
        if (o.index !== undefined) idx = o.index;
        else {
          const t = Player.time();
          const i = E.p.main.findIndex(c => t >= c.start && t < c.start + c.dur);
          if (i >= 0) idx = (t - E.p.main[i].start > E.p.main[i].dur / 2) ? i + 1 : i;
        }
        E.p.main.splice(idx, 0, l);
      } else E.p.layers.push(l);
    }, { structure: true, toolbar: true });
    E.select(l.id);
    if (l.media) Proxies.ensure(l.media);
    return l;
  };
  E.mediaLayer = (meta, main, start) => {
    const p = E.p;
    if (meta.kind === 'audio') {
      const l = M.newLayer(p, 'audio', { media: meta.hash, srcDur: meta.dur, start: start || 0, name: meta.name ? meta.name.replace(/\.[^.]+$/, '').slice(0, 24) : 'Audio' });
      return l;
    }
    const l = M.newLayer(p, meta.kind === 'video' ? 'video' : 'image', { media: meta.hash, srcDur: meta.dur || 3, start: start || 0, name: meta.name ? meta.name.replace(/\.[^.]+$/, '').slice(0, 24) : undefined });
    if (meta.kind === 'image') l.dur = Settings.get('defaultLayerDur') || 3;
    if (!main) { l.fit = 'fit'; l.tr.sx = l.tr.sy = 0.6; }
    return l;
  };
  E.addMedia = async (main) => {
    const metas = await Shell.pickMedia('video/*,image/*', true, { kinds: ['video', 'image'] });
    if (!metas.length) return;
    let last = null;
    E.begin();
    const t = Player.time();
    for (const m of metas) {
      const l = E.mediaLayer(m, main, t);
      if (main) {
        let idx = E.p.main.length;
        if (last) idx = E.p.main.indexOf(last) + 1;
        else { const i = E.p.main.findIndex(c => t >= c.start && t < c.start + c.dur); if (i >= 0) idx = (t - E.p.main[i].start > E.p.main[i].dur / 2) ? i + 1 : i; }
        E.p.main.splice(idx, 0, l);
      } else E.p.layers.push(l);
      last = l;
      Proxies.ensure(m.hash);
    }
    E.commit();
    E.changed({ structure: true, toolbar: true });
    if (last && !main) E.select(last.id);
    UI.toast(metas.length + (metas.length > 1 ? ' items added' : ' item added'), { type: 'ok', ms: 1600 });
  };
  E.addAudioFile = async () => {
    const metas = await Shell.pickMedia('audio/*', false, { kinds: ['audio'] });
    if (!metas[0]) return;
    const l = E.mediaLayer(metas[0], false, M.all(E.p).length ? Player.time() : 0);
    E.addLayer(l);
  };
  E.addText = (str) => {
    const p = E.p;
    const l = M.newLayer(p, 'text', { start: Player.time() >= M.duration(p) - 0.05 ? Math.max(0, M.duration(p) - 3) : Player.time(), text: { str: str || 'Your text', font: 'poppins' } });
    l.name = 'Text';
    E.addLayer(l);
    setTimeout(() => E.P.textEdit(true), 60);
  };
  E.addShape = () => { const l = M.newLayer(E.p, 'shape', { start: Player.time() }); E.addLayer(l); setTimeout(() => E.P.shape(), 60); };
  E.addSolid = () => { const l = M.newLayer(E.p, 'solid', { start: Player.time(), color: '#2563EB' }); E.addLayer(l); };
  E.addSlot = () => { const l = M.newLayer(E.p, 'placeholder', { ph: { kind: 'video', label: 'Slot', hint: 'Clip appears here' } }); E.addLayer(l, { main: true }); };

  E.splitSel = () => {
    const l = E.layer(); if (!l) return;
    const t = Player.time();
    if (t <= l.start + 0.05 || t >= l.start + l.dur - 0.05) { UI.toast('Place the playhead inside the clip to split', { type: 'warn' }); return; }
    const r = E.edit(() => M.split(E.p, l.id, t), { structure: true });
    if (r) { E.select(r[1].id); U.haptic(10); }
  };
  E.duplicateSel = () => {
    const l = E.layer(); if (!l) return;
    const c = M.cloneLayer(l);
    E.edit(() => {
      const f = M.find(E.p, l.id);
      if (f.main) f.arr.splice(f.i + 1, 0, c); else { c.start = l.start + l.dur <= M.duration(E.p) - 0.1 ? l.start + l.dur : l.start; f.arr.splice(f.i + 1, 0, c); }
    }, { structure: true });
    E.select(c.id);
    UI.toast('Duplicate created', { ms: 1400 });
  };
  E.deleteSel = async () => {
    const l = E.layer(); if (!l) return;
    let ids = [l.id];
    if (l.type === 'caption' && l.cap) {
      const group = E.p.layers.filter(x => x.type === 'caption' && x.cap && x.cap.group === l.cap.group);
      if (group.length > 1) {
        const v = await UI.dialog({ title: 'Delete caption', text: 'Just this caption or all ' + group.length + ' captions?', icon: 'trash', iconType: 'err', actions: [{ label: 'Just this', kind: 'secondary', value: 'one' }, { label: 'All', kind: 'danger', value: 'all' }], cancelValue: null });
        if (!v) return;
        if (v === 'all') ids = group.map(x => x.id);
      }
    }
    E.edit(() => { ids.forEach(id => { const f = M.find(E.p, id); if (f) f.arr.splice(f.i, 1); }); }, { structure: true, toolbar: true });
    E.sel = null; E.closePanel(); E.renderToolbar(); E.updateOverlay(); E.timeline.render();
    UI.toast(ids.length > 1 ? ids.length + ' captions deleted' : 'Deleted', { action: { label: 'Undo', fn: () => E.undo() } });
  };
  E.replaceMedia = async () => {
    const l = E.layer(); if (!l) return;
    const kinds = l.type === 'audio' ? ['audio'] : ['video', 'image'];
    const metas = await Shell.pickMedia(l.type === 'audio' ? 'audio/*' : 'video/*,image/*', false, { kinds });
    const m = metas[0]; if (!m) return;
    E.edit(() => {
      const f = M.find(E.p, l.id);
      if (l.type === 'audio') { l.media = m.hash; l.srcIn = 0; l.srcDur = Math.min(m.dur, l.srcDur || m.dur); M.syncDur(l); l.beats = []; return; }
      const nl = Templates.fillSlot(E.p, Object.assign({}, l, { type: 'placeholder', ph: { label: l.name }, dur: l.dur }), m).layer;
      nl.name = l.name;
      if (f) f.arr[f.i] = nl;
    }, { structure: true, toolbar: true });
    Proxies.ensure(m.hash);
    E.timeline.render(); E.renderToolbar(); E.updateOverlay();
    UI.toast('Replaced', { type: 'ok', ms: 1500 });
  };
  E.fillPlaceholder = async () => {
    const l = E.layer(); if (!l || l.type !== 'placeholder') return;
    const metas = await Shell.pickMedia('video/*,image/*', false, { kinds: ['video', 'image'] });
    const m = metas[0]; if (!m) return;
    let note = null;
    E.edit(() => { note = Templates.fillSlot(E.p, l, m).note; }, { structure: true, toolbar: true });
    Proxies.ensure(m.hash);
    E.renderToolbar(); E.updateOverlay(); E.timeline.render();
    if (note === 'short') UI.toast('The clip was shorter than the slot — the slot was shortened.', { type: 'warn' });
    else if (note === 'slow') UI.toast('Clip was slowed down to fit.');
  };
  E.toggle = (key) => {
    const l = E.layer(); if (!l) return;
    E.edit(() => { l[key] = !l[key]; }, { toolbar: true });
    UI.toast({ hidden: l.hidden ? 'Layer chhupa di' : 'Layer shown', locked: l.locked ? 'Layer locked' : 'Layer unlock', muted: l.muted ? 'Mute' : 'Unmute' }[key], { ms: 1200 });
  };
  E.order = (anchor) => {
    const l = E.layer(); if (!l || E.isMain(l)) return;
    const arr = E.p.layers;
    const mv = (to) => E.edit(() => { const i = arr.indexOf(l); arr.splice(i, 1); arr.splice(U.clamp(to(i), 0, arr.length), 0, l); }, { structure: true });
    UI.menu(anchor, [
      { label: 'Bring to front', icon: 'up', fn: () => mv(() => arr.length) },
      { label: 'Move forward', icon: 'chevu', fn: () => mv((i) => i + 1) },
      { label: 'Move backward', icon: 'chevd', fn: () => mv((i) => i - 1) },
      { label: 'Send to back', icon: 'down', fn: () => mv(() => 0) },
    ]);
  };
  E.toggleKfGroup = (keys) => {
    const l = E.layer(); if (!l) return;
    const tl = E.tl(l);
    let added = false;
    E.edit(() => { added = M.toggleKf(l, keys, tl, E.kfTol()); });
    UI.toast(added ? 'Keyframe added' : 'Keyframe removed', { ms: 1000 });
    E.renderToolbar();
  };
  E.moveToMainOrOverlay = null;

  /* ---------- stage overlays ---------- */
  E.updateOverlays = () => {
    if (!E.canvas) return;
    const w = parseFloat(E.canvas.style.width) || 0, hh = parseFloat(E.canvas.style.height) || 0;
    E.wrap.style.width = w + 'px'; E.wrap.style.height = hh + 'px';
    E.gridOv.classList.toggle('hidden', !E.grid);
    E.gridOv.style.backgroundSize = (w / 3) + 'px ' + (hh / 3) + 'px';
    E.gridOv.style.backgroundPosition = '-1px -1px';
    const z = Cat.SAFE_ZONES[E.p.safeZone];
    E.safeOv.innerHTML = '';
    if (z) {
      const band = (st) => E.safeOv.appendChild(h('i', { style: st }));
      band(`left:0;top:0;width:100%;height:${z.top * 100}%`);
      band(`left:0;bottom:0;width:100%;height:${z.bottom * 100}%`);
      band(`right:0;top:${z.top * 100}%;width:${z.right * 100}%;height:${(1 - z.top - z.bottom) * 100}%`);
      band(`left:0;top:${z.top * 100}%;width:${z.left * 100}%;height:${(1 - z.top - z.bottom) * 100}%`);
    }
    E.applyView();
    E.updateOverlay();
  };
  E.applyView = () => {
    const v = E.view;
    E.wrap.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.z})`;
    E.zoomBtn.classList.toggle('hidden', Math.abs(v.z - 1) < 0.01 && !v.x && !v.y);
    E.zoomBtn.lastChild.textContent = Math.round(v.z * 100) + '%';
  };
  E.updateOverlay = () => {
    const box = E.selBox; if (!box || !E.p) return;
    const l = E.layer();
    if (!l || !M.isVisual(l) || l.hidden || !E.active(l)) { box.classList.add('hidden'); return; }
    const tl = E.tl(l), s = E.layerSize(l);
    const k = (parseFloat(E.canvas.style.width) || 1) / E.p.width;
    const x = M.prop(l, 'x', tl) * k, y = M.prop(l, 'y', tl) * k;
    const sx = M.prop(l, 'sx', tl), sy = M.prop(l, 'sy', tl), rot = M.prop(l, 'rot', tl);
    const w = Math.max(2, s.w * Math.abs(sx) * k), hh = Math.max(2, s.h * Math.abs(sy) * k);
    box.style.width = w + 'px'; box.style.height = hh + 'px';
    box.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg) translate(${-l.tr.ax * w}px,${-l.tr.ay * hh}px)`;
    box.classList.remove('hidden');
    box.classList.toggle('locked', !!l.locked);
    const iz = 1 / E.view.z;
    box.querySelectorAll('i').forEach(i => { i.style.transform = `scale(${iz})`; });
    const inside = hh > (parseFloat(E.canvas.style.height) || 1) * 0.6;
    E.rotInside = inside;
    const rh = box.querySelector('i.rot');
    if (rh) rh.style.top = inside ? '14px' : '-35px';
  };
  /** screen positions of the selected layer's handles */
  function handlePoints(l) {
    const tl = E.tl(l), s = E.layerSize(l);
    const r = E.canvas.getBoundingClientRect(), kk = r.width / E.p.width;
    const x = M.prop(l, 'x', tl), y = M.prop(l, 'y', tl), sx = M.prop(l, 'sx', tl), sy = M.prop(l, 'sy', tl), rot = M.prop(l, 'rot', tl) * Math.PI / 180;
    const w = s.w * Math.abs(sx), hh = s.h * Math.abs(sy);
    const pt = (lx, ly) => { const dx = lx - l.tr.ax * w, dy = ly - l.tr.ay * hh; return { x: r.left + (x + dx * Math.cos(rot) - dy * Math.sin(rot)) * kk, y: r.top + (y + dx * Math.sin(rot) + dy * Math.cos(rot)) * kk }; };
    const tc = pt(w / 2, 0);
    const up = { x: Math.sin(rot), y: -Math.cos(rot) };
    const off = (E.rotInside ? -21 : 28) * E.view.z;
    return { c: { x: r.left + x * kk, y: r.top + y * kk }, corners: [pt(0, 0), pt(w, 0), pt(0, hh), pt(w, hh)], rot: { x: tc.x + up.x * off, y: tc.y + up.y * off }, kk };
  }

  /* ---------- stage gestures ---------- */
  function stageGestures(stage) {
    const ptrs = new Map();
    let g = null, lastTap = { t: 0, id: null };
    const pos = (e) => ({ x: e.clientX, y: e.clientY });
    const two = () => { const [a, b] = Array.from(ptrs.values()); return { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), c: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }; };
    const editable = (l) => l && M.isVisual(l) && !l.hidden && !l.locked && E.active(l);
    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.stage-tools')) return;
      try { stage.setPointerCapture(e.pointerId); } catch (er) { }
      ptrs.set(e.pointerId, pos(e));
      if (Player.isPlaying()) Player.pause();
      const l = E.layer();
      if (ptrs.size === 1) {
        let kind = 'tap';
        if (editable(l)) {
          const hp = handlePoints(l);
          const d = (q) => Math.hypot(q.x - e.clientX, q.y - e.clientY);
          if (d(hp.rot) < 24) kind = 'rotate';
          else if (hp.corners.some(q => d(q) < 24)) kind = 'scale';
          g = { kind, x0: e.clientX, y0: e.clientY, moved: false, l, snap: E.trSnap(l), hp };
          if (kind !== 'tap') E.begin();
        } else g = { kind, x0: e.clientX, y0: e.clientY, moved: false, l: null, view0: Object.assign({}, E.view) };
      } else if (ptrs.size === 2) {
        const t2 = two();
        if (g && (g.kind === 'move' || g.kind === 'scale' || g.kind === 'rotate')) E.commit();
        if (editable(l)) { g = { kind: 'pinchLayer', t0: t2, l, snap: E.trSnap(l), hp: handlePoints(l), rotActive: false }; E.begin(); }
        else g = { kind: 'pinchView', t0: t2, view0: Object.assign({}, E.view) };
      }
    });
    stage.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId) || !g) return;
      ptrs.set(e.pointerId, pos(e));
      const p = E.p, W = p.width, H = p.height;
      if (g.kind === 'tap' || g.kind === 'pan') {
        const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
        if (!g.moved && Math.hypot(dx, dy) > 6) {
          g.moved = true;
          const l = E.layer();
          if (editable(l)) { g.kind = 'move'; g.l = l; g.snap = E.trSnap(l); g.hp = handlePoints(l); E.begin(); }
          else if (E.view.z > 1.01) g.kind = 'pan';
        }
        if (g.kind === 'pan') { E.view.x = g.view0.x + dx; E.view.y = g.view0.y + dy; E.applyView(); return; }
      }
      if (g.kind === 'move') {
        const kk = g.hp.kk;
        let x = g.snap.tr.x + 0, y = g.snap.tr.y + 0;
        const x0 = M.prop(Object.assign({}, g.l, { tr: g.snap.tr, kf: g.snap.kf }), 'x', g.snap.tl), y0 = M.prop(Object.assign({}, g.l, { tr: g.snap.tr, kf: g.snap.kf }), 'y', g.snap.tl);
        x = x0 + (e.clientX - g.x0) / kk; y = y0 + (e.clientY - g.y0) / kk;
        let sv = false, sh2 = false;
        if (Math.abs(x - W / 2) * kk < 8) { x = W / 2; sv = true; }
        if (Math.abs(y - H / 2) * kk < 8) { y = H / 2; sh2 = true; }
        if ((sv || sh2) && !(g.sv || g.sh)) U.haptic(5);
        g.sv = sv; g.sh = sh2;
        E.guideV.classList.toggle('hidden', !sv); E.guideH.classList.toggle('hidden', !sh2);
        E.applyTr(g.l, g.snap, { x, y });
        E.changed();
      } else if (g.kind === 'scale') {
        const c = g.hp.c;
        const r0 = Math.hypot(g.x0 - c.x, g.y0 - c.y), r1 = Math.hypot(e.clientX - c.x, e.clientY - c.y);
        const k = r1 / Math.max(4, r0);
        const L = Object.assign({}, g.l, { tr: g.snap.tr, kf: g.snap.kf });
        E.applyTr(g.l, g.snap, { sx: M.prop(L, 'sx', g.snap.tl) * k, sy: M.prop(L, 'sy', g.snap.tl) * k });
        E.changed();
      } else if (g.kind === 'rotate') {
        const c = g.hp.c;
        const a0 = Math.atan2(g.y0 - c.y, g.x0 - c.x), a1 = Math.atan2(e.clientY - c.y, e.clientX - c.x);
        const L = Object.assign({}, g.l, { tr: g.snap.tr, kf: g.snap.kf });
        let rot = M.prop(L, 'rot', g.snap.tl) + (a1 - a0) * 180 / Math.PI;
        const near = Math.round(rot / 90) * 90;
        if (Math.abs(rot - near) < 6) rot = near;
        E.applyTr(g.l, g.snap, { rot: U.round(rot, 1) });
        E.changed();
      } else if (g.kind === 'pinchLayer' && ptrs.size >= 2) {
        const t2 = two(), k = t2.d / Math.max(10, g.t0.d), da = (t2.a - g.t0.a) * 180 / Math.PI;
        const kk = g.hp.kk;
        const L = Object.assign({}, g.l, { tr: g.snap.tr, kf: g.snap.kf }), tl = g.snap.tl;
        const baseRot = M.prop(L, 'rot', tl);
        let nextRot = baseRot;
        if (Settings.get('pinchRotate') !== false) {
          // Ignore tiny twist jitter while pinching straight; once twisted past 3°, rotation follows the fingers and snaps near 0/90/180.
          let d = da; while (d > 180) d -= 360; while (d < -180) d += 360;
          if (g.rotActive || Math.abs(d) >= 3) {
            g.rotActive = true;
            nextRot = U.round(baseRot + d, 1);
            const near = Math.round(nextRot / 90) * 90;
            if (Math.abs(nextRot - near) < 3.5) nextRot = near;
          }
        }
        E.applyTr(g.l, g.snap, {
          sx: M.prop(L, 'sx', tl) * k, sy: M.prop(L, 'sy', tl) * k, rot: nextRot,
          x: M.prop(L, 'x', tl) + (t2.c.x - g.t0.c.x) / kk, y: M.prop(L, 'y', tl) + (t2.c.y - g.t0.c.y) / kk,
        });
        E.changed();
      } else if (g.kind === 'pinchView' && ptrs.size >= 2) {
        const t2 = two();
        E.view.z = U.clamp(g.view0.z * t2.d / Math.max(10, g.t0.d), 0.5, 5);
        E.view.x = g.view0.x + (t2.c.x - g.t0.c.x); E.view.y = g.view0.y + (t2.c.y - g.t0.c.y);
        E.applyView(); E.updateOverlay();
      }
    });
    const up = (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.delete(e.pointerId);
      if (!g) return;
      if (ptrs.size === 0) {
        E.guideV.classList.add('hidden'); E.guideH.classList.add('hidden');
        if (g.kind === 'tap' && !g.moved) {
          const r = E.canvas.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width * E.p.width, py = (e.clientY - r.top) / r.height * E.p.height;
          const hit = hitLayer(px, py);
          const now = performance.now();
          if (hit && lastTap.id === hit.id && now - lastTap.t < 320 && (hit.type === 'text' || hit.type === 'caption')) { E.select(hit.id); E.P.textEdit(); lastTap = { t: 0, id: null }; }
          else { E.select(hit ? hit.id : null); lastTap = { t: now, id: hit ? hit.id : null }; }
        } else if (g.kind === 'move' || g.kind === 'scale' || g.kind === 'rotate' || g.kind === 'pinchLayer') { E.commit(); E.changed(); }
        g = null;
      } else if (ptrs.size === 1 && (g.kind === 'pinchLayer' || g.kind === 'pinchView')) {
        if (g.kind === 'pinchLayer') E.commit();
        g = null;
      }
    };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', (e) => { e.preventDefault(); E.view.z = U.clamp(E.view.z * (e.deltaY < 0 ? 1.1 : 0.9), 0.5, 5); E.applyView(); E.updateOverlay(); }, { passive: false });
  }

  /* ---------- toolbar ---------- */
  const TB = (icon, label, fn, o = {}) => h('button', { class: 'tbtn' + (o.cls ? ' ' + o.cls : '') + (o.on ? ' on' : ''), disabled: o.disabled, 'aria-label': label, onclick: (e) => fn(e.currentTarget) }, ic(icon), h('span', { text: label }));
  E.renderToolbar = () => {
    const bar = E.tbar; if (!bar) return;
    if (E.el) E.el.classList.toggle('has-sel', !!E.layer());
    bar.innerHTML = '';
    const P = E.P, l = E.layer(), pro = E.isPro();
    if (!l) {
      U.append(bar, [
        TB('plus', 'Add', () => E.addSheet()),
        TB('video', 'Media', () => E.addMedia(true)),
        TB('layers', 'Overlay', () => E.addMedia(false)),
        TB('text', 'Text', () => E.addText()),
        TB('music', 'Audio', () => E.audioSheet()),
        TB('captions', 'Captions', () => E.captions()),
        TB('beat', 'Beats', () => P.beats()),
        pro ? TB('shapes', 'Shape', () => E.addShape()) : null,
        pro ? TB('square', 'Solid', () => E.addSolid()) : null,
        TB('ratio', 'Canvas', () => P.canvas()),
        TB('flag', 'Markers', () => P.markers()),
        TB('phone', 'Safe zone', () => P.safeZone(), { on: E.p.safeZone !== 'none' }),
        TB('grid', 'Grid', () => { E.grid = !E.grid; E.updateOverlays(); E.renderToolbar(); }, { on: E.grid }),
      ]);
      return;
    }
    const main = E.isMain(l), lk = !!l.locked, idx = E.p.main.indexOf(l);
    const t = l.type;
    const items = [TB('check', 'Done', () => E.select(null))];
    const add = (...a) => items.push(TB(...a));
    const dis = { disabled: lk };
    if (t === 'placeholder') { add('upload', 'Fill slot', () => E.fillPlaceholder(), dis); }
    if (t === 'text' || t === 'caption') { add('edit', 'Edit', () => P.textEdit(), dis); if (t === 'caption') add('captions', 'Caption style', () => P.captionStyle(), dis); add('text', 'Font', () => P.font(), dis); add('palette', 'Style', () => P.textStyle(), dis); add('sparkles', 'Animation', () => P.textAnim(), dis); }
    if (t === 'shape') add('shapes', 'Shape', () => P.shape(), dis);
    if (t === 'solid') add('bucket', 'Colour', () => P.solidColor(), dis);
    add('scissors', 'Split', () => E.splitSel(), dis);
    if (t === 'video' || t === 'audio') { add('speed', 'Speed', () => P.speed(), dis); add('volume', 'Volume', () => P.volume(), dis); }
    if (t === 'audio') { add('beat', 'Beats', () => P.beats(l.id), dis); if (window.V3) add('brush', 'Clean up', () => V3.openAudioCleanup(), dis); }
    if (M.isVisual(l) && t !== 'caption') add('effects', 'Effects', () => P.effects(), dis);
    if (t === 'video' || t === 'image' || t === 'placeholder') { add('palette', 'Filters', () => P.filters(), dis); add('sliders', 'Adjust', () => P.adjust(), dis); }
    if (main && idx < E.p.main.length - 1) add('blend', 'Transition', () => P.transition(idx), dis);
    if (t === 'video' || t === 'image' || t === 'placeholder') add('fit', 'Crop & Fit', () => P.crop(), dis);
    if (M.isVisual(l)) { add('move', 'Move', () => P.transform(), dis); add('opacity', 'Opacity', () => P.opacity(), dis); }
    if (window.V3) {
      if (M.isVisual(l)) {
        add('sparkles', 'Animation', () => V3.openAnimations(), dis);
        add('layers', 'Mask', () => V3.openMask(), dis);
        add('copy', 'Object', () => V3.objectPanel(), {});
      }
      if (t === 'text' || t === 'caption') add('layers', 'Text behind', () => V3.textBehind(), dis);
      if (t === 'video' || t === 'image' || t === 'placeholder') {
        add('brush', 'Change BG', () => V3.openChangeBg(), dis);
        add('zap', 'Enhance', () => V3.openEnhance(), dis);
      }
      if (t === 'video') add('link', l.muted ? 'Link audio' : 'Unlink', () => V3.unlinkAudio(l), dis);
    }
    if (t === 'image') { add('wand', 'BG Remove', () => Nav.go('bgremove', { hash: l.media, layerId: l.id }), dis); add('upscale', 'Upscale', () => Nav.go('upscale', { hash: l.media, layerId: l.id }), dis); }
    if (E.isMotion() && M.isVisual(l)) add('zap', 'Motion', () => P.motionLab(), dis);
    if (pro && M.isVisual(l)) {
      add('diamond', 'Keyframes', () => P.keyframes(), dis);
      add('layers', 'Blending', () => P.blend(), dis);
      add('border', 'Border', () => P.border(), dis);
      if (!main) add('blend', 'In / Out', () => P.inout(), dis);
      if (!main) add('up', 'Order', (el) => E.order(el), dis);
    }
    if (t === 'video' || t === 'image' || t === 'audio') add('replace', 'Replace', () => E.replaceMedia(), dis);
    add('dup', 'Duplicate', () => E.duplicateSel(), dis);
    if (t === 'video' || t === 'audio') add(l.muted ? 'mute' : 'volume', l.muted ? 'Unmute' : 'Mute', () => E.toggle('muted'), dis);
    if (pro || l.hidden) add(l.hidden ? 'eyeoff' : 'eye', l.hidden ? 'Show' : 'Hide', () => E.toggle('hidden'));
    if (pro || l.locked) add(l.locked ? 'unlock' : 'lock', l.locked ? 'Unlock' : 'Lock', () => E.toggle('locked'));
    add('trash', 'Delete', () => E.deleteSel(), { cls: 'del', disabled: lk });
    U.append(bar, items);
  };

  /* ---------- add sheets ---------- */
  E.addSheet = () => {
    const pro = E.isPro();
    const b = (icon, label, fn, sub) => h('button', { onclick: () => { sh.close(); setTimeout(fn, 60); } }, ic(icon), h('span', { text: label }), sub ? h('span', { class: 't-cap muted', text: sub }) : null);
    const grid = h('div', { class: 'toolgrid', style: 'padding:0;background:none' },
      b('video', 'Video / Photo', () => E.addMedia(true)),
      b('layers', 'Overlay', () => E.addMedia(false)),
      b('text', 'Text', () => E.addText()),
      b('smile', 'Sticker', () => (E.stickerSheet ? E.stickerSheet() : E.addText()), 'Emoji'),
      b('music', 'Music', () => E.addAudioFile()),
      b('sfx', 'SFX', () => E.sfxSheet()),
      b('mic', 'Voiceover', () => E.P.voiceover()),
      b('sparkles', 'AI Voiceover (TTS)', () => E.P.ttsVoiceover(), 'Offline'),
      b('captions', 'Captions', () => E.captions(), 'AI'),
      pro ? b('shapes', 'Shape', () => E.addShape()) : null,
      pro ? b('square', 'Solid', () => E.addSolid()) : null,
      pro ? b('slot', 'Slot', () => E.addSlot()) : null);
    const sh = UI.sheet({ title: 'Add', body: grid });
  };
  E.audioSheet = () => {
    const b = (icon, label, sub, fn) => h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: () => { sh.close(); setTimeout(fn, 60); } }, h('div', { class: 'li-ic' }, ic(icon, 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: label }), h('div', { class: 'li-s', text: sub })), ic('chevr', 'sm'));
    const sh = UI.sheet({ title: 'Add audio', body: h('div', { class: 'card list' },
      b('music', 'Music from phone', 'Song or audio file from your phone', () => E.addAudioFile()),
      b('sfx', 'Official library & sound effects', 'Built-in SFX, official drops and your own sounds', () => E.sfxSheet()),
      b('mic', 'Voiceover', 'Record your own voice', () => E.P.voiceover()),
      b('sparkles', 'AI Voiceover (Text-to-Speech)', 'Type script → Hindi / English voiceover, offline (APK)', () => E.P.ttsVoiceover())) });
  };
  E.sfxSheet = async () => {
    const body = h('div', { class: 'col', style: 'gap:8px' }, h('div', { class: 'row' }, h('div', { class: 'spin' }), h('span', { class: 'muted', text: 'Preparing sounds…' })));
    const sh = UI.sheet({ title: 'Sounds & official audio', body, onClose: () => { SFX.stopPreview(); Community.stopPreview(); } });
    try { await SFX.ensureAll(); } catch (e) { body.innerHTML = ''; body.appendChild(UI.banner('err', 'alert', 'Couldn\'t prepare SFX: ' + e.message)); return; }
    const addLayerFromHash = (hash, name, dur) => {
      sh.close(); SFX.stopPreview(); Community.stopPreview();
      const l = M.newLayer(E.p, 'audio', { media: hash, srcDur: dur, start: Player.time(), name: String(name || 'Sound').slice(0, 40) });
      l.vol = 0.8;
      E.addLayer(l);
    };
    const playBtn = (fn, name, primary) => h('button', { class: 'li-ic' + (primary ? ' primary' : ''), 'aria-label': 'Play ' + name, onclick: fn }, ic('play', 'sm'));
    const extForBlob = (blob, name) => Community.extFor(Community.normalizeMime(blob.type, name), name) || ({ 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/wav': 'wav', 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/aac': 'aac' }[blob.type] || 'bin');
    const render = async () => {
      body.innerHTML = '';
      // Built-in SFX
      body.appendChild(h('div', { class: 'sfx-sec-h' }, h('span', { text: 'Built-in SFX' }), h('span', { class: 't-cap muted', text: 'Offline' })));
      const list = h('div', { class: 'card list' });
      Object.keys(Cat.SFX).forEach(id => {
        const name = Cat.SFX[id].name, dur = (SFX.meta(id) || {}).dur || SFX.durOf(id);
        list.appendChild(h('div', { class: 'li' },
          playBtn(() => { Community.stopPreview(); SFX.preview(id); }, name, true),
          h('div', { class: 'grow' }, h('div', { class: 'li-t', text: name }), h('div', { class: 'li-s', text: dur.toFixed(1) + 's' })),
          h('button', { class: 'btn secondary sm', onclick: () => addLayerFromHash(id, name, dur) }, ic('plus', 'sm'), 'Add')));
      });
      body.appendChild(list);
      // Official community sounds
      const off = Community.officialAudio();
      body.appendChild(h('div', { class: 'sfx-sec-h' },
        h('span', { text: 'Official sounds' }),
        h('span', { class: 't-cap muted', text: Community.isSyncing() ? 'Syncing…' : (off.length ? off.length + ' items' : 'Community library') })));
      if (!off.length) {
        body.appendChild(h('div', { class: 't-cap muted', style: 'padding:0 2px 10px', text: !U.online() ? 'Connect to the internet to load official sounds.' : 'No official sounds yet. Admin drops and approved submissions appear here.' }));
      } else {
        const olist = h('div', { class: 'card list' });
        off.forEach(it => {
          const km = { audio_sfx: 'SFX', audio_bgm: 'Music' }[it.kind] || 'Audio';
          const dur = Number(it.duration_sec) || 0;
          const add = h('button', { class: 'btn secondary sm', onclick: async () => {
            add.disabled = true; add.textContent = 'Adding…';
            try {
              const hash = await Community.ensureOfficialAudio(it);
              const meta = Media.cached(hash);
              addLayerFromHash(hash, it.title, dur || (meta && meta.dur) || 3);
            } catch (e) { add.disabled = false; add.replaceChildren(ic('plus', 'sm'), document.createTextNode('Add')); UI.toast(e.message || 'Could not add the official sound.', { type: 'err' }); }
          } }, ic('plus', 'sm'), 'Add');
          olist.appendChild(h('div', { class: 'li' },
            playBtn(() => { SFX.stopPreview(); Community.previewOfficialAudio(it); }, it.title, true),
            h('div', { class: 'grow', style: 'min-width:0' },
              h('div', { class: 'li-t ell', text: it.title }),
              h('div', { class: 'li-s ell', text: km + (it.author_name ? ' · ' + it.author_name : '') + (dur ? ' · ' + dur.toFixed(1) + 's' : '') })),
            add));
        });
        body.appendChild(olist);
      }
      // My sounds
      const mine = await SFX.userList();
      body.appendChild(h('div', { class: 'sfx-sec-h' },
        h('span', { text: 'My sounds' }),
        h('button', { class: 'btn ghost sm', onclick: async () => { const f = await U.pickFiles('audio/*', false); if (!f.length) return; try { await SFX.addUser(f[0]); render(); UI.toast('Sound added', { type: 'ok' }); } catch (e) { UI.toast(e.message, { type: 'err' }); } } }, ic('plus', 'sm'), 'Import')));
      if (!mine.length) {
        body.appendChild(h('div', { class: 't-cap muted', style: 'padding:0 2px 10px', text: 'Import short sounds (up to 60 sec). You can submit a private sound for review (30 sec / 1 MB max).' }));
      } else {
        const mlist = h('div', { class: 'card list' });
        mine.forEach(u => {
          const subBtn = h('button', { class: 'btn secondary sm', onclick: async () => {
            try {
              const blob = await Media.blob(u.hash); if (!blob) throw new Error('The sound file is missing.');
              if (blob.size > COMMUNITY.MAX_USER_AUDIO_BYTES) throw new Error('User audio must be under 1 MB. This sound is ' + U.bytes(blob.size) + '.');
              if ((u.dur || 0) > COMMUNITY.MAX_USER_AUDIO_SEC + 0.25) throw new Error('User audio must be 30 seconds or shorter.');
              const mime = Community.normalizeMime(blob.type, u.name); const ext = extForBlob(blob, u.name);
              const st = Community.statusFor('sfx:' + u.hash);
              if (st && st.status === 'pending') { UI.toast('This sound is already pending review.', { ms: 2200 }); return; }
              Community.openSubmitSheet({ kind: 'audio_sfx', title: u.name, data: { tone: 'sfx' }, file: blob, fileName: u.name + '.' + ext, mime, durationSec: u.dur || 0, localRef: 'sfx:' + u.hash, onDone: () => { if (sh.isOpen()) render(); } });
            } catch (e) { UI.toast(e.message || 'Could not prepare the submission.', { type: 'err' }); }
          } }, ic('send', 'sm'), 'Submit');
          mlist.appendChild(h('div', { class: 'li' },
            playBtn(() => { Community.stopPreview(); SFX.preview(u.hash); }, u.name, true),
            h('div', { class: 'grow' }, h('div', { class: 'li-t', text: u.name }), h('div', { class: 'li-s', text: (u.dur || 1).toFixed(1) + 's' })),
            subBtn,
            h('button', { class: 'ibtn sm', 'aria-label': 'Remove ' + u.name, onclick: async () => { await SFX.removeUser(u.hash); sh.close(); E.sfxSheet(); } }, ic('trash', 'sm')),
            h('button', { class: 'btn secondary sm', onclick: () => addLayerFromHash(u.hash, u.name, u.dur || 1) }, ic('plus', 'sm'), 'Add')));
        });
        body.appendChild(mlist);
      }
      body.appendChild(h('div', { class: 't-cap muted', style: 'padding:4px 2px 10px', text: 'Official sounds download once and then work offline in your projects.' }));
    };
    await render();
  };
  E.captions = () => {
    AIScreens.captionsFlow({
      p: E.p, sel: E.layer(),
      apply: (segs, o) => {
        const p = E.p;
        const old = p.layers.filter(l => l.type === 'caption' && l.cap && l.cap.auto);
        const doIt = (replace) => {
          const layers = AI.captionLayers(p, segs, o);
          E.edit(() => {
            if (replace) old.forEach(l => { const f = M.find(p, l.id); if (f) f.arr.splice(f.i, 1); });
            const firstAudio = p.layers.findIndex(l => l.type === 'audio');
            if (firstAudio >= 0) p.layers.splice(firstAudio, 0, ...layers); else p.layers.push(...layers);
          }, { structure: true, toolbar: true });
          E.select(layers[0] ? layers[0].id : null);
          UI.toast(layers.length + ' captions added', { type: 'ok' });
        };
        if (old.length) UI.dialog({ title: 'Existing captions?', text: 'This project already has ' + old.length + ' auto captions. Replace them?', icon: 'captions', actions: [{ label: 'Keep both', kind: 'secondary', value: false }, { label: 'Replace', kind: 'primary', value: true }], cancelValue: null }).then(v => { if (v !== null) doIt(v); });
        else doIt(false);
      },
    });
  };

  /* ---------- transport / top ---------- */
  E.updateTransport = () => {
    if (!E.trans) return;
    const playing = Player.isPlaying();
    E.playBtn.replaceChildren(ic(playing ? 'pause' : 'play'));
    E.playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    E.undoBtn.disabled = !Hist.canUndo(); E.redoBtn.disabled = !Hist.canRedo();
    const l = E.layer();
    const showKf = E.isPro() && l && M.isVisual(l) && E.active(l);
    E.kfBtn.classList.toggle('hidden', !showKf);
    if (showKf) {
      const st = M.kfStateAt(l, ['x', 'y', 'sx', 'sy', 'rot'], E.tl(l), E.kfTol());
      E.kfBtn.classList.toggle('on', st === 'on');
      E.kfBtn.style.color = st === 'none' ? '' : 'var(--accent)';
    }
  };
  E.updateTop = () => {
    if (document.activeElement !== E.nameInp) E.nameInp.value = E.p.name;
    E.modeSeg.set(E.p.mode);
    if (E.el) E.el.classList.toggle('mode-motion', E.p.mode === 'motion');
  };
  E.fullscreen = () => {
    const ov = h('div', { class: 'fullprev', role: 'dialog', 'aria-label': 'Full screen preview' });
    const cv = E.canvas;
    const bar = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Seek', class: 'fp-seek' });
    const tm = h('span', { class: 'mono t-cap' });
    const pb = h('button', { class: 'ibtn', 'aria-label': 'Play' }, ic('play'));
    const ctr = h('div', { class: 'fp-bar' }, pb, bar, tm, h('button', { class: 'ibtn', 'aria-label': 'Close', onclick: () => close() }, ic('x')));
    const box = h('div', { class: 'fp-stage' });
    ov.append(box, ctr);
    document.body.appendChild(ov);
    box.appendChild(cv);
    const fit = () => Player.setStage(box.clientWidth, box.clientHeight);
    fit();
    const upd = () => { const D = M.duration(E.p) || 1; bar.value = Math.round(Player.time() / D * 1000); tm.textContent = U.dur(Player.time()) + ' / ' + U.dur(D); pb.replaceChildren(ic(Player.isPlaying() ? 'pause' : 'play')); };
    const off1 = Player.on('time', upd), off2 = Player.on('state', upd);
    pb.onclick = () => Player.toggle();
    box.onclick = () => Player.toggle();
    bar.oninput = () => { Player.seek(bar.value / 1000 * M.duration(E.p)); upd(); };
    window.addEventListener('resize', fit);
    upd();
    Player.play();
    let closed = false;
    const tok = Nav.pushOverlay(() => close(true));
    function close(fromBack) {
      if (closed) return; closed = true;
      Player.pause(); off1(); off2(); window.removeEventListener('resize', fit);
      E.wrap.insertBefore(cv, E.wrap.firstChild);
      ov.remove();
      if (!fromBack) Nav.closeOverlay(tok);
      E.layoutStage();
      E.seek(Player.time());
    }
  };
  E.layoutStage = () => {
    if (!E.stage || !E.p) return;
    Player.setStage(E.stage.clientWidth - 8, E.stage.clientHeight - 8);
    E.updateOverlays();
  };

  /* ---------- the screen ---------- */
  Nav.register('editor', (params) => {
    const nameInp = h('input', { class: 'ed-name', maxlength: 60, 'aria-label': 'Project name' });
    const modeSeg = IS_LITE ? (() => { const s = h('span', { class: 'badge dim', text: 'Basic' }); s.set = () => { }; return s; })() : UI.seg([{ value: 'simple', label: 'Simple' }, { value: 'pro', label: 'Pro' }, { value: 'motion', label: 'Motion' }], 'simple', (v) => {
      if (!E.p) return;
      E.edit(() => { E.p.mode = v; }, { toolbar: true });
      E.closePanel();
      if (v === 'simple' && M.usesPro(E.p)) UI.toast('Advanced features stay in this project — Simple mode only hides their buttons. Switch to Pro or Motion to show them again.', { ms: 3500 });
    });
    const exportBtn = h('button', { class: 'btn primary btn-export', onclick: () => E.X.open() }, ic('export', 'sm'), 'Export');
    const top = h('div', { class: 'ed-top' },
      h('button', { class: 'ibtn', 'aria-label': 'Back', onclick: () => Nav.back() }, ic('back')),
      nameInp, h('div', { class: 'ed-mode' }, modeSeg), exportBtn);
    const canvas = h('canvas', { class: 'view', 'aria-label': 'Video preview' });
    const gridOv = h('div', { class: 'grid-ov hidden', style: 'inset:0' });
    const safeOv = h('div', { class: 'safe-ov', style: 'inset:0' });
    const guideV = h('div', { class: 'guide v hidden' }), guideH = h('div', { class: 'guide h hidden' });
    const selBox = h('div', { class: 'sel-box hidden' },
      h('i', { style: 'left:-7px;top:-7px' }), h('i', { style: 'right:-7px;top:-7px' }), h('i', { style: 'left:-7px;bottom:-7px' }), h('i', { style: 'right:-7px;bottom:-7px' }),
      h('i', { class: 'rot', style: 'left:50%;top:-35px;margin-left:-7px' }));
    const wrap = h('div', { class: 'stage-wrap' }, canvas, gridOv, safeOv, guideV, guideH, selBox);
    const zoomBtn = h('button', { class: 'ibtn hidden', 'aria-label': 'Reset zoom', onclick: () => { E.view = { z: 1, x: 0, y: 0 }; E.applyView(); E.updateOverlay(); } }, ic('fit', 'sm'), h('span', { class: 't-cap mono' }, '100%'));
    const stageMsg = h('div', { class: 'stage-msg hidden' });
    const stage = h('div', { class: 'ed-stage' }, wrap,
      h('div', { class: 'stage-tools' }, h('button', { class: 'ibtn', 'aria-label': 'Full screen preview', onclick: () => E.fullscreen() }, ic('full', 'sm')), zoomBtn), stageMsg);
    const playBtn = h('button', { class: 'ibtn play', 'aria-label': 'Play', onclick: () => { Player.ensureAudio(); Player.toggle(); } }, ic('play'));
    const undoBtn = h('button', { class: 'ibtn', 'aria-label': 'Undo', onclick: () => E.undo() }, ic('undo'));
    const redoBtn = h('button', { class: 'ibtn', 'aria-label': 'Redo', onclick: () => E.redo() }, ic('redo'));
    const kfBtn = h('button', { class: 'ibtn hidden', 'aria-label': 'Toggle keyframe', onclick: () => E.toggleKfGroup(['x', 'y', 'sx', 'sy', 'rot']) }, ic('diamond'));
    const trans = h('div', { class: 'ed-trans' },
      h('div', { class: 'row', style: 'gap:0' }, undoBtn, redoBtn),
      h('div', { class: 'row', style: 'gap:0' },
        h('button', { class: 'ibtn', 'aria-label': 'Jump to start', onclick: () => E.seek(0) }, ic('start')), playBtn,
        h('button', { class: 'ibtn', 'aria-label': 'Jump to end', onclick: () => E.seek(M.duration(E.p)) }, ic('end'))),
      h('div', { class: 'row', style: 'gap:0;min-width:88px;justify-content:flex-end' }, kfBtn,
        h('button', { class: 'ibtn', 'aria-label': 'Add', onclick: () => E.addSheet() }, ic('plus'))));
    const tbar = h('div', { class: 'tbar', role: 'toolbar', 'aria-label': 'Tools' });
    const bottom = h('div', { class: 'ed-bottom' });
    const el = h('div', { class: 'ed' }, top, stage, trans, bottom);
    Object.assign(E, { el, canvas, wrap, stage, gridOv, safeOv, selBox, guideV, guideH, zoomBtn, stageMsg, trans, playBtn, undoBtn, redoBtn, kfBtn, tbar, bottom, nameInp, modeSeg });
    nameInp.addEventListener('change', () => { const v = nameInp.value.trim(); if (!v) { nameInp.value = E.p.name; return; } E.edit(() => { E.p.name = v.slice(0, 60); }); });
    nameInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') nameInp.blur(); });
    stageGestures(stage);
    const offs = [];
    let ro = null, backupTimer = 0, alive = true;
    function msg(text) { stageMsg.textContent = text || ''; stageMsg.classList.toggle('hidden', !text); }
    let limitMsg = '';
    const showMsg = () => msg(limitMsg);
    return {
      el,
      async mount() {
        E.screen = this;
        let p = Session.p && Session.p.id === params.id ? Session.p : await Projects.load(params.id);
        if (!alive) return;
        if (!p) { await UI.alert('Project not found', 'This project was deleted or is damaged.', 'alert', 'err'); Nav.back(); return; }
        Session.p = E.p = p;
        if (Session.histFor !== p.id) { Hist.reset(); Session.histFor = p.id; E.sel = null; E.view = { z: 1, x: 0, y: 0 }; Session.t = 0; }
        for (const l of M.all(p)) if (l.media) await Media.get(l.media);
        if (M.all(p).some(l => l.media && /^sfx_/.test(l.media) && !Media.cached(l.media))) { await SFX.ensureAll().catch(() => { }); for (const l of M.all(p)) if (l.media) await Media.get(l.media); }
        if (!alive) return;
        E.timeline = Ed.Timeline.create(E);
        bottom.append(E.timeline.el, tbar);
        Player.attach(canvas, p);
        E.layoutStage();
        E.updateTop();
        E.renderToolbar();
        E.timeline.render();
        let t0 = 0;
        if (params.t !== undefined && params.t !== null && isFinite(+params.t)) t0 = +params.t;
        else { const rv = KV.get('resume:' + p.id, null); if (rv && typeof rv.t === 'number' && isFinite(rv.t)) t0 = rv.t; }
        t0 = U.clamp(t0, 0, M.duration(p));
        const persistResume = U.throttle((t) => {
          if (!E.p) return;
          try {
            KV.set('resume:' + E.p.id, { t: Math.max(0, +t || 0), at: Date.now() });
            KV.set('lastEditing', { id: E.p.id, at: Date.now() });
          } catch (e) { }
        }, 1200);
        try { KV.set('lastEditing', { id: p.id, at: Date.now() }); KV.set('resume:' + p.id, { t: t0, at: Date.now() }); } catch (e) { }
        E.timeline.scrollTo(t0, true);
        E.seek(t0, 'timeline');
        offs.push(Player.on('time', (t) => { E.timeline.scrollTo(t); E.timeline.setTime(t); if (!Player.isPlaying()) E.updateOverlay(); E.panelSync && E.panelSync(true); persistResume(t); }));
        offs.push(Player.on('state', (pl) => { E.updateTransport(); if (pl) { E.selBox.classList.add('hidden'); } else E.updateOverlay(); }));
        offs.push(Player.on('limit', (m) => { limitMsg = m; showMsg(); }));
        offs.push(Hist.on('change', () => E.updateTransport()));
        const building = () => E.p && M.all(E.p).some(l => l.type === 'video' && l.media && ['queued', 'building'].includes(Proxies.statusSync(l.media)));
        offs.push(Proxies.on('change', U.debounce(() => { E.timeline && E.timeline.render(); }, 300)));
        offs.push(Media.on('added', () => E.timeline && E.timeline.render()));
        ro = new ResizeObserver(U.debounce(() => { E.layoutStage(); E.timeline && E.timeline.render(); }, 60));
        ro.observe(stage); ro.observe(bottom);
        M.all(p).forEach(l => { if (l.type === 'video' && l.media) Proxies.ensure(l.media); });
        backupTimer = setInterval(() => { if (E.p) Projects.backup(E.p); }, 5 * 60 * 1000);
        E.updateTransport();
        const tool = params.tool; delete params.tool;
        if (params.fresh) { delete params.fresh; setTimeout(() => E.addMedia(true), 250); }
        if (tool === 'captions') setTimeout(() => E.captions(), 300);
        if (tool === 'beats') setTimeout(() => E.P.beats(), 300);
        if (tool === 'export') setTimeout(() => E.X.open(), 300);
        if (tool === 'tts') setTimeout(() => E.P.ttsVoiceover(), 300);
      },
      unmount() {
        alive = false;
        E.closePanel(true);
        offs.forEach(f => f()); offs.length = 0;
        if (ro) ro.disconnect();
        clearInterval(backupTimer);
        if (E.p) {
          Session.t = Player.time();
          try {
            KV.set('resume:' + E.p.id, { t: Player.time() || 0, at: Date.now() });
            KV.set('lastEditing', { id: E.p.id, at: Date.now() });
            Projects.journalNow(E.p);
          } catch (e) { }
          try {
            Player.renderNow();
            const s = 160 / Math.max(E.p.width, E.p.height);
            const c = U.canvas(Math.round(E.p.width * s), Math.round(E.p.height * s));
            c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
            const url = c.toDataURL('image/jpeg', 0.7);
            E.save.cancel();
            lastBackupAt = Date.now();
            Projects.backup(E.p).catch(() => { });
            const pid = E.p.id;
            Projects.save(E.p, { thumb: url }).catch(() => { }).then(() => Projects.setThumb(pid, url));
          } catch (e) { E.save.flush(); }
        }
        Player.detach();
        E.timeline = null; E.screen = null;
      },
      onBack() {
        if (E.panel) { E.closePanel(); return false; }
        if (E.sel) { E.select(null); return false; }
      },
    };
  });

  return E;
})();

/* ---- 81_timeline.js ---- */
/* =====================================================================
   TIMELINE — playhead fixed in the centre (Alight Motion style), rows for
   overlays / main track / audio, trim handles, long-press drag, pinch zoom.
   ===================================================================== */
Ed.Timeline = (() => {
  const { h } = U;
  const TYPE_IC = { video: 'video', image: 'image', text: 'text', caption: 'captions', shape: 'shapes', solid: 'square', audio: 'music', placeholder: 'slot' };
  const STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];

  function create(E) {
    const scroller = h('div', { class: 'tl-scroll', role: 'region', 'aria-label': 'Timeline' });
    const ruler = h('div', { class: 'tl-ruler' });
    const rc = h('canvas', { 'aria-hidden': 'true' });
    ruler.appendChild(rc);
    const rows = h('div', { class: 'tl-rows' });
    const inner = h('div', { class: 'tl-inner' }, ruler, rows);
    scroller.appendChild(inner);
    const timeLbl = h('div', { class: 'tl-time', 'aria-live': 'off' });
    const empty = h('div', { class: 'tl-empty hidden', text: 'Tap + below and add a video or photo' });
    const el = h('div', { class: 'tl' }, scroller, h('div', { class: 'tl-playhead' }), timeLbl, empty);

    let pps = KV.get('tlZoom', 80), half = 0, D = 0, expected = -1;
    let busy = null;            // active drag/trim
    let lp = null, suppressClick = false, pinch = null;
    const els = new Map();      // layer id -> clip element
    const X = (t) => half + t * pps;

    /* ---------- ruler ---------- */
    function drawRuler() {
      const W = scroller.clientWidth, Hh = 34, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!W) return;
      if (rc.width !== Math.round(W * dpr)) { rc.width = Math.round(W * dpr); rc.height = Math.round(Hh * dpr); rc.style.width = W + 'px'; rc.style.height = Hh + 'px'; }
      rc.style.left = scroller.scrollLeft + 'px';
      const x = rc.getContext('2d');
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, W, Hh);
      const t0 = (scroller.scrollLeft - half) / pps, t1 = t0 + W / pps;
      const step = STEPS.find(s => s * pps >= 64) || 600;
      const minor = step / 5;
      x.fillStyle = '#5B6B82';
      for (let t = Math.max(0, Math.floor(t0 / minor) * minor); t <= Math.min(t1, D + step); t += minor) {
        const px = (t - t0) * pps;
        const major = Math.abs(t / step - Math.round(t / step)) < 1e-6;
        x.fillRect(Math.round(px), major ? 20 : 26, 1, major ? 14 : 8);
      }
      x.fillStyle = '#B7C4D9'; x.font = '500 10px "JetBrains Mono", monospace'; x.textAlign = 'center';
      for (let t = Math.max(0, Math.ceil(t0 / step) * step); t <= Math.min(t1, D + step); t += step) {
        const px = (t - t0) * pps;
        const m = Math.floor(t / 60), s = t - m * 60;
        x.fillText(step < 1 ? `${m}:${s.toFixed(1).padStart(4, '0')}` : `${m}:${String(Math.round(s)).padStart(2, '0')}`, px, 14);
      }
      // project end
      if (D > 0 && D >= t0 && D <= t1) { x.fillStyle = '#2563EB'; x.fillRect(Math.round((D - t0) * pps), 4, 2, 30); }
    }
    function renderMarkers() {
      ruler.querySelectorAll('.tl-marker').forEach(m => m.remove());
      (E.p.markers || []).forEach(m => ruler.appendChild(h('button', { class: 'tl-marker', style: { left: X(m.t) + 'px', background: m.color || '#FBBF24' }, 'aria-label': 'Marker ' + (m.label || ''), onclick: (e) => { e.stopPropagation(); E.P.markerEdit(m); } })));
    }
    ruler.addEventListener('click', (e) => {
      if (e.target.closest('.tl-marker')) return;
      const r = inner.getBoundingClientRect();
      E.seek(U.clamp((e.clientX - r.left - half) / pps, 0, D));
    });

    /* ---------- rows & clips ---------- */
    function fmt(t) { const m = Math.floor(t / 60), s = t - m * 60; return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`; }
    function setTime(t) { timeLbl.textContent = fmt(t) + ' / ' + fmt(D); }
    function clipEl(l, isMain) {
      const meta = l.media ? Media.cached(l.media) : null;
      const missing = !!(l.media && !meta);
      const c = h('div', { class: `clip t-${l.type}` + (E.sel === l.id ? ' sel' : '') + (l.hidden || l.muted ? ' hidden-l' : '') + (missing ? ' missing' : ''), dataset: { id: l.id }, role: 'button', 'aria-label': (M.TYPE_NAMES[l.type] || 'Layer') + ': ' + (l.name || ''), tabindex: '-1' });
      if (l.type === 'video' && meta) {
        const strip = h('div', { class: 'c-strip' });
        c.appendChild(strip);
        Media.strip(l.media).then(s => {
          if (!s || !strip.isConnected) return;
          const avg = l.curve ? M.curveAvg(l.curve.pts) : (l.speed || 1);
          strip.style.backgroundImage = `url(${s.url})`;
          strip.style.backgroundSize = `${(meta.dur / avg) * pps}px 100%`;
          strip.style.backgroundPosition = `${-(l.srcIn / avg) * pps}px 0`;
          strip.style.backgroundRepeat = 'no-repeat';
        }).catch(() => { });
      } else if (l.type === 'image' && meta) {
        const strip = h('div', { class: 'c-strip' });
        c.appendChild(strip);
        Media.strip(l.media).then(s => { if (s && strip.isConnected) { strip.style.backgroundImage = `url(${s.url})`; strip.style.backgroundRepeat = 'repeat-x'; strip.style.backgroundSize = 'auto 100%'; } }).catch(() => { });
      } else if (l.type === 'audio' && meta) {
        const cv = h('canvas', { class: 'c-wave', 'aria-hidden': 'true' });
        c.appendChild(cv);
        Media.waveform(l.media).then(peaks => drawWave(cv, l, peaks)).catch(() => { });
      }
      const label = l.type === 'text' || l.type === 'caption' ? (l.text.str || '').split('\n')[0] : l.type === 'placeholder' ? (l.ph.label || 'Slot') + (l.ph.hint ? ' · ' + l.ph.hint : '') : (l.name || M.TYPE_NAMES[l.type]);
      c.appendChild(h('div', { class: 'c-label' }, ic(l.locked ? 'lock' : TYPE_IC[l.type] || 'square'), h('span', { text: label })));
      if (M.isVisual(l)) M.allKfTimes(l).forEach(t => { if (t >= 0 && t <= l.dur) c.appendChild(h('i', { class: 'kf', style: { left: (t * pps) + 'px' } })); });
      if (l.type === 'audio') (l.beats || []).forEach(b => { const t = M.localOfSrc(l, b); if (t >= 0 && t <= l.dur) c.appendChild(h('i', { class: 'beat', style: { left: (t * pps) + 'px' } })); });
      if (missing) c.appendChild(h('span', { class: 'miss', title: 'Media missing' }, ic('alert', 'xs')));
      const hl = h('div', { class: 'h l', 'aria-label': 'Trim start' }), hr = h('div', { class: 'h r', 'aria-label': 'Trim end' });
      c.append(hl, hr);
      bindClip(c, l, isMain);
      bindHandle(hl, l, 'l'); bindHandle(hr, l, 'r');
      els.set(l.id, c);
      place(c, l);
      return c;
    }
    function place(c, l) { c.style.left = X(l.start) + 'px'; c.style.width = Math.max(4, l.dur * pps) + 'px'; }
    function drawWave(cv, l, peaks) {
      if (!cv.isConnected || !peaks || !peaks.length) return;
      const w = Math.min(4096, Math.max(4, Math.round(l.dur * pps))), hh = 44;
      cv.width = w; cv.height = hh;
      const x = cv.getContext('2d');
      x.fillStyle = 'rgba(134,239,172,.55)';
      for (let i = 0; i < w; i++) {
        const tl = (i / w) * l.dur;
        const s = M.srcAt(l, tl);
        const pk = peaks[Math.min(peaks.length - 1, Math.max(0, Math.floor(s * 100)))] || 0;
        const v = Math.max(1, pk * (hh - 6) * (l.muted ? 0.3 : Math.min(1.3, l.vol === undefined ? 1 : l.vol)));
        x.fillRect(i, (hh - v) / 2, 1, v);
      }
    }
    function row(label, kids, o = {}) {
      return h('div', { class: 'tl-row' + (o.thin ? ' thin' : ''), dataset: o.data || {}, 'aria-label': label + ' track' }, kids);
    }
    function render() {
      if (busy) { relayout(); return; }
      const p = E.p; if (!p) return;
      half = scroller.clientWidth / 2;
      D = M.duration(p);
      inner.style.width = (D * pps + 2 * half + 1) + 'px';
      rows.innerHTML = ''; els.clear();
      const overlays = p.layers.filter(l => l.type !== 'audio').slice().reverse();
      overlays.forEach(l => rows.appendChild(row(M.TYPE_NAMES[l.type] || 'Layer', [clipEl(l, false)], { data: { ov: l.id } })));
      const mainKids = p.main.map(l => clipEl(l, true));
      p.main.forEach((c, i) => {
        if (i >= p.main.length - 1) return;
        const on = !!(c.tnext && c.tnext.id);
        mainKids.push(h('button', { class: 'trans-dot' + (on ? ' on' : ''), style: { left: X(c.start + c.dur - (c._ov || 0) / 2) + 'px' }, 'aria-label': 'Transition ' + (i + 1), onclick: (e) => { e.stopPropagation(); E.P.transition(i); } }, ic(on && Cat.TRANSITIONS[c.tnext.id] ? Cat.TRANSITIONS[c.tnext.id].icon : 'plus')));
      });
      const endMain = p.main.length ? p.main[p.main.length - 1].start + p.main[p.main.length - 1].dur : 0;
      mainKids.push(h('button', { class: 'tl-add', style: { left: (X(endMain) + 6) + 'px' }, 'aria-label': 'Add media to main track', onclick: (e) => { e.stopPropagation(); E.addMedia(true); } }, ic('plus', 'sm')));
      rows.appendChild(row('Main', mainKids, { data: { main: '1' } }));
      p.layers.filter(l => l.type === 'audio').forEach(l => rows.appendChild(row('Audio', [clipEl(l, false)], { thin: false })));
      empty.classList.toggle('hidden', M.all(p).length > 0);
      drawRuler(); renderMarkers(); setTime(Player.time());
    }
    function relayout() {
      const p = E.p;
      D = M.duration(p);
      inner.style.width = (D * pps + 2 * half + 1) + 'px';
      M.all(p).forEach(l => { const c = els.get(l.id); if (c) place(c, l); });
      rows.querySelectorAll('.trans-dot').forEach((d, i) => { const c = p.main[i]; if (c) d.style.left = X(c.start + c.dur - (c._ov || 0) / 2) + 'px'; });
      drawRuler(); setTime(Player.time());
    }
    rows.addEventListener('click', (e) => { if (!e.target.closest('.clip,.trans-dot,.tl-add')) E.select(null); });

    /* ---------- scrolling = scrubbing ---------- */
    scroller.addEventListener('scroll', () => {
      drawRuler();
      if (expected >= 0 && Math.abs(scroller.scrollLeft - expected) < 1.5) return;
      expected = -1;
      if (busy) return;
      if (Player.isPlaying()) Player.pause();
      E.seek(U.clamp(scroller.scrollLeft / pps, 0, D), 'timeline');
    }, { passive: true });
    function scrollTo(t, force) {
      const L = t * pps;
      if (!force && Math.abs(scroller.scrollLeft - L) < 0.5) return;
      expected = L;
      scroller.scrollLeft = L;
      if (Math.abs(scroller.scrollLeft - L) > 1.5) expected = scroller.scrollLeft;
      drawRuler();
    }
    function setZoom(np, keepT) {
      pps = U.clamp(np, 6, 640);
      KV.set('tlZoom', Math.round(pps));
      render();
      scrollTo(keepT, true);
    }

    /* ---------- touch: pinch zoom + blocking scroll during drags ---------- */
    const dist = (ts) => Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
    scroller.addEventListener('touchstart', (e) => { if (e.touches.length === 2 && !busy) { cancelLp(); pinch = { d0: dist(e.touches), pps0: pps, t: Player.time() }; } }, { passive: true });
    scroller.addEventListener('touchmove', (e) => {
      if (busy) { if (e.cancelable) e.preventDefault(); return; }
      if (pinch && e.touches.length === 2) { if (e.cancelable) e.preventDefault(); setZoom(pinch.pps0 * dist(e.touches) / Math.max(10, pinch.d0), pinch.t); }
    }, { passive: false });
    scroller.addEventListener('touchend', (e) => { if (e.touches.length < 2) pinch = null; }, { passive: true });
    scroller.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); setZoom(pps * (e.deltaY < 0 ? 1.15 : 0.87), Player.time()); } }, { passive: false });

    /* ---------- clip interactions ---------- */
    function cancelLp() { if (lp) { clearTimeout(lp.timer); lp = null; } }
    function bindClip(c, l, isMain) {
      c.addEventListener('click', (e) => {
        if (suppressClick) { suppressClick = false; return; }
        if (e.target.closest('.h')) return;
        e.stopPropagation();
        if (E.sel !== l.id) E.select(l.id);
        if (l.media && !Media.cached(l.media)) UI.toast('Media for this clip is missing — tap "Replace" to choose it again.', { type: 'warn' });
      });
      c.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.h') || l.locked || busy || pinch) return;
        cancelLp();
        lp = { sx: e.clientX, sy: e.clientY, pid: e.pointerId, timer: setTimeout(() => startDrag(c, l, isMain, e.pointerId, lp && lp.sx, lp && lp.sy), 380) };
      });
      c.addEventListener('pointermove', (e) => {
        if (lp && Math.hypot(e.clientX - lp.sx, e.clientY - lp.sy) > 8) cancelLp();
        if (busy && busy.kind === 'drag' && busy.l === l) dragMove(e);
      });
      const end = (e) => { cancelLp(); if (busy && busy.kind === 'drag' && busy.l === l) dragEnd(e); };
      c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    }
    function startDrag(c, l, isMain, pid, sx, sy) {
      lp = null;
      if (Player.isPlaying()) Player.pause();
      try { c.setPointerCapture(pid); } catch (e) { }
      busy = { kind: 'drag', l, c, isMain, sx, sy, start0: l.start, dx: 0, dy: 0 };
      c.classList.add('dragging');
      U.haptic(18);
      E.begin();
      if (E.sel !== l.id) { E.sel = l.id; c.classList.add('sel'); E.renderToolbar(); E.updateOverlay(); }
    }
    function snapT(t, excludeId) {
      const pts = M.snapPoints(E.p, excludeId, Player.time());
      return M.snap(t, pts, 10 / pps);
    }
    function dragMove(e) {
      const b = busy;
      b.dx = e.clientX - b.sx; b.dy = e.clientY - b.sy;
      if (b.isMain) { b.c.style.transform = `translate(${b.dx}px, 0)`; b.c.style.zIndex = 5; return; }
      let st = Math.max(0, b.start0 + b.dx / pps);
      const s1 = snapT(st, b.l.id), s2 = snapT(st + b.l.dur, b.l.id);
      if (s1.snapped) st = s1.t; else if (s2.snapped) st = s2.t - b.l.dur;
      if ((s1.snapped || s2.snapped) && !b.snapped) U.haptic(5);
      b.snapped = s1.snapped || s2.snapped;
      b.l.start = Math.max(0, M.frame(E.p, st));
      if (M.isVisual(b.l)) b.c.style.transform = `translate(0, ${b.dy}px)`;
      place(b.c, b.l);
      E.changed();
    }
    function dragEnd() {
      const b = busy; busy = null;
      suppressClick = true; setTimeout(() => { suppressClick = false; }, 50);
      b.c.classList.remove('dragging'); b.c.style.transform = '';
      const p = E.p;
      if (b.isMain) {
        const i = p.main.indexOf(b.l);
        const center = b.l.start + b.l.dur / 2 + b.dx / pps;
        let j = 0;
        p.main.forEach((c, k) => { if (k !== i && center > c.start + c.dur / 2) j++; });
        if (j !== i) { p.main.splice(i, 1); p.main.splice(j, 0, b.l); M.layoutMain(p); U.haptic(10); }
      } else if (M.isVisual(b.l) && Math.abs(b.dy) > 27) {
        const vis = p.layers.filter(l => l.type !== 'audio');
        const order = vis.slice().reverse();            // rows top → bottom
        const from = order.indexOf(b.l);
        const to = U.clamp(from + Math.round(b.dy / 54), 0, order.length - 1);
        if (to !== from) {
          order.splice(from, 1); order.splice(to, 0, b.l);
          const newVis = order.slice().reverse();
          let k = 0;
          p.layers = p.layers.map(l => (l.type === 'audio' ? l : newVis[k++]));
        }
      }
      E.commit();
      E.changed({ structure: true });
      render();
    }
    function bindHandle(hd, l, side) {
      hd.addEventListener('pointerdown', (e) => {
        if (l.locked || pinch) return;
        e.stopPropagation(); cancelLp();
        if (Player.isPlaying()) Player.pause();
        try { hd.setPointerCapture(e.pointerId); } catch (er) { }
        const meta = l.media ? Media.cached(l.media) : null;
        const mediaDur = meta && (meta.kind === 'video' || meta.kind === 'audio') ? meta.dur : Infinity;
        busy = { kind: 'trim', l, side, x0: e.clientX, orig: U.clone(l), mediaDur, edge0: side === 'l' ? l.start : l.start + l.dur };
        E.begin();
      });
      hd.addEventListener('pointermove', (e) => {
        if (!busy || busy.kind !== 'trim' || busy.l !== l) return;
        const b = busy;
        let t = b.edge0 + (e.clientX - b.x0) / pps;
        const s = snapT(t, l.id);
        if (s.snapped && !b.snapped) U.haptic(5);
        b.snapped = s.snapped;
        if (s.snapped) t = s.t;
        const keepId = l.id;
        const o = U.clone(b.orig);
        for (const k in o) l[k] = o[k];
        l.id = keepId;
        M.trimTo(E.p, l, side, Math.max(0, t), b.mediaDur);
        M.layoutMain(E.p);
        relayout();
        E.changed();
      });
      const end = () => {
        if (!busy || busy.kind !== 'trim' || busy.l !== l) return;
        busy = null;
        suppressClick = true; setTimeout(() => { suppressClick = false; }, 50);
        E.commit(); E.changed({ structure: true }); render();
      };
      hd.addEventListener('pointerup', end); hd.addEventListener('pointercancel', end);
    }

    return { el, render, relayout, scrollTo, setTime, zoom: () => pps, setZoom, isBusy: () => !!busy };
  }
  return { create };
})();

/* ---- 82_panels.js ---- */
/* =====================================================================
   EDITOR PANELS — bottom panels (Alight Motion style) for every tool.
   ===================================================================== */
(() => {
  const { h } = U;
  const E = Ed;
  const P = {};
  E.P = P;
  const L = () => E.layer();
  const tol = () => E.kfTol();

  /* ---------- panel shell ---------- */
  let cur = null;
  function open(title, build, o = {}) {
    closePanel(true);
    const body = h('div', { class: 'panel-b' + (o.nopad ? ' nopad' : '') });
    const head = h('div', { class: 'panel-h' },
      h('button', { class: 'ibtn', 'aria-label': 'Close panel', onclick: () => closePanel() }, ic('x')),
      h('h3', { text: title }), o.extra || null,
      h('button', { class: 'ibtn', 'aria-label': 'Done', onclick: () => closePanel() }, ic('check')));
    const el = h('div', { class: 'panel', role: 'dialog', 'aria-label': title }, head, body);
    E.bottom.appendChild(el);
    const api = { el, body, head, sync: null, onClose: o.onClose || null, layerId: E.sel };
    cur = api; E.panel = api;
    api.tok = Nav.pushOverlay(() => closePanel(false, true));
    try { build(body, api); } catch (e) { console.error(e); body.appendChild(UI.banner('err', 'alert', 'Panel failed to load: ' + e.message)); }
    return api;
  }
  function closePanel(instant, fromBack) {
    if (!cur) return;
    const c = cur; cur = null; E.panel = null;
    try { c.onClose && c.onClose(); } catch (e) { console.error(e); }
    if (!fromBack) Nav.closeOverlay(c.tok);
    if (instant) c.el.remove(); else { c.el.classList.add('closing'); setTimeout(() => c.el.remove(), 200); }
  }
  E.closePanel = (instant) => closePanel(instant);
  let lastSync = 0;
  E.panelSync = (fromTime) => {
    if (!cur || !cur.sync) return;
    const now = performance.now();
    if (fromTime && now - lastSync < 90) return;
    lastSync = now;
    try { cur.sync(fromTime); } catch (e) { console.warn(e); }
  };

  /* ---------- helpers ---------- */
  /** slider bound to project data with undo + optional keyframe toggle */
  function bind(o) {
    const s = UI.slider({
      name: o.name, min: o.min, max: o.max, step: o.step || 1, unit: o.unit, fmt: o.fmt, value: o.get(),
      onStart: () => E.begin(),
      onInput: (v) => { o.set(v); E.changed(o.changed); },
      onEnd: () => { E.commit(); E.changed(o.changed); },
      kf: o.kf ? { state: o.kf.state(), onToggle: () => { E.edit(() => o.kf.toggle()); s.refresh(); E.renderToolbar(); } } : null,
    });
    s.refresh = () => s.set(o.get(), o.kf ? o.kf.state() : undefined);
    return s;
  }
  /** transform property slider (keyframe aware) */
  function trSlider(l, key, o) {
    const keys = o.keys || [key];
    return bind(Object.assign({
      get: () => (o.toUi || ((v) => v))(M.prop(l, key, E.tl(l))),
      set: (v) => E.setTr(l, { [key]: (o.fromUi || ((x) => x))(v) }),
      kf: E.isPro() ? { state: () => M.kfStateAt(l, keys, E.tl(l), tol()), toggle: () => M.toggleKf(l, keys, E.tl(l), tol()) } : null,
    }, o));
  }
  /* effect-param keyframes */
  const fxKfState = (f, key, tl) => { const a = f.kf && f.kf[key]; if (!a || !a.length) return 'none'; return M.kfIndexAt(a, tl, tol()) >= 0 ? 'on' : 'has'; };
  function fxKfToggle(f, key, tl) {
    f.kf = f.kf || {};
    const a = f.kf[key];
    if (a && a.length) {
      const i = M.kfIndexAt(a, tl, tol());
      if (i >= 0) { const v = M.fxParam(f, key, tl); a.splice(i, 1); if (!a.length) { f.p[key] = v; delete f.kf[key]; } return; }
      M.upsertKf(a, tl, M.fxParam(f, key, tl), tol());
    } else f.kf[key] = [{ t: tl, v: M.fxParam(f, key, tl), e: { type: 'linear' } }];
  }
  function fxSet(f, key, v, tl) { const a = f.kf && f.kf[key]; if (a && a.length) M.upsertKf(a, tl, v, tol()); else f.p[key] = v; }
  function tabs(list, value, onChange) {
    const el = h('div', { class: 'tabs', role: 'tablist' });
    const render = (v) => { el.innerHTML = ''; list.forEach(t => el.appendChild(h('button', { class: t.id === v ? 'on' : '', role: 'tab', 'aria-selected': String(t.id === v), onclick: () => { render(t.id); onChange(t.id); } }, t.name))); };
    render(value);
    el.set = render;
    return el;
  }
  function timeRow(l) {
    const rng = h('input', { type: 'range', min: 0, max: 1000, step: 1, class: 'trow-rng', 'aria-label': 'Layer time' });
    const lbl = h('span', { class: 'mono t-cap', style: 'width:52px;text-align:right' });
    const kfs = () => M.allKfTimes(l);
    const jump = (dir) => {
      const tl = E.tl(l), list = kfs();
      const t = dir < 0 ? list.filter(x => x < tl - tol()).pop() : list.find(x => x > tl + tol());
      if (t === undefined) { UI.toast(dir < 0 ? 'No earlier keyframe' : 'No later keyframe', { ms: 900 }); return; }
      E.seek(l.start + t);
    };
    const el = h('div', { class: 'row trow' },
      h('button', { class: 'ibtn sm', 'aria-label': 'Previous keyframe', onclick: () => jump(-1) }, ic('chevl', 'sm')), rng,
      h('button', { class: 'ibtn sm', 'aria-label': 'Next keyframe', onclick: () => jump(1) }, ic('chevr', 'sm')), lbl);
    rng.addEventListener('input', () => { if (Player.isPlaying()) Player.pause(); E.seek(l.start + (rng.value / 1000) * Math.max(0.001, l.dur - 1e-3)); });
    el.update = () => { const tl = E.tl(l); rng.value = Math.round(tl / Math.max(0.001, l.dur) * 1000); lbl.textContent = tl.toFixed(2) + 's'; };
    el.update();
    return el;
  }
  const row = (label, ctl) => h('div', { class: 'row', style: 'justify-content:space-between;min-height:44px' }, h('span', { text: label }), ctl);
  function presetsBlock(kind, l, after) {
    const wrap = h('div', { class: 'col', style: 'gap:8px' });
    const render = async () => {
      wrap.innerHTML = '';
      const list = await Presets.list(kind);
      const canSave = kind === 'fx' ? (l.fx || []).length > 0 : true;
      const saveLabel = kind === 'fx' ? 'Save current effect stack' : kind === 'color' ? 'Save current look' : 'Save current text style';
      wrap.appendChild(h('button', { class: 'btn secondary block', disabled: !canSave, onclick: async () => {
        const n = await UI.prompt('Preset name', (Presets.KINDS[kind] || 'Preset') + ' ' + (list.length + 1), { maxLength: 40 });
        if (!n) return;
        await Presets.add(kind, n, Presets.fromLayer(kind, l)); UI.toast('Preset saved', { type: 'ok' }); render();
      } }, ic('bookmark', 'sm'), saveLabel));
      if (!list.length) { wrap.appendChild(h('div', { class: 't-cap muted', text: 'No presets yet. Save one or import a .crea preset.' })); return; }
      const box = h('div', { class: 'card list' });
      const canShareRemote = kind === 'fx' || kind === 'color';
      list.forEach(pr => {
        const st = canShareRemote ? Community.statusFor('preset:' + pr.id) : null;
        const sub = h('div', { class: 'col', style: 'gap:5px;align-items:flex-start' },
          h('div', { class: 'li-s', text: Shell.ago(pr.at) }),
          st ? h('span', { class: 'comm-status ' + st.status }, st.status === 'official' ? 'Official' : st.status === 'rejected' ? 'Not approved' : 'Pending review') : null);
        const remoteActs = [];
        if (canShareRemote) {
          remoteActs.push(h('button', { class: 'btn ghost sm', onclick: () => {
            if (st && st.status === 'pending') { UI.toast('This preset is already pending review.', { ms: 2200 }); return; }
            const kindOf = kind === 'fx' ? 'effect_preset' : 'filter_preset';
            const data = kind === 'fx' ? { fx: pr.data || [] } : Community.gradeFromColor(pr.data);
            Community.openSubmitSheet({ kind: kindOf, title: pr.name, data, localRef: 'preset:' + pr.id, onDone: () => render() });
          } }, ic('send', 'sm'), 'Submit for review'));
          if (Community.isAdmin()) remoteActs.push(h('button', { class: 'btn ghost sm', onclick: async () => {
            try { await Community.publishLocalPreset(pr); UI.toast('Published as official', { type: 'ok' }); } catch (e) { UI.toast(e.message || 'Publish failed.', { type: 'err' }); }
          } }, ic('cloud', 'sm'), 'Publish official'));
        }
        if (remoteActs.length) sub.appendChild(h('div', { class: 'row', style: 'flex-wrap:wrap;gap:4px;margin-top:2px' }, remoteActs));
        box.appendChild(h('div', { class: 'li', style: 'align-items:flex-start;padding-top:10px;padding-bottom:10px' },
          h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: pr.name }), sub),
          h('div', { class: 'row', style: 'gap:2px;flex:none' },
            h('button', { class: 'ibtn sm', 'aria-label': 'Share preset', onclick: async () => { const r = await Crea.exportPreset(pr); Shell.shareBlob(r.blob, r.name, pr.name); } }, ic('share', 'sm')),
            h('button', { class: 'ibtn sm', 'aria-label': 'Delete preset', onclick: async () => { await Presets.remove(pr.id); render(); } }, ic('trash', 'sm')),
            h('button', { class: 'btn primary sm', onclick: () => { E.edit(() => Presets.apply(pr, l)); UI.toast('Preset applied', { type: 'ok', ms: 1200 }); after && after(); } }, 'Apply'))));
      });
      wrap.appendChild(box);
    };
    render();
    return wrap;
  }
  /** official community effect presets (or any effect preset list) shown inside Effects → Presets */
  function officialEffectPresetsBlock(l, after) {
    const wrap = h('div', { class: 'col preset-official', style: 'gap:8px' });
    const render = () => {
      wrap.innerHTML = '';
      const items = Community.officialEffectPresets();
      wrap.appendChild(h('div', { class: 'lbl' }, 'Official effect presets'));
      if (!items.length) {
        wrap.appendChild(h('div', { class: 't-cap muted', style: 'padding-bottom:6px', text: 'No official effect presets yet. Save a stack and submit it — approved presets appear here for everyone.' }));
        return;
      }
      const box = h('div', { class: 'card list' });
      items.forEach(it => {
        const fx = (it.data && it.data.fx) || [];
        const names = fx.map(f => Cat.EFFECTS[f.id] && Cat.EFFECTS[f.id].name).filter(Boolean).join(' + ');
        box.appendChild(h('div', { class: 'li' },
          h('div', { class: 'li-ic' }, ic('effects', 'sm')),
          h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: it.title }), h('div', { class: 'li-s ell', text: names || it.description || 'Effect preset' })),
          h('button', { class: 'btn primary sm', onclick: () => {
            const n = E.edit(() => Community.applyEffectPreset(l, fx));
            UI.toast(n ? 'Preset applied' : 'Layer is at its effect limit', { type: n ? 'ok' : 'warn', ms: 1500 });
            after && after();
          } }, 'Apply')));
      });
      wrap.appendChild(box);
    };
    render();
    return wrap;
  }

  /* =================================================================
     TRANSFORM (Move / Scale / Rotate / Skew / Anchor)
     ================================================================= */
  P.transform = () => {
    const l = L(); if (!l) return;
    let tool = 'move';
    open('Move & Transform', (body, api) => {
      const pro = E.isPro();
      const tr = pro ? timeRow(l) : null;
      const railL = h('div', { class: 'tp-rail' }), center = h('div', { class: 'tp-center' }), railR = pro ? h('div', { class: 'tp-rail r' }) : null;
      const tp = h('div', { class: 'tp' }, railL, center, railR);
      if (tr) body.append(h('div', { style: 'padding:6px 8px 0' }, tr));
      body.appendChild(tp);
      const TOOLS = [['move', 'move', 'Move'], ['scale', 'scale', 'Scale'], ['rotate', 'rotate', 'Rotate']].concat(pro ? [['skew', 'skew', 'Skew'], ['anchor', 'target', 'Anchor']] : []);
      let refreshers = [];
      const valInput = (label, get, set) => {
        const inp = h('input', { type: 'text', inputmode: 'decimal', 'aria-label': label });
        inp.value = get();
        const commit = () => { const v = parseFloat(String(inp.value).replace(',', '.')); if (!isFinite(v)) { inp.value = get(); return; } E.edit(() => set(v)); inp.value = get(); };
        inp.addEventListener('change', commit);
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
        refreshers.push(() => { if (document.activeElement !== inp) inp.value = get(); });
        return h('div', { class: 'val' }, inp, h('label', { text: label }));
      };
      const prop = (k) => M.prop(l, k, E.tl(l));
      function dragArea(text, onDelta) {
        const pad = h('div', { class: 'pad-area', role: 'slider', 'aria-label': text }, text);
        let st = null;
        pad.addEventListener('pointerdown', (e) => { pad.setPointerCapture(e.pointerId); st = { x: e.clientX, y: e.clientY, snap: E.trSnap(l) }; E.begin(); });
        pad.addEventListener('pointermove', (e) => { if (!st) return; onDelta(e.clientX - st.x, e.clientY - st.y, st.snap); E.changed(); refreshers.forEach(f => f()); });
        const up = () => { if (!st) return; st = null; E.commit(); E.changed(); };
        pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
        return pad;
      }
      const snapVal = (snap, k) => M.prop(Object.assign({}, l, { tr: snap.tr, kf: snap.kf }), k, snap.tl);
      function renderCenter() {
        center.innerHTML = ''; refreshers = [];
        const W = E.p.width, Hh = E.p.height;
        if (tool === 'move') {
          center.append(h('div', { class: 'vals' }, valInput('X', () => Math.round(prop('x')), (v) => E.setTr(l, { x: v })), valInput('Y', () => Math.round(prop('y')), (v) => E.setTr(l, { y: v }))),
            dragArea('Drag here to move the layer', (dx, dy, snap) => { const f = W / 360; E.applyTr(l, snap, { x: snapVal(snap, 'x') + dx * f, y: snapVal(snap, 'y') + dy * f }); }),
            h('div', { class: 'row', style: 'justify-content:center' },
              h('button', { class: 'chip', onclick: () => E.edit(() => E.setTr(l, { x: W / 2, y: Hh / 2 })) }, 'Center'),
              h('button', { class: 'chip', onclick: () => E.edit(() => E.setTr(l, { x: W / 2 })) }, 'Center H'),
              h('button', { class: 'chip', onclick: () => E.edit(() => E.setTr(l, { y: Hh / 2 })) }, 'Center V')));
        } else if (tool === 'scale') {
          const link = h('button', { class: 'linkbtn' + (l.link !== false ? ' on' : ''), 'aria-label': 'Link width and height', onclick: () => { E.edit(() => { l.link = l.link === false; }); link.classList.toggle('on', l.link !== false); } }, ic('link', 'sm'));
          center.append(h('div', { class: 'vals' },
            valInput('Width %', () => Math.round(prop('sx') * 100), (v) => { const k = v / 100; if (l.link !== false) { const r = k / (prop('sx') || 1); E.setTr(l, { sx: k, sy: prop('sy') * r }); } else E.setTr(l, { sx: k }); }),
            link,
            valInput('Height %', () => Math.round(prop('sy') * 100), (v) => { const k = v / 100; if (l.link !== false) { const r = k / (prop('sy') || 1); E.setTr(l, { sy: k, sx: prop('sx') * r }); } else E.setTr(l, { sy: k }); })));
          const ruler = h('div', { class: 'ruler', role: 'slider', 'aria-label': 'Drag to scale' });
          let st = null;
          ruler.addEventListener('pointerdown', (e) => { ruler.setPointerCapture(e.pointerId); st = { x: e.clientX, snap: E.trSnap(l) }; E.begin(); });
          ruler.addEventListener('pointermove', (e) => {
            if (!st) return;
            const k = Math.exp((e.clientX - st.x) / 160);
            E.applyTr(l, st.snap, { sx: snapVal(st.snap, 'sx') * k, sy: snapVal(st.snap, 'sy') * (l.link !== false ? k : 1) });
            ruler.style.backgroundPosition = (e.clientX - st.x) + 'px 0';
            E.changed(); refreshers.forEach(f => f());
          });
          const up = () => { if (!st) return; st = null; E.commit(); E.changed(); };
          ruler.addEventListener('pointerup', up); ruler.addEventListener('pointercancel', up);
          center.append(ruler, h('div', { class: 'chips', style: 'padding:0;justify-content:center' }, [50, 75, 100, 150, 200].map(v => h('button', { class: 'chip', onclick: () => E.edit(() => { const sgx = Math.sign(prop('sx')) || 1, sgy = Math.sign(prop('sy')) || 1; E.setTr(l, { sx: sgx * v / 100, sy: sgy * v / 100 }); }) }, v + '%'))));
        } else if (tool === 'rotate') {
          const knob = h('div', { class: 'knob' }), dv = h('div', { class: 'dv' });
          const dial = h('div', { class: 'dial', role: 'slider', 'aria-label': 'Rotation' }, knob, dv);
          const upd = () => { const r = prop('rot'); const a = (r - 90) * Math.PI / 180; knob.style.transform = `translate(${Math.cos(a) * 60}px, ${Math.sin(a) * 60}px)`; dv.textContent = Math.round(r) + '°'; };
          refreshers.push(upd);
          let st = null;
          const ang = (e) => { const r = dial.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
          dial.addEventListener('pointerdown', (e) => { dial.setPointerCapture(e.pointerId); st = { a: ang(e), snap: E.trSnap(l), r0: prop('rot') }; E.begin(); });
          dial.addEventListener('pointermove', (e) => {
            if (!st) return;
            let d = ang(e) - st.a; if (d > 180) d -= 360; if (d < -180) d += 360;
            st.acc = (st.acc || 0) + d; st.a = ang(e);
            let r = st.r0 + st.acc; const near = Math.round(r / 45) * 45; if (Math.abs(r - near) < 3) r = near;
            E.applyTr(l, st.snap, { rot: Math.round(r) }); E.changed(); upd(); refreshers.forEach(f => f());
          });
          const up = () => { if (!st) return; st = null; E.commit(); E.changed(); };
          dial.addEventListener('pointerup', up); dial.addEventListener('pointercancel', up);
          upd();
          center.append(dial, h('div', { class: 'vals' }, valInput('Rotation °', () => Math.round(prop('rot')), (v) => E.setTr(l, { rot: v }))),
            h('div', { class: 'chips', style: 'padding:0;justify-content:center;flex-wrap:wrap' },
              [0, 90, 180, -90].map(v => h('button', { class: 'chip', onclick: () => E.edit(() => E.setTr(l, { rot: v })) }, v + '°')),
              h('button', { class: 'chip', onclick: () => E.edit(() => E.setTr(l, { sx: -prop('sx') })) }, ic('chevr', 'xs'), 'Flip H'),
              h('button', { class: 'chip', onclick: () => E.edit(() => E.setTr(l, { sy: -prop('sy') })) }, ic('chevd', 'xs'), 'Flip V')));
        } else if (tool === 'skew') {
          const a = trSlider(l, 'skx', { name: 'Skew X', min: -60, max: 60, unit: '°', keys: ['skx', 'sky'] });
          const b = trSlider(l, 'sky', { name: 'Skew Y', min: -60, max: 60, unit: '°', keys: ['skx', 'sky'] });
          refreshers.push(a.refresh, b.refresh);
          center.append(a, b);
        } else if (tool === 'anchor') {
          const grid = h('div', { style: 'display:grid;grid-template-columns:repeat(3,48px);gap:8px;justify-content:center' });
          [[0, 0], [0.5, 0], [1, 0], [0, 0.5], [0.5, 0.5], [1, 0.5], [0, 1], [0.5, 1], [1, 1]].forEach(([ax, ay]) => {
            const on = Math.abs(l.tr.ax - ax) < 0.01 && Math.abs(l.tr.ay - ay) < 0.01;
            grid.appendChild(h('button', { class: 'chip' + (on ? ' on' : ''), style: 'justify-content:center;padding:0', 'aria-label': 'Anchor ' + ax + ',' + ay, onclick: () => {
              E.edit(() => {
                const s = E.layerSize(l), tl = E.tl(l);
                const sx = M.prop(l, 'sx', tl), sy = M.prop(l, 'sy', tl), r = M.prop(l, 'rot', tl) * Math.PI / 180;
                const dx = (ax - l.tr.ax) * s.w * sx, dy = (ay - l.tr.ay) * s.h * sy;
                const ox = dx * Math.cos(r) - dy * Math.sin(r), oy = dx * Math.sin(r) + dy * Math.cos(r);
                l.tr.ax = ax; l.tr.ay = ay;
                const shift = (k, d) => { if (M.hasKf(l, k)) l.kf[k].forEach(q => { q.v += d; }); else l.tr[k] += d; };
                shift('x', ox); shift('y', oy);
              });
              renderCenter();
            } }, h('i', { style: `width:10px;height:10px;border-radius:50%;background:${on ? 'var(--secondary)' : 'var(--muted)'}` })));
          });
          center.append(h('div', { class: 't-cap muted', style: 'text-align:center', text: 'Anchor = centre for rotate/scale. The layer stays in place.' }), grid);
        }
      }
      function renderRails() {
        railL.innerHTML = '';
        TOOLS.forEach(([id, icon, label]) => railL.appendChild(h('button', { class: 'ibtn' + (tool === id ? ' on' : ''), 'aria-label': label, title: label, onclick: () => { tool = id; renderRails(); renderCenter(); } }, ic(icon))));
        railL.appendChild(h('button', { class: 'ibtn', 'aria-label': 'Reset ' + tool, title: 'Reset', onclick: () => {
          const W = E.p.width, Hh = E.p.height;
          const def = { move: { x: W / 2, y: Hh / 2 }, scale: { sx: E.isMain(l) ? 1 : (l.type === 'video' || l.type === 'image' ? 0.6 : 1), sy: E.isMain(l) ? 1 : (l.type === 'video' || l.type === 'image' ? 0.6 : 1) }, rotate: { rot: 0 }, skew: { skx: 0, sky: 0 }, anchor: null }[tool];
          if (def) E.edit(() => E.setTr(l, def));
          renderCenter();
        } }, ic('refresh')));
        if (!railR) return;
        railR.innerHTML = '';
        const keys = E.TR_GROUPS[tool] || null;
        if (keys) {
          const st = M.kfStateAt(l, keys, E.tl(l), tol());
          railR.appendChild(h('button', { class: 'ibtn' + (st === 'on' ? ' on' : ''), style: st !== 'none' ? 'color:var(--accent)' : '', 'aria-label': 'Keyframe ' + tool, title: 'Keyframe', onclick: () => { E.edit(() => M.toggleKf(l, keys, E.tl(l), tol())); renderRails(); E.renderToolbar(); } }, ic('diamond')));
        }
        railR.appendChild(h('button', { class: 'ibtn', 'aria-label': 'Easing', title: 'Easing', onclick: () => P.keyframes() }, ic('easing')));
        railR.appendChild(h('button', { class: 'ibtn', 'aria-label': 'Previous keyframe', onclick: () => { const tl = E.tl(l); const t = M.allKfTimes(l).filter(x => x < tl - tol()).pop(); if (t !== undefined) E.seek(l.start + t); } }, ic('chevl')));
        railR.appendChild(h('button', { class: 'ibtn', 'aria-label': 'Next keyframe', onclick: () => { const tl = E.tl(l); const t = M.allKfTimes(l).find(x => x > tl + tol()); if (t !== undefined) E.seek(l.start + t); } }, ic('chevr')));
      }
      renderRails(); renderCenter();
      api.sync = () => { refreshers.forEach(f => f()); tr && tr.update(); if (railR) renderRails(); };
    }, { nopad: true });
  };

  /* =================================================================
     MOTION LAB (Motion mode only) — quick multi-effect combos
     ================================================================= */
  const MOTION_COMBOS = [
    { id: 'anime_impact', name: 'Anime Impact', desc: 'Punch zoom, RGB split and a sharp shake — classic anime recap hit.', fx: [
      { id: 'fx_zoom_punch', p: { amount: 124, duration: 0.22, trigger: 'once' } },
      { id: 'fx_rgb_split', p: { offset: 8, angle: 0, jitter: true } },
      { id: 'fx_shake', p: { intensity: 14, frequency: 16, rotation: 1.5, trigger: 'once', pulse: 0.25 } } ] },
    { id: 'beat_pulse', name: 'Beat Pulse', desc: 'Zoom pulse + cyan glow + white flash locked to beats.', fx: [
      { id: 'fx_zoom_punch', p: { amount: 113, duration: 0.2, trigger: 'beats', every: 0.5 } },
      { id: 'fx_glow', p: { radius: 14, intensity: 55, threshold: 55, tint: '#22D3EE' } },
      { id: 'fx_flash', p: { color: '#FFFFFF', amount: 35, duration: 0.12, trigger: 'beats', every: 0.5 } } ] },
    { id: 'retro_vhs', name: 'Retro VHS', desc: 'Tape scanlines, wobble, colour bleed, grain and dark edges.', fx: [
      { id: 'fx_vhs', p: { scanlines: 45, noise: 35, bleed: 40, wobble: 35 } },
      { id: 'fx_grain', p: { amount: 22, size: 1.5 } },
      { id: 'fx_vignette', p: { amount: 35, softness: 55 } } ] },
    { id: 'dreamy_glow', name: 'Dreamy Glow', desc: 'Soft glow, gentle blur and smooth fade in/out.', fx: [
      { id: 'fx_glow', p: { radius: 26, intensity: 85, threshold: 45, tint: '#BFDBFE' } },
      { id: 'fx_blur', p: { radius: 3 } },
      { id: 'fx_fade', p: { in: 0.5, out: 0.6 } } ] },
    { id: 'glitch_cut', name: 'Glitch Cut', desc: 'Digital glitch, RGB offset and constant camera shake.', fx: [
      { id: 'fx_glitch', p: { block: 16, intensity: 55, speed: 14 } },
      { id: 'fx_rgb_split', p: { offset: 10, angle: 0, jitter: false } },
      { id: 'fx_shake', p: { intensity: 10, frequency: 22, rotation: 0.8, trigger: 'always', pulse: 0.3 } } ] },
    { id: 'cinematic', name: 'Cinematic', desc: 'Fade, vignette, fine grain and a subtle warm light leak.', fx: [
      { id: 'fx_fade', p: { in: 0.6, out: 0.8 } },
      { id: 'fx_vignette', p: { amount: 38, softness: 60 } },
      { id: 'fx_grain', p: { amount: 14, size: 1.2 } },
      { id: 'fx_light_leak', p: { color: 'warm', intensity: 35, speed: 0.4 } } ] },
    { id: 'manhwa_recap', name: 'Manhwa Recap', desc: 'Slow push-in, film grain, vignette and soft glow — clean recap look.', fx: [
      { id: 'fx_ins_slow_zoom', p: { strength: 18, direction: 'in', curve: 'smooth' } },
      { id: 'fx_ins_film', p: { grain: 16, flicker: 10, vignette: 32, speed: 6 } },
      { id: 'fx_glow', p: { radius: 14, intensity: 35, threshold: 60, tint: '#BFDBFE' } } ] },
    { id: 'hook_intro', name: 'Hook Intro', desc: 'Punch zoom + flash + zoom pulse so the first seconds hit hard.', fx: [
      { id: 'fx_zoom_punch', p: { amount: 132, duration: 0.25, trigger: 'once' } },
      { id: 'fx_flash', p: { color: '#FFFFFF', amount: 85, duration: 0.18, trigger: 'once' } },
      { id: 'fx_ins_zoom', p: { strength: 16, interval: 0.9, ease: 'punch' } } ] },
    { id: 'suspense', name: 'Suspense', desc: 'Tremble, slow zoom and vignette for tense anime/manhwa moments.', fx: [
      { id: 'fx_ins_tremble', p: { intensity: 5, speed: 10, rotation: 0.4 } },
      { id: 'fx_ins_slow_zoom', p: { strength: 26, direction: 'in', curve: 'linear' } },
      { id: 'fx_vignette', p: { amount: 55, softness: 40 } } ] },
  ];
  P.motionLab = () => {
    const l = L(); if (!l || !M.isVisual(l)) { UI.toast('Select a video, photo, text or shape layer first.', { type: 'warn' }); return; }
    if (!E.isMotion()) { UI.toast('Switch to Motion mode to use Motion Lab.', { type: 'warn' }); return; }
    open('Motion Lab', (body) => {
      const wrap = h('div', { class: 'col', style: 'gap:12px;padding:12px 16px 16px' });
      const render = () => {
        wrap.innerHTML = '';
        U.append(wrap, [
          h('div', { class: 't-cap muted', text: 'One-tap effect combos for this layer. Motion mode allows up to 16 effects per layer. Existing effects with the same name are updated in place.' }),
          h('div', { class: 'row', style: 'flex-wrap:wrap' },
            h('span', { class: 'badge accent' }, (l.fx || []).length + ' / ' + E.maxEffects() + ' effects'),
            h('span', { class: 't-cap muted', text: l.name || 'Layer' })),
        ]);
        MOTION_COMBOS.forEach(combo => {
          wrap.appendChild(h('div', { class: 'motion-lab-card' },
            h('div', { class: 'row', style: 'align-items:flex-start' },
              h('div', { class: 'grow' }, h('div', { class: 'li-t', text: combo.name }), h('div', { class: 'li-s', style: 'margin-top:3px', text: combo.desc }),
                h('div', { class: 't-cap', style: 'color:var(--secondary);margin-top:6px', text: combo.fx.map(f => (Cat.EFFECTS[f.id] || {}).name || f.id).join(' + ') })),
              h('button', { class: 'btn secondary sm', onclick: () => {
                let applied = 0;
                E.edit(() => {
                  const cap = E.maxEffects(); l.fx = l.fx || [];
                  combo.fx.forEach(fx => {
                    if (!Cat.EFFECTS[fx.id]) return;
                    const ex = l.fx.find(f => f.id === fx.id);
                    if (ex) { ex.p = Object.assign({}, M.newFx(fx.id).p, fx.p || {}); ex.kf = {}; applied++; }
                    else if (l.fx.length < cap) { const nf = M.newFx(fx.id); Object.assign(nf.p, fx.p || {}); l.fx.push(nf); applied++; }
                  });
                });
                if (!applied) UI.toast('Layer is at its effect limit', { type: 'warn' });
                else { UI.toast('Motion combo applied: ' + combo.name, { type: 'ok' }); render(); }
              } }, 'Apply combo'))));
        });
        const off = Community.officialEffectPresets();
        wrap.appendChild(h('div', { class: 'lbl', style: 'margin-top:4px' }, 'Official presets'));
        if (!off.length) wrap.appendChild(h('div', { class: 't-cap muted', text: 'No official presets yet. Check the Community library after admin drops.' }));
        off.forEach(it => {
          const fx = (it.data && it.data.fx) || [];
          wrap.appendChild(h('div', { class: 'card', style: 'padding:10px 12px;display:flex;gap:10px;align-items:center' },
            h('div', { class: 'li-ic' }, ic('effects', 'sm')),
            h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: it.title }), h('div', { class: 'li-s ell', text: fx.map(f => (Cat.EFFECTS[f.id] || {}).name || '').filter(Boolean).join(' + ') || 'Effect preset' })),
            h('button', { class: 'btn secondary sm', onclick: () => { const n = E.edit(() => Community.applyEffectPreset(l, fx)); UI.toast(n ? 'Preset applied' : 'Layer is at its effect limit', { type: n ? 'ok' : 'warn' }); render(); } }, 'Apply')));
        });
        U.append(wrap, [
          h('div', { class: 'row', style: 'flex-wrap:wrap' },
            h('button', { class: 'btn secondary sm', onclick: () => P.effects('added') }, ic('effects', 'sm'), 'Open Effects'),
            h('button', { class: 'btn ghost sm', style: 'color:var(--error)', onclick: async () => {
              if (!(l.fx || []).length) { UI.toast('No effects to clear.', { ms: 1200 }); return; }
              if (!(await UI.confirm('Clear all effects?', 'Every effect on this layer will be removed.', 'Clear effects', true))) return;
              E.edit(() => { l.fx = []; }); UI.toast('Effects cleared'); render();
            } }, ic('trash', 'sm'), 'Clear effects')),
        ]);
      };
      render();
      body.appendChild(wrap);
    }, { nopad: true, extra: h('span', { class: 'motion-badge' }, 'MOTION') });
  };

  P.opacity = () => {
    const l = L(); if (!l) return;
    open('Opacity', (body, api) => {
      const tr = E.isPro() ? timeRow(l) : null;
      const s = trSlider(l, 'op', { name: 'Opacity', min: 0, max: 100, unit: '%', toUi: (v) => Math.round(v * 100), fromUi: (v) => v / 100 });
      U.append(body, [tr, s]);
      api.sync = () => { s.refresh(); tr && tr.update(); };
    });
  };

  /* =================================================================
     EFFECTS
     ================================================================= */
  const PARAM_NAMES = { intensity: 'Intensity', frequency: 'Speed', rotation: 'Rotation', trigger: 'When it runs', pulse: 'Pulse', amount: 'Amount', duration: 'Duration', every: 'Every', angle: 'Angle', speed: 'Speed', axis: 'Axis', distance: 'Distance', in: 'Fade in', out: 'Fade out', color: 'Colour', radius: 'Radius', length: 'Length', threshold: 'Threshold', tint: 'Tint', strength: 'Strength', cx: 'Center X', cy: 'Center Y', offset: 'Offset', jitter: 'Jitter', block: 'Block size', scanlines: 'Scanlines', noise: 'Noise', bleed: 'Colour bleed', wobble: 'Wobble', size: 'Size', softness: 'Softness', tolerance: 'Tolerance', spill: 'Spill', shape: 'Shape', w: 'Width', h: 'Height', x: 'X', y: 'Y', feather: 'Feather', invert: 'Invert', cover: 'Cover frame', interval: 'Interval', ease: 'Ease', direction: 'Direction', curve: 'Curve', bounce: 'Bounce back', blur: 'Blur', mode: 'Mode', orbit: 'Orbit', zoom: 'Zoom', sway: 'Sway', pulses: 'Pulses', grain: 'Grain', flicker: 'Flicker', vignette: 'Vignette' };
  const OPT_NAMES = { always: 'Always', beats: 'On beats', once: 'Once', every: 'At intervals', x: 'X', y: 'Y', both: 'Both', warm: 'Warm', red: 'Red', pink: 'Pink', ellipse: 'Ellipse', rect: 'Rect', rrect: 'Rounded', smooth: 'Smooth', punch: 'Punch', in: 'In', out: 'Out', linear: 'Linear', pulse: 'Pulse', spin: 'Spin' };
  P.effects = (startTab) => {
    const l = L(); if (!l) return;
    const pro = E.isPro();
    open('Effects', (body, api) => {
      let editing = null;
      const tabList = () => [{ id: 'added', name: 'Added (' + (l.fx || []).length + ')' }]
        .concat(IS_LITE ? [{ id: 'recap', name: 'Recap FX' }, { id: 'quick', name: 'Quick effects' }]
          : pro ? Cat.FX_CATS.map(c => ({ id: c.id, name: c.name })) : [{ id: 'quick', name: 'Quick effects' }])
        .concat([{ id: 'presets', name: 'Presets' }]);
      let tab = startTab || ((l.fx || []).length ? 'added' : (IS_LITE ? 'recap' : (pro ? 'move' : 'quick')));
      let fxQuery = '', fxFilter = 'all';
      const onTab = (v) => { tab = v; editing = null; render(); };
      let tbEl = tabs(tabList(), tab, onTab);
      const searchWrap = h('div', { class: 'pad fx-search', style: 'padding:6px 16px 0' },
        h('input', { class: 'input', type: 'search', placeholder: 'Search effects, e.g. shake, glow, blur…', 'aria-label': 'Search effects', oninput: (e) => { fxQuery = e.target.value.trim().toLowerCase(); if (tab !== 'added' && tab !== 'presets') render(); } }),
        h('div', { class: 'chips', style: 'padding:8px 0 2px' },
          [['all', 'All'], ['fav', 'Favorites'], ['recent', 'Recent'], ['am', 'Alight Motion'], ['capcut', 'CapCut']].map(([v, lab]) => h('button', { class: 'chip' + (fxFilter === v ? ' on' : ''), dataset: { ff: v }, onclick: (e) => { fxFilter = v; searchWrap.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.ff === v)); if (tab === 'added' || tab === 'presets') { tab = pro ? 'move' : 'quick'; refreshTabs(); } render(); } }, lab))));
      const content = h('div');
      body.append(tbEl, searchWrap, content);
      let refreshers = [];
      function add(id) {
        if (window.V3 && !V3.effectAllowed(id)) { V3.promptPackForEffect(id).then(ok => { if (ok) add(id); }); return; }
        const fxCap = E.maxEffects();
        if ((l.fx || []).length >= fxCap) { UI.toast('Max per layer: ' + fxCap + ' effects', { type: 'warn' }); return; }
        const f = M.newFx(id);
        E.edit(() => { l.fx = l.fx || []; l.fx.push(f); });
        if (window.V3) V3.noteRecent('fx', id);
        editing = f.iid; tab = 'added';
        refreshTabs(); render();
        // InShot-style live preview: play this layer so the effect is immediately visible while adjusting.
        try { if (!Player.isPlaying()) { E.seek(Math.max(0, l.start)); setTimeout(() => { if (E.panel && E.panel.layerId === l.id) Player.play(); }, 140); } } catch (e) { }
      }
      function refreshTabs() { const nt = tabs(tabList(), tab, onTab); tbEl.replaceWith(nt); tbEl = nt; }
      function render() {
        content.innerHTML = ''; refreshers = [];
        if (editing) return renderEditor();
        if (tab === 'added') {
          if (!(l.fx || []).length) { content.appendChild(UI.empty('effects', 'No effects yet. Pick a category above and tap an effect to add it.')); return; }
          const list = h('div', { class: 'fxlist', style: 'padding:4px 16px' });
          l.fx.forEach((f, i) => {
            const d = Cat.EFFECTS[f.id];
            const anim = f.kf && Object.keys(f.kf).length;
            list.appendChild(h('div', { class: 'fxi' }, h('div', { class: 'li-ic' }, ic(d.icon, 'sm')), h('div', { class: 'fx-n', text: d.name }), anim ? h('span', { class: 'badge accent' }, ic('diamond', 'xs')) : null,
              i > 0 ? h('button', { class: 'ibtn sm', 'aria-label': 'Move up', onclick: () => { E.edit(() => { l.fx.splice(i - 1, 0, l.fx.splice(i, 1)[0]); }); render(); } }, ic('chevu', 'sm')) : null,
              h('button', { class: 'ibtn sm', 'aria-label': 'Edit ' + d.name, onclick: () => { editing = f.iid; render(); } }, ic('sliders', 'sm')),
              h('button', { class: 'ibtn sm', 'aria-label': 'Delete ' + d.name, onclick: () => { E.edit(() => { l.fx.splice(i, 1); }); render(); refreshTabs(); } }, ic('trash', 'sm'))));
          });
          content.appendChild(list);
        } else if (tab === 'presets') {
          content.appendChild(h('div', { class: 'col', style: 'gap:14px;padding:12px 16px' },
            officialEffectPresetsBlock(l, () => { render(); refreshTabs(); }),
            presetsBlock('fx', l, () => { render(); refreshTabs(); })));
        } else {
          let ids;
          if (fxFilter === 'fav' || fxFilter === 'recent') ids = window.V3 ? V3.filterFxList(fxFilter) : [];
          else if (fxFilter === 'am') ids = Object.keys(Cat.EFFECTS).filter(id => id.startsWith('am_'));
          else if (fxFilter === 'capcut') ids = Object.keys(Cat.EFFECTS).filter(id => id.startsWith('cap_') || id.startsWith('fx_cap_'));
          else ids = tab === 'recap' ? Cat.RECAP_FX : tab === 'quick' ? Cat.QUICK_FX : tab === 'ins' ? Cat.INSHOT_FX : Object.keys(Cat.EFFECTS).filter(id => Cat.EFFECTS[id].cat === tab);
          if (fxQuery) ids = ids.filter(id => Cat.EFFECTS[id] && Cat.EFFECTS[id].name.toLowerCase().includes(fxQuery));
          if (window.V3 && !IS_LITE) ids = ids.filter(id => !V3.packHidden(id));
          if (window.V3 && IS_LITE) ids = ids.filter(id => !V3.packHidden(id));
          const grid = h('div', { class: 'fxgrid' });
          ids.forEach(id => {
            const d = Cat.EFFECTS[id]; if (!d) return;
            const locked = window.V3 && !V3.effectAllowed(id);
            grid.appendChild(h('button', { class: 'fxtile' + (locked ? ' locked' : ''), onclick: () => add(id) }, h('div', { class: 'fx-th' }, ic(d.icon)), h('span', { text: d.name }), locked ? h('span', { class: 'fx-lk', text: 'Get pack' }) : null));
          });
          if (!ids.length) content.appendChild(UI.empty('effects', fxQuery ? 'No effect matches "' + fxQuery + '".' : 'No effects here yet. Browse Alight Motion / CapCut packs or add a favorite from an effect panel.'));
          else content.appendChild(grid);
          content.appendChild(h('div', { class: 't-cap muted', style: 'padding:2px 16px 12px', text: IS_LITE && tab === 'recap' ? 'Hand-picked for manhwa recap & explanation videos — zoom, shake, film grain, glow, vignette, flash and fade.' : 'Tap an effect to add it — its adjustment controls open straight away.' }));
          if (IS_LITE && tab === 'recap') content.appendChild(h('div', { class: 't-cap muted', style: 'padding:0 16px 12px', text: 'More effect packs & Motion Lab are in Memi Motion (full app).' }));
          else if (!pro && tab === 'quick') content.appendChild(h('div', { class: 't-cap muted', style: 'padding:0 16px 12px', text: 'Open Store to download Alight Motion & CapCut packs, or use Memi Motion for the full effect library.' }));
          if (tab === 'presets') { /* handled above */ }
          else if (tab !== 'added' && fxFilter === 'all' && !fxQuery) content.appendChild(h('div', { class: 'pad', style: 'padding-bottom:12px' }, h('button', { class: 'btn secondary sm', onclick: () => { closePanel(); if (window.V3) Nav.go('packs'); } }, ic('download', 'sm'), 'Open Effect & Filter Store')));
        }
      }
      function renderEditor() {
        const f = (l.fx || []).find(x => x.iid === editing);
        if (!f) { editing = null; return render(); }
        const d = Cat.EFFECTS[f.id];
        const wrap = h('div', { class: 'col', style: 'gap:12px;padding:12px 16px' });
        const favBtn = h('button', { class: 'ibtn sm', 'aria-label': 'Favorite effect', title: 'Favorite', onclick: () => { if (window.V3) V3.toggleFav('fx', f.id); favBtn.classList.toggle('on', window.V3 && V3.isFav('fx', f.id)); } }, ic('star', 'sm'));
        if (window.V3 && V3.isFav('fx', f.id)) favBtn.classList.add('on');
        wrap.appendChild(h('div', { class: 'row' }, h('button', { class: 'ibtn sm', 'aria-label': 'Back to list', onclick: () => { editing = null; render(); } }, ic('chevl', 'sm')), h('div', { class: 'grow t-head', text: d.name }), favBtn,
          h('button', { class: 'btn ghost sm', onclick: () => { E.edit(() => { const i = l.fx.indexOf(f); if (i >= 0) l.fx.splice(i, 1); }); editing = null; render(); refreshTabs(); } }, ic('trash', 'sm'), 'Remove')));
        if (pro) wrap.appendChild(timeRow(l));
        for (const key in d.params) {
          const def = d.params[key], name = PARAM_NAMES[key] || key;
          if (def.type === 'num') {
            const s = bind({ name, min: def.min, max: def.max, step: def.step, unit: def.unit, get: () => M.fxParam(f, key, E.tl(l)), set: (v) => fxSet(f, key, v, E.tl(l)),
              kf: pro ? { state: () => fxKfState(f, key, E.tl(l)), toggle: () => fxKfToggle(f, key, E.tl(l)) } : null });
            refreshers.push(s.refresh);
            wrap.appendChild(s);
          } else if (def.type === 'select') {
            wrap.appendChild(UI.field(name, UI.chips(def.options.map(o => ({ value: o, label: OPT_NAMES[o] || o })), f.p[key], (v) => { E.edit(() => { f.p[key] = v; }); if (key === 'trigger') render(); }, { style: 'padding:2px 0' })));
            if (key === 'trigger' && f.p[key] === 'beats' && !M.beats(E.p).length) wrap.appendChild(UI.banner('warn', 'beat', h('span', null, 'No beats in this project. ', h('button', { class: 'link', style: 'min-height:0;padding:0', onclick: () => P.beats() }, 'Detect beats'))));
          } else if (def.type === 'color') {
            wrap.appendChild(UI.field(name, UI.colorRow(f.p[key], (v) => E.edit(() => { f.p[key] = v; }))));
          } else if (def.type === 'bool') {
            wrap.appendChild(row(name, UI.switch(!!f.p[key], (v) => E.edit(() => { f.p[key] = v; }), name)));
          }
        }
        content.appendChild(wrap);
        api.sync = () => { refreshers.forEach(r => r()); const tr = wrap.querySelector('.trow'); tr && tr.update && tr.update(); };
      }
      render();
      api.sync = () => refreshers.forEach(r => r());
    }, { nopad: true });
  };

  /* =================================================================
     FILTERS / ADJUST
     ================================================================= */
  P.filters = () => {
    const l = L(); if (!l) return;
    open('Filters', (body) => {
      const chipHost = h('div');
      const intensity = h('div');
      const curVal = () => l.color.lut ? 'lut::' + l.color.lut : (l.color.filter || null);
      const makeOpts = () => {
        const offIds = new Set(Community.officialFilterPresets().map(x => x.id));
        const filterKeys = Object.keys(Cat.FILTERS).filter(k => (!k.startsWith('flt_comm_') || offIds.has(k.replace('flt_comm_', ''))));
        const cachedOffLutIds = new Set(Community.officialLuts().map(x => x.id));
        const luts = Luts.list().filter(rec => rec.source === 'local' || (rec.remoteId && cachedOffLutIds.has(rec.remoteId)));
        const localLutVals = luts.map(rec => ({ value: 'lut::' + rec.id, label: rec.name, sw: rec.sw || '#22D3EE' }));
        const remoteLuts = Community.officialLuts().filter(it => !Luts.exists('comm_' + it.id)).map(it => ({ value: 'offlut::' + it.id, label: it.title, sw: (it.data && it.data.sw) || '#22D3EE' }));
        return [{ value: null, label: 'None', sw: '#0D1420' }]
          .concat(filterKeys.map(k => ({ value: k, label: Cat.FILTERS[k].name, sw: Cat.FILTERS[k].sw || '#22D3EE' })))
          .concat(localLutVals).concat(remoteLuts);
      };
      let chipsEl = null;
      function rebuildChips() {
        const opts = makeOpts();
        const val = curVal();
        const next = UI.chips(opts, opts.some(o => o.value === val) ? val : null, onPick, { style: 'padding:4px 0 4px;flex-wrap:wrap' });
        if (chipsEl) chipsEl.replaceWith(next); else chipHost.appendChild(next);
        chipsEl = next;
      }
      async function onPick(v) {
        if (!v) { E.edit(() => { l.color.filter = null; l.color.lut = null; }); renderI(); drawImport(); return; }
        if (v.startsWith('lut::')) {
          const id = v.slice(5);
          E.edit(() => { if (l.color.luti === undefined) l.color.luti = 1; l.color.lut = id; l.color.filter = null; });
          renderI(); drawImport(); return;
        }
        if (v.startsWith('offlut::')) {
          const item = Community.officialLuts().find(x => x.id === v.slice(8));
          if (!item) { rebuildChips(); return; }
          try {
            const id = await Community.ensureOfficialLut(item);
            E.edit(() => { if (l.color.luti === undefined) l.color.luti = 1; l.color.lut = id; l.color.filter = null; });
            renderI();
          } catch (e) { UI.toast(e.message || 'Could not load the official LUT.', { type: 'err' }); }
          rebuildChips(); drawImport(); return;
        }
        E.edit(() => { if (l.color.fi === undefined) l.color.fi = 1; l.color.filter = v; l.color.lut = null; });
        renderI(); drawImport();
      }
      const renderI = () => {
        intensity.innerHTML = '';
        if (l.color.lut) intensity.appendChild(bind({ name: 'Intensity', min: 0, max: 100, unit: '%', get: () => Math.round((l.color.luti === undefined ? 1 : l.color.luti) * 100), set: (v) => { l.color.luti = v / 100; } }));
        else if (l.color.filter) intensity.appendChild(bind({ name: 'Intensity', min: 0, max: 100, unit: '%', get: () => Math.round((l.color.fi === undefined ? 1 : l.color.fi) * 100), set: (v) => { l.color.fi = v / 100; } }));
      };
      const lutNote = h('span', { class: 't-cap muted', text: '3D .cube LUT · max 2 MB' });
      const lutRow = h('div', { class: 'lut-row', style: 'margin-top:10px;flex-wrap:wrap' },
        h('button', { class: 'btn secondary sm', onclick: async () => {
          const files = await U.pickFiles('.cube,text/plain,*/*', false); if (!files.length) return;
          try {
            const rec = await Luts.importFile(files[0]);
            UI.toast('LUT added to My LUTs — submit it from Settings → Community', { type: 'ok', ms: 3200 });
            rebuildChips(); drawImport();
          } catch (e) { UI.toast(e.message || 'Could not import the LUT.', { type: 'err' }); }
        } }, ic('upload', 'sm'), 'Import .cube LUT'), lutNote);
      const noteHost = h('div');
      const drawImport = () => {
        noteHost.innerHTML = '';
        const rec = l.color.lut ? Luts.get(l.color.lut) : null;
        if (rec) noteHost.appendChild(h('div', { class: 'row', style: 'margin-top:6px;flex-wrap:wrap' }, h('span', { class: 'badge ' + (rec.official ? 'accent' : 'dim') }, rec.official ? 'Official LUT' : 'My LUT'), h('span', { class: 't-cap muted', text: rec.name + ' · ' + rec.size + '³' })));
      };
      const applyBtn = h('button', { class: 'btn ghost sm', style: 'margin-top:10px', onclick: () => {
        if (!l.color.filter && !l.color.lut) { UI.toast('Pick a filter or LUT first.', { type: 'warn' }); return; }
        let n = 0;
        E.edit(() => { E.p.main.forEach(c => { if (c !== l && (c.type === 'video' || c.type === 'image' || c.type === 'placeholder')) { Object.assign(c.color, { filter: l.color.filter || null, fi: l.color.fi, lut: l.color.lut || null, luti: l.color.luti }); n++; } }); });
        UI.toast(n + ' clips updated', { type: 'ok' });
      } }, ic('copy', 'sm'), 'Apply to all main clips');
      rebuildChips(); renderI(); drawImport();
      body.append(chipHost, intensity, noteHost, lutRow, applyBtn,
        h('div', { class: 't-cap muted', style: 'margin-top:10px', text: 'Official filters and LUTs sync from Community. Imported LUTs stay private until an admin approves them.' }));
      // refresh official lists if a background sync lands while the panel is open
      const offComm = Community.on('change', () => { if (E.panel && document.body.contains(body)) { rebuildChips(); drawImport(); } });
      if (open.lastApi) { /* noop: panel lifecycle cleanup handled below by wrapping */ }
      const prevClose = body.closest('.panel');
      if (prevClose) { const obs = new MutationObserver(() => { if (!document.body.contains(body)) { offComm(); obs.disconnect(); } }); obs.observe(document.body, { childList: true, subtree: true }); }
    });
  };
  const ADJ = [['bri', 'Brightness'], ['con', 'Contrast'], ['sat', 'Saturation'], ['exp', 'Exposure'], ['temp', 'Temperature'], ['tint', 'Tint'], ['vib', 'Vibrance']];
  P.adjust = () => {
    const l = L(); if (!l) return;
    open('Adjust', (body) => {
      const sliders = [];
      const list = h('div', { class: 'col', style: 'gap:4px' });
      ADJ.forEach(([k, name]) => { const s = bind({ name, min: -100, max: 100, get: () => Math.round((l.color[k] || 0) * 100), set: (v) => { l.color[k] = v / 100; } }); sliders.push(s); list.appendChild(s); });
      const sh = bind({ name: 'Sharpen', min: 0, max: 100, get: () => Math.round((l.color.sharp || 0) * 100), set: (v) => { l.color.sharp = v / 100; } });
      sliders.push(sh); list.appendChild(sh);
      body.append(list, h('div', { class: 'row', style: 'margin:12px 0' }, h('button', { class: 'btn secondary sm', onclick: () => { E.edit(() => { ADJ.forEach(([k]) => { l.color[k] = 0; }); l.color.sharp = 0; }); sliders.forEach(s => s.refresh()); } }, ic('refresh', 'sm'), 'Reset')),
        h('div', { class: 'lbl', style: 'margin:8px 0' }, 'Colour presets'), presetsBlock('color', l, () => sliders.forEach(s => s.refresh())));
    });
  };

  /* =================================================================
     SPEED (normal + curves)
     ================================================================= */
  P.speed = () => {
    const l = L(); if (!l) return;
    const pro = E.isPro();
    open('Speed', (body, api) => {
      let tab = l.curve && pro ? 'curve' : 'normal';
      const content = h('div');
      if (pro) body.appendChild(tabs([{ id: 'normal', name: 'Normal' }, { id: 'curve', name: 'Curve' }], tab, (v) => { tab = v; render(); }));
      body.appendChild(content);
      const info = h('div', { class: 't-cap muted', style: 'text-align:center' });
      const updInfo = () => { info.textContent = 'Clip length: ' + l.dur.toFixed(2) + 's'; };
      function setSpeed(v) {
        const max = (l.srcDur || 1) / 0.1;
        v = U.clamp(v, 0.1, Math.min(10, max));
        l.curve = null; l.speed = v; M.syncDur(l); updInfo();
      }
      function render() {
        content.innerHTML = '';
        const wrap = h('div', { class: 'col', style: 'gap:12px;padding:12px 16px' });
        if (tab === 'normal') {
          if (l.curve) wrap.appendChild(UI.banner('warn', 'speed', 'This clip has a speed curve. Setting normal speed will remove the curve.'));
          const s = bind({ name: 'Speed', min: 0.1, max: 8, step: 0.05, fmt: (v) => (+v).toFixed(2) + '×', get: () => l.curve ? 1 : (l.speed || 1), set: (v) => setSpeed(v), changed: { structure: true } });
          wrap.append(h('div', { class: 'chips', style: 'padding:0;flex-wrap:wrap' }, [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4].map(v => h('button', { class: 'chip' + (!l.curve && Math.abs((l.speed || 1) - v) < 0.01 ? ' on' : ''), onclick: () => { E.edit(() => setSpeed(v), { structure: true }); render(); } }, v + '×'))), s,
            row('Keep pitch the same (no chipmunk/deep voice)', UI.switch(l.keepPitch !== false, (v) => E.edit(() => { l.keepPitch = v; }), 'Keep pitch')), info);
        } else {
          const presets = [{ value: null, label: 'None' }].concat(Object.keys(Cat.SPEED_PRESETS).map(k => ({ value: k, label: Cat.SPEED_PRESETS[k].name })));
          wrap.appendChild(UI.chips(presets, l.curve ? l.curve.preset : null, (v) => {
            E.edit(() => { if (!v) { l.curve = null; l.speed = l.speed || 1; } else { l.curve = { preset: v, pts: U.clone(Cat.SPEED_PRESETS[v].pts) }; } M.syncDur(l); }, { structure: true });
            render();
          }, { style: 'padding:0;flex-wrap:wrap' }));
          if (l.curve) {
            const cv = h('canvas', { class: 'curve', 'aria-label': 'Speed curve editor' });
            wrap.append(cv, h('div', { class: 't-cap muted', text: 'Drag points up/down. Double-tap empty space = new point. Long-press a point = delete.' }),
              row('Play audio with curve', UI.switch(!!l.curveAudio, (v) => E.edit(() => { l.curveAudio = v; }), 'Curve audio')), info);
            requestAnimationFrame(() => curveEditor(cv, l));
          } else wrap.appendChild(h('div', { class: 't-cap muted', text: 'Pick a preset — Montage, Hero, Bullet… then fine-tune the points.' }));
        }
        content.appendChild(wrap);
        updInfo();
      }
      render();
    }, { nopad: true });
  };
  function curveEditor(cv, l) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth, Hh = cv.clientHeight;
    cv.width = W * dpr; cv.height = Hh * dpr;
    const x = cv.getContext('2d');
    const pad = 14;
    const ly = (s) => Math.log10(U.clamp(s, 0.1, 10));                 // -1..1
    const toY = (s) => pad + (1 - (ly(s) + 1) / 2) * (Hh - 2 * pad);
    const fromY = (y) => Math.pow(10, (1 - (y - pad) / (Hh - 2 * pad)) * 2 - 1);
    const toX = (u) => pad + u * (W - 2 * pad), fromX = (px) => (px - pad) / (W - 2 * pad);
    function draw() {
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, W, Hh);
      x.strokeStyle = '#1E2D47'; x.lineWidth = 1;
      [0.1, 0.5, 1, 2, 5, 10].forEach(s => { x.beginPath(); x.moveTo(pad, toY(s)); x.lineTo(W - pad, toY(s)); x.stroke(); });
      x.fillStyle = '#B7C4D9'; x.font = '10px "JetBrains Mono", monospace';
      [0.1, 1, 10].forEach(s => x.fillText(s + '×', 2, toY(s) - 2));
      x.strokeStyle = '#22D3EE'; x.lineWidth = 2.5; x.beginPath();
      l.curve.pts.forEach(([u, s], i) => { const px = toX(u), py = toY(s); i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke();
      l.curve.pts.forEach(([u, s]) => { x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(toX(u), toY(s), 7, 0, 7); x.fill(); x.strokeStyle = '#2563EB'; x.lineWidth = 2; x.stroke(); });
      // playhead
      const tl = E.tl(l); const u = tl / Math.max(0.01, l.dur);
      x.fillStyle = 'rgba(245,245,247,.6)'; x.fillRect(toX(u) - 1, pad, 2, Hh - 2 * pad);
    }
    let drag = null, lpT = null, lastTap = 0;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const nearest = (q) => { let bi = -1, bd = 22; l.curve.pts.forEach(([u, s], i) => { const d = Math.hypot(toX(u) - q.x, toY(s) - q.y); if (d < bd) { bd = d; bi = i; } }); return bi; };
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      const q = pos(e), i = nearest(q);
      const now = performance.now();
      if (i < 0) {
        if (now - lastTap < 320) {
          const u = U.clamp(fromX(q.x), 0.01, 0.99);
          E.edit(() => { l.curve.pts.push([u, U.clamp(fromY(q.y), 0.1, 10)]); l.curve.pts.sort((a, b) => a[0] - b[0]); l.curve.preset = null; M.syncDur(l); }, { structure: true });
          draw();
        }
        lastTap = now; return;
      }
      drag = { i };
      E.begin();
      if (i > 0 && i < l.curve.pts.length - 1) lpT = setTimeout(() => { if (!drag || drag.moved) return; drag = null; l.curve.pts.splice(i, 1); M.syncDur(l); E.commit(); E.changed({ structure: true }); U.haptic(15); draw(); }, 600);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drag) return;
      drag.moved = true; clearTimeout(lpT);
      const q = pos(e), pts = l.curve.pts, i = drag.i;
      const s = U.clamp(fromY(q.y), 0.1, 10);
      let u = pts[i][0];
      if (i > 0 && i < pts.length - 1) u = U.clamp(fromX(q.x), pts[i - 1][0] + 0.02, pts[i + 1][0] - 0.02);
      pts[i] = [u, Math.round(s * 100) / 100];
      l.curve.preset = null;
      M.syncDur(l);
      E.changed({ structure: true });
      draw();
    });
    const up = () => { clearTimeout(lpT); if (drag) { drag = null; E.commit(); E.changed({ structure: true }); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    draw();
    if (E.panel) E.panel.sync = draw;
  }

  /* =================================================================
     VOLUME / CROP
     ================================================================= */
  P.volume = () => {
    const l = L(); if (!l) return;
    open('Volume', (body) => {
      const meta = Media.cached(l.media);
      if (l.type === 'video' && meta && meta.hasAudio === false) body.appendChild(UI.banner('warn', 'mute', 'This video has no audio track.'));
      if (l.curve && !l.curveAudio) body.appendChild(UI.banner('', 'speed', 'Audio is muted on clips with a speed curve. Turn on "Play audio with curve" in Speed → Curve.'));
      const kfList = h('div', { class: 'col', style: 'gap:6px;margin-top:8px' });
      const drawKf = () => {
        kfList.innerHTML = ''; const ks = (l.volKf || []).slice().sort((a, b) => a.t - b.t);
        if (!ks.length) { kfList.appendChild(h('div', { class: 't-cap muted', text: 'No volume keyframes yet. Move the playhead and tap “Add keyframe here”.' })); return; }
        const box = h('div', { class: 'chips', style: 'padding:2px 0;flex-wrap:wrap' });
        ks.forEach((k, i) => box.appendChild(h('button', { class: 'chip' + (Math.abs(E.tl(l) - k.t) < 0.06 ? ' on' : ''), onclick: () => { E.seek(l.start + k.t); volS.refresh(); } }, ic('diamond', 'xs'), k.t.toFixed(2) + 's · ' + Math.round(k.v * 100) + '%')));
        kfList.appendChild(box);
        kfList.appendChild(h('div', { class: 'row' }, h('button', { class: 'btn ghost sm', style: 'color:var(--error)', onclick: async () => { if (!(await UI.confirm('Remove volume keyframes?', 'Volume will use the main slider again.', 'Remove', true))) return; E.edit(() => { delete l.volKf; }); drawKf(); volS.refresh(); } }, ic('trash', 'sm'), 'Remove all keyframes')));
      };
      const kfNear = (tl) => (l.volKf || []).find(k => Math.abs(k.t - tl) < 0.06);
      const addKf = () => {
        const tl = Math.max(0, Math.min(l.dur, E.tl(l)));
        E.edit(() => {
          l.volKf = (l.volKf || []).slice();
          const ex = l.volKf.find(k => Math.abs(k.t - tl) < 0.06);
          const v = typeof AudioMix !== 'undefined' ? AudioMix.volAt(l, tl) : (l.vol === undefined ? 1 : l.vol);
          if (ex) ex.v = v; else l.volKf.push({ t: Math.round(tl * 100) / 100, v });
          l.volKf.sort((a, b) => a.t - b.t);
        });
        drawKf(); volS.refresh(); UI.toast('Volume keyframe set at ' + tl.toFixed(2) + 's', { type: 'ok', ms: 1200 });
      };
      const volS = bind({
        name: 'Volume', min: 0, max: 200, unit: '%',
        get: () => Math.round((typeof AudioMix !== 'undefined' ? AudioMix.volAt(l, E.tl(l)) : (l.vol === undefined ? 1 : l.vol)) * 100),
        set: (v) => {
          const val = v / 100, tl = E.tl(l);
          if ((l.volKf || []).length) {
            const ex = kfNear(tl);
            if (ex) ex.v = val; else { l.volKf.push({ t: Math.round(tl * 100) / 100, v: val }); l.volKf.sort((a, b) => a.t - b.t); }
          } else l.vol = val;
        },
      });
      drawKf();
      body.append(
        volS,
        bind({ name: 'Fade in', min: 0, max: Math.min(5, l.dur / 2), step: 0.1, unit: 's', get: () => l.fadeIn || 0, set: (v) => { l.fadeIn = v; } }),
        bind({ name: 'Fade out', min: 0, max: Math.min(5, l.dur / 2), step: 0.1, unit: 's', get: () => l.fadeOut || 0, set: (v) => { l.fadeOut = v; } }),
        row('Mute', UI.switch(!!l.muted, (v) => E.edit(() => { l.muted = v; }, { toolbar: true }), 'Mute')),
        row('Auto-duck under voiceover', UI.switch(l.duck !== false, (v) => E.edit(() => { l.duck = v; }), 'Auto-duck')),
        h('div', { class: 't-cap muted', text: 'When a voiceover layer is playing, this audio automatically drops to about 28% volume and comes back smoothly.' }),
        h('div', { class: 'row', style: 'margin-top:10px;flex-wrap:wrap' }, h('button', { class: 'btn secondary sm', onclick: addKf }, ic('diamond', 'xs'), 'Add keyframe here')),
        h('div', { class: 'lbl', style: 'margin-top:8px' }, 'Volume keyframes'), kfList);
    });
  };

  P.crop = () => {
    const l = L(); if (!l) return;
    if (!(l.type === 'video' || l.type === 'image' || l.type === 'placeholder')) return;
    const p = E.p;
    const meta = l.media ? Media.cached(l.media) : null;
    const srcW = (meta && meta.w) ? meta.w : (l.type === 'placeholder' ? p.width : p.width);
    const srcH = (meta && meta.h) ? meta.h : (l.type === 'placeholder' ? p.height : p.height);
    E.closePanel(true);
    const sc0 = l.crop || { l: 0, t: 0, r: 0, b: 0 };
    let rect = { x: U.clamp(sc0.l, 0, 0.98), y: U.clamp(sc0.t, 0, 0.98), w: U.clamp(1 - sc0.l - sc0.r, 0.02, 1), h: U.clamp(1 - sc0.t - sc0.b, 0.02, 1) };
    rect.w = Math.min(rect.w, 1 - rect.x); rect.h = Math.min(rect.h, 1 - rect.y);
    let aspect = null; // null = Free
    let fit = l.fit || 'fill';
    let flipH = false, flipV = false;
    let frameW = 0, frameH = 0, closed = false, tok = null, drag = null, curChip = 'free';

    const frameEl = h('div', { class: 'crop-media-frame' });
    const boxEl = h('div', { class: 'crop-box' },
      h('i', { class: 'cg v', style: 'left:33.333%' }), h('i', { class: 'cg v', style: 'left:66.666%' }),
      h('i', { class: 'cg h', style: 'top:33.333%' }), h('i', { class: 'cg h', style: 'top:66.666%' }),
      h('i', { class: 'ch nw', dataset: { h: 'nw' } }), h('i', { class: 'ch ne', dataset: { h: 'ne' } }),
      h('i', { class: 'ch sw', dataset: { h: 'sw' } }), h('i', { class: 'ch se', dataset: { h: 'se' } }));
    frameEl.appendChild(boxEl);
    const stage = h('div', { class: 'crop-stage' }, frameEl,
      h('div', { class: 'crop-loading' }, h('div', { class: 'spin' }), h('span', { text: 'Loading frame…' })));

    const aspectToRatio = (v) => {
      if (v === 'free') return null;
      if (v === 'orig') return srcW / srcH;
      const a = v.split(':').map(Number); return a[0] / a[1];
    };
    const ratioToChip = () => {
      if (aspect === null) return 'free';
      const r = aspect, orig = srcW / srcH;
      if (Math.abs(r - orig) < 0.002) return 'orig';
      for (const v of ['1:1', '4:5', '9:16', '16:9']) if (Math.abs(r - aspectToRatio(v)) < 0.002) return v;
      return 'free';
    };
    function drawBox() {
      if (!frameW) return;
      boxEl.style.display = 'block';
      boxEl.style.left = (rect.x * frameW) + 'px'; boxEl.style.top = (rect.y * frameH) + 'px';
      boxEl.style.width = Math.max(12, rect.w * frameW) + 'px'; boxEl.style.height = Math.max(12, rect.h * frameH) + 'px';
    }
    function layout() {
      if (closed) return;
      const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
      const pad = 16, availW = Math.max(40, r.width - pad * 2), availH = Math.max(40, r.height - pad * 2);
      const k = Math.min(availW / srcW, availH / srcH);
      frameW = Math.max(40, Math.round(srcW * k)); frameH = Math.max(40, Math.round(srcH * k));
      frameEl.style.left = Math.round((r.width - frameW) / 2) + 'px';
      frameEl.style.top = Math.round((r.height - frameH) / 2) + 'px';
      frameEl.style.width = frameW + 'px'; frameEl.style.height = frameH + 'px';
      drawBox();
    }
    const onResize = U.debounce(layout, 80);
    window.addEventListener('resize', onResize);
    let ro = null;

    function resizeRect(st, mode, dx, dy) {
      const minS = 0.04;
      let x0 = st.x, y0 = st.y, x1 = st.x + st.w, y1 = st.y + st.h;
      if (mode.includes('w')) x0 = U.clamp(st.x + dx, 0, x1 - minS);
      if (mode.includes('e')) x1 = U.clamp(st.x + st.w + dx, x0 + minS, 1);
      if (mode.includes('n')) y0 = U.clamp(st.y + dy, 0, y1 - minS);
      if (mode.includes('s')) y1 = U.clamp(st.y + st.h + dy, y0 + minS, 1);
      if (aspect) {
        const k = (srcW / srcH) / aspect; // hFrac = k * wFrac
        let w = x1 - x0, h = w * k;
        if (h > 1) { h = 1; w = h / k; }
        if (h < minS) { h = minS; w = h / k; }
        if (w > 1) { w = 1; h = w * k; }
        if (mode.includes('w')) x0 = x1 - w; else x1 = x0 + w;
        if (mode.includes('n')) y0 = y1 - h; else y1 = y0 + h;
        if (x0 < 0) { x1 -= x0; x0 = 0; }
        if (x1 > 1) { x0 -= (x1 - 1); x1 = 1; }
        if (y0 < 0) { y1 -= y0; y0 = 0; }
        if (y1 > 1) { y0 -= (y1 - 1); y1 = 1; }
      }
      return { x: x0, y: y0, w: Math.max(minS, x1 - x0), h: Math.max(minS, y1 - y0) };
    }
    boxEl.addEventListener('pointerdown', (e) => {
      if (closed) return;
      e.preventDefault(); e.stopPropagation();
      const handle = e.target.closest('.ch');
      drag = { mode: handle ? handle.dataset.h : 'move', sx: e.clientX, sy: e.clientY, start: Object.assign({}, rect) };
      try { boxEl.setPointerCapture(e.pointerId); } catch (er) { }
    });
    boxEl.addEventListener('pointermove', (e) => {
      if (!drag || closed) return;
      e.preventDefault();
      const dx = (e.clientX - drag.sx) / Math.max(1, frameW), dy = (e.clientY - drag.sy) / Math.max(1, frameH);
      const st = drag.start;
      if (drag.mode === 'move') {
        rect = { x: U.clamp(st.x + dx, 0, 1 - st.w), y: U.clamp(st.y + dy, 0, 1 - st.h), w: st.w, h: st.h };
      } else rect = resizeRect(st, drag.mode, dx, dy);
      drawBox();
    });
    const endDrag = () => { drag = null; };
    boxEl.addEventListener('pointerup', endDrag); boxEl.addEventListener('pointercancel', endDrag);

    let chipsEl = null;
    function setAspect(v) {
      aspect = aspectToRatio(v); curChip = v;
      if (v !== 'free') {
        const srcA = srcW / srcH;
        let w, hh;
        if (aspect >= srcA) { w = 1; hh = srcA / aspect; } else { hh = 1; w = aspect / srcA; }
        rect = { x: (1 - w) / 2, y: (1 - hh) / 2, w, h: hh };
      }
      if (chipsEl) chipsEl.set(curChip);
      drawBox();
    }
    chipsEl = UI.chips([{ value: 'free', label: 'Free' }, { value: 'orig', label: 'Original' }, { value: '1:1', label: '1:1' }, { value: '4:5', label: '4:5' }, { value: '9:16', label: '9:16' }, { value: '16:9', label: '16:9' }], 'free', (v) => setAspect(v), { style: 'padding:0' });
    const fitSeg = UI.seg([{ value: 'fill', label: 'Fill' }, { value: 'fit', label: 'Fit' }, { value: 'stretch', label: 'Stretch' }], fit, (v) => { fit = v; });
    const flipBtn = (label, key) => h('button', { class: 'btn ghost sm', onclick: (e) => {
      if (key === 'h') flipH = !flipH; else flipV = !flipV;
      e.currentTarget.classList.toggle('on', key === 'h' ? flipH : flipV);
    } }, label);
    const controls = h('div', { class: 'crop-controls' },
      h('div', { class: 'chips' }, chipsEl),
      fitSeg,
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
        h('button', { class: 'btn ghost sm', onclick: () => { close(); E.edit(() => { const tl = E.tl(l); E.setTr(l, { rot: (M.prop(l, 'rot', tl) + 90) % 360 }); }, { toolbar: true }); UI.toast('Rotated 90°', { ms: 900 }); } }, ic('rotate', 'sm'), 'Rotate 90°'),
        h('button', { class: 'btn ghost sm', onclick: () => { close(); E.P.transform(); } }, ic('move', 'sm'), 'Move'),
        flipBtn('Flip H', 'h'), flipBtn('Flip V', 'v'),
        h('button', { class: 'btn ghost sm', onclick: () => { rect = { x: 0, y: 0, w: 1, h: 1 }; aspect = null; curChip = 'free'; if (chipsEl) chipsEl.set('free'); drawBox(); } }, ic('refresh', 'sm'), 'Reset')));

    function close(fromBack) {
      if (closed) return; closed = true;
      window.removeEventListener('resize', onResize);
      if (ro) { try { ro.disconnect(); } catch (e) { } ro = null; }
      ov.remove();
      if (!fromBack && tok) Nav.closeOverlay(tok);
    }
    function apply() {
      const crop = {
        l: Math.round(rect.x * 1000) / 1000, t: Math.round(rect.y * 1000) / 1000,
        r: Math.round((1 - rect.x - rect.w) * 1000) / 1000, b: Math.round((1 - rect.y - rect.h) * 1000) / 1000,
      };
      E.edit(() => {
        l.crop = crop; l.fit = fit;
        if (flipH || flipV) {
          const tl = E.tl(l), sx0 = M.prop(l, 'sx', tl), sy0 = M.prop(l, 'sy', tl);
          E.setTr(l, { sx: flipH ? -Math.abs(sx0) : Math.abs(sx0), sy: flipV ? -Math.abs(sy0) : Math.abs(sy0) });
        }
      }, { toolbar: true });
      close();
      UI.toast('Crop applied', { type: 'ok', ms: 1400 });
    }

    const top = h('div', { class: 'crop-top' },
      h('button', { class: 'btn ghost sm', onclick: () => close() }, ic('x', 'sm'), 'Cancel'),
      h('div', { class: 'title', text: 'Crop' }),
      h('button', { class: 'btn primary sm', onclick: apply }, ic('check', 'sm'), 'Done'));
    const ov = h('div', { class: 'crop-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Crop' }, top, stage, controls);
    document.body.appendChild(ov);
    tok = Nav.pushOverlay(() => close(true));
    ro = new ResizeObserver(U.debounce(layout, 50)); ro.observe(stage);

    (async () => {
      const loading = stage.querySelector('.crop-loading');
      try {
        if (l.type === 'video' && l.media) {
          const u = await Media.url(l.media); if (!u) throw new Error('no media');
          const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.src = u;
          frameEl.insertBefore(v, boxEl);
          await new Promise((res) => { v.onloadeddata = res; v.onerror = res; setTimeout(res, 6500); });
          const tSrc = meta ? M.srcAt(l, E.tl(l)) : 0;
          await new Promise((res) => {
            let done = false; const fin = () => { if (done) return; done = true; res(); };
            v.addEventListener('seeked', () => setTimeout(fin, 50), { once: true });
            try { v.currentTime = Math.min(Math.max(0, (meta && meta.dur ? meta.dur : 1e6) - 0.05), Math.max(0, tSrc)); } catch (e) { fin(); }
            setTimeout(fin, 2000);
          });
        } else if (l.type === 'image' && l.media) {
          const u = await Media.url(l.media); if (!u) throw new Error('no media');
          const img = h('img', { src: u, alt: '', draggable: 'false' });
          frameEl.insertBefore(img, boxEl);
          await new Promise((res) => { img.onload = res; img.onerror = res; setTimeout(res, 4000); });
        } else {
          // Placeholder / slot: show a clean reference tile sized to the project
          const c = U.canvas(srcW, srcH), x = c.getContext('2d');
          x.fillStyle = '#131D2E'; x.fillRect(0, 0, srcW, srcH);
          x.fillStyle = '#1B2940'; const g = Math.max(8, Math.round(Math.min(srcW, srcH) / 12));
          for (let yy = 0; yy < srcH; yy += g) for (let xx = (Math.floor(yy / g) % 2) * g; xx < srcW; xx += g * 2) x.fillRect(xx, yy, g, g);
          x.fillStyle = '#B7C4D9'; x.font = `700 ${Math.round(Math.min(srcW, srcH) / 12)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
          x.fillText((l.ph && l.ph.label) || 'Slot', srcW / 2, srcH / 2);
          const img = h('img', { src: c.toDataURL('image/jpeg', 0.85), alt: '', draggable: 'false' });
          frameEl.insertBefore(img, boxEl);
          await new Promise((res) => { img.onload = res; setTimeout(res, 500); });
        }
      } catch (e) {
        const c = U.canvas(srcW, srcH), x = c.getContext('2d');
        x.fillStyle = '#131D2E'; x.fillRect(0, 0, srcW, srcH); x.fillStyle = '#B7C4D9'; x.font = `600 ${Math.round(Math.min(srcW, srcH) / 14)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Preview', srcW / 2, srcH / 2);
        const img = h('img', { src: c.toDataURL('image/jpeg', 0.8), alt: '' });
        frameEl.insertBefore(img, boxEl); await new Promise(res => setTimeout(res, 40));
      }
      if (closed) return;
      if (loading) loading.remove();
      requestAnimationFrame(layout);
    })();
  };

  /* =================================================================
     TRANSITIONS
     ================================================================= */
  function trGrid(value, onPick) {
    const grid = h('div', { class: 'fxgrid', style: 'padding:0' });
    const opts = [{ id: null, name: 'None', icon: 'x' }].concat(Object.keys(Cat.TRANSITIONS).map(k => ({ id: k, name: Cat.TRANSITIONS[k].name, icon: Cat.TRANSITIONS[k].icon })));
    opts.forEach(o => grid.appendChild(h('button', { class: 'fxtile', onclick: () => onPick(o.id) },
      h('div', { class: 'fx-th', style: o.id === value ? 'border-color:var(--primary);background:var(--primary-tint)' : '' }, ic(o.icon)), h('span', { text: o.name }))));
    return grid;
  }
  P.transition = (i) => {
    const p = E.p, c = p.main[i];
    if (!c || i >= p.main.length - 1) return;
    open('Transition ' + (i + 1) + ' → ' + (i + 2), (body) => {
      const render = () => {
        body.innerHTML = '';
        const t = c.tnext;
        body.appendChild(trGrid(t ? t.id : null, (id) => { E.edit(() => { c.tnext = id ? { id, dur: t ? t.dur : 0.3, dir: t && t.dir } : null; }, { structure: true }); render(); }));
        if (t) {
          body.appendChild(h('div', { style: 'height:12px' }));
          body.appendChild(bind({ name: 'Duration', min: 0.1, max: 1.5, step: 0.05, unit: 's', get: () => c.tnext.dur, set: (v) => { c.tnext.dur = v; }, changed: { structure: true } }));
          if (t.id === 'tr_slide') body.appendChild(UI.field('Direction', UI.chips(['left', 'right', 'up', 'down'].map(d => ({ value: d, label: { left: '← Left', right: 'Right →', up: '↑ Up', down: 'Down ↓' }[d] })), t.dir || 'left', (v) => E.edit(() => { c.tnext.dir = v; }), { style: 'padding:2px 0' })));
          body.appendChild(h('button', { class: 'btn secondary block', style: 'margin-top:12px', onclick: () => { E.edit(() => { p.main.forEach((x, k) => { if (k < p.main.length - 1) x.tnext = U.clone(c.tnext); }); }, { structure: true }); UI.toast('Applied to all clips', { type: 'ok' }); } }, ic('copy', 'sm'), 'Apply to all clips'));
        }
      };
      render();
    });
  };
  P.inout = () => {
    const l = L(); if (!l) return;
    open('In / Out animation', (body) => {
      let tab = 'tin';
      const content = h('div', { style: 'padding:12px 16px' });
      body.append(tabs([{ id: 'tin', name: 'In' }, { id: 'tout', name: 'Out' }], tab, (v) => { tab = v; render(); }), content);
      function render() {
        content.innerHTML = '';
        const cur2 = l[tab];
        content.appendChild(trGrid(cur2 ? cur2.id : null, (id) => { E.edit(() => { l[tab] = id ? { id, dur: cur2 ? cur2.dur : 0.4 } : null; }, { toolbar: true }); render(); }));
        if (cur2) content.append(h('div', { style: 'height:12px' }), bind({ name: 'Duration', min: 0.1, max: Math.max(0.2, Math.min(2, l.dur / 2)), step: 0.05, unit: 's', get: () => l[tab].dur, set: (v) => { l[tab].dur = v; } }));
      }
      render();
    }, { nopad: true });
  };

  /* =================================================================
     TEXT
     ================================================================= */
  function respaceWords(l) {
    if (!l.cap) return;
    const words = (l.text.str || '').split(/\s+/).filter(Boolean);
    const total = words.join('').length || 1;
    let c = 0;
    l.cap.words = words.map(w => { const s = c; c += l.dur * (w.length / total); return { w, s, e: c }; });
  }
  P.textEdit = (isNew) => {
    const l = L(); if (!l || !l.text) return;
    E.closePanel(true);
    const ta = h('textarea', { class: 'input', rows: 4, maxlength: 500, 'aria-label': 'Text' });
    ta.value = l.text.str;
    const count = h('div', { class: 'counter' });
    const upd = () => { count.textContent = ta.value.length + ' / 500'; };
    upd();
    E.begin();
    ta.addEventListener('input', () => { l.text.str = ta.value; respaceWords(l); upd(); E.changed(); });
    const done = h('button', { class: 'btn primary block', onclick: () => sh.close() }, ic('check'), 'Done');
    const sh = UI.sheet({ title: isNew ? 'Enter text' : 'Text edit', body: h('div', { class: 'col' }, ta, count,
      h('div', { class: 't-cap muted', text: 'Hindi (Devanagari), Hinglish or English — all supported. Press Enter for a new line.' })), footer: done,
      onClose: () => { if (!ta.value.trim()) { l.text.str = isNew ? 'Your text' : (l.text.str.trim() || 'Text'); respaceWords(l); } E.commit(); E.changed({ toolbar: true }); } });
    setTimeout(() => { ta.focus(); if (isNew) ta.select(); }, 120);
  };
  P.font = () => {
    const l = L(); if (!l || !l.text) return;
    open('Font', (body) => {
      let group = Cat.FONTS[l.text.font] ? Cat.FONTS[l.text.font].group : 'bundled';
      const list = h('div', { class: 'card list', style: 'margin-top:8px' });
      const weights = h('div');
      const deva = U.hasDevanagari(l.text.str);
      body.append(UI.chips(Cat.FONT_GROUPS.map(g => ({ value: g.id, label: g.name })), group, (v) => { group = v; render(); }, { style: 'padding:2px 0' }), weights, list);
      function renderW() {
        weights.innerHTML = '';
        const f = Cat.FONTS[l.text.font];
        if (f && f.weights.length > 1) weights.appendChild(UI.field('Weight', UI.chips(f.weights.map(w => ({ value: w, label: { 400: 'Regular', 500: 'Medium', 600: 'Semi-bold', 700: 'Bold' }[w] || w })), Fonts.weightFor(l.text.font, l.text.weight), (v) => E.edit(() => { l.text.weight = v; }), { style: 'padding:2px 0' })));
      }
      async function render() {
        list.innerHTML = '';
        renderW();
        for (const id of Object.keys(Cat.FONTS).filter(k => Cat.FONTS[k].group === group)) {
          const f = Cat.FONTS[id];
          const st = await Fonts.cachedStatus(id);
          const on = l.text.font === id;
          const btn = h('button', { class: 'li', style: 'width:100%;text-align:left' + (on ? ';background:var(--primary-tint)' : ''), onclick: async () => {
            if (deva && !f.deva) UI.toast('This font doesn\'t include Hindi letters — use Mukta/Poppins or the Hindi group for Hindi.', { type: 'warn', ms: 3500 });
            if (!Fonts.isReady(id)) {
              if (!U.online() && st !== 'cached') { UI.toast('This font needs a one-time download — turn on internet.', { type: 'warn' }); return; }
              btn.querySelector('.li-ic').replaceChildren(h('div', { class: 'spin sm' }));
              const ok = await Fonts.ensure(id);
              if (!ok) { UI.toast('Font download failed. Check your connection.', { type: 'err' }); render(); return; }
            }
            E.edit(() => { l.text.font = id; l.text.weight = Fonts.weightFor(id, l.text.weight || 700); });
            render();
          } },
            h('div', { class: 'li-ic' }, on ? ic('check', 'sm') : st === 'cloud' ? ic('cloud', 'sm') : ic('text', 'sm')),
            h('div', { class: 'grow' }, h('div', { class: 'li-t', style: { fontFamily: Fonts.family(id), fontSize: '18px', fontWeight: Fonts.weightFor(id, 700) }, text: f.deva ? f.name + ' · Hindi' : f.name }),
              h('div', { class: 'li-s', text: st === 'cloud' ? 'Tap = download (once, then offline)' : st === 'cached' ? 'Downloaded' : 'Offline ready' })));
          list.appendChild(btn);
        }
      }
      render();
    });
  };
  P.textStyle = () => {
    const l = L(); if (!l || !l.text) return;
    const isCap = l.type === 'caption';
    open('Text style', (body, api) => {
      let tab = 'color';
      const content = h('div', { style: 'padding:12px 16px' });
      const T = [{ id: 'color', name: 'Colour' }, { id: 'stroke', name: 'Stroke' }, { id: 'box', name: 'Box' }, { id: 'shadow', name: 'Shadow' }, { id: 'size', name: 'Size & spacing' }, { id: 'hl', name: 'Highlight' }, { id: 'presets', name: 'Presets' }];
      body.append(tabs(T, tab, (v) => { tab = v; render(); }), content);
      const t = l.text;
      function render() {
        content.innerHTML = '';
        const S = M.shortSide(E.p);
        if (tab === 'color') content.appendChild(UI.colorRow(t.color, (v) => E.edit(() => { t.color = v; })));
        else if (tab === 'stroke') {
          t.stroke = t.stroke || { w: 0, color: '#000000' };
          content.append(bind({ name: 'Width', min: 0, max: Math.round(S * 0.03), get: () => t.stroke.w || 0, set: (v) => { t.stroke.w = v; } }), h('div', { style: 'height:8px' }), UI.colorRow(t.stroke.color, (v) => E.edit(() => { t.stroke.color = v; })));
        } else if (tab === 'box') {
          t.box = Object.assign({ on: false, color: '#2563EB', op: 1, pad: 16, r: 12 }, t.box || {});
          content.append(row('Background box', UI.switch(!!t.box.on, (v) => { E.edit(() => { t.box.on = v; }); render(); }, 'Background box')));
          if (t.box.on) content.append(UI.colorRow(t.box.color, (v) => E.edit(() => { t.box.color = v; })), h('div', { style: 'height:8px' }),
            bind({ name: 'Opacity', min: 0, max: 100, unit: '%', get: () => Math.round((t.box.op === undefined ? 1 : t.box.op) * 100), set: (v) => { t.box.op = v / 100; } }),
            bind({ name: 'Padding', min: 0, max: Math.round(S * 0.06), get: () => t.box.pad || 0, set: (v) => { t.box.pad = v; } }),
            bind({ name: 'Corners', min: 0, max: Math.round(S * 0.05), get: () => t.box.r || 0, set: (v) => { t.box.r = v; } }));
        } else if (tab === 'shadow') {
          const s = l.shadow;
          content.append(row('Shadow', UI.switch(!!s.on, (v) => { E.edit(() => { s.on = v; }); render(); }, 'Shadow')));
          if (s.on) content.append(UI.colorRow(s.color, (v) => E.edit(() => { s.color = v; })), h('div', { style: 'height:8px' }),
            bind({ name: 'Opacity', min: 0, max: 100, unit: '%', get: () => Math.round(s.op * 100), set: (v) => { s.op = v / 100; } }),
            bind({ name: 'Blur', min: 0, max: 60, get: () => s.blur, set: (v) => { s.blur = v; } }),
            bind({ name: 'Distance', min: 0, max: 60, get: () => s.dist, set: (v) => { s.dist = v; } }),
            bind({ name: 'Angle', min: 0, max: 360, unit: '°', get: () => s.angle, set: (v) => { s.angle = v; } }));
        } else if (tab === 'size') {
          content.append(
            bind({ name: 'Size', min: Math.round(S * 0.01), max: Math.round(S * 0.3), get: () => t.size, set: (v) => { t.size = v; if (isCap) groupOf(l).forEach(c => { c.text.size = v; }); } }),
            bind({ name: 'Letter spacing', min: -20, max: 60, get: () => t.ls || 0, set: (v) => { t.ls = v; } }),
            bind({ name: 'Line height', min: 0.8, max: 2.5, step: 0.05, fmt: (v) => (+v).toFixed(2), get: () => t.lh || 1.15, set: (v) => { t.lh = v; } }),
            bind({ name: 'Max width', min: 20, max: 100, unit: '%', get: () => Math.round((t.maxW || 0.86) * 100), set: (v) => { t.maxW = v / 100; } }),
            UI.field('Align', UI.seg([{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }], t.align || 'center', (v) => E.edit(() => { t.align = v; }))));
        } else if (tab === 'hl') {
          const words = h('input', { class: 'input', placeholder: 'e.g. money, secret', maxlength: 120, 'aria-label': 'Highlight words' });
          words.value = (t.hlWords || []).join(', ');
          words.addEventListener('change', () => E.edit(() => { t.hlWords = words.value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 8); }));
          content.append(UI.field('Highlight colour', UI.colorRow(t.hl || '#2563EB', (v) => E.edit(() => { t.hl = v; if (isCap) groupOf(l).forEach(c => { c.text.hl = v; }); }))), h('div', { style: 'height:12px' }),
            UI.field('Highlight these words (comma separated)', words),
            isCap ? row('Karaoke (spoken words light up)', UI.switch(!!t.karaoke, (v) => E.edit(() => { groupOf(l).forEach(c => { c.text.karaoke = v; if (v) c.text.anim.loop = { id: 'ta_word_highlight' }; }); }), 'Karaoke')) : null);
        } else if (tab === 'presets') {
          const TPRESETS = [
            { name: 'Anime Title', apply: (t, S) => { t.font = 'anton'; t.weight = 400; t.size = Math.round(S * 0.11); t.color = '#FBBF24'; t.stroke = { w: Math.round(S * 0.008), color: '#05070C' }; t.box.on = false; t.hl = '#22D3EE'; l.shadow.on = false; } },
            { name: 'Neon Glow', apply: (t, S) => { t.font = 'poppins'; t.weight = 700; t.size = Math.round(S * 0.085); t.color = '#F8FAFC'; t.stroke = { w: Math.round(S * 0.003), color: '#0EA5E9' }; t.box.on = false; l.shadow = { on: true, color: '#22D3EE', op: 0.95, blur: Math.round(S * 0.03), dist: 0, angle: 0 }; } },
            { name: 'Bold Outline', apply: (t, S) => { t.font = 'poppins'; t.weight = 700; t.size = Math.round(S * 0.08); t.color = '#FFFFFF'; t.stroke = { w: Math.round(S * 0.012), color: '#05070C' }; t.box.on = false; l.shadow = { on: true, color: '#000000', op: 0.7, blur: Math.round(S * 0.008), dist: Math.round(S * 0.004), angle: 90 }; } },
            { name: 'Recap Caption', apply: (t, S) => { t.font = 'poppins'; t.weight = 700; t.size = Math.round(S * 0.062); t.color = '#FFFFFF'; t.stroke = { w: Math.round(S * 0.007), color: '#000000' }; t.box.on = false; t.hl = '#22D3EE'; l.shadow = { on: true, color: '#000000', op: 0.7, blur: Math.round(S * 0.008), dist: Math.round(S * 0.004), angle: 90 }; } },
            { name: 'Clean Quote', apply: (t, S) => { t.font = 'mukta'; t.weight = 700; t.size = Math.round(S * 0.07); t.color = '#F8FAFC'; t.stroke = { w: 0, color: '#000000' }; t.box = { on: false, color: '#0D1420', op: 0.8, pad: Math.round(S * 0.03), r: Math.round(S * 0.02) }; l.shadow = { on: true, color: '#000000', op: 0.75, blur: Math.round(S * 0.018), dist: Math.round(S * 0.006), angle: 90 }; } },
            { name: 'Comic Pop', apply: (t, S) => { t.font = 'bangers'; t.weight = 400; t.size = Math.round(S * 0.1); t.color = '#FFFFFF'; t.stroke = { w: Math.round(S * 0.011), color: '#05070C' }; t.box.on = false; l.shadow = { on: false, color: '#000', op: 0.6, blur: 14, dist: 10, angle: 135 }; } },
          ];
          const wrapP = h('div', { class: 'col', style: 'gap:10px' },
            h('div', { class: 'lbl' }, 'Built-in styles'),
            UI.chips(TPRESETS.map(x => ({ value: x.name, label: x.name })), null, (name) => {
              const pr = TPRESETS.find(x => x.name === name); if (!pr) return;
              const S = M.shortSide(E.p);
              E.edit(() => { t.box = t.box || { on: false, color: '#0D1420', op: 1, pad: 16, r: 12 }; l.shadow = l.shadow || { on: false, color: '#000000', op: 0.6, blur: 14, dist: 10, angle: 135 }; pr.apply(t, S); if (isCap) groupOf(l).forEach(c => { if (c !== l) { c.text.font = t.font; c.text.weight = t.weight; c.text.size = t.size; c.text.color = t.color; c.text.stroke = U.clone(t.stroke); if (t.box && t.box.on) c.text.box = U.clone(t.box); c.shadow = U.clone(l.shadow); } }); });
              UI.toast('Style applied: ' + name, { type: 'ok', ms: 1200 }); render();
            }, { cls: 'text-presets', style: 'padding:0;flex-wrap:wrap' }),
            presetsBlock('text', l, render));
          content.appendChild(wrapP);
        }
      }
      render();
    }, { nopad: true });
  };
  const groupOf = (l) => (l.cap ? E.p.layers.filter(x => x.type === 'caption' && x.cap && x.cap.group === l.cap.group) : [l]);
  P.textAnim = () => {
    const l = L(); if (!l || !l.text) return;
    open('Text animation', (body) => {
      let tab = 'in';
      const content = h('div', { style: 'padding:12px 16px' });
      body.append(tabs([{ id: 'in', name: 'In' }, { id: 'out', name: 'Out' }, { id: 'loop', name: 'Loop' }], tab, (v) => { tab = v; render(); }), content);
      function render() {
        content.innerHTML = '';
        const A = l.text.anim = Object.assign({ in: null, out: null, loop: null }, l.text.anim || {});
        const ids = Object.keys(Cat.TEXT_ANIMS).filter(k => Cat.TEXT_ANIMS[k].modes.includes(tab));
        const curA = A[tab];
        content.appendChild(UI.chips([{ value: null, label: 'None' }].concat(ids.map(k => ({ value: k, label: Cat.TEXT_ANIMS[k].name }))), curA ? curA.id : null, (v) => {
          E.edit(() => { const apply = (x) => { const a = x.text.anim = Object.assign({ in: null, out: null, loop: null }, x.text.anim || {}); a[tab] = v ? (tab === 'loop' ? { id: v } : { id: v, dur: curA && curA.dur ? curA.dur : 0.4 }) : null; }; groupOf(l).forEach(apply); });
          render();
          E.seek(tab === 'out' ? l.start + Math.max(0, l.dur - 0.6) : l.start);
          Player.play();
        }, { style: 'padding:0;flex-wrap:wrap' }));
        if (curA && tab !== 'loop') content.append(h('div', { style: 'height:12px' }), bind({ name: 'Duration', min: 0.1, max: Math.max(0.2, Math.min(3, l.dur)), step: 0.05, unit: 's', get: () => l.text.anim[tab].dur || 0.4, set: (v) => { groupOf(l).forEach(x => { if (x.text.anim && x.text.anim[tab]) x.text.anim[tab].dur = v; }); } }));
        if (l.cap) content.appendChild(h('div', { class: 't-cap muted', style: 'margin-top:8px', text: 'Applies to every caption in the group.' }));
      }
      render();
    }, { nopad: true });
  };
  P.captionStyle = () => {
    const l = L(); if (!l || !l.cap) return;
    open('Caption style', (body) => {
      const grp = groupOf(l);
      const S = M.shortSide(E.p);
      const applyStyle = (k) => {
        const st = Cat.CAPTION_STYLES[k];
        E.edit(() => grp.forEach(c => {
          const keep = { str: c.text.str, size: c.text.size, maxW: c.text.maxW, hlWords: c.text.hlWords };
          const nt = Object.assign({}, c.text, U.clone(st.text), keep);
          if (st.text.stroke) nt.stroke = { w: Math.round(st.text.stroke.w * S / 1080), color: st.text.stroke.color };
          if (st.text.box && st.text.box.on) nt.box = Object.assign({}, st.text.box, { pad: Math.round((st.text.box.pad || 16) * S / 1080), r: Math.round((st.text.box.r || 12) * S / 1080) });
          if (U.hasDevanagari(c.text.str) && !(Cat.FONTS[nt.font] || {}).deva) nt.font = 'mukta';
          nt.anim = Object.assign({ in: null, out: null, loop: null }, U.clone(st.anim));
          c.text = nt; c.cap.style = k;
          c.shadow = st.shadow ? { on: true, color: '#000000', op: 0.7, blur: 10, dist: 4, angle: 90 } : Object.assign({}, c.shadow, { on: false });
        }));
      };
      body.append(UI.field('Style (' + grp.length + ' captions)', UI.chips(Object.keys(Cat.CAPTION_STYLES).map(k => ({ value: k, label: Cat.CAPTION_STYLES[k].name })), l.cap.style, applyStyle, { style: 'padding:2px 0;flex-wrap:wrap' })),
        h('div', { style: 'height:12px' }),
        bind({ name: 'Size', min: Math.round(S * 0.02), max: Math.round(S * 0.16), get: () => l.text.size, set: (v) => grp.forEach(c => { c.text.size = v; }) }),
        UI.field('Position', UI.seg([{ value: 0.22, label: 'Top' }, { value: 0.5, label: 'Middle' }, { value: E.p.width < E.p.height ? 0.7 : 0.8, label: 'Bottom' }], null, (v) => E.edit(() => grp.forEach(c => { c.tr.y = E.p.height * v; if (c.kf) delete c.kf.y; })))),
        h('div', { class: 't-cap muted', style: 'margin-top:8px', text: 'To change one caption\'s text, select it and tap "Edit".' }));
    });
  };

  /* =================================================================
     PRO: blending, border & shadow, keyframes, shape, solid colour
     ================================================================= */
  P.blend = () => {
    const l = L(); if (!l) return;
    open('Blending', (body) => {
      body.append(UI.chips(Cat.BLENDS.map(b => ({ value: b.id, label: b.name })), l.blend || 'normal', (v) => E.edit(() => { l.blend = v; }), { style: 'padding:2px 0;flex-wrap:wrap' }),
        h('div', { class: 't-cap muted', style: 'margin-top:12px', text: 'Screen/Add = light (light leaks, fire). Multiply = dark. Overlay = contrast mix.' }));
    });
  };
  P.border = () => {
    const l = L(); if (!l) return;
    open('Border & Shadow', (body) => {
      let tab = 'border';
      const content = h('div', { style: 'padding:12px 16px' });
      body.append(tabs([{ id: 'border', name: 'Border' }, { id: 'shadow', name: 'Shadow' }], tab, (v) => { tab = v; render(); }), content);
      function render() {
        content.innerHTML = '';
        if (tab === 'border') {
          l.border = l.border || { w: 0, color: '#FFFFFF' };
          content.append(bind({ name: 'Width', min: 0, max: 40, get: () => l.border.w, set: (v) => { l.border.w = v; } }), h('div', { style: 'height:8px' }), UI.colorRow(l.border.color, (v) => E.edit(() => { l.border.color = v; })));
        } else {
          const s = l.shadow;
          content.append(row('Shadow', UI.switch(!!s.on, (v) => { E.edit(() => { s.on = v; }); render(); }, 'Shadow')));
          if (s.on) content.append(UI.colorRow(s.color, (v) => E.edit(() => { s.color = v; })), h('div', { style: 'height:8px' }),
            bind({ name: 'Opacity', min: 0, max: 100, unit: '%', get: () => Math.round(s.op * 100), set: (v) => { s.op = v / 100; } }),
            bind({ name: 'Blur', min: 0, max: 60, get: () => s.blur, set: (v) => { s.blur = v; } }),
            bind({ name: 'Distance', min: 0, max: 80, get: () => s.dist, set: (v) => { s.dist = v; } }),
            bind({ name: 'Angle', min: 0, max: 360, unit: '°', get: () => s.angle, set: (v) => { s.angle = v; } }));
        }
      }
      render();
    }, { nopad: true });
  };
  function kfAt(l, tl) {
    const out = [];
    for (const k in l.kf || {}) { const i = M.kfIndexAt(l.kf[k], tl, tol()); if (i >= 0) out.push(l.kf[k][i]); }
    for (const f of l.fx || []) for (const k in f.kf || {}) { const i = M.kfIndexAt(f.kf[k], tl, tol()); if (i >= 0) out.push(f.kf[k][i]); }
    return out;
  }
  function bezierEditor(cv, getB, setB) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth, Hh = cv.clientHeight, pad = 24;
    cv.width = W * dpr; cv.height = Hh * dpr;
    const x = cv.getContext('2d');
    const sx = (u) => pad + u * (W - 2 * pad), sy = (v) => Hh - pad - v * (Hh - 2 * pad) * 0.7 - (Hh - 2 * pad) * 0.15;
    const ux = (px) => (px - pad) / (W - 2 * pad), vy = (py) => (Hh - pad - (Hh - 2 * pad) * 0.15 - py) / ((Hh - 2 * pad) * 0.7);
    function draw() {
      const b = getB();
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, Hh);
      x.strokeStyle = '#1E2D47'; x.lineWidth = 1; x.strokeRect(sx(0), sy(1), sx(1) - sx(0), sy(0) - sy(1));
      x.strokeStyle = '#5B6B82'; x.beginPath(); x.moveTo(sx(0), sy(0)); x.lineTo(sx(b[0]), sy(b[1])); x.moveTo(sx(1), sy(1)); x.lineTo(sx(b[2]), sy(b[3])); x.stroke();
      x.strokeStyle = '#22D3EE'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(sx(0), sy(0)); x.bezierCurveTo(sx(b[0]), sy(b[1]), sx(b[2]), sy(b[3]), sx(1), sy(1)); x.stroke();
      [[b[0], b[1]], [b[2], b[3]]].forEach(([u, v]) => { x.fillStyle = '#FBBF24'; x.beginPath(); x.arc(sx(u), sy(v), 8, 0, 7); x.fill(); });
    }
    let d = -1;
    cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, b = getB(); const d0 = Math.hypot(px - sx(b[0]), py - sy(b[1])), d1 = Math.hypot(px - sx(b[2]), py - sy(b[3])); d = Math.min(d0, d1) < 30 ? (d0 < d1 ? 0 : 1) : -1; if (d >= 0) { cv.setPointerCapture(e.pointerId); E.begin(); } });
    cv.addEventListener('pointermove', (e) => { if (d < 0) return; const r = cv.getBoundingClientRect(); const b = getB().slice(); b[d * 2] = U.clamp(U.round(ux(e.clientX - r.left), 2), 0, 1); b[d * 2 + 1] = U.clamp(U.round(vy(e.clientY - r.top), 2), -0.5, 1.5); setB(b); E.changed(); draw(); });
    const up = () => { if (d >= 0) { d = -1; E.commit(); E.changed(); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    draw();
    return draw;
  }
  P.keyframes = () => {
    const l = L(); if (!l) return;
    open('Keyframes & easing', (body, api) => {
      const tr = timeRow(l);
      const content = h('div', { class: 'col', style: 'gap:12px;margin-top:8px' });
      body.append(tr, content);
      function render() {
        content.innerHTML = '';
        const times = M.allKfTimes(l);
        if (!times.length) { content.appendChild(UI.empty('diamond', 'No keyframes yet. Tap ◆ in Move/Opacity/Effects — the value is remembered at that time.')); return; }
        content.appendChild(h('div', { class: 'chips', style: 'padding:0;flex-wrap:wrap' }, times.map(t => h('button', { class: 'chip' + (Math.abs(E.tl(l) - t) <= tol() ? ' on' : ''), onclick: () => E.seek(l.start + t) }, ic('diamond', 'xs'), t.toFixed(2) + 's'))));
        const here = kfAt(l, E.tl(l));
        if (!here.length) { content.appendChild(h('div', { class: 't-cap muted', text: 'Jump to a keyframe (tap a chip above) to change its easing.' })); return; }
        const e0 = here[0].e || { type: 'linear' };
        content.appendChild(UI.field('Easing (from this keyframe to the next)', UI.chips(Cat.EASINGS.map(x => ({ value: x.id, label: x.name })), e0.type, (v) => {
          E.edit(() => here.forEach(k => { k.e = v === 'custom' ? { type: 'custom', b: (k.e && k.e.b) || [0.25, 0.1, 0.25, 1] } : { type: v }; }));
          render();
        }, { style: 'padding:2px 0;flex-wrap:wrap' })));
        if (e0.type === 'custom') {
          const cv = h('canvas', { class: 'curve', 'aria-label': 'Custom easing curve' });
          content.appendChild(cv);
          requestAnimationFrame(() => bezierEditor(cv, () => (here[0].e.b || [0.25, 0.1, 0.25, 1]), (b) => here.forEach(k => { k.e = { type: 'custom', b: b.slice() }; })));
        }
        content.appendChild(h('div', { class: 'row' },
          h('button', { class: 'btn secondary sm', onclick: () => { const tl = E.tl(l); E.edit(() => { for (const k in l.kf) { const i = M.kfIndexAt(l.kf[k], tl, tol()); if (i >= 0) { const v = M.prop(l, k, tl); l.kf[k].splice(i, 1); if (!l.kf[k].length) { l.tr[k] = v; delete l.kf[k]; } } } (l.fx || []).forEach(f => { for (const k in f.kf || {}) { const i = M.kfIndexAt(f.kf[k], tl, tol()); if (i >= 0) { const v = M.fxParam(f, k, tl); f.kf[k].splice(i, 1); if (!f.kf[k].length) { f.p[k] = v; delete f.kf[k]; } } } }); }); render(); E.renderToolbar(); } }, ic('trash', 'sm'), 'Remove this keyframe'),
          h('button', { class: 'btn ghost sm', onclick: async () => { if (!(await UI.confirm('Remove all keyframes?', 'The layer will stay at its current position.', 'Remove', true))) return; const tl = E.tl(l); E.edit(() => { for (const k in l.kf) { l.tr[k] = M.prop(l, k, tl); } l.kf = {}; (l.fx || []).forEach(f => { for (const k in f.kf || {}) f.p[k] = M.fxParam(f, k, tl); f.kf = {}; }); }); render(); E.renderToolbar(); } }, 'Remove all')));
      }
      render();
      let lastT = -1;
      api.sync = () => { tr.update(); const t = Math.round(E.tl(l) * 100); if (t !== lastT) { lastT = t; render(); } };
    });
  };
  P.shape = () => {
    const l = L(); if (!l || !l.shape) return;
    open('Shape', (body) => {
      const s = l.shape, S = M.shortSide(E.p);
      const kinds = [['rect', 'Rect'], ['rrect', 'Rounded'], ['ellipse', 'Circle'], ['triangle', 'Triangle'], ['star', 'Star'], ['line', 'Line'], ['arrow', 'Arrow']];
      const extra = h('div');
      const renderX = () => {
        extra.innerHTML = '';
        if (s.kind === 'rrect') extra.appendChild(bind({ name: 'Corners', min: 0, max: Math.round(Math.min(s.w, s.h) / 2), get: () => s.r || 0, set: (v) => { s.r = v; } }));
      };
      body.append(UI.chips(kinds.map(([v, n]) => ({ value: v, label: n })), s.kind, (v) => { E.edit(() => { s.kind = v; if (v === 'line' || v === 'arrow') s.h = Math.min(s.h, Math.round(S * 0.08)); }); renderX(); }, { style: 'padding:2px 0;flex-wrap:wrap' }),
        h('div', { style: 'height:8px' }),
        bind({ name: 'Width', min: 4, max: E.p.width * 2, get: () => s.w, set: (v) => { s.w = v; } }),
        bind({ name: 'Height', min: 2, max: E.p.height * 2, get: () => s.h, set: (v) => { s.h = v; } }), extra,
        UI.field('Fill', UI.colorRow(s.fill, (v) => E.edit(() => { s.fill = v; }))), h('div', { style: 'height:8px' }),
        bind({ name: 'Outline', min: 0, max: Math.round(S * 0.04), get: () => (s.stroke && s.stroke.w) || 0, set: (v) => { s.stroke = Object.assign({ color: '#FFFFFF' }, s.stroke, { w: v }); } }),
        UI.colorRow((s.stroke && s.stroke.color) || '#FFFFFF', (v) => E.edit(() => { s.stroke = Object.assign({ w: 0 }, s.stroke, { color: v }); })));
      renderX();
    });
  };
  P.solidColor = () => {
    const l = L(); if (!l || !l.solid) return;
    open('Colour', (body) => body.appendChild(UI.colorRow(l.solid.color, (v) => E.edit(() => { l.solid.color = v; }), Cat.BG_SWATCHES.concat(['#38BDF8', '#F472B6']))));
  };

  /* =================================================================
     PROJECT (canvas) / SAFE ZONE / MARKERS
     ================================================================= */
  P.canvas = () => {
    const p = E.p;
    open('Project', (body) => {
      const cur2 = M.ratioOf(p);
      const name = h('input', { class: 'input', maxlength: 60, 'aria-label': 'Project name' }); name.value = p.name;
      name.addEventListener('change', () => { const v = name.value.trim(); if (v) { E.edit(() => { p.name = v; }); E.updateTop(); } });
      body.append(UI.field('Name', name), h('div', { style: 'height:12px' }),
        UI.field('Size (' + p.width + '×' + p.height + ')', Shell.ratioChips(cur2, async (v) => {
          if (v === M.ratioOf(p)) return;
          const d = M.dims(v, M.shortSide(p));
          E.edit(() => {
            const kx = d.w / p.width, ky = d.h / p.height;
            M.all(p).forEach(l => {
              l.tr.x *= kx; l.tr.y *= ky;
              if (l.kf && l.kf.x) l.kf.x.forEach(k => { k.v *= kx; });
              if (l.kf && l.kf.y) l.kf.y.forEach(k => { k.v *= ky; });
            });
            p.width = d.w; p.height = d.h;
          }, { structure: true });
          E.layoutStage(); E.closePanel(); UI.toast('Size changed: ' + d.w + '×' + d.h, { type: 'ok' });
        })), h('div', { style: 'height:12px' }),
        UI.field('Background', UI.colorRow(p.bgColor, (v) => E.edit(() => { p.bgColor = v; }), Cat.BG_SWATCHES)), h('div', { style: 'height:12px' }),
        UI.field('Frame rate', UI.chips(Cat.FPS.map(f => ({ value: f, label: f + ' fps' })), p.fps, (v) => E.edit(() => { p.fps = v; }), { style: 'padding:2px 0' })),
        h('div', { style: 'height:16px' }),
        h('div', { class: 'card list' },
          h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: () => saveAsTemplate() }, h('div', { class: 'li-ic' }, ic('layout', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Save as template' }), h('div', { class: 'li-s', text: 'Make your own template and share it' }))),
          h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: () => { E.save.flush(); Shell.shareProject(p.id); } }, h('div', { class: 'li-ic' }, ic('share', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Share project (.crea)' }), h('div', { class: 'li-s', text: 'With media included — edit on another phone' }))),
          h('button', { class: 'li', style: 'width:100%;text-align:left', onclick: async () => { E.save.flush(); const c = await Projects.duplicate(p.id); if (c) UI.toast('Copy created: ' + c.name, { type: 'ok' }); } }, h('div', { class: 'li-ic' }, ic('dup', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Duplicate project' }))),
          h('button', { class: 'li', style: 'width:100%;text-align:left;color:var(--error)', onclick: async () => { if (await UI.confirm('Delete project?', '"' + p.name + '" will be deleted permanently.', 'Delete', true)) { const id = p.id; E.closePanel(true); E.save.cancel(); Session.p = null; E.p = null; await Projects.remove(id); Projects.dropJournal(); Nav.back(); } } }, h('div', { class: 'li-ic' }, ic('trash', 'sm')), h('div', { class: 'grow' }, h('div', { class: 'li-t', text: 'Delete project' })))));
    });
  };
  async function saveAsTemplate() {
    const p = E.p;
    let slots = p.main.some(l => l.type === 'video' || l.type === 'image');
    const name = h('input', { class: 'input', maxlength: 40, 'aria-label': 'Template name' }); name.value = p.name + ' template';
    const go = h('button', { class: 'btn primary block', onclick: async () => {
      const n = name.value.trim(); if (!n) { name.classList.add('err'); return; }
      go.disabled = true;
      try { E.save.flush(); await Templates.saveUser(n, p, { slots }); sh.close(); UI.toast('Template saved — find it in Templates → Mine', { type: 'ok', ms: 3000 }); }
      catch (e) { go.disabled = false; UI.toast(e.message, { type: 'err' }); }
    } }, ic('check'), 'Save template');
    const sh = UI.sheet({ title: 'Save as template', footer: go, body: h('div', { class: 'col', style: 'gap:14px' }, UI.field('Template name', name),
      row('Turn clips into empty slots', UI.switch(slots, (v) => { slots = v; }, 'Turn clips into slots')),
      h('div', { class: 't-cap muted', text: 'Slots on = others can add their own clips and use it (best for sharing, smaller size).' })) });
  }
  P.safeZone = () => {
    open('Safe zone', (body) => {
      body.append(UI.seg([{ value: 'none', label: 'Off' }, { value: 'reels', label: 'Reels' }, { value: 'shorts', label: 'Shorts' }], E.p.safeZone || 'none', (v) => { E.edit(() => { E.p.safeZone = v; }, { toolbar: true }); E.updateOverlays(); }),
        h('div', { class: 't-cap muted', style: 'margin-top:12px', text: 'The highlighted area is covered by app buttons/captions — keep important text out of it. It isn\'t shown in exports.' }));
    });
  };
  const MCOLORS = ['#FBBF24', '#2563EB', '#34D399', '#38BDF8', '#A855F7'];
  P.markers = () => {
    open('Markers', (body, api) => {
      const render = () => {
        body.innerHTML = '';
        body.appendChild(h('button', { class: 'btn primary block', onclick: () => {
          const t = M.frame(E.p, Player.time());
          E.edit(() => { E.p.markers.push({ id: U.uid('mk'), t, color: '#FBBF24', label: 'Marker ' + (E.p.markers.length + 1), note: '' }); E.p.markers.sort((a, b) => a.t - b.t); });
          render();
        } }, ic('flag', 'sm'), 'Add marker at playhead'));
        if (!E.p.markers.length) { body.appendChild(h('div', { class: 't-cap muted', style: 'margin-top:12px', text: 'Use markers to remember beats or important moments. Clips snap to them.' })); return; }
        const list = h('div', { class: 'card list', style: 'margin-top:12px' });
        E.p.markers.forEach(m => list.appendChild(h('div', { class: 'li' },
          h('button', { class: 'li-ic', style: { background: m.color }, 'aria-label': 'Go to ' + m.label, onclick: () => E.seek(m.t) }, ic('flag', 'sm')),
          h('button', { class: 'grow', style: 'text-align:left', onclick: () => E.seek(m.t) }, h('div', { class: 'li-t', text: m.label || 'Marker' }), h('div', { class: 'li-s', text: U.timecode(m.t, E.p.fps) + (m.note ? ' · ' + m.note : '') })),
          h('button', { class: 'ibtn sm', 'aria-label': 'Edit marker', onclick: () => P.markerEdit(m) }, ic('edit', 'sm')))));
        body.appendChild(list);
      };
      render();
    });
  };
  P.markerEdit = (m) => {
    const label = h('input', { class: 'input', maxlength: 40, 'aria-label': 'Marker name' }); label.value = m.label || '';
    const note = h('textarea', { class: 'input', rows: 2, maxlength: 200, 'aria-label': 'Note' }); note.value = m.note || '';
    let color = m.color || '#FBBF24';
    const save = h('button', { class: 'btn primary block', onclick: () => { E.edit(() => { m.label = label.value.trim().slice(0, 40) || 'Marker'; m.note = note.value.trim(); m.color = color; }); sh.close(); } }, 'Save');
    const sh = UI.sheet({ title: 'Marker · ' + U.timecode(m.t, E.p.fps), footer: save, body: h('div', { class: 'col', style: 'gap:12px' },
      UI.field('Name', label), UI.field('Note', note), UI.field('Colour', UI.colorRow(color, (v) => { color = v; }, MCOLORS)),
      h('div', { class: 'row' }, h('button', { class: 'btn secondary sm', onclick: () => { sh.close(); E.seek(m.t); } }, ic('target', 'sm'), 'Go here'),
        h('button', { class: 'btn ghost sm', style: 'color:var(--error)', onclick: () => { E.edit(() => { E.p.markers = E.p.markers.filter(x => x.id !== m.id); }); sh.close(); } }, ic('trash', 'sm'), 'Delete'))) });
  };

  /* =================================================================
     BEAT SYNC
     ================================================================= */
  P.beats = (layerId) => {
    const p = E.p;
    open('Beat Sync', (body) => {
      const audios = p.layers.filter(l => l.type === 'audio' && l.media);
      if (!audios.length) {
        body.appendChild(UI.empty('beat', 'Add music first for beat sync.', h('button', { class: 'btn primary', onclick: () => { E.closePanel(); E.addAudioFile(); } }, ic('music'), 'Add music')));
        return;
      }
      let a = audios.find(x => x.id === layerId) || (E.layer() && E.layer().type === 'audio' ? E.layer() : null) || audios.find(x => !/^sfx_/.test(x.media)) || audios[0];
      let sens = KV.get('beatSens', 'med');
      const content = h('div', { class: 'col', style: 'gap:12px' });
      body.appendChild(content);
      const render = () => {
        content.innerHTML = '';
        if (audios.length > 1) content.appendChild(UI.field('Which audio', UI.chips(audios.map(x => ({ value: x.id, label: x.name || 'Audio' })), a.id, (v) => { a = audios.find(x => x.id === v); render(); }, { style: 'padding:2px 0' })));
        content.appendChild(UI.field('Sensitivity', UI.seg([{ value: 'low', label: 'Fewer beats' }, { value: 'med', label: 'Normal' }, { value: 'high', label: 'More' }], sens, (v) => { sens = v; KV.set('beatSens', v); })));
        const n = (a.beats || []).length;
        if (n > 1) {
          const iv = []; for (let i = 1; i < a.beats.length; i++) iv.push(a.beats[i] - a.beats[i - 1]);
          iv.sort((x, y) => x - y);
          const bpm = Math.round(60 / iv[Math.floor(iv.length / 2)]);
          content.appendChild(h('div', { class: 'card', style: 'padding:12px 16px' }, h('div', { class: 't-head', text: n + ' beats found' }), h('div', { class: 'muted', style: 'font-size:13px', text: '~' + bpm + ' BPM · beat lines on timeline' })));
        }
        const detect = h('button', { class: 'btn primary block', onclick: async () => {
          detect.disabled = true; detect.textContent = 'Finding beats… 0%';
          try {
            const res = await Beats.detect(a.media, sens, (f) => { detect.textContent = 'Finding beats… ' + Math.round(f * 100) + '%'; });
            E.edit(() => { a.beats = res; });
            UI.toast(res.length ? res.length + ' beats found' : 'No beats found — increase sensitivity', { type: res.length ? 'ok' : 'warn' });
          } catch (e) { UI.toast('Beat detection failed: ' + e.message, { type: 'err' }); }
          render();
        } }, ic('beat', 'sm'), n ? 'Detect again' : 'Detect beats');
        content.appendChild(detect);
        if (n) {
          content.append(
            h('button', { class: 'btn secondary block', onclick: () => autoCut() }, ic('scissors', 'sm'), 'Cut main clips on beats'),
            h('button', { class: 'btn secondary block', onclick: () => beatFx() }, ic('zap', 'sm'), 'Add Zoom Punch on beats'),
            h('button', { class: 'btn ghost block', onclick: () => { E.edit(() => { a.beats = []; }); render(); } }, ic('trash', 'sm'), 'Remove beats'));
        }
      };
      function autoCut() {
        const beats = M.beats(p);
        if (beats.length < 2 || !p.main.length) { UI.toast('Main track needs clips and at least 2 beats', { type: 'warn' }); return; }
        let changed = 0;
        E.edit(() => {
          for (let i = 0; i < p.main.length; i++) {
            M.layoutMain(p);
            const c = p.main[i];
            const st = c.start;
            const meta = c.media ? Media.cached(c.media) : null;
            const maxDur = c.type === 'video' && meta ? (meta.dur - c.srcIn) / (c.speed || 1) : Infinity;
            const cands = beats.filter(b => b > st + 0.3 && b - st <= maxDur + 1e-3);
            if (!cands.length || c.curve) continue;
            const target = cands.reduce((best, b) => (Math.abs((b - st) - c.dur) < Math.abs((best - st) - c.dur) ? b : best), cands[0]);
            const nd = target - st + (c._ov || 0);
            if (Math.abs(nd - c.dur) < 1 / p.fps) continue;
            if (c.type === 'video') { c.srcDur = Math.min(meta ? meta.dur - c.srcIn : Infinity, nd * (c.speed || 1)); M.syncDur(c); }
            else c.dur = nd;
            changed++;
          }
        }, { structure: true });
        UI.toast(changed ? changed + ' clips aligned to beats' : 'Clips are already aligned to beats', { type: 'ok' });
      }
      function beatFx() {
        let n = 0;
        E.edit(() => p.main.forEach(c => {
          if (!M.isVisual(c)) return;
          const has = (c.fx || []).find(f => f.id === 'fx_zoom_punch');
          if (has) has.p.trigger = 'beats';
          else if ((c.fx || []).length < CONFIG.LIMITS.maxEffectsPerLayer) { const f = M.newFx('fx_zoom_punch'); f.p.trigger = 'beats'; f.p.amount = 112; f.p.duration = 0.2; c.fx.push(f); }
          n++;
        }));
        UI.toast(n + ' clips got the beat effect', { type: 'ok' });
      }
      render();
    });
  };

  /* =================================================================
     VOICEOVER
     ================================================================= */
  P.voiceover = () => {
    if (!navigator.mediaDevices || !window.MediaRecorder) { UI.alert('Recording isn\'t supported', 'Mic recording doesn\'t work in this phone/browser.', 'mic', 'warn'); return; }
    let rec = null, stream = null, chunks = [], t0 = 0, startAt = 0, timer = 0, cancelled = false, listen = false;
    open('Voiceover', (body, api) => {
      const big = h('button', { class: 'bigbtn', 'aria-label': 'Start recording' }, ic('mic'));
      const status = h('div', { class: 'count', style: 'font-size:40px', text: '00:00' });
      const hint = h('div', { class: 'muted', style: 'text-align:center', text: 'Recording starts at the playhead. Video plays along.' });
      body.append(h('div', { class: 'col', style: 'align-items:center;gap:16px;padding:8px 0' }, status, big, hint,
        row('Play project audio too (use headphones)', UI.switch(listen, (v) => { listen = v; }, 'Project audio'))));
      big.onclick = async () => {
        if (rec) { stop(); return; }
        if (!KV.get('micExplained')) {
          const ok = await UI.dialog({ title: 'Microphone permission needed', text: 'The phone will ask for microphone permission to record the voiceover. Audio is saved only on your phone.', icon: 'mic', actions: [{ label: 'Not now', kind: 'secondary', value: false }, { label: 'OK', kind: 'primary', value: true }], cancelValue: false });
          if (!ok) return;
          KV.set('micExplained', true);
        }
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
        catch (e) { UI.alert('Microphone unavailable', e && e.name === 'NotAllowedError' ? 'Microphone permission denied. Allow mic access for this app in phone settings.' : 'Microphone didn\'t start: ' + (e.message || e), 'mic', 'err'); return; }
        for (let n = 3; n >= 1; n--) { status.textContent = String(n); U.haptic(10); await U.sleep(700); if (!E.panel) { stream.getTracks().forEach(t => t.stop()); return; } }
        const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
        rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
        chunks = [];
        rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = finish;
        startAt = Player.time(); t0 = performance.now();
        rec.start(250);
        Player.setVolume(listen ? 1 : 0); Player.ensureAudio(); Player.play();
        big.classList.add('rec'); big.replaceChildren(ic('square')); big.setAttribute('aria-label', 'Stop recording');
        hint.textContent = 'Recording… tap to stop';
        timer = setInterval(() => { const s = (performance.now() - t0) / 1000; status.textContent = U.dur(s); if (s > CONFIG.LIMITS.maxDuration) stop(); }, 250);
        U.keepAwake(true);
      };
      function stop() { if (!rec) return; clearInterval(timer); try { rec.stop(); } catch (e) { } Player.pause(); Player.setVolume(1); U.keepAwake(false); }
      async function finish() {
        stream && stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: (rec && rec.mimeType) || 'audio/webm' });
        rec = null;
        big.classList.remove('rec'); big.replaceChildren(ic('mic')); status.textContent = '00:00'; hint.textContent = 'Recording starts from the playhead.';
        if (cancelled || blob.size < 2000) { if (!cancelled) UI.toast('Recording was too short', { type: 'warn' }); return; }
        try {
          const ext = /mp4/.test(blob.type) ? 'm4a' : 'webm';
          const n = E.p.layers.filter(l => l.type === 'audio' && /^Voiceover/.test(l.name)).length + 1;
          const meta = await Media.importFile(new File([blob], 'Voiceover ' + n + '.' + ext, { type: blob.type }), { kind: 'audio' });
          const l = M.newLayer(E.p, 'audio', { media: meta.hash, srcDur: meta.dur, start: startAt, name: 'Voiceover ' + n });
          E.closePanel();
          E.addLayer(l);
          UI.toast('Voiceover added', { type: 'ok' });
        } catch (e) { UI.alert('Voiceover wasn\'t saved', e.message, 'alert', 'err'); }
      }
      api.onClose = () => { if (rec) { cancelled = true; stop(); } else if (stream) stream.getTracks().forEach(t => t.stop()); Player.setVolume(1); };
    });
  };

  P.ttsVoiceover = () => {
    open('AI Voiceover (TTS)', (body, api) => {
      let lang = KV.get('ttsLang', 'en-IN') || 'en-IN';
      let rate = 1.0, pitch = 1.0;
      const ta = h('textarea', { class: 'input', rows: 5, maxlength: 2500, placeholder: 'Type your manhwa recap script / narration here…', 'aria-label': 'Voiceover script' });
      ta.value = KV.get('ttsText', '') || '';
      const count = h('div', { class: 't-cap muted', style: 'text-align:right', text: (ta.value.length) + ' / 2500' });
      ta.addEventListener('input', () => { count.textContent = ta.value.length + ' / 2500'; KV.set('ttsText', ta.value.slice(0, 2500)); });
      const langSeg = UI.seg([{ value: 'en-IN', label: 'English' }, { value: 'hi-IN', label: 'Hindi' }], lang, (v) => { lang = v; KV.set('ttsLang', v); });
      const rateS = UI.slider({ name: 'Speed', min: 0.6, max: 1.6, step: 0.1, value: rate, fmt: (v) => (+v).toFixed(1) + '×', onInput: (v) => { rate = +v; } });
      const pitchS = UI.slider({ name: 'Pitch', min: 0.6, max: 1.5, step: 0.1, value: pitch, fmt: (v) => (+v).toFixed(1), onInput: (v) => { pitch = +v; } });
      const hint = h('div', { class: 't-cap muted', style: 'line-height:17px', text: 'Uses your phone\'s offline Android Text-to-Speech voices (no internet, no API key). Audio is added at the playhead as a separate Voiceover layer. If Hindi voice is missing, install a Hindi voice in Android Settings → Text-to-speech.' });
      const note = h('div', { class: 'card', style: 'padding:10px 12px;font-size:12px;line-height:17px;color:var(--muted)', text: 'Tip: Write short sentences/pauses for recap narration. Generate one paragraph at a time to keep timing natural and easy to edit.' });
      const go = h('button', { class: 'btn primary block', onclick: async () => {
        const text = ta.value.trim();
        if (text.length < 2) { UI.toast('Type some script first.', { type: 'warn' }); return; }
        if (text.length > 2500) { UI.toast('Script is too long — keep under 2500 characters.', { type: 'warn' }); return; }
        KV.set('ttsText', ta.value); KV.set('ttsLang', lang);
        const bz = Shell.busy('Generating voiceover…', { progress: true, text: 'Android TTS is speaking your script…' });
        try {
          const b64 = await U.ttsSpeak(text, { lang, rate, pitch });
          bz.set(0.85, 'Saving voiceover audio…');
          const bytes = U.b64ToBytes(b64);
          const blob = new Blob([bytes], { type: 'audio/wav' });
          const n = E.p.layers.filter(l => l.type === 'audio' && /^Voiceover/.test(l.name)).length + 1;
          const meta = await Media.importFile(new File([blob], 'Voiceover TTS ' + n + '.wav', { type: 'audio/wav' }), { kind: 'audio' });
          const startAt = Player.time();
          const l = M.newLayer(E.p, 'audio', { media: meta.hash, srcDur: meta.dur, start: startAt, name: 'Voiceover ' + n + ' (TTS)' });
          bz.close();
          E.closePanel();
          E.addLayer(l);
          UI.toast('AI Voiceover added — ' + U.dur(meta.dur), { type: 'ok', ms: 2600 });
        } catch (e) { bz.close(); UI.alert('Voiceover failed', (e && e.message) || 'Could not generate voiceover.', 'alert', 'err'); }
      } }, ic('sparkles', 'sm'), 'Generate voiceover');
      body.append(h('div', { class: 'col', style: 'gap:12px' }, UI.field('Script', h('div', { class: 'col', style: 'gap:4px' }, ta, count)), UI.field('Language', langSeg), rateS, pitchS, hint, note, go));
    });
  };
})();

/* ---- 83_export_ui.js ---- */
/* =====================================================================
   EXPORT UI — options sheet, progress screen, result (save / share).
   ===================================================================== */
Ed.X = (() => {
  const { h } = U;
  const QN = ['Small', 'Standard', 'High'];
  async function open() {
    const E = Ed, p = E.p;
    if (!p) return;
    if (M.duration(p) <= 0 || !M.all(p).some(l => M.isVisual(l))) { UI.toast('This project is empty — add a video, photo or text first.', { type: 'warn' }); return; }
    Player.pause();
    E.save.flush();
    if (!Codec.has.venc || !Codec.has.frame) { UI.alert('Export isn\'t supported', 'No video encoder found in this phone\'s browser/WebView. Update Chrome (or Android System WebView).', 'alert', 'err'); return; }
    const last = KV.get('exportOpts', {});
    const S = M.shortSide(p);
    let res = Cat.RESOLUTIONS.includes(last.res) ? last.res : Math.min(1080, Cat.RESOLUTIONS.filter(r => r <= S).pop() || 720);
    let fps = Cat.FPS.includes(last.fps) ? Math.min(last.fps, Math.max(p.fps, 30)) : p.fps;
    let q = last.q === undefined ? 1 : last.q;
    let fast = last.fast !== false;
    let ok = null;
    const resWrap = h('div'), fpsWrap = h('div'), presetWrap = h('div');
    const EXPORT_PRESETS = [
      { id: 'reels', label: 'Reels 1080p', res: 1080, fps: 30, q: 1 },
      { id: 'shorts', label: 'Shorts 1080p', res: 1080, fps: 30, q: 2 },
      { id: 'yt4k', label: 'YouTube 4K', res: 2160, fps: 30, q: 2 },
    ];
    const est = h('div', { class: 'card', style: 'padding:12px 16px;font-size:13px' });
    const warn = h('div', { class: 'col', style: 'gap:0;margin:0 -16px' });
    const renderOpts = () => {
      // Export presets (Reels / Shorts / YouTube 4K) mirror the manual controls below.
      const curPre = EXPORT_PRESETS.find(x => x.res === res && x.fps === fps && x.q === q);
      presetWrap.innerHTML = '';
      presetWrap.appendChild(UI.chips(EXPORT_PRESETS.map(x => ({ value: x.id, label: x.label })), curPre ? curPre.id : null, (v) => {
        const pr = EXPORT_PRESETS.find(x => x.id === v); if (!pr) return;
        res = pr.res; fps = pr.fps; q = pr.q; renderOpts();
      }, { cls: 'export-presets', style: 'padding:2px 0;flex-wrap:wrap' }));
      resWrap.innerHTML = ''; fpsWrap.innerHTML = '';
      resWrap.appendChild(UI.chips(Cat.RESOLUTIONS.map(r => ({ value: r, label: (r === 2160 ? '4K' : r === 1440 ? '2K' : r + 'p') + (ok && !ok[r + '@' + fps] ? ' ✕' : '') })), res, (v) => { res = v; renderOpts(); }, { style: 'padding:2px 0' }));
      fpsWrap.appendChild(UI.chips(Cat.FPS.map(f => ({ value: f, label: f + ' fps' })), fps, (v) => { fps = v; renderOpts(); }, { style: 'padding:2px 0' }));
      const d = Exporter.outDims(p, res);
      const supported = !ok || ok[res + '@' + fps];
      const pt = Exporter.canPassthrough ? Exporter.canPassthrough(p, res, fps) : null;
      est.innerHTML = '';
      U.append(est, [h('div', { class: 'row' }, h('span', { class: 'grow', text: 'Output' }), h('b', { text: `${d.w}×${d.h} · ${fps}fps · MP4` })),
        h('div', { class: 'row' }, h('span', { class: 'grow', text: 'Length' }), h('span', { text: U.dur(M.duration(p)) })),
        h('div', { class: 'row' }, h('span', { class: 'grow', text: 'Estimated size' }), h('span', { text: '~' + U.bytes(Exporter.estimateBytes(p, res, fps, q)) })),
        h('div', { class: 'row', style: 'align-items:center;margin-top:6px' }, h('span', { class: 'grow', text: 'Fast export (hardware encoder + smart passthrough)' }), UI.switch(fast, (v) => { fast = v; renderOpts(); }, 'Fast export')),
        pt && fast ? UI.banner('ok', 'zap', 'Smart passthrough ready — this untouched clip will be copied without re-encoding (seconds, original quality).') : null,
        res > S ? h('div', { class: 't-cap muted', text: 'Project ' + S + 'p — exporting above this won\'t add sharpness.' }) : null,
        !supported ? h('div', { class: 'err-text', text: 'This phone\'s encoder doesn\'t support this resolution/fps. Choose a lower one.' }) : null]);
      go.disabled = !supported;
    };
    const go = h('button', { class: 'btn primary block', onclick: () => {
      KV.set('exportOpts', { res, fps, q, fast });
      sh.close();
      const EQ = window.V3 && window.V3.ExportQueue;
      if (!EQ) { UI.alert('Export unavailable', 'Export queue did not load. Restart the app and try again.', 'alert', 'err'); return; }
      const job = EQ.add(p, { res, fps, quality: q, fast });
      setTimeout(() => Nav.go('exporting', { jobId: job.id }), 60);
    } }, ic('export'), 'Export video');
    const frameBtn = h('button', { class: 'btn secondary block', onclick: async () => {
      frameBtn.disabled = true;
      try { const b = await Exporter.framePng(p, Player.time()); AIScreens.saved(await U.download(b, Crea.safeName(p.name) + '_frame.png'), U.isApp() ? 'Frame saved to gallery (Pictures/MemiCut)' : 'Frame PNG saved'); }
      catch (e) { UI.toast('Couldn\'t save frame: ' + e.message, { type: 'err' }); }
      frameBtn.disabled = false;
    } }, ic('image', 'sm'), 'Save just this frame (PNG)');
    const slots = M.all(p).filter(l => l.type === 'placeholder').length;
    const missing = M.all(p).filter(l => l.media && !Media.cached(l.media)).length;
    if (slots) warn.appendChild(UI.banner('warn', 'slot', slots + ' slots are empty — a dashed box will appear in the export. Select the slot and tap "Fill slot".'));
    if (missing) warn.appendChild(UI.banner('err', 'alert', missing + ' clips have missing media — they\'ll show "Media missing". Tap Replace.'));
    const body = h('div', { class: 'col', style: 'gap:14px' }, warn,
      UI.field('Presets', presetWrap),
      UI.field('Resolution', resWrap), UI.field('Frame rate', fpsWrap),
      UI.field('Quality', UI.seg(QN.map((n, i) => ({ value: i, label: n })), q, (v) => { q = v; renderOpts(); })),
      est, frameBtn);
    const sh = UI.sheet({ title: 'Export', body, footer: go });
    renderOpts();
    Codec.encodableResolutions(p).then(r => { ok = r; if (sh.isOpen()) renderOpts(); }).catch(() => { });
  }

  Nav.register('exporting', (params) => {
    const EQ = window.V3 && window.V3.ExportQueue;
    const jobId = params.jobId;
    let mode = '', objUrl = '', disposed = false, poll = 0;
    let ring = null, runStage = null, runEta = null;
    const body = h('div', { class: 'scroll' });
    const el = h('div', null, UI.topbar('Export', { onBack: () => Nav.back() }), body);
    const offs = [];
    function job() { try { return (EQ && EQ.list().find(x => x.id === jobId)) || null; } catch (e) { return null; } }
    function leave() {
      const j = job();
      if (j && (j.status === 'running' || j.status === 'queued')) UI.toast('Export continues in background — keep MemiCut in recent apps', { ms: 2800 });
      Nav.back();
    }
    function buildRun() {
      body.innerHTML = '';
      ring = UI.ring(0);
      runStage = h('div', { class: 'muted', text: 'Starting export…' });
      runEta = h('div', { class: 'mono t-cap muted' });
      U.append(body, [h('div', { class: 'prog-wrap' }, ring, runStage, runEta,
        UI.banner('ok', 'export', 'Background export is ON — you can minimize the app, lock the screen or use other apps. Keep MemiCut in recent apps; swiping it away from recents stops the export.'),
        h('div', { class: 't-cap muted', style: 'text-align:center;line-height:17px', text: 'You can also go back — the export keeps running in Export Queue and shows progress in the notification.' }),
        h('button', { class: 'btn secondary', onclick: () => cancelJob() }, 'Cancel export'))]);
    }
    function updateRun(j) {
      if (!ring) return;
      ring.set(j.progress || 0);
      const st = j.status === 'queued' ? 'Waiting in queue…' : (j.progress > 0.96 ? 'Finishing audio & MP4…' : 'Rendering & encoding video…');
      if (runStage) runStage.textContent = st;
      if (runEta) runEta.textContent = j.eta ? 'Time left ~' + U.dur(j.eta) : (j.status === 'running' ? 'Background export active' : '');
    }
    async function cancelJob() {
      if (!EQ || !jobId) return;
      if (!(await UI.confirm('Cancel export?', 'Work done so far won\'t be saved.', 'Cancel export', true))) return;
      EQ.cancel(jobId); draw();
    }
    function buildEnd(j) {
      body.innerHTML = '';
      const cancelled = j.status === 'cancelled';
      U.append(body, [h('div', { class: 'prog-wrap' },
        h('div', { class: 'em-ic', style: 'width:64px;height:64px;border-radius:18px;background:var(--surface-2);display:flex;align-items:center;justify-content:center;margin:0 auto 6px;color:' + (cancelled ? 'var(--muted)' : 'var(--error)') }, ic(cancelled ? 'x' : 'alert')),
        h('div', { class: 'h3', text: cancelled ? 'Export cancelled' : 'Export failed' }),
        h('div', { class: 'muted', style: 'text-align:center', text: cancelled ? 'Nothing was saved. You can retry anytime.' : (j.error || 'Something went wrong.') }),
        j.status === 'failed' || j.status === 'cancelled' ? h('button', { class: 'btn primary', onclick: () => { if (EQ) { EQ.retry(jobId); mode = ''; setTimeout(draw, 30); } } }, ic('refresh', 'sm'), 'Retry export') : null,
        h('button', { class: 'btn secondary', onclick: () => Nav.back() }, 'Back'))]);
    }
    async function renderDone(j) {
      body.innerHTML = '';
      body.appendChild(h('div', { class: 'prog-wrap' }, h('div', { class: 'muted', text: 'Loading exported video…' })));
      let rec = null;
      try { rec = await EQ.result(jobId); } catch (e) { }
      if (disposed) return;
      if (!rec || !rec.blob) {
        body.innerHTML = '';
        U.append(body, [h('div', { class: 'prog-wrap' },
          h('div', { class: 'h3', text: 'Export result missing' }),
          h('div', { class: 'muted', style: 'text-align:center', text: 'The export finished but the saved file could not be read. Please retry.' }),
          h('button', { class: 'btn primary', onclick: () => { EQ.retry(jobId); mode = ''; setTimeout(draw, 30); } }, ic('refresh', 'sm'), 'Retry export'),
          h('button', { class: 'btn secondary', onclick: () => Nav.back() }, 'Back'))]);
        return;
      }
      try { if (objUrl) URL.revokeObjectURL(objUrl); objUrl = URL.createObjectURL(rec.blob); } catch (e) { objUrl = ''; }
      const name = rec.name || (Crea.safeName(j.name || 'MemiCut') + '.mp4');
      const video = objUrl ? h('video', { src: objUrl, controls: true, playsinline: true, style: 'width:100%;max-height:46vh;background:#000;border-radius:12px;display:block' }) : null;
      const sizeTxt = U.bytes(rec.blob.size || j.size || 0);
      body.innerHTML = '';
      U.append(body, [h('div', { class: 'col pad', style: 'gap:12px;padding-top:8px;padding-bottom:16px' },
        h('div', { class: 'row' }, h('span', { class: 'badge ok' }, ic('ok', 'xs'), 'Ready'), h('span', { class: 'muted', style: 'font-size:13px', text: sizeTxt + ' · MP4' })),
        j.passthrough ? h('div', { class: 'badge accent', style: 'align-self:flex-start' }, 'Fast passthrough — original quality, no re-encoding') : null,
        video,
        h('button', { class: 'btn primary block', onclick: async () => { AIScreens.saved(await U.download(rec.blob, name), U.isApp() ? 'Video saved to gallery (Movies/MemiCut)' : 'Saving video: ' + name); } }, ic('download'), 'Save to phone'),
        h('button', { class: 'btn secondary block', onclick: () => Shell.shareBlob(rec.blob, name, j.name || 'Video') }, ic('share'), 'Share (WhatsApp, Instagram…)'),
        h('button', { class: 'btn ghost block', onclick: () => Nav.back() }, ic('edit'), 'Back to editing'),
        h('div', { class: 't-cap muted', style: 'text-align:center', text: U.isApp() ? 'Tip: After saving, the video is in Gallery → Movies/MemiCut.' : 'Tip: The file is in your Downloads folder.' }))]);
      try { if (window.NextFeatures && NextFeatures.exportDone) NextFeatures.exportDone({ blob: rec.blob, name }, Session.p); } catch (e) { }
    }
    function draw() {
      if (disposed) return;
      if (!EQ || !jobId) { mode = 'missing'; body.innerHTML = ''; U.append(body, [h('div', { class: 'prog-wrap' }, h('div', { class: 'h3', text: 'Export not found' }), h('div', { class: 'muted', style: 'text-align:center', text: 'This export job is no longer available.' }), h('button', { class: 'btn secondary', onclick: () => Nav.back() }, 'Back'))]); return; }
      const j = job();
      if (!j) {
        if (mode !== 'missing') { mode = 'missing'; body.innerHTML = ''; U.append(body, [h('div', { class: 'prog-wrap' }, h('div', { class: 'h3', text: 'Export finished or removed' }), h('div', { class: 'muted', style: 'text-align:center', text: 'Open Export Queue to see your finished exports.' }), h('button', { class: 'btn primary', onclick: () => Nav.go('exportqueue') }, ic('list', 'sm'), 'Open Export Queue'), h('button', { class: 'btn secondary', onclick: () => Nav.back() }, 'Back'))]); }
        return;
      }
      if (j.status === 'queued' || j.status === 'running') {
        if (mode !== 'run') { mode = 'run'; buildRun(); }
        updateRun(j);
      } else if (j.status === 'done') {
        if (mode !== 'done') { mode = 'done'; renderDone(j); }
      } else {
        const key = j.status + '|' + (j.error || '');
        if (mode !== key) { mode = key; buildEnd(j); }
      }
    }
    const onVis = () => { if (!document.hidden) draw(); };
    return {
      el,
      mount() {
        draw();
        if (EQ) {
          offs.push(EQ.on('progress', draw));
          offs.push(EQ.on('change', draw));
        }
        document.addEventListener('visibilitychange', onVis);
        offs.push(() => document.removeEventListener('visibilitychange', onVis));
        poll = setInterval(draw, 700);
      },
      unmount() {
        disposed = true;
        clearInterval(poll);
        offs.forEach(f => { try { f(); } catch (e) { } }); offs.length = 0;
        if (objUrl) { try { URL.revokeObjectURL(objUrl); } catch (e) { } objUrl = ''; }
        // Do NOT cancel or stop the foreground service here: export continues in the background queue.
      },
      onBack() {
        const j = job();
        if (j && (j.status === 'running' || j.status === 'queued')) UI.toast('Export continues in background — keep MemiCut in recent apps', { ms: 2800 });
        // allow navigation; queue service keeps running
      },
    };
  });

  return { open };
})();

/* ---- 99_boot.js ---- */
/* =====================================================================
   BOOT
   ===================================================================== */
(async function boot() {
  // Keep the reported app version in sync with the Android wrapper (prevents stale version after APK updates).
  try {
    const A = window.MemiCutAndroid;
    if (A && typeof A.getVersionName === 'function') { const vn = String(A.getVersionName() || '').trim().replace(/^v/i, ''); if (vn) CONFIG.VERSION_NAME = vn; }
    if (A && typeof A.getVersionCode === 'function') { const vc = parseInt(A.getVersionCode(), 10); if (vc > 0) CONFIG.VERSION_CODE = vc; }
  } catch (e) { }
  const splash = document.getElementById('splash');
  const hideSplash = () => { if (!splash) return; splash.classList.add('out'); setTimeout(() => splash.remove(), 300); };
  window.MC = window.MC || {};
  window.MC.onAppPause = () => { try { if (window.Ed && Ed.flushSafety) Ed.flushSafety({ backup: true }); } catch (e) { } };
  try {
    if (KV.get('reduceMotion')) document.body.classList.add('reduce-motion');
    // haptics follow the setting
    const rawHaptic = U.haptic;
    U.haptic = (ms) => { if (Settings.get('haptics') !== false) rawHaptic(ms); };
    window.__fontsReady = Fonts.loadBundled().catch((e) => console.warn('fonts', e));
    await DB.open();
    // Version-upgrade safety: repair project indexes and keep a safety backup of every project. Never deletes anything.
    try {
      const prevVer = KV.get('lastVersion', null);
      if (prevVer !== CONFIG.VERSION_NAME) {
        const sc = await Projects.safetyCheck(prevVer).catch(() => null);
        KV.set('lastVersion', CONFIG.VERSION_NAME);
        if (prevVer && sc && sc.projects) console.log('update safety check', prevVer, '→', CONFIG.VERSION_NAME, sc);
      }
    } catch (e) { console.warn('upgrade safety', e); }
    await Luts.loadAll();
    await Community.init();
    if (window.V3 && V3.boot) { try { V3.boot(); } catch (e) { console.warn('v3 boot', e); } }
    DB.on('quota', () => UI.toast('Storage is full! Delete old projects or unused media (Settings → Storage).', { type: 'err', ms: 6000 }));
    Nav.init(document.getElementById('app'));
    I18N.init(Settings.get('language') || 'english');
    const first = !Settings.get('onboardingDone');
    Nav.go(first ? 'onboarding' : 'home');
    setTimeout(() => I18N.applyAll(), 30);
    await Promise.race([window.__fontsReady, U.sleep(1200)]);
    hideSplash();

    // crash recovery: unsaved changes from last session
    if (!first) {
      const j = await Projects.pendingRecovery().catch(() => null);
      if (j) {
        const v = await UI.dialog({ title: 'Unsaved changes found', text: '"' + (j.p.name || 'Project') + '" had unsaved changes from last time (the app closed unexpectedly). Restore them?', icon: 'refresh',
          actions: [{ label: 'No', kind: 'secondary', value: false }, { label: 'Recover', kind: 'primary', value: true }], cancelValue: false });
        if (v) { try { const p = await Projects.recover(j); UI.toast('Changes restored', { type: 'ok' }); Nav.go('editor', { id: p.id }); } catch (e) { UI.toast('Recovery failed', { type: 'err' }); } }
        else Projects.dropJournal();
      }
    }
    DB.persist().catch(() => { });
    U.hostDownloads();
    // hosted install (https): web app manifest + offline cache
    let framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
    if (/^https?:$/.test(location.protocol) && !framed && !U.isApp()) {
      try {
        const lnk = document.createElement('link'); lnk.rel = 'manifest'; lnk.href = 'manifest.webmanifest'; document.head.appendChild(lnk);
        if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
      } catch (e) { }
    }
    if (CONFIG.UPDATE_URL && Date.now() - (Settings.get('lastUpdateCheck') || 0) > 864e5) setTimeout(() => window.CreaUpdate && window.CreaUpdate.check(false), 4000);
    if (window.NextFeatures) setTimeout(() => NextFeatures.boot(), 2500);
  } catch (e) {
    console.error(e);
    hideSplash();
    const app = document.getElementById('app');
    if (app && !app.children.length) app.innerHTML = '<div style="padding:32px;text-align:center"><h2>MemiCut didn\'t start</h2><p style="color:#B7C4D9">Close and reopen the app. If it still doesn\'t work, update Chrome / Android System WebView.</p></div>';
  }
  window.addEventListener('offline', () => UI.toast('You\'re offline — editing will keep working', { type: 'warn' }));
  window.addEventListener('online', () => UI.toast('Online ✓', { ms: 1200 }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (Player.isPlaying()) Player.pause();
      try { if (window.MC && window.MC.onAppPause) window.MC.onAppPause(); } catch (e) { }
    }
  });
  window.addEventListener('pagehide', () => {
    try { if (window.MC && window.MC.onAppPause) window.MC.onAppPause(); } catch (e) { }
  });
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('canvas,.clip,.tl,.ed-stage')) e.preventDefault(); });
})();

