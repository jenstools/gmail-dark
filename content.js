// Gmail Dark.
//
// Gmail's class names are generated and change, and its dark theme darkens only
// part of the page. So nothing here goes by name. The page is looked at the way
// a person sees it: a grid of points across the window, and for each point the
// surface that is painted there. Every surface that is still light gets
// [data-gmail-dark], and dark.css turns it over. If the whole page is light
// (Gmail's default theme, or an email in its own window), the page itself is
// marked instead of its parts.
(() => {
  const MARK = 'data-gmail-dark';
  const KEEP = 'data-gmail-dark-keep';
  const ICON = 'data-gmail-dark-icon';
  const ON = 'data-gmail-dark-on'; // on <html> while dark mode is on
  const EMAIL_BODY = '.a3s'; // the one Gmail class that has not changed in years

  const LIGHT = 0.6; // a surface brighter than this is light
  const DARK = 0.3; // an email darker than this was designed dark
  const MEDIA = new Set(['IMG', 'VIDEO', 'CANVAS', 'IFRAME', 'EMBED', 'OBJECT']);

  let on = true;
  let lastSweep = 0;
  let queued = 0;

  // ---- colour ------------------------------------------------------------

  function parse(color) {
    const m = /^rgba?\(([^)]+)\)$/.exec(color);
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    if (p.length < 3 || p.some(Number.isNaN)) return null;
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }

  function luminance({ r, g, b }) {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }

  // What an element paints behind its content:
  // { kind: 'clear' | 'light' | 'dark' | 'unknown', lum }
  function paint(el) {
    const cs = getComputedStyle(el);
    if (cs.backgroundImage !== 'none') {
      // A small box with a picture is an icon; what counts is behind it.
      const r = el.getBoundingClientRect();
      if (r.width <= 48 && r.height <= 48) return { kind: 'clear' };
      return { kind: 'unknown' };
    }
    const c = parse(cs.backgroundColor);
    if (!c) return { kind: 'unknown' };
    if (c.a < 0.1) return { kind: 'clear' };
    const lum = luminance(c);
    if (c.a < 0.9) return lum > LIGHT ? { kind: 'clear' } : { kind: 'unknown' };
    return { kind: lum > LIGHT ? 'light' : 'dark', lum };
  }

  const root = () => document.documentElement;

  function canvasIsLight() {
    const scheme = getComputedStyle(root()).colorScheme || '';
    return !(/dark/.test(scheme) && !/light/.test(scheme));
  }

  // The surface painted at a point: an element, 'dark', or null if it can't be told.
  function surfaceAt(x, y) {
    for (const el of document.elementsFromPoint(x, y)) {
      if (MEDIA.has(el.tagName)) return null;
      if (el instanceof SVGElement) continue;
      const p = paint(el);
      if (p.kind === 'clear') continue;
      if (p.kind === 'unknown') return null;
      // A dark block inside an email is the email's design, not Gmail's theme.
      if (p.kind === 'dark') return el.closest(EMAIL_BODY) ? null : 'dark';
      return el === document.body ? root() : el;
    }
    return canvasIsLight() ? root() : 'dark';
  }

  // ---- marking -----------------------------------------------------------

  function sweep() {
    lastSweep = performance.now();
    if (!on || !document.body || document.hidden) return;

    const w = innerWidth;
    const h = innerHeight;
    if (w < 50 || h < 50) return;
    root().setAttribute(ON, '');
    const step = Math.max(32, Math.round(Math.min(w, h) / 16));

    const found = new Set();
    let total = 0;
    let light = 0;
    let dark = 0;
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        total++;
        const s = surfaceAt(x, y);
        if (s === 'dark') dark++;
        else if (s) {
          light++;
          found.add(s);
        }
      }
    }

    // The page as a whole. Left as it is while something covers it (a picture
    // viewer, a dimmed dialog), because then most points can't be told.
    const known = light + dark;
    if (known >= total * 0.7) {
      const pageIsLight = dark <= total * 0.04;
      root().toggleAttribute(MARK, pageIsLight);
    }

    if (!root().hasAttribute(MARK)) {
      for (const el of found) {
        if (el !== root() && !el.closest(`[${MARK}]`)) el.setAttribute(MARK, '');
      }
    }

    // A marked surface that has turned dark by itself (theme switched) is let go.
    for (const el of document.querySelectorAll(`[${MARK}]`)) {
      if (el === root()) continue;
      if (el.parentElement.closest(`[${MARK}]`) || paint(el).kind !== 'light') {
        el.removeAttribute(MARK);
      }
    }

    tendPictures();
  }

  // An email with a dark design of its own: the first block that fills most of
  // the message says what the design is.
  function designedDark(body) {
    const box = body.getBoundingClientRect();
    if (box.width < 80 || box.height < 40) return false;
    const blocks = body.querySelectorAll('table, td, div, center, section');
    const n = Math.min(blocks.length, 80);
    for (let i = 0; i < n; i++) {
      const p = paint(blocks[i]);
      if (p.kind !== 'light' && p.kind !== 'dark') continue;
      const r = blocks[i].getBoundingClientRect();
      if (r.width >= box.width * 0.6 && r.height >= Math.min(box.height * 0.5, 300)) {
        return p.lum < DARK;
      }
    }
    return false;
  }

  function tendPictures() {
    for (const body of document.querySelectorAll(`[${MARK}] ${EMAIL_BODY}`)) {
      body.toggleAttribute(KEEP, designedDark(body));
    }
    for (const body of document.querySelectorAll(`${EMAIL_BODY}[${KEEP}]`)) {
      if (!body.parentElement.closest(`[${MARK}]`)) body.removeAttribute(KEEP);
    }
    // Small pictures outside an email are toolbar icons: they stay turned over,
    // so a dark icon reads on the dark surface. Everything in an email is a picture.
    for (const img of document.querySelectorAll(`[${MARK}] img`)) {
      if (img.closest(EMAIL_BODY)) continue;
      const r = img.getBoundingClientRect();
      const small = r.width > 0 && r.width <= 26 && r.height <= 26;
      img.toggleAttribute(ICON, small);
    }
  }

  function clear() {
    for (const attr of [MARK, KEEP, ICON, ON]) {
      for (const el of document.querySelectorAll(`[${attr}]`)) el.removeAttribute(attr);
    }
  }

  // ---- when to look --------------------------------------------------------

  // At once if the last look was a while ago, otherwise shortly after: opening
  // an email should not flash white, and Gmail changes the page all the time.
  function schedule() {
    if (queued) return;
    const wait = Math.max(0, 120 - (performance.now() - lastSweep));
    queued = setTimeout(() => {
      queued = 0;
      sweep();
    }, wait);
  }

  function start() {
    new MutationObserver(schedule).observe(root(), { childList: true, subtree: true });
    addEventListener('scroll', schedule, { capture: true, passive: true });
    addEventListener('resize', schedule, { passive: true });
    addEventListener('load', schedule);
    document.addEventListener('visibilitychange', schedule);
    setInterval(schedule, 1500); // catches a theme switch, which changes no nodes
    schedule();
  }

  function setOn(value) {
    on = value;
    if (on) schedule();
    else clear();
  }

  const store = typeof chrome !== 'undefined' && chrome.storage ? chrome.storage : null;
  if (store) {
    store.local.get('on').then(({ on: saved = true }) => setOn(saved));
    store.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.on) setOn(changes.on.newValue !== false);
    });
  }
  start();
})();
