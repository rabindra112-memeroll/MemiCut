/* ---- 24_luts.js ---- */
/* =====================================================================
   LUTs — .cube 3D LUT filters (local & official community filters).
   Parsed LUTs are uploaded to the WebGL renderer as an N*N × N strip:
     x = r + N*g,  y = b  (file order: red changes fastest)
   ===================================================================== */
const Luts = (() => {
  const ev = U.emitter();
  const mem = new Map();     // id -> record { id, name, size, raw, at, ... }
  const rtCache = new Map(); // id -> { size, rgba, version }
  let ver = 0;
  const MAX_BYTES = 2 * 1024 * 1024;

  function parseCube(text, fallbackName) {
    let src = String(text || '');
    if (src.charCodeAt(0) === 0xFEFF) src = src.slice(1);
    let size = 0, title = fallbackName || 'LUT';
    let dmin = [0, 0, 0], dmax = [1, 1, 1];
    const vals = [];
    for (const rawLine of src.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line[0] === '#') continue;
      const up = line.toUpperCase();
      if (up.startsWith('TITLE')) { const m = line.match(/"([^"]*)"/) || line.match(/TITLE\s+(.+)/i); if (m) title = m[1]; continue; }
      if (up.startsWith('LUT_3D_SIZE')) { size = parseInt(line.split(/\s+/)[1], 10) || 0; continue; }
      if (up.startsWith('DOMAIN_MIN')) { const a = line.split(/\s+/).slice(1).map(Number); if (a.length === 3 && a.every(isFinite)) dmin = a; continue; }
      if (up.startsWith('DOMAIN_MAX')) { const a = line.split(/\s+/).slice(1).map(Number); if (a.length === 3 && a.every(isFinite)) dmax = a; continue; }
      if (/^[A-Za-z_]/.test(line)) continue; // LUT_1D_SIZE or other directives are not supported
      const a = line.split(/\s+/);
      if (a.length >= 3) {
        const r = parseFloat(a[0]), g = parseFloat(a[1]), b = parseFloat(a[2]);
        if (isFinite(r) && isFinite(g) && isFinite(b)) vals.push(r, g, b);
      }
    }
    if (!size || size < 2 || size > 64) throw new Error('Unsupported .cube LUT — need LUT_3D_SIZE between 2 and 64.');
    const need = size * size * size * 3;
    if (vals.length < need) throw new Error('This .cube file is incomplete or not a 3D LUT.');
    const rgba = new Uint8Array(size * size * size * 4);
    const span = [dmax[0] - dmin[0] || 1, dmax[1] - dmin[1] || 1, dmax[2] - dmin[2] || 1];
    for (let i = 0, p = 0; i < size * size * size; i++, p += 3) {
      for (let c = 0; c < 3; c++) {
        let v = (vals[p + c] - dmin[c]) / span[c];
        v = U.clamp(v, 0, 1);
        rgba[i * 4 + c] = Math.round(v * 255);
      }
      rgba[i * 4 + 3] = 255;
    }
    return { size, rgba, title };
  }

  function add(rec) {
    if (!rec || !rec.id) throw new Error('LUT id missing');
    if (typeof rec.raw !== 'string') throw new Error('LUT data missing');
    if (rec.raw.length > MAX_BYTES) throw new Error('LUT file is larger than 2 MB.');
    const parsed = parseCube(rec.raw, rec.name);
    const out = Object.assign({}, rec, { name: String(rec.name || parsed.title || 'LUT').slice(0, 60), size: parsed.size, at: rec.at || Date.now() });
    mem.set(out.id, out);
    rtCache.set(out.id, { size: parsed.size, rgba: parsed.rgba, version: ++ver });
    DB.put('lib', 'lut:' + out.id, out).catch((e) => console.warn('LUT save', e));
    ev.emit('change', out.id);
    return out;
  }

  async function loadAll() {
    try {
      const rows = await DB.list('lib', 'lut:');
      for (const r of rows) {
        const rec = r.value;
        if (!rec || !rec.id || typeof rec.raw !== 'string') continue;
        if (!mem.has(rec.id)) mem.set(rec.id, rec);
      }
    } catch (e) { console.warn('LUT load', e); }
    ev.emit('change');
  }

  async function remove(id) {
    mem.delete(id); rtCache.delete(id);
    await DB.del('lib', 'lut:' + id);
    ev.emit('change', id);
  }

  function runtime(id) {
    if (rtCache.has(id)) return rtCache.get(id);
    const rec = mem.get(id);
    if (!rec) return null;
    try {
      const parsed = parseCube(rec.raw, rec.name);
      const rt = { size: parsed.size, rgba: parsed.rgba, version: ++ver };
      rtCache.set(id, rt);
      return rt;
    } catch (e) { console.warn('LUT parse', id, e); return null; }
  }

  async function importFile(file, name) {
    if (!file) throw new Error('Choose a .cube file.');
    if (file.size > MAX_BYTES) throw new Error('LUT file is larger than 2 MB.');
    const raw = await file.text();
    // Android file pickers sometimes report .cube files with an unknown MIME type; validate by parsing instead.
    const parsed = parseCube(raw, name || (file.name || 'LUT').replace(/\.cube$/i, ''));
    const id = U.uid('lut');
    return add({ id, name: name || parsed.title || (file.name || 'Custom LUT').replace(/\.cube$/i, ''), raw, at: Date.now(), source: 'local' });
  }

  async function importCommunity(id, name, raw, remoteId, official) {
    try {
      return add({ id, name, raw, remoteId: remoteId || null, official: !!official, at: Date.now(), source: official ? 'official' : 'submission' });
    } catch (e) { console.warn('LUT import community', e); return null; }
  }

  const get = (id) => mem.get(id) || null;
  const list = () => Array.from(mem.values()).sort((a, b) => (b.official ? 1 : 0) - (a.official ? 1 : 0) || (b.at || 0) - (a.at || 0));
  const exists = (id) => mem.has(id);
  const version = () => ver;

  return { parseCube, add, loadAll, remove, runtime, importFile, importCommunity, get, list, exists, version, on: ev.on, MAX_BYTES };
})();
