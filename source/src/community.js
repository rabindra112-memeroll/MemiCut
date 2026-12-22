/* ---- 55_community.js ---- */
/* =====================================================================
   COMMUNITY — official library, user submissions and admin moderation.
   Backend: Supabase (Postgres + Storage). The app ships only the public
   Project URL + publishable/anon key. Admin operations use an email +
   password session created on this device and verified via profiles.role.
   ===================================================================== */
const COMMUNITY = {
  URL: 'https://drxolmtvtweewuujprpd.supabase.co',
  KEY: 'sb_publishable_PW1JeQFo2a6bYQJRdHKvbQ_u74cM-lN',
  MAX_USER_AUDIO_BYTES: 1024 * 1024,
  MAX_USER_AUDIO_SEC: 30,
  MAX_ADMIN_AUDIO_BYTES: 8 * 1024 * 1024,
  MAX_LUT_BYTES: 2 * 1024 * 1024,
};

const Community = (() => {
  const { h } = U;
  const URL = COMMUNITY.URL, KEY = COMMUNITY.KEY;
  const ev = U.emitter();
  const KIND = {
    audio_sfx: { name: 'SFX', long: 'Sound effect', icon: 'sfx' },
    audio_bgm: { name: 'Music', long: 'Music / BGM', icon: 'music' },
    effect_preset: { name: 'Effect', long: 'Effect preset', icon: 'effects' },
    filter_preset: { name: 'Filter', long: 'Colour filter', icon: 'palette' },
    filter_lut: { name: 'LUT', long: 'LUT filter', icon: 'palette' },
    template: { name: 'Template', long: 'Template', icon: 'layout' },
  };
  let catalog = [];
  let mySubs = [];
  let pending = [];
  let admin = null, adminReady = false;
  let syncing = false, syncP = null, syncError = '';
  let lastSync = KV.get('commLastSync', 0) || 0;
  let filterRegistry = {};
  let previewAudio = null, previewBtn = null;

  /* ---------------- low-level HTTP ---------------- */
  async function rest(path, o = {}) {
    const headers = { apikey: KEY, Authorization: 'Bearer ' + (o.token || KEY) };
    if (o.body !== undefined) headers['Content-Type'] = 'application/json';
    if (o.prefer) headers['Prefer'] = o.prefer;
    let res;
    try { res = await fetch(URL + path, { method: o.method || 'GET', headers, body: o.body !== undefined ? JSON.stringify(o.body) : undefined, cache: 'no-store' }); }
    catch (e) { const er = new Error('No connection to the community server.'); er.network = true; throw er; }
    const txt = await res.text();
    let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
    if (!res.ok) {
      const msg = (data && (data.message || data.error_description || data.msg || data.error || data.hint)) || ('Server error (' + res.status + ')');
      const er = new Error(String(msg)); er.status = res.status; er.data = data; throw er;
    }
    return data;
  }
  async function refreshIfNeeded(sess, force) {
    if (!sess) return null;
    if (!force && sess.expires_at && Date.now() / 1000 < sess.expires_at - 90) return sess;
    if (!sess.refresh_token) return force ? null : sess;
    try {
      const res = await fetch(URL + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: sess.refresh_token }),
      });
      if (!res.ok) return null;
      const j = await res.json();
      return Object.assign({}, sess, { access_token: j.access_token, refresh_token: j.refresh_token || sess.refresh_token, expires_at: j.expires_at, user_id: (j.user && j.user.id) || sess.user_id });
    } catch (e) { return force ? null : sess; }
  }
  async function signupAnon() {
    const res = await fetch(URL + '/auth/v1/signup', {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: { display_name: KV.get('communityName', 'Creator') }, gotrue_meta_security: {} }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((j && (j.msg || j.message || j.error_description)) || 'Could not start a guest session.');
    if (!j.access_token || !j.user) throw new Error('Anonymous sign-in is not enabled on the server.');
    const sess = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at, user_id: j.user.id, created_at: Date.now() };
    KV.set('commUserSession', sess);
    return sess;
  }
  async function ensureUser(force) {
    let sess = KV.get('commUserSession', null);
    if (sess) {
      const r = await refreshIfNeeded(sess, !!force);
      if (r) { KV.set('commUserSession', r); return r; }
    }
    if (!U.online()) { const e = new Error('Internet is needed for submissions and community sync.'); e.network = true; throw e; }
    return signupAnon();
  }
  async function ensureAdmin(force) {
    if (admin) {
      const r = await refreshIfNeeded(admin, !!force);
      if (r) { admin = r; KV.set('commAdminSession', r); return admin; }
      admin = null; KV.del('commAdminSession'); return null;
    }
    let sess = KV.get('commAdminSession', null);
    if (!sess) return null;
    const r = await refreshIfNeeded(sess, !!force);
    if (r) { admin = r; KV.set('commAdminSession', r); return admin; }
    KV.del('commAdminSession'); return null;
  }
  async function accessSession(kind, force) { return kind === 'admin' ? ensureAdmin(force) : ensureUser(force); }
  async function authed(kind, path, o = {}) {
    let sess = await accessSession(kind, false);
    if (!sess) { const e = new Error(kind === 'admin' ? 'Admin sign-in required.' : 'Guest session unavailable.'); e.status = 401; throw e; }
    try { return await rest(path, Object.assign({}, o, { token: sess.access_token })); }
    catch (e) {
      if (e && e.status === 401) {
        sess = await accessSession(kind, true);
        if (sess) return await rest(path, Object.assign({}, o, { token: sess.access_token }));
      }
      throw e;
    }
  }
  function normalizeMime(mime, name) {
    const ext = String(name || '').split('.').pop().toLowerCase();
    const m = String(mime || '').toLowerCase();
    if (m === 'audio/mp3' || ext === 'mp3') return 'audio/mpeg';
    if (m === 'audio/x-m4a' || m === 'audio/m4a' || ext === 'm4a') return 'audio/mp4';
    if (m === 'audio/x-wav' || m === 'audio/wave' || ext === 'wav') return 'audio/wav';
    if (m === 'audio/ogg' || ext === 'ogg') return 'audio/ogg';
    if (m === 'audio/aac' || ext === 'aac') return 'audio/aac';
    if (m === 'audio/webm' || ext === 'webm') return 'audio/webm';
    if (m === 'audio/mp4' || ext === 'mp4') return 'audio/mp4';
    if (ext === 'cube') return 'text/plain';
    if (m.startsWith('audio/')) return m;
    return 'application/octet-stream';
  }
  const extFor = (mime, name) => {
    const fromName = String(name || '').match(/\.([A-Za-z0-9]{1,5})$/);
    if (fromName) return fromName[1].toLowerCase();
    return ({ 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/wav': 'wav', 'audio/ogg': 'ogg', 'audio/aac': 'aac', 'audio/webm': 'webm', 'text/plain': 'cube' }[(mime || '').toLowerCase()] || 'bin');
  };
  const encPath = (path) => String(path || '').split('/').map(encodeURIComponent).join('/');
  const publicUrl = (path) => URL + '/storage/v1/object/public/official-media/' + encPath(path);
  async function storageUpload(bucket, path, blob, kind, contentType, upsert) {
    let sess = await accessSession(kind, false);
    if (!sess) throw new Error(kind === 'admin' ? 'Admin sign-in required.' : 'Guest session unavailable.');
    const once = async (token) => fetch(URL + '/storage/v1/object/' + bucket + '/' + encPath(path), {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + token, 'Content-Type': contentType || 'application/octet-stream', 'x-upsert': upsert ? 'true' : 'false', 'cache-control': '3600' },
      body: blob,
    });
    let res = await once(sess.access_token);
    if (res.status === 401) {
      sess = await accessSession(kind, true);
      if (sess) res = await once(sess.access_token);
    }
    if (!res.ok) {
      const txt = await res.text(); let j = null; try { j = JSON.parse(txt); } catch (e) { }
      throw new Error((j && (j.message || j.error)) || ('Upload failed (' + res.status + ')'));
    }
    return true;
  }
  async function storageBlob(bucket, path, kind) {
    const sess = await accessSession(kind, false);
    if (!sess) throw new Error(kind === 'admin' ? 'Admin sign-in required.' : 'Guest session unavailable.');
    const res = await fetch(URL + '/storage/v1/object/' + bucket + '/' + encPath(path), { headers: { apikey: KEY, Authorization: 'Bearer ' + sess.access_token }, cache: 'no-store' });
    if (!res.ok) throw new Error('Could not download the file (' + res.status + ').');
    return res.blob();
  }
  async function storageDelete(bucket, path, kind) {
    try {
      const sess = await accessSession(kind, false); if (!sess) return;
      await fetch(URL + '/storage/v1/object/' + bucket + '/' + encPath(path), { method: 'DELETE', headers: { apikey: KEY, Authorization: 'Bearer ' + sess.access_token } });
    } catch (e) { /* best effort */ }
  }
  function probeAudio(file) {
    return new Promise((resolve, reject) => {
      const a = document.createElement('audio'), u = URL.createObjectURL(file);
      const to = setTimeout(() => { cleanup(); reject(new Error('Could not read the audio length.')); }, 12000);
      const cleanup = () => { clearTimeout(to); URL.revokeObjectURL(u); };
      a.preload = 'metadata';
      a.onloadedmetadata = () => { const d = a.duration; cleanup(); resolve(isFinite(d) ? d : 0); };
      a.onerror = () => { cleanup(); reject(new Error('This audio format is not supported.')); };
      a.src = u;
    });
  }

  /* ---------------- catalogue & sync ---------------- */
  function applyFilterRegistry(reg) {
    if (!reg || typeof reg !== 'object') return;
    for (const key in reg) { if (key && reg[key] && !Cat.FILTERS[key]) Cat.FILTERS[key] = reg[key]; }
  }
  function filterFromRow(item) {
    const d = item.data || {};
    return {
      name: item.title || 'Community filter', sat: +d.sat || 0, con: +d.con || 0, bri: +d.bri || 0,
      temp: +d.temp || 0, tint: +d.tint || 0, sh: Array.isArray(d.sh) && d.sh.length === 3 ? d.sh : [0, 0, 0],
      hi: Array.isArray(d.hi) && d.hi.length === 3 ? d.hi : [0, 0, 0], fade: +d.fade || 0, bw: +d.bw || 0,
      sw: d.sw || '#22D3EE', community: true, communityId: item.id,
    };
  }
  function registerFilters(list) {
    let changed = false;
    for (const item of list || []) {
      if (!item || item.kind !== 'filter_preset') continue;
      const key = 'flt_comm_' + item.id;
      const next = filterFromRow(item);
      Cat.FILTERS[key] = next; filterRegistry[key] = next; changed = true;
    }
    return changed;
  }
  function init() {
    adminReady = false;
    return (async () => {
      try { const c = await DB.get('lib', 'community:catalog'); if (Array.isArray(c)) catalog = c; } catch (e) { }
      try { const reg = await DB.get('lib', 'community:filterRegistry'); if (reg && typeof reg === 'object') { filterRegistry = reg; applyFilterRegistry(reg); } } catch (e) { }
      try { admin = KV.get('commAdminSession', null); if (admin) admin = await ensureAdmin(false); } catch (e) { admin = null; }
      adminReady = true;
      ev.emit('change');
      if (U.online()) syncOfficial();
    })();
  }
  function syncOfficial() {
    if (syncing && syncP) return syncP;
    syncing = true; syncError = ''; ev.emit('change');
    syncP = (async () => {
      try {
        const rows = await rest('/rest/v1/community_content?select=*&status=eq.official&order=created_at.desc&limit=500');
        catalog = Array.isArray(rows) ? rows : [];
        try { await DB.put('lib', 'community:catalog', catalog); } catch (e) { console.warn('catalog cache', e); }
        if (registerFilters(catalog)) { try { await DB.put('lib', 'community:filterRegistry', filterRegistry); } catch (e) { } }
        lastSync = Date.now(); KV.set('commLastSync', lastSync);
      } catch (e) { syncError = e.network ? 'No connection to the community server.' : (e.message || 'Sync failed.'); }
      finally { syncing = false; ev.emit('change'); }
      return { ok: !syncError, error: syncError, count: catalog.length };
    })();
    return syncP;
  }
  const official = (kind) => !kind ? catalog.slice() : catalog.filter(x => x.kind === kind);
  const officialAudio = () => catalog.filter(x => x.kind === 'audio_sfx' || x.kind === 'audio_bgm');
  const officialLuts = () => catalog.filter(x => x.kind === 'filter_lut');
  const officialFilterPresets = () => catalog.filter(x => x.kind === 'filter_preset');
  const officialEffectPresets = () => catalog.filter(x => x.kind === 'effect_preset');
  const getCatalog = () => catalog.slice();
  const isSyncing = () => syncing;
  const syncErrorText = () => syncError;
  const lastSyncAt = () => lastSync;

  /* ---------------- admin auth ---------------- */
  async function adminLogin(email, password) {
    if (!U.online()) throw new Error('Internet is needed for admin sign-in.');
    const res = await fetch(URL + '/auth/v1/token?grant_type=password', {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: String(email || '').trim(), password: String(password || '') }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(res.status === 400 || res.status === 401 ? 'Incorrect email or password.' : ((j && (j.error_description || j.msg || j.message)) || 'Admin sign-in failed.'));
    const prof = await rest('/rest/v1/profiles?select=id,email,role,blocked&id=eq.' + encodeURIComponent(j.user.id), { token: j.access_token });
    const pr = Array.isArray(prof) ? prof[0] : null;
    if (!pr || pr.role !== 'admin' || pr.blocked) throw new Error('This account is not an admin.');
    admin = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at, user_id: j.user.id, role: 'admin' };
    KV.set('commAdminSession', admin);
    ev.emit('change');
    return admin;
  }
  async function adminLogout() { admin = null; KV.del('commAdminSession'); pending = []; ev.emit('change'); }
  const isAdmin = () => !!(admin && admin.role === 'admin');
  const adminEmail = () => '';

  /* ---------------- data transforms ---------------- */
  function gradeFromColor(c) {
    c = c || {};
    return { sat: +c.sat || 0, con: +c.con || 0, bri: +c.bri || 0, temp: +c.temp || 0, tint: +c.tint || 0, sh: [0, 0, 0], hi: [0, 0, 0], fade: 0, bw: 0, sw: c.sw || '#22D3EE' };
  }
  function applyEffectPreset(l, fxList) {
    const list = (fxList || []).filter(f => f && Cat.EFFECTS[f.id]).map(f => { const n = M.newFx(f.id); Object.assign(n.p, f.p || {}); if (f.kf && typeof f.kf === 'object') n.kf = U.clone(f.kf); return n; });
    if (!list.length) return 0;
    const cap = (typeof Ed !== 'undefined' && Ed.maxEffects) ? Ed.maxEffects() : CONFIG.LIMITS.maxEffectsPerLayer;
    l.fx = l.fx || [];
    let added = 0;
    for (const n of list) {
      if (l.fx.length >= cap) break;
      const ex = l.fx.find(f => f.id === n.id);
      if (ex) { ex.p = n.p; ex.kf = n.kf || {}; } else l.fx.push(n);
      added++;
    }
    return added;
  }

  /* ---------------- official media on demand ---------------- */
  async function ensureOfficialAudio(item) {
    const hash = 'comm_' + item.id;
    if (Media.cached(hash)) return hash;
    const existing = await Media.get(hash); if (existing) return hash;
    if (!item.storage_path) throw new Error('This official sound has no file.');
    const blob = await fetch(publicUrl(item.storage_path)).then(r => { if (!r.ok) throw new Error('Could not download the official sound.'); return r.blob(); });
    const mime = normalizeMime(item.mime || blob.type, item.title);
    const ext = extFor(mime, item.storage_path);
    const f = new File([blob], (item.title || 'Official sound') + '.' + ext, { type: mime });
    const meta = await Media.importFile(f, { kind: 'audio', hash });
    return meta.hash;
  }
  async function ensureOfficialLut(item) {
    const id = 'comm_' + item.id;
    if (Luts.exists(id)) return id;
    if (!item.storage_path) throw new Error('This official LUT has no file.');
    const res = await fetch(publicUrl(item.storage_path));
    if (!res.ok) throw new Error('Could not download the official LUT.');
    const raw = await res.text();
    const rec = await Luts.importCommunity(id, item.title || 'Official LUT', raw, item.id, true);
    if (!rec) throw new Error('This LUT file could not be loaded.');
    return id;
  }
  function previewOfficialAudio(item) {
    if (previewAudio) { try { previewAudio.pause(); } catch (e) { } previewAudio = null; previewBtn = null; }
    if (!item.storage_path) { UI.toast('This official sound has no file.', { type: 'warn' }); return; }
    try {
      previewAudio = new Audio(publicUrl(item.storage_path));
      previewAudio.onended = () => { previewAudio = null; previewBtn = null; };
      previewAudio.play().catch(() => UI.toast('Could not play this sound.', { type: 'err' }));
    } catch (e) { UI.toast('Could not play this sound.', { type: 'err' }); }
  }
  function stopPreview() { if (previewAudio) { try { previewAudio.pause(); } catch (e) { } previewAudio = null; previewBtn = null; } }

  /* ---------------- user submissions ---------------- */
  function displayName() { return (KV.get('communityName', '') || 'Creator').slice(0, 40); }
  async function submitDataPending(o) {
    const sess = await ensureUser();
    const data = Object.assign({}, o.data || {}, { localRef: o.localRef || undefined });
    const row = {
      kind: o.kind, title: String(o.title || '').trim().slice(0, 80), description: String(o.description || '').trim().slice(0, 400),
      tags: (o.tags || []).slice(0, 8), author_id: sess.user_id, author_name: String(o.authorName || displayName()).trim().slice(0, 40) || 'Creator',
      status: 'pending', data, mime: 'application/json', size_bytes: JSON.stringify(data).length,
    };
    if (!row.title) throw new Error('Title is required.');
    const res = await authed('user', '/rest/v1/community_content', { method: 'POST', body: row, prefer: 'return=representation' });
    return Array.isArray(res) ? res[0] : res;
  }
  async function submitAudioPending(o) {
    if (!o.file) throw new Error('Choose an audio file first.');
    if (o.file.size > COMMUNITY.MAX_USER_AUDIO_BYTES) throw new Error('User audio must be under 1 MB. Trim it or lower the bitrate and try again.');
    let dur = +o.durationSec || 0;
    if (!dur) { try { dur = await probeAudio(o.file); } catch (e) { dur = 0; } }
    if (dur > COMMUNITY.MAX_USER_AUDIO_SEC + 0.25) throw new Error('User audio must be 30 seconds or shorter.');
    const sess = await ensureUser();
    const mime = normalizeMime(o.mime || o.file.type, o.fileName);
    const ext = extFor(mime, o.fileName);
    const path = sess.user_id + '/' + U.uid('sub') + '.' + ext;
    await storageUpload('submissions', path, o.file, 'user', mime, false);
    try {
      const data = Object.assign({ tone: o.tone || 'sfx' }, o.data || {}, { localRef: o.localRef || undefined });
      const row = {
        kind: o.tone === 'bgm' ? 'audio_bgm' : 'audio_sfx', title: String(o.title || '').trim().slice(0, 80), description: String(o.description || '').trim().slice(0, 400),
        tags: (o.tags || []).slice(0, 8), author_id: sess.user_id, author_name: String(o.authorName || displayName()).trim().slice(0, 40) || 'Creator',
        status: 'pending', data, storage_bucket: 'submissions', storage_path: path, mime, size_bytes: o.file.size, duration_sec: dur || null,
      };
      if (!row.title) throw new Error('Title is required.');
      const res = await authed('user', '/rest/v1/community_content', { method: 'POST', body: row, prefer: 'return=representation' });
      return Array.isArray(res) ? res[0] : res;
    } catch (e) { await storageDelete('submissions', path, 'user'); throw e; }
  }
  async function submitLutPending(o) {
    if (!o.file) throw new Error('Choose a .cube file first.');
    if (o.file.size > COMMUNITY.MAX_LUT_BYTES) throw new Error('LUT files must be 2 MB or smaller.');
    let raw; try { raw = await o.file.text(); } catch (e) { throw new Error('Could not read the LUT file.'); }
    let parsed; try { parsed = Luts.parseCube(raw, o.title); } catch (e) { throw new Error(e.message || 'This .cube file is not valid.'); }
    const sess = await ensureUser();
    const path = sess.user_id + '/' + U.uid('sub') + '.cube';
    const blob = new Blob([raw], { type: 'text/plain' });
    await storageUpload('submissions', path, blob, 'user', 'text/plain', false);
    try {
      const data = Object.assign({ lut: true, size: parsed.size, localRef: o.localRef || undefined }, o.data || {});
      const row = {
        kind: 'filter_lut', title: String(o.title || '').trim().slice(0, 80), description: String(o.description || '').trim().slice(0, 400),
        tags: (o.tags || []).slice(0, 8), author_id: sess.user_id, author_name: String(o.authorName || displayName()).trim().slice(0, 40) || 'Creator',
        status: 'pending', data, storage_bucket: 'submissions', storage_path: path, mime: 'text/plain', size_bytes: blob.size,
      };
      if (!row.title) throw new Error('Title is required.');
      const res = await authed('user', '/rest/v1/community_content', { method: 'POST', body: row, prefer: 'return=representation' });
      return Array.isArray(res) ? res[0] : res;
    } catch (e) { await storageDelete('submissions', path, 'user'); throw e; }
  }
  async function refreshMine() {
    const sess = await ensureUser();
    const rows = await authed('user', '/rest/v1/community_content?select=*&author_id=eq.' + encodeURIComponent(sess.user_id) + '&order=created_at.desc&limit=100');
    mySubs = Array.isArray(rows) ? rows : []; ev.emit('change');
    return mySubs;
  }
  const submissions = () => mySubs.slice();

  /* submit sheet used by editor pickers and Community → My submissions */
  function openSubmitSheet(o) {
    const title = h('input', { class: 'input', maxlength: 80, 'aria-label': 'Title', placeholder: 'Title', value: o.title || '' });
    const desc = h('textarea', { class: 'input', rows: 3, maxlength: 400, 'aria-label': 'Description', placeholder: 'Short description (optional)' }); desc.value = o.description || '';
    const who = h('input', { class: 'input', maxlength: 40, 'aria-label': 'Your creator name', placeholder: 'Your creator name', value: displayName() });
    const tags = h('input', { class: 'input', maxlength: 120, 'aria-label': 'Tags', placeholder: 'Tags, comma separated (optional)' }); tags.value = (o.tags || []).join(', ');
    const err = h('div', { class: 'err-text hidden' });
    const btn = h('button', { class: 'btn primary block' }, ic('send', 'sm'), 'Submit for review');
    const km = KIND[o.kind] || { long: 'Item' };
    const body = h('div', { class: 'col', style: 'gap:12px' },
      UI.banner('', 'shield', 'Stays private on this phone. Submitting sends a copy for admin review. If approved, it becomes Official for everyone.'),
      UI.field('Title', title),
      UI.field('Description', desc),
      UI.field('Your creator name', who),
      UI.field('Tags', tags),
      h('div', { class: 't-cap muted', text: km.long + ' · ' + (o.kind === 'audio_sfx' ? 'Max 30 seconds · up to 1 MB' : o.kind === 'filter_lut' ? '3D .cube LUT · up to 2 MB' : 'Preset JSON · no file upload') }),
      err);
    const sh = UI.sheet({ title: 'Submit for review', body, footer: btn, onClose: () => { } });
    btn.onclick = async () => {
      err.classList.add('hidden');
      const t = title.value.trim();
      if (!t) { err.textContent = 'Title is required.'; err.classList.remove('hidden'); title.focus(); return; }
      const nm = who.value.trim(); if (nm) KV.set('communityName', nm);
      const tagList = tags.value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 8);
      btn.disabled = true; btn.textContent = 'Submitting…';
      try {
        const common = { title: t, description: desc.value.trim(), tags: tagList, authorName: nm || 'Creator', data: o.data || {}, localRef: o.localRef || null };
        let row;
        if (o.kind === 'audio_sfx' || o.kind === 'audio_bgm') row = await submitAudioPending(Object.assign(common, { file: o.file, fileName: o.fileName, mime: o.mime, durationSec: o.durationSec, tone: o.kind === 'audio_bgm' ? 'bgm' : 'sfx' }));
        else if (o.kind === 'filter_lut') row = await submitLutPending(Object.assign(common, { file: o.file }));
        else row = await submitDataPending(Object.assign({ kind: o.kind }, common));
        sh.close();
        UI.toast('Submitted for review', { type: 'ok' });
        refreshMine().catch(() => { });
        if (o.onDone) o.onDone(row);
      } catch (e) {
        err.textContent = e.message || 'Submission failed. Try again.'; err.classList.remove('hidden');
        btn.disabled = false; btn.replaceChildren(ic('send', 'sm'), document.createTextNode('Submit for review'));
      }
    };
    setTimeout(() => title.focus(), 120);
  }

  /* ---------------- admin moderation ---------------- */
  async function refreshPending() {
    if (!isAdmin()) throw new Error('Admin sign-in required.');
    const rows = await authed('admin', '/rest/v1/community_content?select=*&status=eq.pending&order=created_at.asc&limit=200');
    pending = Array.isArray(rows) ? rows : []; ev.emit('change');
    return pending;
  }
  const pendingList = () => pending.slice();
  async function patchContent(id, patch) {
    const res = await authed('admin', '/rest/v1/community_content?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: patch, prefer: 'return=representation' });
    return Array.isArray(res) ? res[0] : res;
  }
  async function approve(item) {
    await ensureAdmin();
    let patch = { status: 'official', reject_reason: null };
    if (item.storage_bucket === 'submissions' && item.storage_path) {
      const blob = await storageBlob('submissions', item.storage_path, 'admin');
      const ext = extFor(item.mime || blob.type, item.storage_path) || 'bin';
      const path = 'official/' + item.kind + '/' + item.id + '.' + ext;
      const mime = normalizeMime(item.mime || blob.type, path);
      await storageUpload('official-media', path, blob, 'admin', mime, true);
      patch = Object.assign(patch, { storage_bucket: 'official-media', storage_path: path, mime, size_bytes: blob.size, approved_at: new Date().toISOString() });
    }
    const row = await patchContent(item.id, patch);
    pending = pending.filter(x => x.id !== item.id);
    await syncOfficial();
    ev.emit('change');
    return row;
  }
  async function reject(item, reason) {
    const row = await patchContent(item.id, { status: 'rejected', reject_reason: String(reason || '').trim().slice(0, 300) || 'Not approved by admin' });
    pending = pending.filter(x => x.id !== item.id);
    ev.emit('change');
    return row;
  }
  async function unpublish(item) {
    const row = await patchContent(item.id, { status: 'rejected', reject_reason: 'Unpublished by admin' });
    await syncOfficial();
    return row;
  }
  async function deleteItem(item) {
    if (item.storage_bucket && item.storage_path) await storageDelete(item.storage_bucket, item.storage_path, 'admin');
    await authed('admin', '/rest/v1/community_content?id=eq.' + encodeURIComponent(item.id), { method: 'DELETE' });
    pending = pending.filter(x => x.id !== item.id);
    await syncOfficial();
    ev.emit('change');
  }
  async function fetchSubmissionBlob(item) {
    if (!item.storage_path) throw new Error('No file');
    return storageBlob(item.storage_bucket || 'submissions', item.storage_path, 'admin');
  }

  /* ---------------- admin publishing ---------------- */
  async function insertOfficial(row, file, bucketPath, contentType) {
    await ensureAdmin();
    if (file) await storageUpload('official-media', bucketPath, file, 'admin', contentType, true);
    const res = await authed('admin', '/rest/v1/community_content', { method: 'POST', body: row, prefer: 'return=representation' });
    const out = Array.isArray(res) ? res[0] : res;
    await syncOfficial();
    return out;
  }
  async function addOfficialAudio(o) {
    if (!o.file) throw new Error('Choose an audio file.');
    if (o.file.size > COMMUNITY.MAX_ADMIN_AUDIO_BYTES) throw new Error('Official audio must be 8 MB or smaller.');
    let dur = 0; try { dur = await probeAudio(o.file); } catch (e) { }
    const adm = await ensureAdmin(); if (!adm) throw new Error('Admin sign-in required.');
    const mime = normalizeMime(o.mime || o.file.type, o.fileName);
    const ext = extFor(mime, o.fileName);
    const path = 'official/audio/' + U.uid('off') + '.' + ext;
    const kind = o.tone === 'bgm' ? 'audio_bgm' : 'audio_sfx';
    const row = {
      kind, title: String(o.title || '').trim().slice(0, 80), description: String(o.description || '').trim().slice(0, 400),
      tags: (o.tags || []).slice(0, 8), author_id: adm.user_id, author_name: 'MemiCut Official', status: 'official',
      data: { tone: o.tone === 'bgm' ? 'bgm' : 'sfx' }, storage_bucket: 'official-media', storage_path: path,
      mime, size_bytes: o.file.size, duration_sec: dur || null,
    };
    if (!row.title) throw new Error('Title is required.');
    return insertOfficial(row, o.file, path, mime);
  }
  async function addOfficialLut(o) {
    if (!o.file) throw new Error('Choose a .cube file.');
    if (o.file.size > COMMUNITY.MAX_LUT_BYTES) throw new Error('LUT files must be 2 MB or smaller.');
    const raw = await o.file.text();
    const parsed = Luts.parseCube(raw, o.title);
    const adm = await ensureAdmin(); if (!adm) throw new Error('Admin sign-in required.');
    const path = 'official/lut/' + U.uid('off') + '.cube';
    const blob = new Blob([raw], { type: 'text/plain' });
    const row = {
      kind: 'filter_lut', title: String(o.title || '').trim().slice(0, 80), description: String(o.description || '').trim().slice(0, 400),
      tags: (o.tags || []).slice(0, 8), author_id: adm.user_id, author_name: 'MemiCut Official', status: 'official',
      data: { lut: true, size: parsed.size, sw: o.sw || '#22D3EE' }, storage_bucket: 'official-media', storage_path: path,
      mime: 'text/plain', size_bytes: blob.size,
    };
    if (!row.title) throw new Error('Title is required.');
    const out = await insertOfficial(row, blob, path, 'text/plain');
    try { await Luts.importCommunity('comm_' + out.id, row.title, raw, out.id, true); } catch (e) { }
    return out;
  }
  async function addOfficialEffectPreset(o) {
    const fx = (o.fx || []).filter(f => f && Cat.EFFECTS[f.id]).map(f => ({ id: f.id, p: f.p || {} }));
    if (!fx.length) throw new Error('Add at least one effect to the preset.');
    const adm = await ensureAdmin(); if (!adm) throw new Error('Admin sign-in required.');
    const row = {
      kind: 'effect_preset', title: String(o.title || '').trim().slice(0, 80), description: String(o.description || '').trim().slice(0, 400),
      tags: (o.tags || []).slice(0, 8), author_id: adm.user_id, author_name: 'MemiCut Official', status: 'official',
      data: { fx }, mime: 'application/json', size_bytes: JSON.stringify({ fx }).length,
    };
    if (!row.title) throw new Error('Title is required.');
    return insertOfficial(row, null, null, null);
  }
  async function addOfficialFilterPreset(o) {
    const adm = await ensureAdmin(); if (!adm) throw new Error('Admin sign-in required.');
    const d = Object.assign({ sat: 0, con: 0, bri: 0, temp: 0, tint: 0, sh: [0, 0, 0], hi: [0, 0, 0], fade: 0, bw: 0, sw: '#22D3EE' }, o.data || {});
    const row = {
      kind: 'filter_preset', title: String(o.title || '').trim().slice(0, 80), description: String(o.description || '').trim().slice(0, 400),
      tags: (o.tags || []).slice(0, 8), author_id: adm.user_id, author_name: 'MemiCut Official', status: 'official',
      data: d, mime: 'application/json', size_bytes: JSON.stringify(d).length,
    };
    if (!row.title) throw new Error('Title is required.');
    return insertOfficial(row, null, null, null);
  }
  async function addOfficialTemplate(o) {
    if (!o.file) throw new Error('Choose a .crea template file.');
    if (o.file.size > CONFIG.LIMITS.maxCreaAssets) throw new Error('Template file must be 20 MB or smaller.');
    let man;
    try { const z = await Zip.read(o.file); man = JSON.parse(await z.text('manifest.json')); }
    catch (e) { throw new Error('This .crea file is damaged or not a template export.'); }
    if (!man || man.format !== 'crea' || man.kind !== 'template') throw new Error('Export a template from Templates → Mine → Share, then upload that .crea file.');
    const adm = await ensureAdmin(); if (!adm) throw new Error('Admin sign-in required.');
    const path = 'official/template/' + U.uid('tpl') + '.crea';
    const row = {
      kind: 'template', title: String(o.title || man.name || 'Official template').trim().slice(0, 80), description: String(o.description || '').trim().slice(0, 400),
      tags: (o.tags || []).slice(0, 8), author_id: adm.user_id, author_name: 'MemiCut Official', status: 'official',
      data: { crea: true, size: o.file.size, ratio: /^[0-9]+:[0-9]+$/.test(man.ratio || '') ? man.ratio : '' },
      storage_bucket: 'official-media', storage_path: path, mime: 'application/zip', size_bytes: o.file.size,
    };
    return insertOfficial(row, o.file, path, 'application/zip');
  }
  async function publishLocalPreset(rec) {
    if (!(await ensureAdmin())) throw new Error('Sign in as admin first (Community → Admin).');
    if (rec.kind === 'fx') return addOfficialEffectPreset({ title: rec.name, description: 'Published from editor', fx: rec.data || [] });
    if (rec.kind === 'color') return addOfficialFilterPreset({ title: rec.name, description: 'Published from editor', data: gradeFromColor(rec.data) });
    throw new Error('Only effect and colour presets can be published.');
  }

  /* ---------------- shared UI helpers ---------------- */
  function ago(ts) {
    if (!ts) return '';
    const d = Math.max(0, (Date.now() - ts) / 1000);
    if (d < 60) return 'just now';
    if (d < 3600) return Math.floor(d / 60) + ' min ago';
    if (d < 86400) return Math.floor(d / 3600) + ' hr ago';
    return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  function statusFor(localRef) {
    if (!localRef) return null;
    const list = mySubs.filter(s => s && s.data && s.data.localRef === localRef).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return list[0] || null;
  }
  function kindMeta(kind) { return KIND[kind] || { name: kind, long: kind, icon: 'cloud' }; }
  function browseOfficialAudio() {
    return new Promise((resolve) => {
      const stop = () => { stopPreview(); SFX.stopPreview(); resolve(null); };
      const body = h('div', { class: 'col', style: 'gap:8px' });
      const sh = UI.sheet({ title: 'Official audio', body, onClose: () => { stopPreview(); SFX.stopPreview(); } });
      const render = () => {
        body.innerHTML = '';
        const items = officialAudio();
        if (!items.length) { body.appendChild(UI.empty('music', 'No official sounds yet.')); return; }
        const box = h('div', { class: 'card list' });
        items.forEach(it => {
          const km = kindMeta(it.kind);
          box.appendChild(h('div', { class: 'li' },
            h('button', { class: 'li-ic', 'aria-label': 'Preview ' + it.title, onclick: () => previewOfficialAudio(it) }, ic('play', 'sm')),
            h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: it.title }), h('div', { class: 'li-s ell', text: km.long + (it.author_name ? ' · by ' + it.author_name : '') + (it.duration_sec ? ' · ' + U.dur(it.duration_sec) : '') })),
            h('button', { class: 'btn secondary sm', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { await ensureOfficialAudio(it); UI.toast('Saved to this phone — pick it from Add → SFX', { type: 'ok', ms: 3000 }); sh.close(); resolve(it); } catch (er) { b.disabled = false; UI.toast(er.message || 'Could not download the sound.', { type: 'err' }); } } }, ic('download', 'sm'), 'Save')));
        });
        body.appendChild(box);
        body.appendChild(h('div', { class: 't-cap muted', text: 'Official audio is downloaded once, then works offline in your projects.' }));
      };
      render();
    });
  }

  /* ---------------- Community screen ---------------- */
  function officialRow(it, inAdmin) {
    const km = kindMeta(it.kind);
    const d = it.data || {};
    const isAudio = it.kind === 'audio_sfx' || it.kind === 'audio_bgm';
    const isLut = it.kind === 'filter_lut';
    const actions = h('div', { class: 'ci-actions' });
    if (isAudio) actions.appendChild(h('button', { class: 'btn secondary sm', onclick: () => previewOfficialAudio(it) }, ic('play', 'sm'), 'Preview'));
    if (it.kind === 'effect_preset') {
      const names = (d.fx || []).map(f => Cat.EFFECTS[f.id] && Cat.EFFECTS[f.id].name).filter(Boolean);
      if (names.length) actions.appendChild(h('span', { class: 't-cap muted', text: names.join(' + ') }));
    }
    if (it.kind === 'filter_preset' && d.sw) actions.appendChild(h('i', { class: 'sw', style: 'width:18px;height:18px;border-radius:50%;display:inline-block;background:' + d.sw + ';border:1px solid var(--border)' }));
    if (isLut) actions.appendChild(h('span', { class: 't-cap muted', text: (d.size || '') + '³ LUT' }));
    if (inAdmin && isAdmin()) {
      actions.appendChild(h('button', { class: 'btn ghost sm', onclick: async () => {
        if (!(await UI.confirm('Unpublish this item?', '"' + it.title + '" will disappear from pickers after the next sync. Existing projects keep working.', 'Unpublish', true))) return;
        try { await unpublish(it); UI.toast('Unpublished', { type: 'ok' }); refreshScreen(); } catch (e) { UI.toast(e.message || 'Could not unpublish', { type: 'err' }); }
      } }, ic('eyeoff', 'sm'), 'Unpublish'));
      actions.appendChild(h('button', { class: 'btn ghost sm', style: 'color:var(--error)', onclick: async () => {
        if (!(await UI.confirm('Delete permanently?', '"' + it.title + '" and its stored file will be removed for everyone.', 'Delete', true))) return;
        try { await deleteItem(it); UI.toast('Deleted', { type: 'ok' }); refreshScreen(); } catch (e) { UI.toast(e.message || 'Could not delete', { type: 'err' }); }
      } }, ic('trash', 'sm'), 'Delete'));
    }
    if (!actions.childNodes.length) actions.remove();
    return h('div', { class: 'comm-item' },
      h('div', { class: 'ci-ic' }, ic(km.icon, 'sm')),
      h('div', { class: 'grow', style: 'min-width:0' },
        h('div', { class: 'ci-t', text: it.title || 'Untitled' }),
        it.description ? h('div', { class: 'ci-s', text: it.description }) : null,
        h('div', { class: 'ci-meta' },
          h('span', { class: 'comm-status official' }, 'Official'),
          h('span', { class: 'badge dim' }, km.name),
          it.author_name ? h('span', { class: 't-cap muted', text: 'by ' + it.author_name }) : null,
          it.duration_sec ? h('span', { class: 't-cap muted', text: U.dur(it.duration_sec) }) : null,
          it.size_bytes ? h('span', { class: 't-cap muted', text: U.bytes(it.size_bytes) }) : null),
        (Array.isArray(it.tags) && it.tags.length) ? h('div', { class: 't-cap muted', style: 'margin-top:4px', text: it.tags.map(t => '#' + t).join(' ') }) : null,
        actions));
  }
  function submissionRow(it) {
    const km = kindMeta(it.kind);
    const badgeCls = it.status === 'official' ? 'official' : it.status === 'rejected' ? 'rejected' : 'pending';
    return h('div', { class: 'comm-item' },
      h('div', { class: 'ci-ic' }, ic(km.icon, 'sm')),
      h('div', { class: 'grow', style: 'min-width:0' },
        h('div', { class: 'ci-t', text: it.title || 'Untitled' }),
        it.description ? h('div', { class: 'ci-s', text: it.description }) : null,
        h('div', { class: 'ci-meta' },
          h('span', { class: 'comm-status ' + badgeCls }, badgeCls === 'official' ? 'Official' : badgeCls === 'rejected' ? 'Not approved' : 'Pending review'),
          h('span', { class: 'badge dim' }, km.name),
          h('span', { class: 't-cap muted', text: ago(Date.parse(it.created_at) || 0) })),
        it.status === 'rejected' && it.reject_reason ? h('div', { class: 'ci-s', style: 'margin-top:5px;color:var(--error)', text: 'Reason: ' + it.reject_reason }) : null));
  }

  let refreshScreen = () => { };
  Nav.register('community', (params = {}) => {
    const body = h('div', { class: 'scroll' });
    let tab = params.tab || 'official';
    let kind = 'all';
    let offs = [];
    const tabsBar = h('div', { class: 'tabs comm-tabs' });
    const top = UI.topbar('Community', { right: h('button', { class: 'ibtn', 'aria-label': 'Refresh community', onclick: async () => { if (tab === 'official') await syncOfficial(); else if (tab === 'mine' && U.online()) await refreshMine().catch(() => { }); else if (tab === 'admin' && isAdmin()) await refreshPending().catch(() => { }); draw(); } }, ic('refresh')) });
    const el = h('div', null, top, tabsBar, body);
    refreshScreen = () => draw();
    function drawTabs() {
      tabsBar.innerHTML = '';
      [['official', 'Official'], ['mine', 'My submissions'], ['admin', 'Admin']].forEach(([id, label]) => {
        tabsBar.appendChild(h('button', { class: id === tab ? 'on' : '', onclick: () => { tab = id; draw(); } }, label));
      });
    }
    function draw() {
      drawTabs();
      if (tab === 'official') renderOfficial();
      else if (tab === 'mine') renderMine();
      else renderAdmin();
    }
    async function renderOfficial() {
      body.innerHTML = '';
      const hero = h('div', { class: 'comm-hero' },
        h('div', { class: 'ic-wrap' }, ic('globe', 'sm')),
        h('div', { class: 'grow' }, h('h3', { text: 'Community library' }), h('p', { text: 'Official sounds, effects and filters — synced for every MemiCut creator.' })));
      const chipHost = h('div');
      const list = h('div', { class: 'card', style: 'margin:10px 16px 24px;overflow:hidden;display:none' });
      const emptyHost = h('div');
      const kindOpts = [{ value: 'all', label: 'All' }].concat(Object.keys(KIND).filter(k => k !== 'template').map(k => ({ value: k, label: KIND[k].name === 'Filter' ? 'Filters' : KIND[k].name === 'Effect' ? 'Effects' : KIND[k].name === 'LUT' ? 'LUTs' : KIND[k].name })));
      const chips = UI.chips(kindOpts, kind, (v) => { kind = v; drawList(); }, { cls: 'comm-chips', style: 'padding:2px 0' });
      chipHost.appendChild(chips);
      chipHost.style.padding = '10px 16px 0';
      body.append(hero, chipHost, list, emptyHost);
      function drawList() {
        list.innerHTML = ''; emptyHost.innerHTML = '';
        const items = catalog.filter(it => kind === 'all' || it.kind === kind);
        if (!items.length) {
          list.style.display = 'none';
          const txt = !U.online() && !catalog.length ? 'You are offline. Connect to load the official library.'
            : syncError && !catalog.length ? 'Could not load the community library. Tap refresh to try again.'
            : 'No official content here yet. Admin drops and approved submissions will appear here.';
          emptyHost.appendChild(UI.empty('cloud', txt, h('button', { class: 'btn secondary', onclick: async () => { await syncOfficial(); draw(); } }, ic('refresh', 'sm'), 'Sync now')));
          return;
        }
        list.style.display = 'block';
        items.forEach(it => list.appendChild(officialRow(it, true)));
      }
      drawList();
      if (isAdmin()) {
        // keep the official list fresh after moderation, but don't lose the current tab
        const off = ev.on('change', () => { if (tab === 'official') { /* list is rebuilt on explicit actions */ } });
        offs.push(off);
      }
      if (U.online() && (!lastSync || Date.now() - lastSync > 60000)) {
        const r = await syncOfficial();
        if (tab === 'official') drawList();
      }
    }
    async function renderMine() {
      body.innerHTML = '';
      const localHost = h('div');
      const remoteHost = h('div');
      body.append(remoteHost, localHost);
      remoteHost.appendChild(h('div', { class: 'group-h' }, 'Submitted for review'));
      const rBox = h('div', { class: 'card', style: 'margin:0 16px 16px;overflow:hidden' });
      remoteHost.appendChild(rBox);
      rBox.appendChild(h('div', { class: 'comm-empty' }, 'Loading your submissions…'));
      let mineErr = null;
      try { await refreshMine(); } catch (e) { mineErr = e; }
      if (tab !== 'mine') return;
      rBox.innerHTML = '';
      if (mineErr) rBox.appendChild(UI.banner('warn', 'offline', mineErr.network || !U.online() ? 'Connect to the internet to refresh your submissions. Local items are below.' : (mineErr.message || 'Could not load submissions.')));
      else if (!mySubs.length) rBox.appendChild(h('div', { class: 'comm-empty' }, 'Nothing submitted yet. Submit a local sound, effect preset, colour preset or LUT from below.'));
      else mySubs.forEach(it => rBox.appendChild(submissionRow(it)));
      (async () => {
        const [sounds, fxList, colorList] = await Promise.all([SFX.userList(), Presets.list('fx'), Presets.list('color')]);
        const luts = Luts.list().filter(r => !r.official && !r.remoteId);
        const applyBtns = () => { };
        const section = (title, extra) => h('div', { class: 'sfx-sec-h', style: 'padding:0 16px' }, h('span', { text: title }), extra || null);
        // MY SOUNDS
        const sBox = h('div', { class: 'card', style: 'margin:0 16px 16px;overflow:hidden' });
        if (!sounds.length) sBox.appendChild(h('div', { class: 'comm-empty' }, 'No private sounds yet. Add sounds from the editor (Add → SFX → Import) or the audio sheet.'));
        sounds.forEach(u => {
          const st = statusFor('sfx:' + u.hash);
          sBox.appendChild(h('div', { class: 'li', style: 'align-items:flex-start;padding-top:12px;padding-bottom:12px' },
            h('button', { class: 'li-ic', 'aria-label': 'Play ' + u.name, onclick: () => SFX.preview(u.hash) }, ic('play', 'sm')),
            h('div', { class: 'grow', style: 'min-width:0' },
              h('div', { class: 'li-t ell', text: u.name }), h('div', { class: 'li-s', text: (u.dur || 0).toFixed(1) + 's · Private on this phone' }),
              h('div', { class: 'row', style: 'margin-top:8px;flex-wrap:wrap' },
                st ? h('span', { class: 'comm-status ' + st.status }, st.status === 'official' ? 'Official' : st.status === 'rejected' ? 'Not approved' : 'Pending review') : null,
                h('button', { class: 'btn secondary sm', onclick: async () => {
                  try {
                    const blob = await Media.blob(u.hash); if (!blob) throw new Error('The sound file is missing.');
                    if (blob.size > COMMUNITY.MAX_USER_AUDIO_BYTES) throw new Error('User audio must be under 1 MB. This sound is ' + U.bytes(blob.size) + '.');
                    if ((u.dur || 0) > COMMUNITY.MAX_USER_AUDIO_SEC + 0.25) throw new Error('User audio must be 30 seconds or shorter.');
                    const mime = normalizeMime(blob.type, u.name); const ext = extFor(mime, u.name + '.' + ({ 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/wav': 'wav', 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/aac': 'aac' }[blob.type] || 'bin'));
                    openSubmitSheet({ kind: 'audio_sfx', title: u.name, data: { tone: 'sfx' }, file: blob, fileName: u.name + '.' + ext, mime, durationSec: u.dur || 0, localRef: 'sfx:' + u.hash, onDone: () => { if (tab === 'mine') renderMine(); } });
                  } catch (e) { UI.toast(e.message || 'Could not prepare the submission.', { type: 'err' }); }
                } }, ic('send', 'sm'), 'Submit for review'),
                h('button', { class: 'btn ghost sm', style: 'color:var(--error)', onclick: async () => { if (await UI.confirm('Delete this sound?', 'It will be removed from this phone.', 'Delete', true)) { await SFX.removeUser(u.hash); if (tab === 'mine') renderMine(); } } }, ic('trash', 'sm'), 'Delete')))));
        });
        // MY EFFECT PRESETS
        const fxBox = h('div', { class: 'card', style: 'margin:0 16px 16px;overflow:hidden' });
        if (!fxList.length) fxBox.appendChild(h('div', { class: 'comm-empty' }, 'No private effect presets yet. Save a stack in Effects → Presets.'));
        fxList.forEach(pr => {
          const st = statusFor('preset:' + pr.id);
          const names = (pr.data || []).map(f => Cat.EFFECTS[f.id] && Cat.EFFECTS[f.id].name).filter(Boolean).join(' + ');
          fxBox.appendChild(h('div', { class: 'li', style: 'align-items:flex-start;padding-top:12px;padding-bottom:12px' },
            h('div', { class: 'li-ic' }, ic('effects', 'sm')),
            h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: pr.name }), h('div', { class: 'li-s', text: names || 'Effect preset' }),
              h('div', { class: 'row', style: 'margin-top:8px;flex-wrap:wrap' },
                st ? h('span', { class: 'comm-status ' + st.status }, st.status === 'official' ? 'Official' : st.status === 'rejected' ? 'Not approved' : 'Pending review') : null,
                h('button', { class: 'btn secondary sm', onclick: () => openSubmitSheet({ kind: 'effect_preset', title: pr.name, data: { fx: pr.data || [] }, localRef: 'preset:' + pr.id, onDone: () => { if (tab === 'mine') renderMine(); } }) }, ic('send', 'sm'), 'Submit for review'),
                isAdmin() ? h('button', { class: 'btn secondary sm', onclick: async () => { try { await publishLocalPreset(pr); UI.toast('Published as official', { type: 'ok' }); renderMine(); } catch (e) { UI.toast(e.message || 'Publish failed', { type: 'err' }); } } }, ic('cloud', 'sm'), 'Publish official') : null,
                h('button', { class: 'btn ghost sm', style: 'color:var(--error)', onclick: async () => { await Presets.remove(pr.id); if (tab === 'mine') renderMine(); } }, ic('trash', 'sm'), 'Delete')))));
        });
        // MY COLOUR PRESETS
        const cBox = h('div', { class: 'card', style: 'margin:0 16px 16px;overflow:hidden' });
        if (!colorList.length) cBox.appendChild(h('div', { class: 'comm-empty' }, 'No private colour presets yet. Save one in Adjust → Colour presets.'));
        colorList.forEach(pr => {
          const st = statusFor('preset:' + pr.id);
          const d = gradeFromColor(pr.data);
          cBox.appendChild(h('div', { class: 'li', style: 'align-items:flex-start;padding-top:12px;padding-bottom:12px' },
            h('div', { class: 'li-ic' }, h('i', { class: 'sw', style: 'width:18px;height:18px;border-radius:50%;background:' + (d.sw || '#22D3EE') })),
            h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: pr.name }), h('div', { class: 'li-s', text: 'Colour grade preset' }),
              h('div', { class: 'row', style: 'margin-top:8px;flex-wrap:wrap' },
                st ? h('span', { class: 'comm-status ' + st.status }, st.status === 'official' ? 'Official' : st.status === 'rejected' ? 'Not approved' : 'Pending review') : null,
                h('button', { class: 'btn secondary sm', onclick: () => openSubmitSheet({ kind: 'filter_preset', title: pr.name, data: d, localRef: 'preset:' + pr.id, onDone: () => { if (tab === 'mine') renderMine(); } }) }, ic('send', 'sm'), 'Submit for review'),
                isAdmin() ? h('button', { class: 'btn secondary sm', onclick: async () => { try { await publishLocalPreset(pr); UI.toast('Published as official', { type: 'ok' }); renderMine(); } catch (e) { UI.toast(e.message || 'Publish failed', { type: 'err' }); } } }, ic('cloud', 'sm'), 'Publish official') : null,
                h('button', { class: 'btn ghost sm', style: 'color:var(--error)', onclick: async () => { await Presets.remove(pr.id); if (tab === 'mine') renderMine(); } }, ic('trash', 'sm'), 'Delete')))));
        });
        // MY LUTs
        const lBox = h('div', { class: 'card', style: 'margin:0 16px 16px;overflow:hidden' });
        if (!luts.length) lBox.appendChild(h('div', { class: 'comm-empty' }, 'No private LUTs yet. Import a .cube LUT from Filters in the editor or below.'));
        luts.forEach(rec => {
          const st = statusFor('lut:' + rec.id);
          lBox.appendChild(h('div', { class: 'li', style: 'align-items:flex-start;padding-top:12px;padding-bottom:12px' },
            h('div', { class: 'li-ic' }, ic('palette', 'sm')),
            h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'li-t ell', text: rec.name }), h('div', { class: 'li-s', text: '3D LUT · ' + (rec.size || '?') + '³ · ' + U.bytes((rec.raw || '').length) }),
              h('div', { class: 'row', style: 'margin-top:8px;flex-wrap:wrap' },
                st ? h('span', { class: 'comm-status ' + st.status }, st.status === 'official' ? 'Official' : st.status === 'rejected' ? 'Not approved' : 'Pending review') : null,
                h('button', { class: 'btn secondary sm', onclick: () => openSubmitSheet({ kind: 'filter_lut', title: rec.name, file: new Blob([rec.raw], { type: 'text/plain' }), fileName: rec.name + '.cube', localRef: 'lut:' + rec.id, onDone: () => { if (tab === 'mine') renderMine(); } }) }, ic('send', 'sm'), 'Submit for review'),
                isAdmin() ? h('button', { class: 'btn secondary sm', onclick: async () => { try { await addOfficialLut({ file: new Blob([rec.raw], { type: 'text/plain' }), fileName: rec.name + '.cube', title: rec.name, description: 'Published from my library' }); UI.toast('Published as official', { type: 'ok' }); renderMine(); } catch (e) { UI.toast(e.message || 'Publish failed', { type: 'err' }); } } }, ic('cloud', 'sm'), 'Publish official') : null,
                h('button', { class: 'btn ghost sm', style: 'color:var(--error)', onclick: async () => { if (await UI.confirm('Delete this LUT?', 'It will be removed from this phone. Projects using it will lose the effect.', 'Delete', true)) { await Luts.remove(rec.id); if (tab === 'mine') renderMine(); } } }, ic('trash', 'sm'), 'Delete')))));
        });
        U.append(localHost, [
          section('My sounds'), sBox,
          section('My effect presets'), fxBox,
          section('My colour presets'), cBox,
          section('My LUTs', h('button', { class: 'btn ghost sm', onclick: async () => { const fs = await U.pickFiles('.cube,text/plain,*/*', false); if (!fs.length) return; try { const rec = await Luts.importFile(fs[0]); UI.toast('LUT added: ' + rec.name, { type: 'ok' }); renderMine(); } catch (e) { UI.toast(e.message || 'Could not import LUT', { type: 'err' }); } } }, ic('plus', 'sm'), 'Import .cube')), lBox,
          h('div', { class: 't-cap muted', style: 'padding:0 16px 28px', text: 'Private items live only on this phone. Approved submissions become Official for every user after sync; rejected items stay private.' }),
        ]);
      })().catch(e => { localHost.innerHTML = ''; localHost.appendChild(UI.banner('err', 'alert', e.message || 'Could not load your private library.')); });
    }
    function renderAdmin() {
      body.innerHTML = '';
      if (!isAdmin()) {
        const email = h('input', { class: 'input', type: 'email', inputmode: 'email', autocomplete: 'username', placeholder: 'Admin email', 'aria-label': 'Admin email' });
        const pass = h('input', { class: 'input', type: 'password', autocomplete: 'current-password', placeholder: 'Password', 'aria-label': 'Admin password' });
        const err = h('div', { class: 'err-text hidden' });
        const btn = h('button', { class: 'btn primary block' }, ic('shield', 'sm'), 'Sign in as admin');
        btn.onclick = async () => {
          err.classList.add('hidden');
          if (!email.value.trim() || !pass.value) { err.textContent = 'Enter the admin email and password.'; err.classList.remove('hidden'); return; }
          btn.disabled = true; btn.textContent = 'Signing in…';
          try { await adminLogin(email.value.trim(), pass.value); UI.toast('Admin signed in', { type: 'ok' }); renderAdmin(); }
          catch (e) { err.textContent = e.message || 'Sign-in failed.'; err.classList.remove('hidden'); btn.disabled = false; btn.replaceChildren(ic('shield', 'sm'), document.createTextNode('Sign in as admin')); }
        };
        pass.addEventListener('keydown', (e) => { if (e.key === 'Enter') btn.click(); });
        body.append(
          h('div', { class: 'comm-hero' }, h('div', { class: 'ic-wrap' }, ic('shield', 'sm')), h('div', { class: 'grow' }, h('h3', { text: 'Admin panel' }), h('p', { text: 'Review submissions, approve content for everyone, publish official audio, effects, filters and LUTs.' }))),
          h('div', { class: 'admin-login' }, h('h3', { text: 'Admin sign in' }), h('p', { text: 'Use the Supabase admin account. Only profiles with the admin role can enter.' }),
            h('div', { class: 'col', style: 'gap:10px' }, UI.field('Admin email', email), UI.field('Password', pass), err, btn)),
          h('div', { class: 'pad' }, h('div', { class: 'admin-secure' }, ic('lock', 'sm'), h('div', { class: 'grow' }, 'Your password is sent only to Supabase Auth. It is never stored — only the short-lived admin session stays on this device. Nothing here uses or exposes a service_role key.'))),
          h('div', { style: 'height:24px' }));
        return;
      }
      // signed in
      const heroSub = h('p', { text: 'Signed in as admin · ' + pending.length + ' pending review' });
      const hero = h('div', { class: 'comm-hero' },
        h('div', { class: 'ic-wrap' }, ic('shield', 'sm')),
        h('div', { class: 'grow' }, h('h3', { text: 'Admin panel' }), heroSub),
        h('button', { class: 'btn ghost sm', onclick: async () => { await adminLogout(); UI.toast('Signed out'); draw(); } }, 'Sign out'));
      const reviewHost = h('div');
      const publishHost = h('div');
      body.append(hero, reviewHost, publishHost);
      reviewHost.appendChild(h('div', { class: 'group-h' }, 'Pending submissions'));
      const revBox = h('div', { class: 'card', style: 'margin:0 16px 16px;overflow:hidden' });
      revBox.appendChild(h('div', { class: 'comm-empty' }, 'Loading pending submissions…'));
      reviewHost.appendChild(revBox);
      (async () => {
        try { await refreshPending(); } catch (e) { revBox.innerHTML = ''; revBox.appendChild(UI.banner('err', 'alert', e.message || 'Could not load submissions.')); return; }
        heroSub.textContent = 'Signed in as admin · ' + pending.length + ' pending review';
        if (tab !== 'admin' || !isAdmin()) return;
        revBox.innerHTML = '';
        if (!pending.length) { revBox.appendChild(h('div', { class: 'comm-empty' }, 'All caught up — no pending submissions.')); }
        else pending.forEach(it => revBox.appendChild(pendingRow(it, () => { if (tab === 'admin') renderAdmin(); })));
      })();
      publishHost.appendChild(h('div', { class: 'group-h' }, 'Publish official content'));
      const tiles = h('div', { class: 'toolgrid', style: 'padding:0 16px 16px;background:none' });
      const tile = (icon, label, sub, fn) => h('button', { onclick: fn }, ic(icon), h('span', { text: label }), h('span', { class: 't-cap muted', text: sub }));
      U.append(tiles, [
        tile('sfx', 'Sound effect', 'Official SFX · up to 8 MB', () => adminAudioSheet('sfx', () => { if (tab === 'admin') renderAdmin(); })),
        tile('music', 'Music / BGM', 'Official loop or track · up to 8 MB', () => adminAudioSheet('bgm', () => { if (tab === 'admin') renderAdmin(); })),
        tile('effects', 'Effect preset', 'Combo of built-in effects', () => adminEffectPresetSheet(() => { if (tab === 'admin') renderAdmin(); })),
        tile('palette', 'Colour filter', 'Colour grade preset', () => adminFilterPresetSheet(() => { if (tab === 'admin') renderAdmin(); })),
        tile('image', 'LUT filter', '3D .cube LUT · up to 2 MB', () => adminLutSheet(() => { if (tab === 'admin') renderAdmin(); })),
      ]);
      publishHost.appendChild(tiles);
      publishHost.appendChild(h('div', { class: 't-cap muted', style: 'padding:0 16px 28px', text: 'Official drops are public after publishing. To publish an exact effect stack you saved in the editor, use “Publish official” in Effects → Presets (admin only).' }));
    }
    function pendingRow(it, after) {
      const km = kindMeta(it.kind); const isAudio = it.kind === 'audio_sfx' || it.kind === 'audio_bgm';
      const meta = h('div', { class: 'ci-actions' });
      if (isAudio) {
        meta.appendChild(h('button', { class: 'btn secondary sm', onclick: async (e) => {
          const b = e.currentTarget; b.disabled = true;
          try { const blob = await fetchSubmissionBlob(it); const u = URL.createObjectURL(blob); stopPreview(); previewAudio = new Audio(u); previewAudio.onended = () => { URL.revokeObjectURL(u); }; previewAudio.play().catch(() => { }); b.disabled = false; }
          catch (er) { b.disabled = false; UI.toast(er.message || 'Could not play the submission.', { type: 'err' }); }
        } }, ic('play', 'sm'), 'Preview'));
      }
      meta.appendChild(h('button', { class: 'btn primary sm', onclick: async (e) => {
        const b = e.currentTarget; b.disabled = true; b.textContent = 'Approving…';
        try { await approve(it); UI.toast('Approved — now official for everyone', { type: 'ok' }); after(); }
        catch (er) { b.disabled = false; b.replaceChildren(ic('check', 'sm'), document.createTextNode('Approve')); UI.toast(er.message || 'Approval failed.', { type: 'err' }); }
      } }, ic('check', 'sm'), 'Approve'));
      meta.appendChild(h('button', { class: 'btn ghost sm', style: 'color:var(--error)', onclick: async () => {
        const reason = await UI.prompt('Reject submission', '', { text: 'Optional reason shown to the creator. Their local item stays private on their phone.', placeholder: 'e.g. audio quality is too low', maxLength: 200, allowEmpty: true, okLabel: 'Reject' });
        if (reason === null) return;
        try { await reject(it, reason); UI.toast('Rejected — stays private for the creator', { type: 'ok' }); after(); } catch (er) { UI.toast(er.message || 'Reject failed.', { type: 'err' }); }
      } }, ic('x', 'sm'), 'Reject'));
      meta.appendChild(h('button', { class: 'btn ghost sm', style: 'color:var(--error)', onclick: async () => {
        if (!(await UI.confirm('Delete submission?', 'The row and its uploaded file will be removed permanently.', 'Delete', true))) return;
        try { await deleteItem(it); UI.toast('Deleted', { type: 'ok' }); after(); } catch (er) { UI.toast(er.message || 'Delete failed.', { type: 'err' }); }
      } }, ic('trash', 'sm')));
      const d = it.data || {};
      let extra = '';
      if (it.kind === 'effect_preset') extra = (d.fx || []).map(f => Cat.EFFECTS[f.id] && Cat.EFFECTS[f.id].name).filter(Boolean).join(' + ');
      if (it.kind === 'filter_preset') extra = 'Grade: sat ' + (+d.sat || 0) + ', con ' + (+d.con || 0) + ', bri ' + (+d.bri || 0) + ', temp ' + (+d.temp || 0);
      if (it.kind === 'filter_lut') extra = '3D LUT · ' + (d.size || '?') + '³';
      return h('div', { class: 'comm-item' },
        h('div', { class: 'ci-ic' }, ic(km.icon, 'sm')),
        h('div', { class: 'grow', style: 'min-width:0' },
          h('div', { class: 'ci-t', text: it.title || 'Untitled' }),
          it.description ? h('div', { class: 'ci-s', text: it.description }) : null,
          h('div', { class: 'ci-meta' },
            h('span', { class: 'comm-status pending' }, 'Pending review'), h('span', { class: 'badge dim' }, km.name),
            h('span', { class: 't-cap muted', text: 'by ' + (it.author_name || 'Creator') }),
            it.duration_sec ? h('span', { class: 't-cap muted', text: U.dur(it.duration_sec) }) : null,
            it.size_bytes ? h('span', { class: 't-cap muted', text: U.bytes(it.size_bytes) }) : null),
          extra ? h('div', { class: 'ci-s', style: 'margin-top:5px', text: extra }) : null,
          (Array.isArray(it.tags) && it.tags.length) ? h('div', { class: 't-cap muted', style: 'margin-top:4px', text: it.tags.map(t => '#' + t).join(' ') }) : null,
          meta));
    }

    /* ----- admin publish sheets ----- */
    function adminAudioSheet(tone, done) {
      const name = h('input', { class: 'input', maxlength: 80, 'aria-label': 'Title', placeholder: tone === 'bgm' ? 'Track title' : 'Sound name' });
      const desc = h('input', { class: 'input', maxlength: 400, 'aria-label': 'Description', placeholder: 'Short description (optional)' });
      const tags = h('input', { class: 'input', maxlength: 120, 'aria-label': 'Tags', placeholder: 'Tags, comma separated (optional)' });
      let file = null; const fname = h('div', { class: 't-cap muted', text: 'No file chosen' }); const err = h('div', { class: 'err-text hidden' });
      const pick = h('button', { class: 'btn secondary block', onclick: async () => { const fs = await U.pickFiles('audio/*', false); if (!fs.length) return; file = fs[0]; fname.textContent = file.name + ' · ' + U.bytes(file.size); } }, ic('upload', 'sm'), 'Choose audio file');
      const btn = h('button', { class: 'btn primary block' }, ic('cloud', 'sm'), 'Publish official ' + (tone === 'bgm' ? 'music' : 'SFX'));
      btn.onclick = async () => {
        err.classList.add('hidden');
        if (!file) { err.textContent = 'Choose an audio file first.'; err.classList.remove('hidden'); return; }
        if (!name.value.trim()) { err.textContent = 'Title is required.'; err.classList.remove('hidden'); name.focus(); return; }
        btn.disabled = true; btn.textContent = 'Publishing…';
        try {
          await addOfficialAudio({ file, fileName: file.name, mime: file.type, tone, title: name.value.trim(), description: desc.value.trim(), tags: tags.value.split(',').map(s => s.trim()).filter(Boolean) });
          sh.close(); UI.toast('Published — live in the official library', { type: 'ok' }); done && done();
        } catch (e) { err.textContent = e.message || 'Publish failed.'; err.classList.remove('hidden'); btn.disabled = false; btn.replaceChildren(ic('cloud', 'sm'), document.createTextNode('Publish official ' + (tone === 'bgm' ? 'music' : 'SFX'))); }
      };
      const sh = UI.sheet({ title: tone === 'bgm' ? 'Add official music' : 'Add official SFX', footer: btn, body: h('div', { class: 'col', style: 'gap:12px' },
        UI.field('Title', name), UI.field('Description', desc), UI.field('Tags', tags), UI.field('Audio file (max 8 MB)', h('div', { class: 'col', style: 'gap:6px' }, pick, fname)), err) });
    }
    function adminLutSheet(done) {
      const name = h('input', { class: 'input', maxlength: 80, 'aria-label': 'Title', placeholder: 'LUT name' });
      const desc = h('input', { class: 'input', maxlength: 400, 'aria-label': 'Description', placeholder: 'Short description (optional)' });
      const tags = h('input', { class: 'input', maxlength: 120, 'aria-label': 'Tags', placeholder: 'Tags, comma separated (optional)' });
      let file = null; const fname = h('div', { class: 't-cap muted', text: 'No file chosen' }); const err = h('div', { class: 'err-text hidden' });
      const pick = h('button', { class: 'btn secondary block', onclick: async () => { const fs = await U.pickFiles('.cube,text/plain,*/*', false); if (!fs.length) return; file = fs[0]; fname.textContent = file.name + ' · ' + U.bytes(file.size); } }, ic('upload', 'sm'), 'Choose .cube LUT');
      const btn = h('button', { class: 'btn primary block' }, ic('cloud', 'sm'), 'Publish official LUT');
      btn.onclick = async () => {
        err.classList.add('hidden');
        if (!file) { err.textContent = 'Choose a .cube file first.'; err.classList.remove('hidden'); return; }
        if (!name.value.trim()) { err.textContent = 'Title is required.'; err.classList.remove('hidden'); name.focus(); return; }
        btn.disabled = true; btn.textContent = 'Publishing…';
        try {
          await addOfficialLut({ file, fileName: file.name, title: name.value.trim(), description: desc.value.trim(), tags: tags.value.split(',').map(s => s.trim()).filter(Boolean) });
          sh.close(); UI.toast('LUT published — live in Filters for everyone', { type: 'ok' }); done && done();
        } catch (e) { err.textContent = e.message || 'Publish failed.'; err.classList.remove('hidden'); btn.disabled = false; btn.replaceChildren(ic('cloud', 'sm'), document.createTextNode('Publish official LUT')); }
      };
      const sh = UI.sheet({ title: 'Add official LUT', footer: btn, body: h('div', { class: 'col', style: 'gap:12px' },
        UI.field('Title', name), UI.field('Description', desc), UI.field('Tags', tags), UI.field('.cube file (max 2 MB, 3D size 2–64)', h('div', { class: 'col', style: 'gap:6px' }, pick, fname)), err) });
    }
    function adminEffectPresetSheet(done) {
      const name = h('input', { class: 'input', maxlength: 80, 'aria-label': 'Title', placeholder: 'Preset name' });
      const desc = h('input', { class: 'input', maxlength: 400, 'aria-label': 'Description', placeholder: 'What does this combo do? (optional)' });
      const chosen = new Set(['fx_zoom_punch']);
      const grid = h('div', { class: 'fxgrid', style: 'padding:0' });
      Object.keys(Cat.EFFECTS).forEach(id => {
        const d = Cat.EFFECTS[id];
        const btn = h('button', { class: 'fxtile' + (chosen.has(id) ? ' on' : ''), onclick: () => { chosen.has(id) ? chosen.delete(id) : chosen.add(id); btn.classList.toggle('on', chosen.has(id)); } }, h('div', { class: 'fx-th' }, ic(d.icon)), h('span', { text: d.name }));
        grid.appendChild(btn);
      });
      const err = h('div', { class: 'err-text hidden' });
      const btn = h('button', { class: 'btn primary block' }, ic('cloud', 'sm'), 'Publish official preset');
      btn.onclick = async () => {
        err.classList.add('hidden');
        if (!name.value.trim()) { err.textContent = 'Title is required.'; err.classList.remove('hidden'); name.focus(); return; }
        const fx = Array.from(chosen).slice(0, 6).map(id => ({ id, p: {} }));
        if (!fx.length) { err.textContent = 'Pick at least one effect.'; err.classList.remove('hidden'); return; }
        btn.disabled = true; btn.textContent = 'Publishing…';
        try { await addOfficialEffectPreset({ title: name.value.trim(), description: desc.value.trim(), tags: [], fx }); sh.close(); UI.toast('Effect preset published', { type: 'ok' }); done && done(); }
        catch (e) { err.textContent = e.message || 'Publish failed.'; err.classList.remove('hidden'); btn.disabled = false; btn.replaceChildren(ic('cloud', 'sm'), document.createTextNode('Publish official preset')); }
      };
      const sh = UI.sheet({ title: 'Add official effect preset', footer: btn, nopad: true, body: h('div', { class: 'col', style: 'gap:12px' }, UI.field('Title', name), UI.field('Description', desc), UI.field('Effects (max 6, defaults added)', grid), err) });
    }
    function adminFilterPresetSheet(done) {
      const name = h('input', { class: 'input', maxlength: 80, 'aria-label': 'Title', placeholder: 'Filter name' });
      const desc = h('input', { class: 'input', maxlength: 400, 'aria-label': 'Description', placeholder: 'Short description (optional)' });
      const swatch = h('input', { type: 'color', value: '#22d3ee', 'aria-label': 'Swatch colour' });
      const vals = { bri: 0, con: 0, sat: 0, temp: 0, tint: 0, fade: 0, bw: 0 };
      const sliders = h('div', { class: 'col', style: 'gap:2px' });
      [['bri', 'Brightness', -50, 50], ['con', 'Contrast', -50, 50], ['sat', 'Saturation', -50, 100], ['temp', 'Temperature', -50, 50], ['tint', 'Tint', -50, 50], ['fade', 'Fade', 0, 50], ['bw', 'Black & white', 0, 100]].forEach(([k, label, mn, mx]) => {
        sliders.appendChild(UI.slider({ name: label, min: mn, max: mx, value: 0, onInput: (v) => { vals[k] = mx > 1 ? v / (k === 'sat' ? 100 : 100) : v / 100; } }));
      });
      const err = h('div', { class: 'err-text hidden' });
      const btn = h('button', { class: 'btn primary block' }, ic('cloud', 'sm'), 'Publish official filter');
      btn.onclick = async () => {
        err.classList.add('hidden');
        if (!name.value.trim()) { err.textContent = 'Title is required.'; err.classList.remove('hidden'); name.focus(); return; }
        btn.disabled = true; btn.textContent = 'Publishing…';
        try {
          const data = { sat: vals.sat, con: vals.con, bri: vals.bri, temp: vals.temp, tint: vals.tint, fade: vals.fade, bw: vals.bw, sh: [0, 0, 0], hi: [0, 0, 0], sw: swatch.value };
          await addOfficialFilterPreset({ title: name.value.trim(), description: desc.value.trim(), tags: [], data });
          sh.close(); UI.toast('Filter published — live in Filters for everyone', { type: 'ok' }); done && done();
        } catch (e) { err.textContent = e.message || 'Publish failed.'; err.classList.remove('hidden'); btn.disabled = false; btn.replaceChildren(ic('cloud', 'sm'), document.createTextNode('Publish official filter')); }
      };
      const sh = UI.sheet({ title: 'Add official colour filter', footer: btn, nopad: true, body: h('div', { class: 'col', style: 'gap:10px;padding-bottom:8px' }, UI.field('Title', name), UI.field('Description', desc), h('div', { class: 'row' }, h('span', { class: 'grow t-label', text: 'Swatch colour' }), swatch), sliders, err) });
    }

    return {
      el,
      mount() { draw(); },
      unmount() { refreshScreen = () => { }; offs.forEach(f => { try { f(); } catch (e) { } }); offs = []; stopPreview(); SFX.stopPreview(); },
    };
  });

  return {
    init, syncOfficial, official, officialAudio, officialLuts, officialFilterPresets, officialEffectPresets, getCatalog, isSyncing, syncErrorText, lastSyncAt,
    adminLogin, adminLogout, isAdmin, adminEmail,
    gradeFromColor, applyEffectPreset, ensureOfficialAudio, ensureOfficialLut, previewOfficialAudio, stopPreview,
    submitDataPending, submitAudioPending, submitLutPending, refreshMine, submissions, openSubmitSheet,
    refreshPending, pendingList, approve, reject, unpublish, deleteItem, fetchSubmissionBlob,
    addOfficialAudio, addOfficialLut, addOfficialEffectPreset, addOfficialFilterPreset, addOfficialTemplate, publishLocalPreset, publicUrl,
    browseOfficialAudio, statusFor, ago, on: ev.on, extFor, normalizeMime,
  };
})();
