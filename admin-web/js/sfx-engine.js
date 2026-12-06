/* SURYA sound engine: every sound is made live by the browser (WebAudio). No audio files.
   The SAME file is copied to admin-web/js/sfx-engine.js so the admin can preview exactly what customers hear.
   (A test checks that both copies are identical.)

   A sound is a list of parts:
     [wave, fromHz, toHz, startSec, lengthSec, loudness 0..1]      a tone that glides from one pitch to another
     ['n', centreHz, 0, startSec, lengthSec, loudness]             a short burst of filtered noise (clicks, swooshes)  */

export const SOUNDS = {
  /* add to cart */
  pop:     { label: 'Pop',            n: [['sine', 420, 780, 0, .12, .9]] },
  bubble:  { label: 'Bubble',         n: [['sine', 300, 900, 0, .14, .8], ['sine', 500, 1100, .05, .1, .45]] },
  tap:     { label: 'Soft tap',       n: [['triangle', 900, 700, 0, .06, .7]] },
  /* wishlist */
  tink:    { label: 'Tink',           n: [['sine', 1320, 1320, 0, .12, .7], ['sine', 1980, 1980, .01, .1, .28]] },
  heart:   { label: 'Two-note heart', n: [['sine', 520, 520, 0, .1, .7], ['sine', 780, 780, .09, .14, .7]] },
  pluck:   { label: 'Pluck',          n: [['triangle', 660, 330, 0, .15, .8]] },
  /* small clicks (qty, slider ticks, tabs, copy) */
  tick:    { label: 'Tick',           n: [['triangle', 1100, 1100, 0, .04, .6]] },
  click:   { label: 'Click',          n: [['n', 2400, 0, 0, .025, .6], ['triangle', 900, 900, 0, .03, .3]] },
  soft:    { label: 'Soft',           n: [['sine', 700, 700, 0, .05, .5]] },
  tik:     { label: 'Tik (copy)',     n: [['triangle', 1500, 1200, 0, .07, .7]] },
  /* slide to confirm: order placed */
  thunk:   { label: 'Glass thunk',    n: [['sine', 180, 70, 0, .22, 1], ['n', 900, 0, 0, .04, .3], ['sine', 1760, 1760, .08, .3, .35]] },
  lock:    { label: 'Lock click',     n: [['square', 300, 300, 0, .04, .35], ['sine', 160, 60, .03, .2, .9]] },
  swoosh:  { label: 'Swoosh + ting',  n: [['n', 1400, 0, 0, .18, 1.6], ['sine', 1320, 1320, .12, .3, .5]] },
  /* order success */
  chime:   { label: 'Premium chime',  n: [['sine', 523.25, 523.25, 0, .5, .7], ['sine', 659.25, 659.25, .12, .5, .7], ['sine', 783.99, 783.99, .24, .55, .7], ['sine', 1046.5, 1046.5, .36, .7, .6]] },
  bright:  { label: 'Bright pay-ding', n: [['sine', 783.99, 783.99, 0, .2, .7], ['triangle', 783.99, 783.99, 0, .2, .3], ['sine', 1046.5, 1046.5, .14, .55, .8], ['triangle', 1046.5, 1046.5, .14, .4, .3]] },
  sparkle: { label: 'Sparkle',        n: [['sine', 1046.5, 1046.5, 0, .25, .55], ['sine', 1318.5, 1318.5, .07, .25, .55], ['sine', 1568, 1568, .14, .25, .55], ['sine', 2093, 2093, .21, .45, .5]] },
  bell:    { label: 'Temple bell',    n: [['sine', 880, 880, 0, .9, .75], ['sine', 2217, 2217, 0, .5, .22], ['sine', 1318, 1318, 0, .6, .25]] },
  soft3:   { label: 'Soft 3 notes',   n: [['triangle', 523.25, 523.25, 0, .3, .6], ['triangle', 783.99, 783.99, .13, .3, .6], ['triangle', 1046.5, 1046.5, .26, .6, .65]] },
  /* payment details sent */
  ding2:   { label: 'Ding-ding',      n: [['sine', 988, 988, 0, .25, .7], ['sine', 1319, 1319, .16, .4, .7]] },
  pay:     { label: 'Pay-pay',        n: [['triangle', 659, 659, 0, .15, .7], ['triangle', 880, 880, .12, .3, .7]] },
  ping:    { label: 'Single ping',    n: [['sine', 1568, 1568, 0, .35, 1.2]] },
  /* hold to confirm finished */
  done:    { label: 'Soft done',      n: [['sine', 523, 523, 0, .15, .6], ['sine', 784, 784, .1, .3, .65]] },
  heavy:   { label: 'Heavy done',     n: [['sine', 200, 90, 0, .25, 1], ['sine', 880, 880, .05, .3, .35]] },
  /* share */
  whoosh:  { label: 'Whoosh',         n: [['n', 1200, 0, 0, .2, 3]] },
  /* error */
  buzz:    { label: 'Buzz',           n: [['square', 220, 200, 0, .12, .35], ['square', 196, 180, .13, .12, .35]] },
  thud:    { label: 'Thud',           n: [['sine', 150, 100, 0, .2, .9]] },
  nope:    { label: 'Nope',           n: [['triangle', 330, 260, 0, .1, .7], ['triangle', 260, 200, .11, .14, .7]] },
  /* admin: new order arrived */
  nbell:   { label: 'Double bell',    n: [['sine', 880, 880, 0, .8, .7], ['sine', 1760, 1760, 0, .5, .22], ['sine', 880, 880, .45, .8, .7], ['sine', 1760, 1760, .45, .5, .22]] },
  kaching: { label: 'Ka-ching',       n: [['n', 3000, 0, 0, .05, .5], ['sine', 1568, 1568, .04, .5, .6], ['sine', 2093, 2093, .12, .7, .6]] },
  marimba: { label: 'Marimba run',    n: [['triangle', 523, 523, 0, .2, .7], ['triangle', 659, 659, .1, .2, .7], ['triangle', 784, 784, .2, .2, .7], ['triangle', 1046, 1046, .3, .45, .75]] },
};

