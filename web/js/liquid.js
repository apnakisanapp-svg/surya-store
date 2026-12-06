/* Liquid-glass bars. On Chromium browsers (Chrome / Edge / Samsung, i.e. most Android phones) the bars bend what is behind
   their edges like real glass and split a tiny bit of light into colours. Other browsers (iPhone Safari, Firefox) keep the
   frosted-glass look from liquid.css, which works everywhere. Slow phones (lite mode) never get the heavy part.            */
const NS = 'http://www.w3.org/2000/svg';
const isChromium = () => {
  try {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/.test(ua)) return false;                     // every iOS browser is WebKit underneath
    const b = navigator.userAgentData && navigator.userAgentData.brands;
    return b ? b.some(x => /Chromium/i.test(x.brand)) : /Chrome\//.test(ua) && !/Edg\/|OPR\//.test(ua) ? true : /Chrome\//.test(ua);
  } catch { return false; }
};
const enabled = () => isChromium() && !document.documentElement.classList.contains('lite') && !(navigator.connection && navigator.connection.saveData) && !matchMedia('(prefers-reduced-motion:reduce)').matches;

/* a "lens" picture: grey in the middle (no bend), brighter/darker red and green toward the edges (bend) */
function lensMap(W, H, edge, ax, ay) {
  const R = v => Math.round(Math.max(0, Math.min(255, v))), mid = 128, ex = Math.min(.5, edge / W), ey = Math.min(.5, edge / H);
  const svg = `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
<linearGradient id="x" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="rgb(${R(mid + ax)},0,0)"/><stop offset="${ex}" stop-color="rgb(${mid},0,0)"/><stop offset="${1 - ex}" stop-color="rgb(${mid},0,0)"/><stop offset="1" stop-color="rgb(${R(mid - ax)},0,0)"/></linearGradient>
<linearGradient id="y" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="rgb(0,${R(mid + ay)},0)"/><stop offset="${ey}" stop-color="rgb(0,${mid},0)"/><stop offset="${1 - ey}" stop-color="rgb(0,${mid},0)"/><stop offset="1" stop-color="rgb(0,${R(mid - ay)},0)"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="#000"/><rect width="${W}" height="${H}" fill="url(#x)" style="mix-blend-mode:screen"/><rect width="${W}" height="${H}" fill="url(#y)" style="mix-blend-mode:screen"/></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function ensureDefs() {
  let s = document.getElementById('sy-lq-defs');
  if (!s) { s = document.createElementNS(NS, 'svg'); s.id = 'sy-lq-defs'; s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.setAttribute('aria-hidden', 'true'); s.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none'; s.appendChild(document.createElementNS(NS, 'defs')); document.body.appendChild(s); }
  return s.firstChild;
}
/* the filter: bend the backdrop with the lens, once per colour with a slightly different strength, then add the three together */
function setFilter(id, W, H, { edge, ax, ay, scale, spread }) {
  const defs = ensureDefs(); let f = defs.querySelector('#' + id); if (f) f.remove();
  f = document.createElementNS(NS, 'filter'); f.id = id; f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('primitiveUnits', 'userSpaceOnUse');
  f.setAttribute('x', '0'); f.setAttribute('y', '0'); f.setAttribute('width', W); f.setAttribute('height', H); f.setAttribute('color-interpolation-filters', 'sRGB');
  const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); f.appendChild(e); return e; };
  const img = el('feImage', { x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none', result: 'map' }); img.setAttribute('href', lensMap(W, H, edge, ax, ay));
  const ch = (name, mul, m) => { el('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: (scale * mul).toFixed(2), xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' + name }); el('feColorMatrix', { in: 'd' + name, type: 'matrix', values: m, result: name }); };
  ch('r', 1 + spread, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'); ch('g', 1, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'); ch('b', 1 - spread, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0');
  el('feBlend', { in: 'r', in2: 'g', mode: 'screen', result: 'rg' }); el('feBlend', { in: 'rg', in2: 'b', mode: 'screen' });
  defs.appendChild(f);
}
const SPEC = {
  'sy-lq-bar': { sel: '.bbar', edge: 24, ax: 90, ay: 90, scale: 30, spread: .14 },
  'sy-lq-hdr': { sel: '.hdr.glass', edge: 14, ax: 0, ay: 70, scale: 18, spread: .14 },
};
export function startLiquid() {
  const root = document.documentElement;
  if (!enabled()) return;
  root.classList.add('lq-on');
  const sizes = {}, apply = () => {
    for (const [id, c] of Object.entries(SPEC)) {
      const el = document.querySelector(c.sel); if (!el) continue; const r = el.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
      if (W < 40 || H < 20) continue; const k = W + 'x' + H; if (sizes[id] === k) continue; sizes[id] = k; setFilter(id, W, H, c);
    }
  };
  let t = 0; const later = () => { clearTimeout(t); t = setTimeout(apply, 60); };
  const ro = new ResizeObserver(later), watch = () => { for (const c of Object.values(SPEC)) { const el = document.querySelector(c.sel); if (el && !el.__lq) { el.__lq = 1; ro.observe(el); } } apply(); };
  watch(); new MutationObserver(watch).observe(document.body, { childList: true });
  addEventListener('resize', later);
}
/* a thin band of light slides across the glass as the page scrolls (set once per frame, costs almost nothing) */
export function startSheen() {
  if (document.documentElement.classList.contains('lite')) return;
  let ticking = false;
  const set = () => { ticking = false; const y = (scrollY || 0); document.documentElement.style.setProperty('--lq-x', (((y * .18) % 220) - 60).toFixed(1) + '%'); };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(set); } }, { passive: true }); set();
}
