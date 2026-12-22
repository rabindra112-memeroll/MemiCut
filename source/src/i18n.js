/* =====================================================================
   I18N — runtime English ⇄ Hinglish layer.
   The whole UI is authored in English. When Hinglish is selected, text
   nodes and a few attributes are translated in place using the reverse
   dictionary generated from the translation table. Originals are kept in
   WeakMaps so switching back to English is instant and lossless.
   ===================================================================== */
const I18N = (() => {
  const REV = (typeof window !== 'undefined' && window.__MC_REV) || {};
  let lang = 'english';
  let observer = null;
  let scheduled = false;
  let translating = false;
  const textOrig = new WeakMap();   // Text node -> English string
  const attrOrig = new WeakMap();   // Element -> { attr: English string }
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE']);
  const ATTRS = ['placeholder', 'aria-label', 'title'];

  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const keys = Object.keys(REV).filter(k => k && k.length >= 2).sort((a, b) => b.length - a.length);
  const EXACT = new Map(keys.map(k => [k, REV[k]]));
  // phrase-level fallback for dynamic strings (numbers, names, counts…)
  const FRAG_KEYS = keys.filter(k => k.length >= 4 && REV[k] && REV[k] !== k);
  const FRAG_RE = FRAG_KEYS.length ? new RegExp(FRAG_KEYS.map(escRe).join('|'), 'g') : null;

  function translateString(s) {
    if (!s) return s;
    const direct = EXACT.get(s);
    if (direct !== undefined) return direct;
    if (!FRAG_RE) return s;
    FRAG_RE.lastIndex = 0;
    return s.replace(FRAG_RE, (m) => REV[m] || m);
  }
  function shouldSkip(el) {
    if (!el) return true;
    if (SKIP_TAGS.has(el.nodeName)) return true;
    if (el.closest && el.closest('[data-no-i18n],.no-i18n')) return true;
    return false;
  }
  function translateTextNode(node) {
    const parent = node.parentElement;
    if (parent && shouldSkip(parent)) return;
    const cur = node.nodeValue;
    if (!cur) return;
    const stored = textOrig.get(node);
    if (stored !== undefined) {
      if (cur === stored) return;                 // already English
      if (cur === translateString(stored)) return; // our own output
    }
    const src = cur;
    textOrig.set(node, src);
    const out = translateString(src);
    if (out !== src) { node.nodeValue = out; }
  }
  function restoreTextNode(node) {
    const stored = textOrig.get(node);
    if (stored !== undefined && node.nodeValue !== stored) node.nodeValue = stored;
  }
  function translateAttr(el, attr) {
    if (!el.hasAttribute(attr)) return;
    let map = attrOrig.get(el);
    if (!map) { map = {}; attrOrig.set(el, map); }
    const cur = el.getAttribute(attr);
    const stored = map[attr];
    if (stored !== undefined) {
      if (cur === stored || cur === translateString(stored)) return;
    }
    map[attr] = cur;
    const out = translateString(cur);
    if (out !== cur) el.setAttribute(attr, out);
  }
  function restoreAttr(el, attr) {
    const map = attrOrig.get(el);
    if (map && map[attr] !== undefined && el.getAttribute(attr) !== map[attr]) el.setAttribute(attr, map[attr]);
  }
  function translateElement(el) {
    if (el.nodeType === 1) {
      if (shouldSkip(el)) return;
      for (const a of ATTRS) translateAttr(el, a);
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { translateTextNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) translateElement(root);
    if (root.nodeType === 1 && SKIP_TAGS.has(root.nodeName)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode(n) {
        if (n.nodeType === 1 && SKIP_TAGS.has(n.nodeName)) return NodeFilter.FILTER_REJECT;
        if (n.nodeType === 1 && n.matches && n.matches('[data-no-i18n],.no-i18n')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) translateTextNode(n);
      else translateElement(n);
    }
  }
  function restoreWalk(root) {
    if (!root) return;
    if (root.nodeType === 3) { restoreTextNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { for (const a of ATTRS) restoreAttr(root, a); }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) restoreTextNode(n);
      else { for (const a of ATTRS) restoreAttr(n, a); }
    }
  }
  function applyAll() {
    if (!document.body) return;
    translating = true;
    try {
      if (lang === 'hinglish') walk(document.body);
      else restoreWalk(document.body);
    } finally { translating = false; }
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    const run = () => {
      scheduled = false;
      if (lang !== 'hinglish') return;
      translating = true;
      try { walk(document.body); } finally { translating = false; }
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run); else setTimeout(run, 16);
  }
  function onMutations(muts) {
    if (translating || lang !== 'hinglish') return;
    // Any mutation can introduce text/elements; a deferred full walk is cheap for this app size
    // and keeps dynamic UI (sheets, toasts, timelines) consistent.
    schedule();
  }
  function init(initial) {
    lang = initial === 'hinglish' ? 'hinglish' : 'english';
    if (!observer && typeof MutationObserver === 'function') {
      observer = new MutationObserver(onMutations);
      observer.observe(document.documentElement, {
        childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: ATTRS,
      });
    }
    if (lang === 'hinglish') applyAll();
  }
  function set(next) {
    lang = next === 'hinglish' ? 'hinglish' : 'english';
    applyAll();
    schedule(); // catch anything rendered between mutation batches
  }
  const get = () => lang;
  const t = (en) => (lang === 'hinglish' ? translateString(en) : en);
  return { init, set, get, t, applyAll, translateString, _rev: REV };
})();
window.I18N = I18N;
