/* Admin > Sound: test every sound, choose which one plays where, set volume, reset to the default set.
   Uses its own engine copy (sfx-engine.js) so what you hear here is exactly what customers hear. */
import { h, clear, api, toast, card, pageHead, busy, confirmBox } from './lib.js';
import { reg } from './router.js';
import { SOUNDS, EVENTS, ADMIN_EVENT, VOLUMES, defaultMap, render } from './sfx-engine.js';

let ctx = null;
const audio = () => { try { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { ctx = null; } return ctx; };
export function playSound(id, volKey, pitch) { const c = audio(); if (!c || !id || id === 'off') return; try { render(c, id, VOLUMES[volKey] || VOLUMES.low, pitch || 1); } catch { /* sound is optional */ } }
document.addEventListener('pointerdown', () => { audio(); }, { once: true, capture: true });

/* current saved choice, shared with the new-order alert in main.js */
export const snd = { cfg: null };
export async function loadSound() { try { const r = await api('/settings'); snd.cfg = r.values.sound; } catch { /* ignore */ } return snd.cfg; }
export function newOrderAlert() { const c = snd.cfg; if (!c || !c.admin_alert) return; playSound((c.map && c.map[ADMIN_EVENT.id]) || ADMIN_EVENT.def, c.volume); }

reg(/^\/sounds$/, async v => {
  const cfg = await loadSound() || { enabled: false, volume: 'low', admin_alert: true, map: {} };
  const def = defaultMap(), state = { enabled: cfg.enabled === true, volume: cfg.volume || 'low', admin_alert: cfg.admin_alert !== false, map: { ...def, ...(cfg.map || {}) } };
  const dirty = h('span', { class: 'muted small' });
  const mark = () => { dirty.textContent = 'Changes not saved yet'; };
  const box = h('div', { class: 'stack' });

  const volBtns = Object.keys(VOLUMES).map(k => h('button', { class: 'btn' + (state.volume === k ? ' primary' : ''), onclick: () => { state.volume = k; mark(); paint(); playSound(state.map.success, k); } }, { low: 'Low (recommended)', normal: 'Normal', loud: 'Loud' }[k]));
  const toggle = (label, key, note) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!state[key], onchange: e => { state[key] = e.target.checked; mark(); } }), h('span', null, label, note ? h('div', { class: 'muted small' }, note) : null));

  const row = e => {
    const sel = h('select', { class: 'inp', style: { minWidth: '190px' }, onchange: ev => { state.map[e.id] = ev.target.value; mark(); paintRowBadge(); } },
      ...e.options.map(o => h('option', { value: o, selected: state.map[e.id] === o }, SOUNDS[o].label + (o === e.def ? '  (default)' : ''))), h('option', { value: 'off', selected: state.map[e.id] === 'off' }, 'No sound'));
    const pitch = e.id === 'qty' ? 1 : 1;
    const play = h('button', { class: 'btn', 'aria-label': 'Test ' + e.label, onclick: () => { playSound(sel.value, state.volume, pitch); if (e.id === 'qty') setTimeout(() => playSound(sel.value, state.volume, .78), 180); if (e.id === 'slide') [0, 140, 280].forEach(t => setTimeout(() => playSound(sel.value, state.volume), t)); } }, '▶ Test');
    const paintRowBadge = () => {};
    return h('div', { class: 'row', style: { justifyContent: 'space-between', gap: '12px', padding: '10px 0', borderTop: '1px solid var(--line, #e6e9ef)', flexWrap: 'wrap' } },
      h('div', { style: { flex: '1 1 220px' } }, h('b', null, e.label), h('div', { class: 'muted small' }, e.where)), h('div', { class: 'row', style: { gap: '8px' } }, sel, play));
  };

  function paint() {
    clear(box);
    box.append(
      card('Basics',
        toggle('Customer site par sounds ON', 'enabled', 'Abhi default OFF hai. Naya sound pack pasand aane par hi ON karna. Customer ko koi sound button nahi dikhta.'),
        h('div', { class: 'muted small', style: { margin: '12px 0 6px' } }, 'Volume (tap karke sun lo)'), h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } }, volBtns),
        h('div', { style: { marginTop: '14px' } }, toggle('New order alert in this admin', 'admin_alert', 'Jab naya order aata hai aur admin khula hai, ye awaaz bajti hai. (Phone ki push notification ki awaaz alag hai, wo phone khud bajata hai.)'))),
      card('Kahan kaunsi awaaz', h('div', { class: 'muted small', style: { marginBottom: '6px' } }, 'Har jagah ke liye options hain. ▶ Test dabao, jo achhi lage wo chuno, phir Save.'), ...EVENTS.map(row)),
      card('Admin ki awaaz', row(ADMIN_EVENT)),
      h('div', { class: 'row', style: { gap: '10px', flexWrap: 'wrap' } },
        h('button', { class: 'btn primary', onclick: async e => { try { await busy(e.currentTarget, () => api('/settings/sound', { method: 'PUT', body: { enabled: state.enabled, volume: state.volume, admin_alert: state.admin_alert, map: state.map } })); snd.cfg = { ...state }; dirty.textContent = ''; toast('Saved ✓'); } catch (x) { toast(x.message, true); } } }, 'Save'),
        h('button', { class: 'btn', onclick: async () => { if (!await confirmBox({ title: 'Default par wapas?', text: 'Saari awaazein, volume aur ON/OFF wapas default set par chali jayengi.', ok: 'Reset', cancel: 'Rehne do' })) return; state.enabled = false; state.volume = 'low'; state.admin_alert = true; state.map = { ...def }; mark(); paint(); toast('Default set laga diya. Save dabana mat bhoolna.'); } }, 'Reset to default'),
        h('button', { class: 'btn', onclick: () => { const ids = ['place', 'success', 'utr', 'error']; ids.forEach((k, i) => setTimeout(() => playSound(state.map[k], state.volume), i * 1100)); } }, '▶ Play order journey'),
        dirty));
  }
  v.append(pageHead('Sounds'), box); paint();
});
