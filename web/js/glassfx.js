/* Glass micro-interactions: share bloom and copy confirmation. (Stepper roll lives in motion.js, hold-to-delete in core.js.) */
import { h, toast, t } from './core.js';
import { play } from './sfx.js';

const lite = () => document.documentElement.classList.contains('lite');
const svg = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', '22'); s.setAttribute('height', '22'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); return s; };
const IC = {
  wa: 'M4 20l1.3-4.2A8 8 0 1112 20a8 8 0 01-3.6-.9L4 20zM9 9c0 3 3 6 6 6l1.2-1.5-2-1-1 .6a4 4 0 01-1.8-1.8l.6-1-1-2L9 9z',
  tg: 'M21 4L3 11l6 2.5L11 20l3-4.5 5 3.5L21 4zM9 13.5L19 6',
  cp: 'M9 9h10v11H9zM5 15V4h10',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
};

/* ---- copy: a small glass "Copied" pill pops out of the thing you tapped ---- */
export async function copyFx(text, anchor) {
  play('copy');
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch { /* blocked */ }
  if (!ok) { toast(t('copied')); return false; }
  if (!anchor || !anchor.getBoundingClientRect || !document.body.animate || lite()) { toast(t('copied')); return true; }
  const r = anchor.getBoundingClientRect();
  const pill = h('div', { class: 'cpfx', role: 'status' }, svg('M5 12.5l4.5 4.5L19 7.5'), h('span', null, t('copied')));
  pill.style.left = Math.max(70, Math.min(innerWidth - 70, r.left + r.width / 2)) + 'px'; pill.style.top = Math.max(60, r.top - 6) + 'px';
  document.body.append(pill);
  const a = pill.animate([{ transform: 'translate(-50%,0) scale(.55)', opacity: 0 }, { transform: 'translate(-50%,-16px) scale(1.08)', opacity: 1, offset: .35 }, { transform: 'translate(-50%,-22px) scale(1)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-34px) scale(.96)', opacity: 0 }], { duration: 1300, easing: 'cubic-bezier(.2,.8,.3,1)' });
  a.onfinish = () => pill.remove();
  if (anchor.animate) anchor.animate([{ transform: 'scale(1)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 260 });
  return true;
}

/* ---- share bloom: round glass buttons bud out of the share button ---- */
let openBloom = null;
export function shareBloom(anchor, { url, title }) {
  if (openBloom) { openBloom(); return; }
  play('share');
  const text = (title ? title + ' - ' : '') + url;
  const items = [
    { k: 'wa', label: 'WhatsApp', ic: IC.wa, go: () => window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener') },
    { k: 'tg', label: 'Telegram', ic: IC.tg, go: () => window.open('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(title || ''), '_blank', 'noopener') },
    { k: 'cp', label: 'Copy link', ic: IC.cp, go: () => copyFx(url, anchor) },
  ];
  if (navigator.share) items.push({ k: 'mo', label: 'More', ic: IC.more, go: () => navigator.share({ title, url }).catch(() => {}) });
  const wrap = h('div', { class: 'shb', role: 'menu', 'aria-label': t('share') });
  const r = anchor.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, W = 46;
  const n = items.length, GAP = 56, down = cy + n * GAP + W / 2 < innerHeight - 110; // a neat column budding down (or up when there is no room)
  const btns = items.map((it, i) => {
    let dx = -i * 4, dy = (down ? 1 : -1) * (i + 1) * GAP;
    const left = Math.max(8, Math.min(innerWidth - W - 8, cx + dx - W / 2)); dx = left + W / 2 - cx;
    const b = h('button', { class: 'shb-i shb-' + it.k, type: 'button', role: 'menuitem', 'aria-label': it.label, title: it.label }, svg(it.ic));
    b.style.left = (cx - W / 2) + 'px'; b.style.top = (cy - W / 2) + 'px';
    b.addEventListener('click', () => { it.go(); closeB(); });
    wrap.append(b); return { b, dx, dy };
  });
  document.body.append(wrap);
  let gone = false;
  function closeB() {
    if (gone) return; gone = true; openBloom = null;
    document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', esc); removeEventListener('scroll', closeB, true);
    if (!wrap.animate || lite()) { wrap.remove(); return; }
    btns.forEach(({ b, dx, dy }, i) => b.animate([{ transform: `translate(${dx}px,${dy}px) scale(1)`, opacity: 1 }, { transform: 'translate(0,0) scale(.3)', opacity: 0 }], { duration: 200, delay: i * 20, fill: 'forwards', easing: 'cubic-bezier(.4,0,.8,.6)' }));
    setTimeout(() => wrap.remove(), 320);
  }
  const outside = e => { if (!wrap.contains(e.target) && !anchor.contains(e.target)) closeB(); };
  const esc = e => { if (e.key === 'Escape') closeB(); };
  openBloom = closeB;
  setTimeout(() => { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', esc); addEventListener('scroll', closeB, true); }, 0);
  if (!wrap.animate || lite()) { btns.forEach(({ b, dx, dy }) => { b.style.transform = `translate(${dx}px,${dy}px)`; }); return; }
  btns.forEach(({ b, dx, dy }, i) => b.animate([{ transform: 'translate(0,0) scale(.25)', opacity: 0 }, { transform: `translate(${dx * 1.12}px,${dy * 1.12}px) scale(1.1)`, opacity: 1, offset: .65 }, { transform: `translate(${dx}px,${dy}px) scale(1)`, opacity: 1 }], { duration: 520, delay: i * 55, fill: 'forwards', easing: 'cubic-bezier(.2,.8,.3,1)' }));
}