/* where each sound is used. "options" are the choices the owner can test and pick; "off" is always allowed. */
export const EVENTS = [
  { id: 'atc',     label: 'Add to cart',               where: 'Customer taps Add to cart',            def: 'pop',    options: ['pop', 'bubble', 'tap'] },
  { id: 'wish',    label: 'Wishlist heart',            where: 'Heart turned on',                      def: 'tink',   options: ['tink', 'heart', 'pluck'] },
  { id: 'qty',     label: 'Quantity + / −',            where: 'Plus or minus button (pitch goes up or down)', def: 'tick', options: ['tick', 'click', 'soft'] },
  { id: 'slide',   label: 'Slider ticks',              where: 'While sliding to confirm (at 25%, 50%, 75%)', def: 'soft', options: ['soft', 'tick'] },
  { id: 'place',   label: 'Slide complete (order placed)', where: 'Slider reaches the end',          def: 'thunk',  options: ['thunk', 'lock', 'swoosh'] },
  { id: 'success', label: 'Order success',             where: 'Thank-you screen after an order',      def: 'chime',  options: ['chime', 'bright', 'sparkle', 'bell', 'soft3'] },
  { id: 'utr',     label: 'Payment details sent',      where: 'After the customer sends UTR / screenshot', def: 'ding2', options: ['ding2', 'pay', 'ping'] },
  { id: 'hold',    label: 'Hold to confirm: done',     where: 'Hold-to-cancel or remove finished',    def: 'done',   options: ['done', 'heavy'] },
  { id: 'copy',    label: 'Copy',                      where: 'UPI id or coupon copied',              def: 'tik',    options: ['tik', 'soft', 'click'] },
  { id: 'share',   label: 'Share',                     where: 'Share bubbles open',                   def: 'whoosh', options: ['whoosh', 'soft'] },
  { id: 'error',   label: 'Error',                     where: 'Something went wrong (red message)',   def: 'buzz',   options: ['buzz', 'thud', 'nope'] },
  { id: 'tab',     label: 'Bottom menu tab',           where: 'Tapping Home / Shop / Orders / Cart / Account', def: 'tick', options: ['tick', 'soft', 'click'] },
];
export const ADMIN_EVENT = { id: 'neworder', label: 'New order alert (admin)', where: 'Plays in this admin panel when a new order arrives', def: 'nbell', options: ['nbell', 'kaching', 'marimba'] };
export const VOLUMES = { low: .16, normal: .32, loud: .55 };
/* these still play on slow phones (lite mode); the small ones do not */
export const LITE_OK = ['place', 'success', 'error', 'utr', 'hold'];

export function defaultMap() { const m = {}; for (const e of EVENTS) m[e.id] = e.def; m[ADMIN_EVENT.id] = ADMIN_EVENT.def; return m; }

const bus = new WeakMap(); // one compressor + noise buffer per audio context
function chain(ctx) {
  let c = bus.get(ctx);
  if (!c) {
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(ctx.destination);
    const len = Math.floor(ctx.sampleRate * .35), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    c = { comp, noise: buf }; bus.set(ctx, c);
  }
  return c;
}

/* play one sound. vol is the master level (0..1), pitch multiplies every tone (used for qty up / down). Returns how long it lasts (sec). */
export function render(ctx, sound, vol, pitch = 1, at) {
  const S = typeof sound === 'string' ? SOUNDS[sound] : sound; if (!S) return 0;
  const { comp, noise } = chain(ctx), t0 = (at == null ? ctx.currentTime : at) + .005; let end = 0;
  for (const [w, f0, f1, st, len, g] of S.n) {
    const a = t0 + st, peak = Math.max(.0002, g * vol), z = a + len;
    const env = ctx.createGain(); env.gain.setValueAtTime(.0001, a); env.gain.exponentialRampToValueAtTime(peak, a + Math.min(.008, len / 3)); env.gain.exponentialRampToValueAtTime(.0001, z);
    if (w === 'n') {
      const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(); src.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = f0 * pitch; bp.Q.value = 1.1;
      src.connect(bp); bp.connect(env); env.connect(comp); src.start(a); src.stop(z + .02);
    } else {
      const o = ctx.createOscillator(); o.type = w; o.frequency.setValueAtTime(f0 * pitch, a); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1 * pitch, z);
      o.connect(env); env.connect(comp); o.start(a); o.stop(z + .02);
    }
    end = Math.max(end, st + len);
  }
  return end;
}

/* a low hum that rises while a hold button is held. Call the returned function to stop it. */
export function startHum(ctx, vol, ms = 900) {
  const { comp } = chain(ctx), t = ctx.currentTime, o = ctx.createOscillator(), env = ctx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(330, t + ms / 1000);
  env.gain.setValueAtTime(.0001, t); env.gain.exponentialRampToValueAtTime(Math.max(.0002, .5 * vol), t + .12);
  o.connect(env); env.connect(comp); o.start(t);
  return () => { const n = ctx.currentTime; try { env.gain.cancelScheduledValues(n); env.gain.setValueAtTime(Math.max(.0002, env.gain.value), n); env.gain.exponentialRampToValueAtTime(.0001, n + .08); o.stop(n + .1); } catch { /* already stopped */ } };
}
