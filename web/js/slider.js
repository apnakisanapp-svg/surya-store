/* Slide-to-confirm control (used for the final "place order" step).
   onConfirm() runs once the puck reaches the end. It must return true when the order went through
   (the slider stays locked while the page changes) or false when it did not (the puck springs back).
   Keyboard / screen readers: focus the slider and press Enter, Space or the right arrow. */
import { h } from './core.js';
import { play } from './sfx.js';

const ARROW = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const TICK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

export function slideConfirm({ label, onConfirm }) {
  const txt = () => h('span', { class: 'slc-t' }, label);
  const fill = h('div', { class: 'slc-fill' }, h('div', { class: 'slc-txt' }, txt()));
  const base = h('div', { class: 'slc-txt' }, txt());
  const puck = h('div', { class: 'slc-puck' }); puck.innerHTML = ARROW;
  const root = h('div', { class: 'slc', role: 'slider', tabindex: '0', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, base, fill, puck);
  const setLabel = t => root.querySelectorAll('.slc-t').forEach(e => { e.textContent = t; });
  let max = 0, x = 0, startX = 0, drag = false, locked = false;
  const PW = 48, PAD = 5, DONE = 0.88;
  const measure = () => { max = Math.max(0, root.clientWidth - PW - PAD * 2); root.style.setProperty('--w', root.clientWidth + 'px'); };
  let lastStep = 0;
  const paint = v => { x = Math.max(0, Math.min(max, v)); const p = max ? x / max : 0; const stp = Math.floor(p * 4); if (drag && stp > lastStep && stp < 4) play('slide'); lastStep = drag ? stp : 0; puck.style.transform = `translateX(${x}px)`; fill.style.width = (x + PW + PAD * 2 - 4) + 'px'; base.style.opacity = String(Math.max(0, 1 - p * 1.6)); base.style.transform = `translateX(${p * 18}px)`; root.setAttribute('aria-valuenow', String(Math.round(p * 100))); };
  const back = () => { root.classList.add('is-back'); paint(0); fill.style.width = '0px'; base.style.opacity = '1'; base.style.transform = ''; setTimeout(() => root.classList.remove('is-back'), 420); };
  const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch {} };
  async function complete() {
    if (locked) return; locked = true; measure();
    root.classList.add('is-back', 'done'); paint(max); fill.style.width = '100%'; buzz(18); play('place');
    root.setAttribute('aria-busy', 'true'); setLabel('Placing order…'); root.classList.add('is-load');
    let ok = false; try { ok = await onConfirm(); } catch { ok = false; }
    if (ok) { // "Done" is shown only when the order really went through
      root.classList.remove('is-load'); root.classList.add('slc-ok'); puck.innerHTML = TICK; setLabel('Done');
      if (typeof ok === 'function') { await new Promise(r => setTimeout(r, document.documentElement.classList.contains('lite') ? 250 : 750)); ok(); }
      return; // page is moving on
    }
    locked = false; root.classList.remove('done', 'is-load', 'slc-ok'); setLabel(label); root.removeAttribute('aria-busy'); puck.innerHTML = ARROW; root.classList.add('shake'); setTimeout(() => root.classList.remove('shake'), 450); back();
  }
  puck.addEventListener('pointerdown', e => { if (locked) return; measure(); drag = true; startX = e.clientX - x; root.classList.remove('is-back'); root.classList.add('is-drag'); try { puck.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); });
  puck.addEventListener('pointermove', e => { if (!drag) return; paint(e.clientX - startX); });
  const end = () => { if (!drag) return; drag = false; root.classList.remove('is-drag'); if (max && x / max >= DONE) complete(); else back(); };
  puck.addEventListener('pointerup', end); puck.addEventListener('pointercancel', end);
  root.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); complete(); } });
  requestAnimationFrame(measure); window.addEventListener('resize', measure);
  return root;
}
