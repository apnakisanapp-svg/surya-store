/* Customer-side sounds. Small, quiet, made live by the browser (see sfx-engine.js).
   Rules: nothing plays until the person has tapped once (browser rule), never on a hidden tab, the person can switch it off,
   and slow phones (lite mode) only get the important ones. */
import { BOOT, ls } from './core.js';
import { SOUNDS, EVENTS, VOLUMES, LITE_OK, defaultMap, render, startHum } from './sfx-engine.js';

let ctx = null; const last = {}; let humStop = null;
const DEF = defaultMap();
const cfg = () => BOOT.sound || { enabled: false, volume: 'low', map: {} };
const reduced = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch { return false; } };
export const soundOn = () => { const u = ls.get('sy_sound'); return u === 'on' ? true : u === 'off' ? false : (cfg().enabled !== false && !reduced()); };
export const setSound = on => { ls.set('sy_sound', on ? 'on' : 'off'); if (on) { unlock(); play('success'); } };
function unlock() { try { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); } if (ctx.state === 'suspended') ctx.resume(); } catch { ctx = null; } }
['pointerdown', 'keydown', 'touchstart'].forEach(n => addEventListener(n, unlock, { capture: true, passive: true }));

const lite = () => document.documentElement.classList.contains('lite');
const pick = ev => { const m = cfg().map || {}; return m[ev] || DEF[ev]; };
const allowed = ev => ctx && soundOn() && !document.hidden && (!lite() || LITE_OK.includes(ev));

/* play(eventId, pitch?)  e.g. play('atc'), play('qty', .78) */
export function play(ev, pitch = 1) {
  try {
    if (!allowed(ev)) return; const id = pick(ev); if (!id || id === 'off' || !SOUNDS[id]) return;
    const n = performance.now(); if (last[ev] && n - last[ev] < 40) return; last[ev] = n;
    render(ctx, id, VOLUMES[cfg().volume] || VOLUMES.low, pitch);
  } catch { /* sound is optional, never break the page */ }
}
/* hold button: a rising hum while held. */
export function holdStart(ms) { try { holdStop(); if (!allowed('hold') || pick('hold') === 'off') return; humStop = startHum(ctx, VOLUMES[cfg().volume] || VOLUMES.low, ms); } catch { /* */ } }
export function holdStop() { try { if (humStop) humStop(); } catch { /* */ } humStop = null; }
