/* The "order placed" moment: a calm glass screen, a green tick that draws itself, "Order placed" appearing word by word,
   the total counting up, then the tick glides up into its place on the page. About 2.3 seconds. Tap anywhere to skip.
   Slow phones get a short, simple version. Reduced-motion users get none (the page just shows). */
import { h, money } from './core.js';
import { play } from './sfx.js';

const SVG = '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="sxg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fb98a"/><stop offset="1" stop-color="#2f7bf0"/></linearGradient></defs><circle class="sx-bg" cx="60" cy="60" r="52"/><circle class="sx-c" cx="60" cy="60" r="52"/><path class="sx-t" d="M37 62l16 16 31-34"/></svg>';
const reduced = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch { return false; } };

export function orderMoment({ total, number, target, label = 'Order placed' }) {
  return new Promise(done => {
    if (reduced() || !document.body.animate) { done(); return; }
    const lite = document.documentElement.classList.contains('lite');
    const words = label.split(' ').map((w, i) => h('span', { class: 'sx-w', style: { animationDelay: (.85 + i * .1) + 's' } }, w));
    const amt = h('div', { class: 'sx-amt' }, money(0)), sub = h('div', { class: 'sx-sub' }, number ? 'Order ' + number : '');
    const disc = h('div', { class: 'sx-disc' }); disc.innerHTML = SVG;
    const ring = h('i', { class: 'sx-ring' }), ring2 = h('i', { class: 'sx-ring r2' });
    const wrap = h('div', { class: 'sx-dwrap' }, ring, ring2, disc);
    const root = h('div', { class: 'sx' + (lite ? ' lite' : ''), role: 'status', 'aria-live': 'polite' }, h('div', { class: 'sx-in' }, wrap, h('h2', { class: 'sx-h' }, words), amt, sub));
    document.body.append(root); const prevOv = document.body.style.overflow; document.body.style.overflow = 'hidden';
    let ended = false, raf = 0;
    const finish = () => { if (ended) return; ended = true; cancelAnimationFrame(raf); clearTimeout(t1); clearTimeout(t2); document.body.style.overflow = prevOv; root.remove(); done(); };
    const land = () => {
      if (ended) return;
      const tg = typeof target === 'function' ? target() : target, a = disc.getBoundingClientRect();
      root.classList.add('sx-out');
      if (tg && !lite) {
        const b = tg.getBoundingClientRect(), dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2), sc = b.width / a.width;
        const an = wrap.animate([{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px) scale(${sc})` }], { duration: 560, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
        an.onfinish = finish;
      } else setTimeout(finish, 300);
    };
    // count the total up
    const T = Math.max(0, Number(total) || 0), t0 = performance.now() + 950, D = 750;
    if (!lite && T) { const step = n => { const p = Math.min(1, Math.max(0, (n - t0) / D)); amt.textContent = money(Math.round(T * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); } else amt.textContent = T ? money(T) : '';
    const t1 = setTimeout(() => play('success'), lite ? 150 : 480);
    const t2 = setTimeout(land, lite ? 900 : 2150);
    root.addEventListener('pointerdown', () => { clearTimeout(t2); amt.textContent = T ? money(T) : ''; land(); }, { once: true });
  });
}
/* a few fine specks of light around the tick (not cartoon confetti) */
export function specks(anchor, n = 14) {
  if (!anchor || !anchor.animate || document.documentElement.classList.contains('lite') || reduced()) return;
  const r = anchor.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2, box = h('div', { class: 'sx-spk', 'aria-hidden': 'true' }); document.body.append(box);
  const cols = ['#3fb98a', '#6ec6ff', '#2f7bf0', '#ffffff', '#9be3c4'];
  for (let i = 0; i < n; i++) {
    const p = h('i', { style: { left: ox + 'px', top: oy + 'px', background: cols[i % cols.length], width: (3 + Math.random() * 3) + 'px', height: (3 + Math.random() * 3) + 'px' } }); box.append(p);
    const a = (i / n) * Math.PI * 2 + Math.random() * .5, d = 70 + Math.random() * 60;
    p.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d * .7}px),calc(-50% + ${Math.sin(a) * d * .7}px)) scale(1)`, opacity: 1, offset: .3 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d + 14}px)) scale(.4)`, opacity: 0 }], { duration: 1100 + Math.random() * 300, delay: 500, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
  }
  setTimeout(() => box.remove(), 2200);
}
