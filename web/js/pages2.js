import { settingsCard } from './notif.js';
import { attr as trackAttr } from './track.js';
import { BOOT, h, $, $$, clear, icon, t, tr, lang, bus, api, money, cart, wish, me, ls, toast, modal, nav, route, setTitle, reveal, sid, buyItem, confirmBox, guardWatch, guardOff, wasBack, draft, afterLogin, slideIn, glassSelect } from './core.js';
import { productCard, skeletons, lineEl, shipBar, priceNow, syncFromPrice } from './ui.js';
import { faqList } from './pages1.js';
import { slideConfirm } from './slider.js';
import { play } from './sfx.js';
import { orderMoment, specks } from './moment.js';
import { copyFx } from './glassfx.js';

const gwrap = (...k) => h('div', { class: 'wrap gpage', style: { paddingTop: '28px', paddingBottom: '20px' } }, h('i', { class: 'g-orb a' }), h('i', { class: 'g-orb b' }), ...k);
const wrap = (...k) => h('div', { class: 'wrap', style: { paddingTop: '28px', paddingBottom: '20px' } }, ...k);
const field = (label, input, err) => h('label', { class: 'field' }, h('span', null, label), input, err);
const busy = async (btn, fn) => { btn.classList.add('is-busy'); try { return await fn(); } finally { btn.classList.remove('is-busy'); } };

/* ================= CART PAGE ================= */
route(/^\/cart$/, async view => {
  setTitle(t('cart'));
  const box = h('div'); view.append(wrap(h('h1', { class: 'h1', style: { fontSize: 'clamp(1.8rem,5vw,2.8rem)', marginBottom: '20px' } }, t('cart')), box));
  let coupon = ls.get('sy_coupon', '');
  let seq = 0, shown = false;
  async function refresh() {
    const my = ++seq; // newest refresh wins; the page keeps showing the old content until the new one is ready
    if (!cart.items.length) { clear(box); box.append(h('div', { class: 'empty' }, icon('bag'), h('h3', null, t('empty_cart')), h('p', { style: { marginTop: '16px' } }, h('a', { class: 'btn', href: '/shop' }, t('continue'))))); return; }
    if (!shown) { clear(box); box.append(skeletons(1)); }
    const p = await priceNow({ coupon }); if (my !== seq) return; syncFromPrice(p); shown = true; clear(box);
    const inp = h('input', { class: 'inp', placeholder: t('coupon'), value: coupon, 'aria-label': t('coupon'), oninput: () => { if (!inp.value.trim() && coupon) { coupon = ''; ls.del('sy_coupon'); refresh(); } } });
    const msg = h('div', { class: 'small', style: { marginTop: '6px', color: p.coupon && p.coupon.ok ? 'var(--ok)' : 'var(--err)' } }, coupon && p.coupon ? (p.coupon.ok ? `${p.coupon.code} applied` : p.coupon.message) : '');
    if (coupon && p.coupon) msg.append(' ', h('button', { class: 'cp-x', type: 'button', onclick: () => { coupon = ''; ls.del('sy_coupon'); refresh(); } }, '✕ Remove'));
    box.append(h('div', { class: 'co' }, h('div', null, shipBar(p), ...p.lines.map(l => lineEl(l, refresh))),
      h('aside', { class: 'card stack' }, h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('div', { class: 'grow' }, inp), h('button', { class: 'btn ghost', onclick: () => { coupon = inp.value.trim(); ls.set('sy_coupon', coupon); refresh(); } }, t('apply'))), msg,
        totals(p), h('a', { class: 'btn block', href: '/checkout' }, `${t('checkout')}`), h('a', { class: 'link center small', href: '/shop' }, t('continue')))));
  }
  bus.on('cart', function once() { if (!view.isConnected) bus.off('cart', once); });
  await refresh();
});
function totals(p, method) {
  return h('div', { class: 'tot' }, h('div', null, h('span', null, t('subtotal')), h('span', null, money(p.subtotal))), p.discount ? h('div', { class: 'g' }, h('span', null, `${t('coupon')} ${p.coupon && p.coupon.code || ''}`), h('span', null, '−' + money(p.discount))) : null,
    h('div', null, h('span', null, t('shipping')), h('span', null, p.shipping + p.packaging ? money(p.shipping + p.packaging) : t('free'))), p.gift_fee ? h('div', null, h('span', null, t('gift')), h('span', null, money(p.gift_fee))) : null, p.cod_fee ? h('div', null, h('span', null, 'COD fee'), h('span', null, money(p.cod_fee))) : null,
    p.gst && p.gst.enabled && p.gst.amount ? h('div', { class: 'muted small' }, h('span', null, 'GST included'), h('span', null, money(p.gst.amount))) : null,
    h('div', { class: 'big' }, h('span', null, t('total')), h('span', null, money(p.total))), p.adv_now > 0 ? h('div', { class: 'adv-split' }, h('div', null, h('span', null, 'Pay now by UPI (advance)'), h('b', null, money(p.adv_now))), h('div', null, h('span', null, 'Pay on delivery'), h('b', null, money(p.due != null ? p.due : Math.max(0, p.total - p.adv_now))))) : null, p.savings > 0 ? h('div', { class: 'g small' }, h('span', null, 'You save'), h('span', null, money(p.savings))) : null);
}

/* ================= CHECKOUT ================= */
route(/^\/checkout$/, async (view, m, params) => {
  const BUY = params && params.get('buy') === '1' ? buyItem.get() : null; // "Buy now": only this one item, the cart is left alone
  const lines = () => (BUY ? [BUY] : cart.items), payload = () => lines().map(i => ({ product_id: i.p, variant_id: i.v || null, qty: i.q }));
  setTitle(t('checkout'));
  if (!lines().length) { view.append(wrap(h('div', { class: 'empty' }, icon('bag'), h('h3', null, t('empty_cart')), h('p', { style: { marginTop: '16px' } }, h('a', { class: 'btn', href: '/shop' }, t('continue')))))); return; }
  if (!me.customer && !BOOT.store.guest_checkout) { afterLogin.set(location.pathname + location.search); setTitle('Log in to continue'); return loginView(view, { gate: true }); }
  if (!ls.get('sy_notrack')) lines().forEach(i => { const k = 'sy_co_' + i.p; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch { /* still counts once per load */ } api('/events', { method: 'POST', body: { type: 'checkout', product_id: i.p, sid } }).catch(() => {}); }); // "started checkout" (the site never sent this before)
  const saved = ls.get('sy_addr', {});
  const F = { name: saved.name || (me.customer && me.customer.name) || '', phone: saved.phone || (me.customer && me.customer.phone) || '', email: saved.email || (me.customer && me.customer.email) || '', line1: saved.line1 || '', line2: saved.line2 || '', pincode: saved.pincode || ls.get('sy_pin', ''), city: saved.city || '', district: saved.district || '', state: saved.state || '', method: BOOT.payments.upi ? 'upi' : 'cod', gift: false, gift_message: '', note: '', terms: false, safety: false, marketing: false, save_address: true };
  let step = 1, price = null, coupon = ls.get('sy_coupon', '');
  const body = h('div'), side = h('aside', { class: 'card stack' }), stepsEl = h('div', { class: 'steps' });
  view.append(wrap(h('h1', { class: 'h1', style: { fontSize: 'clamp(1.8rem,5vw,2.8rem)', marginBottom: '20px' } }, t('checkout')), stepsEl, h('div', { class: 'co' }, body, side)));
  const errs = {};
  const DKEY = 'checkout' + (BUY ? '_buy' : ''), DF = ['name', 'phone', 'email', 'line1', 'line2', 'pincode', 'city', 'district', 'state', 'gift_message', 'note'];
  const savedTag = h('span', { class: 'saved-tag' });
  let savedT = 0;
  const saveDraft = () => { const v = {}; DF.forEach(k => { v[k] = F[k]; }); if (!DF.some(k => String(v[k] || '').trim())) return; draft.set(DKEY, { F: v, step }); /* saved quietly, nothing shown */ savedTag.classList.add('on'); clearTimeout(savedT); savedT = setTimeout(() => savedTag.classList.remove('on'), 2500); };
  let dsT = 0; const soonSave = () => { clearTimeout(dsT); dsT = setTimeout(saveDraft, 600); };
  let touched = false; view.addEventListener('input', () => { touched = true; soonSave(); });
  guardWatch(view, () => touched, true);
  let dir = 1;
  const old = draft.get(DKEY);
  if (old && old.F) {
    const bn = h('div', { class: 'welcome-back gl' }, h('div', null, h('b', null, 'Welcome back!'), h('span', null, 'You were in the middle of checkout. Continue where you left off?')),
      h('div', { class: 'wb-btns' }, h('button', { class: 'btn sm', onclick: () => { Object.assign(F, old.F); step = Math.min(Math.max(1, old.step || 1), 3); if (step === 3 && !(F.line1 && F.pincode)) step = 2; bn.remove(); dir = 1; ({ 1: stepContact, 2: stepAddress, 3: stepPay, 4: stepReview })[step](); reprice(); } }, 'Continue'),
        h('button', { class: 'btn ghost sm', onclick: () => { draft.del(DKEY); bn.remove(); } }, 'Start fresh')));
    stepsEl.before(bn);
  }
  async function reprice() {
    try { price = await priceNow({ items: payload(), coupon, pincode: /^\d{6}$/.test(F.pincode) ? F.pincode : undefined, method: F.method, gift: F.gift, email: F.email, phone: F.phone }); } catch (e) { toast(e.message, { err: true }); return; }
    if (!BUY) syncFromPrice(price); else { const l0 = price.lines[0]; if (l0 && l0.issue === 'unavailable') { buyItem.clear(); return nav('/cart'); } if (l0 && l0.qty > 0 && l0.qty !== BUY.q) BUY.q = l0.qty; }
    if (!lines().length) return nav('/cart');
    clear(side).append(h('b', null, t('review')), ...price.lines.map(l => h('div', { class: 'row', style: { flexWrap: 'nowrap', gap: '10px' } }, l.image ? h('img', { src: l.image, alt: '', width: 48, height: 48, style: { width: '48px', height: '48px', borderRadius: '10px', objectFit: 'cover' } }) : null, h('div', { class: 'grow small' }, (lang() === 'hi' && l.name_hi) || l.name, h('span', { class: 'muted' }, ` × ${l.qty}`)), h('b', { class: 'small' }, money(l.line_total)))), totals({ ...price, adv_now: F.method === 'cod' && price.cod && price.cod.ok ? price.cod.advance : 0 }),
      price.pincode && !price.pincode.ok ? h('p', { class: 'err-text' }, price.pincode.message) : price.pincode && price.pincode.ok ? h('p', { class: 'small', style: { color: 'var(--ok)' } }, `${t('delivery_by')} ${price.pincode.eta.text}`) : null);
    if (step === 3) paintPay();
  }
  const toTop = () => { const y = stepsEl.getBoundingClientRect().top + scrollY - 70; scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); body.classList.remove('step-in'); slideIn(body, dir); saveDraft(); };
  const STEP_LABELS = [['1', t('contact').replace(/ details$/i, '')], ['2', 'Address'], ['3', t('payment')], ['4', t('review')]];
  const goStep = n => { if (n >= step) return; dir = -1; step = n; ({ 1: stepContact, 2: stepAddress, 3: stepPay, 4: stepReview })[n](); toTop(); };
  const paintSteps = () => {
    clear(stepsEl); stepsEl.className = 'stp';
    const pct = (step - 1) / (STEP_LABELS.length - 1) * 100;
    stepsEl.append(h('div', { class: 'stp-track' }, h('i', { class: 'stp-fill', style: { width: pct + '%' } })),
      ...STEP_LABELS.map(([n, lb], k) => h('button', { type: 'button', class: 'stp-i' + (k + 1 === step ? ' on' : k + 1 < step ? ' done' : ''), disabled: k + 1 >= step, 'aria-current': k + 1 === step ? 'step' : null, 'aria-label': `Step ${n}: ${lb}`, onclick: () => goStep(k + 1) },
        h('span', { class: 'stp-dot' }, k + 1 < step ? icon('check') : n), h('span', { class: 'stp-lb' }, lb))), savedTag);
  };
  const inp = (key, label, props = {}) => { const el = h('input', { class: 'inp' + (errs[key] ? ' bad' : ''), value: F[key], 'aria-label': label, oninput: e => { F[key] = e.target.value; }, ...props }); return field(label, el, errs[key] ? h('div', { class: 'err-text' }, errs[key]) : null); };
  function stepContact() {
    paintSteps(); clear(body);
    body.append(h('div', { class: 'card stack' }, h('h3', null, t('contact')), h('p', { class: 'muted small' }, 'We use these to confirm your order and send updates.'),
      inp('name', t('name'), { autocomplete: 'name' }), inp('phone', t('phone'), { inputmode: 'numeric', maxlength: 10, autocomplete: 'tel-national' }), inp('email', t('email'), { type: 'email', autocomplete: 'email' }),
      h('div', { class: 'co-nav' }, h('button', { class: 'btn gl-next', onclick: () => { if (validate(1)) { dir = 1; step = 2; stepAddress(); toTop(); } else focusBad(); } }, t('next'), icon('chev')))));
  }
  const focusBad = () => { const bad = $('.inp.bad'); if (bad) { bad.scrollIntoView({ behavior: 'smooth', block: 'center' }); bad.focus({ preventScroll: true }); } };
  function stepAddress() {
    paintSteps(); clear(body);
    const addrBtns = h('div', { class: 'row' });
    if (me.customer) api('/account/addresses').then(list => { list.slice(0, 3).forEach(a => addrBtns.append(h('button', { class: 'chip', onclick: () => { Object.assign(F, { line1: a.line1, line2: a.landmark || a.line2 || '', pincode: a.pincode, city: a.city, district: a.district || '', state: a.state }); stepAddress(); reprice(); } }, `${a.label || a.name}, ${a.pincode}`))); }).catch(() => {});
    const pinNote = h('div', { class: 'small muted', id: 'pinnote' });
    body.append(h('div', { class: 'card stack tight' }, h('h3', null, t('delivery')), addrBtns,
      inp('line1', t('addr1'), { autocomplete: 'address-line1' }), inp('line2', t('addr2')),
      h('div', { class: 'grid2 two' }, inp('pincode', t('pincode'), { inputmode: 'numeric', maxlength: 6, autocomplete: 'postal-code', oninput: e => { F.pincode = e.target.value.replace(/\D/g, '').slice(0, 6); e.target.value = F.pincode; if (F.pincode.length === 6) { reprice(); lookupPin(); } else pinNote.textContent = ''; } }), inp('city', t('city'), { autocomplete: 'address-level2' })), pinNote,
      h('div', { class: 'grid2 two' }, inp('district', 'District', { autocomplete: 'off' }), inp('state', t('state'), { autocomplete: 'address-level1' })),
      h('div', { class: 'co-nav' }, h('button', { class: 'btn gl-back', onclick: () => goStep(1) }, icon('chevl'), t('back')), h('button', { class: 'btn gl-next', onclick: () => { if (validate(2)) { dir = 1; step = 3; stepPay(); toTop(); } else focusBad(); } }, t('next'), icon('chev')))));
    if (/^\d{6}$/.test(F.pincode) && (!F.district || !F.state)) lookupPin();
  }
  let pinSeq = 0;
  async function lookupPin() {
    const pin = F.pincode, my = ++pinSeq, note = $('#pinnote');
    try {
      const r = await api('/pincode-info/' + pin);
      if (my !== pinSeq || F.pincode !== pin) return;
      if (r.found) {
        // fill only what the customer has not already typed
        for (const [k, v] of [['district', r.district], ['state', r.state], ['city', r.city]]) if (v && !F[k]) { F[k] = v; const el = $(`[aria-label="${{ district: 'District', state: t('state'), city: t('city') }[k]}"]`); if (el) el.value = v; }
        if (note) note.textContent = `${r.district}, ${r.state}`;
      } else if (note) note.textContent = 'Could not find this pincode. Please fill city, district and state yourself.';
    } catch { if (note) note.textContent = ''; }
  }
  function validate(which) {
    for (const k of Object.keys(errs)) delete errs[k];
    const ph = F.phone.replace(/\D/g, '').slice(-10);
    if (which === 1) {
      if (F.name.trim().length < 2) errs.name = 'Enter your full name'; if (!/^[6-9]\d{9}$/.test(ph)) errs.phone = 'Enter a valid 10-digit mobile number'; if (F.email && !/^\S+@\S+\.\S+$/.test(F.email)) errs.email = 'Enter a valid email';
      if (Object.keys(errs).length) { stepContact(); const first = $('.inp.bad'); first && first.focus(); return false; }
      F.phone = ph; return true;
    }
    if (F.line1.trim().length < 5) errs.line1 = 'Enter your house / street address'; if (!/^[1-9]\d{5}$/.test(F.pincode)) errs.pincode = 'Enter a valid 6-digit pincode'; if (F.city.trim().length < 2) errs.city = 'Enter your city'; if (F.district.trim().length < 2) errs.district = 'Enter your district'; if (F.state.trim().length < 2) errs.state = 'Enter your state';
    if (Object.keys(errs).length) { stepAddress(); const first = $('.inp.bad'); first && first.focus(); return false; }
    ls.set('sy_addr', { name: F.name, phone: F.phone, email: F.email, line1: F.line1, line2: F.line2, pincode: F.pincode, city: F.city, district: F.district, state: F.state }); ls.set('sy_pin', F.pincode); return true;
  }
  function paintPay() {
    const box = $('#paybox'); if (!box || !price) return; clear(box);
    const cod = price.cod, upiOk = price.upi_ok && BOOT.payments.upi;
    const pm = (id, ok, title, sub, extra) => h('label', { class: 'pm' + (F.method === id ? ' on' : '') + (!ok ? ' off' : '') }, h('input', { type: 'radio', name: 'pm', checked: F.method === id, disabled: !ok, onchange: () => { F.method = id; reprice().then(paintPay); } }), h('div', { class: 'grow' }, h('b', null, title), h('div', { class: 'muted small' }, sub)), extra);
    box.append(pm('upi', upiOk, t('upi'), upiOk ? 'GPay, PhonePe, Paytm or any UPI app. Order is confirmed after we check your payment.' : 'UPI is not available right now.'),
      pm('cod', cod.ok, t('cod'), cod.ok ? (cod.advance > 0 ? `Pay ${money(cod.advance)} now by UPI to confirm your order. The rest is paid when your parcel arrives.` : 'Pay when your parcel arrives.') : cod.message, cod.ok && price.cod.fee ? h('b', null, '+' + money(price.cod.fee)) : null));
    if (F.method === 'cod' && !cod.ok) F.method = upiOk ? 'upi' : 'cod';
    const gb = $('#giftbox'), gmEl = $('#giftmsg');
    if (gb) {
      clear(gb);
      if (price.gift && price.gift.ok) gb.append(h('label', { class: 'check sw' }, h('input', { type: 'checkbox', role: 'switch', checked: F.gift, onchange: e => { F.gift = e.target.checked; if (gmEl) gmEl.classList.toggle('hide', !F.gift); reprice(); } }), `${t('gift')} (+${money(price.gift.price)})`));
      else { if (F.gift) { F.gift = false; reprice(); } if (gmEl) gmEl.classList.add('hide'); }
    }
  }
  function stepPay() {
    paintSteps(); clear(body); const rp = reprice();
    const gift = h('div', { class: 'stack', id: 'giftbox' });
    const gm = h('textarea', { id: 'giftmsg', class: 'inp' + (F.gift ? '' : ' hide'), maxlength: 200, placeholder: 'Gift message (optional)', value: F.gift_message, oninput: e => { F.gift_message = e.target.value; } }); gm.value = F.gift_message;
    const cin = h('input', { class: 'inp', placeholder: t('coupon'), value: coupon, 'aria-label': t('coupon') }), cmsg = h('div', { class: 'small' });
    const dropC = async () => { coupon = ''; ls.del('sy_coupon'); cin.value = ''; await reprice(); cmsg.textContent = ''; };
    const showC = () => { cmsg.style.color = price.coupon.ok ? 'var(--ok)' : 'var(--err)'; cmsg.textContent = (price.coupon.ok ? `${price.coupon.code} applied` : price.coupon.message) + ' '; cmsg.append(h('button', { class: 'cp-x', type: 'button', onclick: dropC }, '✕ Remove')); };
    const applyC = async () => { coupon = cin.value.trim(); if (coupon) ls.set('sy_coupon', coupon); else ls.del('sy_coupon'); await reprice(); if (coupon && price.coupon) showC(); else cmsg.textContent = ''; };
    cin.addEventListener('input', () => { if (!cin.value.trim() && coupon) dropC(); });
    body.append(h('div', { class: 'card stack' }, h('h3', null, t('payment')), h('div', { class: 'stack', id: 'paybox' }), h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('div', { class: 'grow' }, cin), h('button', { class: 'btn ghost', onclick: applyC }, t('apply'))), cmsg, gift, gm, field('Order note (optional)', h('input', { class: 'inp', maxlength: 300, value: F.note, oninput: e => { F.note = e.target.value; } })),
      h('div', { class: 'co-nav' }, h('button', { class: 'btn gl-back', onclick: () => goStep(2) }, icon('chevl'), t('back')), h('button', { class: 'btn gl-next', onclick: () => { if (!price || (price.errors && price.errors.length)) return toast((price && price.errors[0]) || '…', { err: true }); step = 4; stepReview(); toTop(); } }, t('next')))));
    paintPay();
    rp.then(() => { if (coupon && price && price.coupon && cin.isConnected) showC(); });
  }
  function stepReview() {
    paintSteps(); clear(body);
    const pol = (s, label) => h('a', { class: 'link', href: `/policy/${s}`, target: '_blank', rel: 'noopener' }, label);
    const termsErr = h('div', { class: 'err-text hide' });
    // returns true when the order went through, false when the customer has to fix something first
    const place = async () => {
      F.terms = true;
      if (coupon) { await reprice(); if (price && price.coupon && !price.coupon.ok) { const why = price.coupon.message; coupon = ''; ls.del('sy_coupon'); await reprice(); toast(`${why} Coupon hata diya, nayi price ${money(price.total)}. Dekh ke dobara slide karo.`, { err: true }); stepReview(); return false; } }
      if (price.needs_safety_ack && !F.safety) { toast('Please tick the safety box first.', { err: true }); return false; }
      try {
        const r = await api('/orders', { method: 'POST', body: { items: payload(), attr: trackAttr(), coupon, method: F.method, gift: F.gift, gift_message: F.gift_message, note: F.note, lang: lang(), email: F.email || undefined, save_address: !!me.customer, address: { name: F.name, phone: F.phone, line1: F.line1, line2: F.line2, landmark: F.line2, pincode: F.pincode, city: F.city, district: F.district, state: F.state }, consents: { terms: true, safety: F.safety, marketing: !!(me.customer && me.customer.marketing_optin) } } });
        if (BUY) buyItem.clear(); else cart.clear(); ls.del('sy_coupon'); draft.del(DKEY); guardOff(); ls.set('sy_last_order', { n: r.number, t: r.token });
        return () => nav(`/order/${r.number}?t=${r.token}&new=1`); // the slider shows "Done" first, then opens the order
      } catch (e) { toast(e.message, { err: true }); if (e.data && e.data.out_of_stock) { dir = 1; step = 3; stepPay(); } }
      return false;
    };
    const adv = F.method === 'cod' && price.cod && price.cod.advance > 0;
    const slider = slideConfirm({ label: `Slide to confirm · ${money(price.total)}`, onConfirm: place });
    const slNote = h('div', { class: 'slc-note' }, F.method === 'cod' ? (adv ? 'Next: pay the advance by UPI' : 'Pay when it arrives') : 'Next: pay by UPI');
    const a = F;
    body.append(h('div', { class: 'card stack' }, h('h3', null, t('review')),
      h('div', { class: 'row between', style: { alignItems: 'start' } }, h('div', { class: 'small' }, h('b', null, a.name), h('br'), a.line1, a.line2 ? ', ' + a.line2 : '', h('br'), `${a.city}${a.district && a.district !== a.city ? ', ' + a.district : ''}, ${a.state} - ${a.pincode}`, h('br'), a.phone, a.email ? h('span', null, h('br'), a.email) : null), h('button', { class: 'link', style: { background: 'none', border: 0, cursor: 'pointer' }, onclick: () => { dir = 1; step = 2; stepAddress(); toTop(); } }, 'Edit')),
      h('div', { class: 'row between' }, h('span', null, F.method === 'cod' ? t('cod') : t('upi')), h('button', { class: 'link', style: { background: 'none', border: 0, cursor: 'pointer' }, onclick: () => { dir = 1; step = 3; stepPay(); toTop(); } }, 'Edit')),
      F.method === 'cod' && price.cod && price.cod.advance > 0 ? h('div', { class: 'adv-box' }, h('b', null, 'How you will pay'),
        h('div', { class: 'row between' }, h('span', null, 'Items'), h('span', null, money(price.subtotal))),
        price.discount > 0 ? h('div', { class: 'row between' }, h('span', null, 'Discount'), h('span', null, '− ' + money(price.discount))) : null,
        h('div', { class: 'row between' }, h('span', null, 'Delivery'), h('span', null, price.shipping + price.packaging ? money(price.shipping + price.packaging) : t('free'))),
        price.gift_fee ? h('div', { class: 'row between' }, h('span', null, t('gift')), h('span', null, money(price.gift_fee))) : null,
        price.cod_fee ? h('div', { class: 'row between' }, h('span', null, 'Cash on delivery charge'), h('span', null, money(price.cod_fee))) : null,
        h('div', { class: 'row between adv-total' }, h('b', null, t('total')), h('b', null, money(price.total))),
        h('div', { class: 'row between adv-pay' }, h('span', null, 'Pay now by UPI (advance)'), h('b', null, money(price.cod.advance))),
        h('div', { class: 'row between adv-pay' }, h('span', null, 'Pay on delivery'), h('b', null, money(Math.max(0, price.total - price.cod.advance))))) : null,
      price.has_battery ? h('div', { class: 'box-note warn' }, icon('warn'), h('span', null, price.battery_notice)) : null,
      price.needs_safety_ack || price.has_battery ? h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: F.safety, onchange: e => { F.safety = e.target.checked; } }), h('span', null, t('safety_ok'), ' (', pol('safety', 'Safety'), ').')) : null,
      h('p', { class: 'muted small' }, `Easy ${BOOT.returns.window_days || 7}-day replacement on damaged or defective items.`),
      h('p', { class: 'muted small co-fine' }, 'By placing the order you agree to our ', pol('terms', 'Terms'), ', ', pol('privacy', 'Privacy Policy'), ' and ', pol('returns', 'Return Policy'), '.'),
      h('div', { class: 'co-nav co-slide' }, slNote, h('div', { class: 'slc-wrap' }, slider))));
  }
  // polyfill small helper: pol(slug) returns an <a> factory
  stepContact(); await reprice();
});

/* ================= ORDER PAGE ================= */

/* an order line: photo, name, qty x price; clicking opens the product page (only while it is on sale) */
const itemRow = (i, plain) => {
  const img = i.image_url ? h('img', { class: 'oi-img', src: i.image_url, alt: '', width: 56, height: 56, loading: 'lazy' }) : h('div', { class: 'oi-img ph' });
  const parts = [img, h('div', { class: 'oi-body' }, h('div', { class: 'oi-name' }, i.name), i.variant_name ? h('div', { class: 'muted small' }, i.variant_name) : null, h('div', { class: 'muted small' }, `Qty ${i.qty} × ${money(i.price)}`)), h('b', { class: 'small' }, money(i.price * i.qty))];
  return i.slug && !plain ? h('a', { class: 'oi link', href: `/p/${i.slug}`, title: 'Open product' }, ...parts) : h('div', { class: 'oi' }, ...parts);
};
const STEPS = [['placed', 'Order placed'], ['confirmed', 'Confirmed'], ['packed', 'Packed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']];
route(/^\/order\/([A-Za-z0-9-]+)$/, async (view, m, q) => {
  const num = m[1].toUpperCase(), tok = q.get('t') || (ls.get('sy_last_order') || {}).t || '';
  setTitle('Order ' + num);
  let timerId, pollId, editing = false, justPaid = false; const box = h('div'); view.append(wrap(box));
  const gone = new MutationObserver(() => { if (!view.isConnected) { clearInterval(timerId); clearTimeout(pollId); gone.disconnect(); } }); gone.observe(document.body, { childList: true, subtree: true });
  async function load() {
    let r;
    try { r = await api(`/orders/${num}?t=${encodeURIComponent(tok)}`); } catch (e) { clear(box).append(h('div', { class: 'empty' }, icon('box'), h('h2', null, 'Order not found'), h('p', { class: 'muted' }, e.message), h('p', { style: { marginTop: '16px' } }, h('a', { class: 'btn', href: '/track' }, t('track'))))); return; }
    paint(r.order, r.token);
  }
  async function paint(o, token) {
    clear(box); clearInterval(timerId); clearTimeout(pollId);
    const isNew = q.get('new') === '1'; if (isNew) { history.replaceState({}, '', `/order/${num}?t=${token}`); q.delete('new'); } if (isNew) setTimeout(() => bus.emit('ordered'), 6500);
    const cancelled = o.status === 'cancelled', idx = STEPS.findIndex(s => s[0] === (o.status === 'payment_pending' || o.status === 'cod_confirm' ? 'placed' : o.status));
    const needsPay = (o.payment_method === 'upi' || o.advance > 0) && o.status === 'payment_pending';
    const unpaid = needsPay;
    const head = h('div', { class: 'center stack' }, isNew && !cancelled && !unpaid ? successMark() : null, h('h1', { class: isNew && !cancelled && !unpaid ? 'okh' : '', style: { fontSize: 'clamp(1.6rem,4vw,2.4rem)' } }, cancelled ? 'Order cancelled' : unpaid ? (o.payment_status === 'submitted' ? 'Payment details received' : (o.advance > 0 ? `Pay ${money(o.pay_now)} to confirm your order` : 'Almost done: complete your payment')) : isNew ? 'Thank you!' : `Order ${o.number}`), h('p', { class: 'muted' + (isNew && !cancelled && !unpaid ? ' okh2' : '') }, `${o.number} · ${new Date(o.placed_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`));
    box.append(head);
    if (isNew && !cancelled && !unpaid) {
      box.classList.add('sx-on');
      const mk = head.querySelector('.okwrap');
      orderMoment({ total: o.total, number: o.number, target: () => mk && mk.querySelector('.okmark') }).then(() => { box.classList.remove('sx-on'); box.classList.add('sx-landed'); if (mk) { specks(mk.querySelector('.okmark'), 12); try { mk.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.06)', offset: .5 }, { transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.3,1.4,.5,1)' }); } catch { /* optional */ } } });
    }
    // payment panel
    if (needsPay && o.payment_status === 'submitted' && !editing) paidPanel(o, token);
    else if (needsPay) await upiPanel(o, token);
    else if (o.status === 'cod_confirm') box.append(h('div', { class: 'card box-note', style: { marginTop: '22px' } }, icon('info'), h('span', null, 'Your order is placed. We may call you to confirm it before packing. Please keep your phone nearby.')));
    // timeline
    box.append(h('div', { class: 'co' + (isNew && !cancelled && !unpaid ? ' okcard' : ''), style: { marginTop: '24px' } }, h('div', { class: 'stack-lg' },
      !cancelled ? h('div', { class: 'card' }, h('ul', { class: 'tl' }, STEPS.map((s, i) => h('li', { class: i < idx ? 'done' : i === idx ? 'done now' : '' }, (i === 0 && unpaid ? (o.payment_status === 'submitted' ? 'Payment sent, we are checking' : 'Waiting for payment') : s[1]), o.events.filter(e => e.status === s[0]).slice(-1).map(e => h('div', { class: 'small muted' }, new Date(e.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }))))))) : h('div', { class: 'card box-note warn' }, icon('warn'), h('span', null, o.cancel_reason || 'This order was cancelled.')),
      o.courier || o.tracking_no ? h('div', { class: 'card' }, h('b', null, 'Courier'), h('p', null, `${o.courier || ''} ${o.tracking_no || ''}`), o.tracking_url ? h('a', { class: 'btn sm', href: o.tracking_url, target: '_blank', rel: 'noopener' }, 'Track parcel') : null) : null,
      o.advance > 0 && o.advance_status === 'verified' && !['cancelled', 'delivered', 'returned'].includes(o.status) ? h('div', { class: 'card box-note' }, icon('info'), h('span', null, `We received your advance of ${money(o.advance)}. Please keep ${money(o.due_on_delivery)} ready to pay when your parcel arrives.`)) : null,
      o.advance > 0 && o.advance_status === 'refund_due' ? h('div', { class: 'card box-note' }, icon('info'), h('span', null, `This order was cancelled. Your advance of ${money(o.advance)} will be sent back to you.`)) : null,
      actions(o, token)),
      h('aside', { class: 'card stack' }, h('b', null, 'Items'), ...o.items.map(itemRow),
        totals({ subtotal: o.subtotal, discount: o.discount, coupon: { code: o.coupon_code }, shipping: o.shipping, packaging: 0, gift_fee: o.gift_fee, cod_fee: o.cod_fee, total: o.total, gst: { enabled: false }, adv_now: o.advance || 0, due: o.advance > 0 ? o.due_on_delivery : null }),
        h('div', { class: 'small muted' }, h('b', null, 'Delivering to'), h('br'), o.address.name, h('br'), `${o.address.line1}, ${o.address.city}${o.address.district && o.address.district !== o.address.city ? ', ' + o.address.district : ''}, ${o.address.state} - ${o.address.pincode}`), h('div', { class: 'small muted' }, `Payment: ${o.payment_method === 'cod' ? t('cod') : t('upi')}`),
        h('a', { class: 'btn ghost sm', href: '/contact?order=' + o.number }, 'Need help?'))));
    if (!['cancelled', 'delivered'].includes(o.status) && !needsPay) pollId = setTimeout(() => view.isConnected && load(), 60000);
    else if (needsPay && o.payment_status === 'submitted' && !editing) pollId = setTimeout(() => view.isConnected && !editing && load(), 30000);
  }
  function actions(o, token) {
    const out = h('div', { class: 'stack' });
    if (['placed', 'payment_pending', 'cod_confirm', 'confirmed'].includes(o.status)) out.append(h('button', { class: 'btn ghost', onclick: async e => { const btn = e.currentTarget; const why = await confirmBox({ title: 'Cancel this order?', text: 'Please tell us why. It helps us do better.', reasons: ['Ordered by mistake', 'Found a better price elsewhere', 'Delivery is taking too long', 'Other'], ok: 'Yes, cancel order', cancel: 'Keep my order', danger: true }); if (!why) return; try { await busy(btn, () => api(`/orders/${o.number}/cancel?t=${token}`, { method: 'POST', body: { reason: 'Cancelled by customer: ' + why } })); toast('Order cancelled'); load(); } catch (x) { toast(x.message, { err: true }); } } }, t('cancel_order')));
    if (o.can_request) out.append(h('button', { class: 'btn', onclick: () => requestForm(o, token) }, t('request')));
    for (const r of o.requests || []) out.append(h('div', { class: 'card small' }, h('b', null, r.type === 'refund' ? 'Refund request' : 'Replacement request'), ` · ${r.status}`, h('div', { class: 'muted' }, r.reason)));
    if (o.status === 'delivered') out.append(o.all_no_return ? h('p', { class: 'muted small' }, 'These items are sold without return. If something arrived damaged or wrong, please contact us.') : h('p', { class: 'muted small' }, `Damaged or defective? You can ask for ${(o.allowed_requests || []).length === 1 ? (o.allowed_requests[0] === 'refund' ? 'a refund' : 'a replacement') : 'a replacement or refund'} within ${o.return_window_days} days of delivery.`));
    return out;
  }
  function requestForm(o, token) {
    const okT = o.allowed_requests && o.allowed_requests.length ? o.allowed_requests : ['replace', 'refund'], type = glassSelect({ label: 'Request type', value: okT[0], options: okT.map(x => [x, x === 'refund' ? 'Refund' : 'Replacement']) }), reason = h('textarea', { class: 'inp', placeholder: 'What is wrong? (damaged, not working, wrong item…)', maxlength: 800 }), files = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'inp' });
    const m = modal(h('div', { class: 'stack' }, h('h3', null, t('request')), h('p', { class: 'muted small' }, 'Add clear photos. An unboxing video link can be written in the message.'), type, reason, files, h('button', { class: 'btn', onclick: async e => { const f = new FormData(); f.append('type', type.value); f.append('reason', reason.value); [...files.files].slice(0, 3).forEach(x => f.append('photos', x)); try { const r = await busy(e.currentTarget, () => api(`/orders/${o.number}/request?t=${token}`, { method: 'POST', form: f })); m.close(); toast(r.message); load(); } catch (x) { toast(x.message, { err: true }); } } }, t('send'))), { guard: () => !!reason.value.trim() });
  }
  function paidPanel(o, token) {
    const B = BOOT.brand, wa = String(B.whatsapp || B.phone || '').replace(/\D/g, '').slice(-10), left = o.utr_edits_left;
    const fresh = justPaid; justPaid = false;
    const wrap2 = h('div', { class: 'card pdone', style: { marginTop: '22px' } }, successMark(),
      h('div', { class: 'pmsg' },
        h('p', null, h('b', null, 'Payment details received.'), ' We are checking it. Your money is safe. If we cannot confirm your order, you will get a full refund within 7 days.'),
        h('p', { class: 'hi', lang: 'hi' }, 'आपका पेमेंट विवरण हमें मिल गया है। हम इसे जाँच रहे हैं। आपका पैसा सुरक्षित है। अगर हम आपका ऑर्डर कन्फर्म नहीं कर पाए, तो 7 दिनों के अंदर पूरा पैसा वापस मिलेगा।')),
      h('div', { class: 'small muted' }, `Transaction ID: ${o.utr}${o.has_shot ? ' · screenshot added' : ''}`),
      h('ul', { class: 'pst' },
        h('li', { class: 'd' }, 'Payment sent', h('small', null, 'भेज दिया')),
        h('li', { class: 'n' }, 'We are checking it', h('small', null, 'हम जाँच रहे हैं')),
        h('li', null, 'Order confirmed', h('small', null, 'ऑर्डर कन्फर्म'))),
      left > 0 ? h('button', { class: 'btn ghost sm pedit', onclick: () => { editing = true; load(); } }, `Wrong ID or screenshot? Edit (${left} left)`) : h('p', { class: 'small muted' }, 'Need to change something? Please contact us.'),
      h('div', { class: 'pcon' }, wa ? h('a', { class: 'link', href: `https://wa.me/91${wa}?text=${encodeURIComponent('Hi, my order ' + o.number)}`, target: '_blank', rel: 'noopener' }, 'WhatsApp us') : null, B.email ? h('a', { class: 'link', href: 'mailto:' + B.email }, B.email) : null));
    box.append(wrap2);
    if (fresh) { window.scrollTo({ top: 0, behavior: 'smooth' }); confetti(.6); play('utr'); }
  }
  async function upiPanel(o, token) {
    let pay; try { pay = await api(`/orders/${o.number}/pay?t=${token}`); } catch (e) { box.append(h('div', { class: 'card box-note warn' }, icon('warn'), h('span', null, e.message))); return; }
    const timer = h('div', { class: 'timer' }), left = () => Math.max(0, new Date(pay.pay_by).getTime() - Date.now());
    const tick = () => { const s = Math.floor(left() / 1000); timer.textContent = s > 0 ? `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : 'Please pay as soon as possible'; timer.classList.toggle('low', s < 120); }; tick(); timerId = setInterval(tick, 1000);
    const utr = h('input', { class: 'inp', placeholder: t('utr'), maxlength: 24, 'aria-label': t('utr'), autocapitalize: 'characters', value: o.payment_status === 'rejected' ? '' : (o.utr || '') }), shot = pay.screenshot ? h('input', { type: 'file', accept: 'image/*', class: 'inp', 'aria-label': 'Payment screenshot (optional)' }) : null;
    const sub = h('button', { class: 'btn block', onclick: async e => { const f = new FormData(); f.append('utr', utr.value.trim()); if (shot && shot.files[0]) f.append('screenshot', shot.files[0]); try { const r = await busy(e.currentTarget, () => api(`/orders/${o.number}/utr?t=${token}`, { method: 'POST', form: f })); toast(r.message); editing = false; justPaid = true; load(); } catch (x) { toast(x.message, { err: true }); } } }, editing ? 'Save changes' : t('have_paid'));
    if (editing) { clearInterval(timerId); box.append(h('div', { class: 'card upi-box', style: { marginTop: '22px' } }, h('h3', null, 'Change your payment details'), h('p', { class: 'small muted', style: { margin: 0 } }, `Paid ${money(pay.amount)} already? Fix the transaction ID (UTR) or add the right screenshot. It is 12 digits or letters.`),
      h('div', { class: 'stack', style: { width: '100%', maxWidth: '420px', textAlign: 'left' } }, utr, shot ? field(o.has_shot ? 'Payment screenshot (leave empty to keep the earlier one)' : 'Payment screenshot (optional)', shot) : null, sub, h('p', { class: 'small muted', style: { margin: 0 } }, `You can change these details ${o.utr_edits_left} more time${o.utr_edits_left === 1 ? '' : 's'}.`), h('button', { class: 'link center small', style: { background: 'none', border: 0, cursor: 'pointer' }, onclick: () => { editing = false; load(); } }, 'Cancel, keep my earlier details')))); return; }
    box.append(h('div', { class: 'card upi-box', style: { marginTop: '22px' } }, h('h3', null, `${t('pay_now')} ${money(pay.amount)}`), pay.advance ? h('div', { class: 'box-note' }, icon('info'), h('span', null, `This is the advance for your cash-on-delivery order. After we check it, your order is confirmed and you pay ${money(pay.advance.due_on_delivery)} when the parcel arrives. ${pay.advance.note || ''}`)) : null, pay.advance && pay.amount !== pay.advance.amount ? h('p', { class: 'small muted', style: { margin: '0' } }, `Please pay exactly ${money(pay.amount)}. It counts as your full ${money(pay.advance.amount)} advance. The exact amount helps us confirm your payment faster.`) : null, o.payment_status === 'rejected' ? h('div', { class: 'box-note warn' }, icon('warn'), h('span', null, 'We could not find that payment. Please send the correct transaction ID.')) : null,
      pay.adjust ? h('p', { class: 'small muted', style: { margin: '0' } }, `Please pay exactly ${money(pay.amount)} (we took ${money(pay.adjust)} off your total). The exact amount helps us confirm your payment faster.`) : null, h('div', { class: 'muted small' }, 'Time left to pay'), timer, h('img', { src: pay.qr, alt: 'UPI QR code', width: 240, height: 240 }), h('a', { class: 'btn', href: pay.link }, 'Open UPI app'),
      h('div', { class: 'row', style: { justifyContent: 'center' } }, h('span', { class: 'muted small' }, 'UPI ID'), h('button', { class: 'copy', onclick: e => { copyFx(pay.upi_id, e.currentTarget); } }, pay.upi_id, ' ⧉')),
      h('div', { class: 'stack', style: { width: '100%', maxWidth: '420px', textAlign: 'left' } }, h('p', { class: 'small muted' }, 'After paying, enter the transaction ID (UTR) from your UPI app. It is 12 digits or letters.'), utr, shot ? field(o.has_shot ? 'Payment screenshot (leave empty to keep the earlier one)' : 'Payment screenshot (optional)', shot) : null, sub)));
  }
  await load();
});
function successMark() {
  const w = h('div', { class: 'okwrap', 'aria-hidden': 'true' }, h('i', { class: 'okglow' }), h('i', { class: 'okring r1' }), h('i', { class: 'okring r2' }));
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 92 92'); s.setAttribute('class', 'okmark');
  s.innerHTML = '<defs><linearGradient id="okg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fb98a"/><stop offset="1" stop-color="#2f7bf0"/></linearGradient></defs><circle class="okbg" cx="46" cy="46" r="41"/><circle class="okc" cx="46" cy="46" r="41"/><path d="M27 48l13 13 25-29"/>';
  w.append(s); for (let k = 0; k < 8; k++) w.append(h('i', { class: 'oksp', style: { '--a': k * 45 + 'deg', '--d': (k % 2 ? 62 : 76) + 'px', animationDelay: (.55 + k * .02) + 's' } }));
  return w;
}
function confetti(sc = 1) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  setTimeout(() => {
    const mk = document.querySelector('.okmark'); if (!mk) return;
    const r = mk.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2;
    const lite = document.documentElement.classList.contains('lite'), n = Math.round((lite ? 16 : 44) * sc);
    const colors = ['#2f7bf0', '#7b61ff', '#3fb98a', '#6ec6ff', '#ff7ab6', '#1b2a4a', '#ffffff'];
    const c = h('div', { class: 'confetti', 'aria-hidden': 'true' }); document.body.append(c);
    for (let i = 0; i < n; i++) {
      const el = h('i', { style: { left: ox + 'px', top: oy + 'px', background: colors[i % colors.length], borderRadius: i % 3 === 0 ? '50%' : i % 3 === 1 ? '2px' : '1px 6px', width: (6 + Math.random() * 6) + 'px', height: (i % 3 === 2 ? 4 : 6 + Math.random() * 8) + 'px' } });
      c.append(el);
      const ang = Math.random() * Math.PI * 2, pw = 90 + Math.random() * 190, dx = Math.cos(ang) * pw, dy = Math.sin(ang) * pw * .8 - 70, fall = 160 + Math.random() * 280, rot = (Math.random() * 900 - 450);
      if (!el.animate) { el.remove(); continue; }
      el.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(${rot / 2}deg) scale(1)`, opacity: 1, offset: .38, easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: `translate(${dx * 1.15}px,${dy + fall}px) rotate(${rot}deg) scale(.9)`, opacity: 0 }], { duration: 1100 + Math.random() * 450, delay: Math.random() * 150, fill: 'forwards', easing: 'cubic-bezier(.4,0,.8,.6)' });
    }
    setTimeout(() => c.remove(), 1900);
  }, 380);
}

/* ================= TRACK ================= */
/* ---------- glass segmented tabs (sliding pill) ---------- */
function segTabs(items, active, onPick) {
  const pill = h('span', { class: 'seg-pill', 'aria-hidden': 'true' });
  const btns = items.map(([k, l]) => h('button', { class: 'seg-b' + (k === active ? ' on' : ''), type: 'button', 'data-k': k, onclick: () => pick(k) }, l));
  const el = h('div', { class: 'seg', role: 'tablist' }, pill, ...btns);
  const place = animate => { const b = btns.find(x => x.classList.contains('on')); if (!b || !el.isConnected) return; if (!animate) pill.style.transition = 'none'; pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)`; if (!animate) { void pill.offsetWidth; pill.style.transition = ''; } b.scrollIntoView && el.scrollTo && el.scrollTo({ left: Math.max(0, b.offsetLeft - 20), behavior: 'smooth' }); };
  const pick = k => { btns.forEach(x => x.classList.toggle('on', x.dataset.k === k)); place(true); history.replaceState({}, '', location.pathname + location.search + (k === items[0][0] ? '' : '#' + k)); onPick(k); };
  requestAnimationFrame(() => requestAnimationFrame(() => place(false))); window.addEventListener('resize', () => place(false));
  el.pick = pick; return el;
}
const pageHead = (title, sub, extra) => h('div', { class: 'pg-head' }, h('div', null, h('h1', null, title), sub ? h('p', { class: 'muted' }, sub) : null), extra || null);
const swap = (body, node) => { clear(body).append(node); body.classList.remove('swap-in'); void body.offsetWidth; body.classList.add('swap-in'); };

function trackCard(q) {
  const last = ls.get('sy_last_order') || {};
  const n = h('input', { class: 'inp', placeholder: 'SY-000000-XXXX', value: (q && q.get('order')) || last.n || '', autocapitalize: 'characters' }), ph = h('input', { class: 'inp', inputmode: 'numeric', maxlength: 10, placeholder: t('phone'), value: (ls.get('sy_addr') || {}).phone || (me.customer && me.customer.phone) || '' });
  return h('div', { class: 'card stack glass-card', style: { maxWidth: '480px' } }, h('h3', null, t('track')), h('p', { class: 'muted small' }, 'Enter your order number and the mobile number used for the order.'), field(t('order_no'), n), field(t('phone'), ph),
    h('button', { class: 'btn', onclick: async e => { try { const r = await busy(e.currentTarget, () => api('/track', { method: 'POST', body: { number: n.value, phone: ph.value } })); nav(`/order/${r.order.number}?t=${r.token}`); } catch (x) { toast(x.message, { err: true }); } } }, t('find')));
}
const ordersList = list => list.length ? h('div', { class: 'stack' }, list.map(o => {
  const url = `/order/${o.number}?t=${o.token}`, its = o.items || [], more = its.length - 1, rest = its.length - 3;
  const thumbs = its.slice(0, 3).map(i => i.image_url ? h('img', { class: 'oc-th', src: i.image_url, alt: '', width: 52, height: 52, loading: 'lazy' }) : h('span', { class: 'oc-th ph' }));
  return h('div', { class: 'card ocard glass-card oclick', onclick: e => { if (e.target.closest('a,button')) return; nav(url); } },
    h('div', { class: 'oc-top' }, h('span', { class: 'badge soft st-' + o.status }, o.status.replace(/_/g, ' ')), h('b', { class: 'oc-total' }, money(o.total))),
    h('div', { class: 'oc-meta' }, h('b', null, o.number), h('span', { class: 'muted small' }, new Date(o.placed_at).toLocaleDateString('en-IN', { dateStyle: 'medium' }))),
    h('div', { class: 'oc-mid' }, h('div', { class: 'oc-ths' }, ...thumbs, rest > 0 ? h('span', { class: 'oc-more' }, '+' + rest) : null), h('div', { class: 'oc-name' }, its[0] ? its[0].name : '', more > 0 ? h('small', null, `+ ${more} more item${more > 1 ? 's' : ''}`) : null)),
    h('a', { class: 'oc-btn', href: url }, 'View order details'));
})) : h('div', { class: 'empty' }, icon('box'), h('p', null, 'No orders yet.'));

/* /orders : My orders + Track order tabs (guests only see Track) */
async function ordersPage(view, q, forceTrack) {
  setTitle(t('orders'));
  const body = h('div', { class: 'seg-body' }); let tab = forceTrack || location.hash === '#track' || !me.customer ? 'track' : 'orders';
  const show = async k => { if (k === 'track') return swap(body, trackCard(q)); swap(body, skeletons(1)); try { swap(body, ordersList(await api('/account/orders'))); } catch (e) { swap(body, h('p', { class: 'muted' }, e.message)); } };
  const items = me.customer ? [['orders', 'My orders'], ['track', 'Track order']] : [['track', 'Track order']];
  view.append(gwrap(pageHead('Orders', me.customer ? 'Your orders and tracking in one place.' : 'Track your order. Log in to see all your orders.', me.customer ? null : h('a', { class: 'btn ghost sm', href: '/login' }, 'Log in')), segTabs(items, tab, show), body)); show(tab);
}
route(/^\/orders$/, async (view, m, q) => ordersPage(view, q));
route(/^\/track$/, async (view, m, q) => ordersPage(view, q, true));

/* /wishlist */
route(/^\/wishlist$/, async view => {
  setTitle(t('wishlist')); if (!me.customer) return loginView(view);
  const body = h('div', { class: 'seg-body swap-in' }, skeletons(1)); view.append(gwrap(pageHead('Wishlist', 'Products you saved for later.'), body));
  try { const list = await api('/account/wishlist'); swap(body, list.length ? h('div', { class: 'pgrid' }, list.map(p => productCard(p))) : h('div', { class: 'empty' }, icon('heart'), h('p', null, 'Nothing saved yet.'))); } catch (e) { swap(body, h('p', { class: 'muted' }, e.message)); }
});

/* /account and /login: log in, or send a logged-in person to the right page */
route(/^\/(account|login)$/, async view => {
  if (!me.customer) { setTitle(t('account')); return loginView(view); }
  if (wasBack() && history.length > 1) { history.go(-1); return; } // pressed Back onto a redirect page: keep going back instead of bouncing to My orders again
  const hs = location.hash.slice(1); const to = hs === 'wishlist' ? '/wishlist' : hs === 'profile' || hs === 'addresses' ? '/profile' + (hs === 'addresses' ? '#addresses' : '') : '/orders';
  nav(to, true);
});

/* /profile : Profile + Addresses tabs */
route(/^\/profile$/, async view => {
  setTitle(t('profile')); if (!me.customer) return loginView(view);
  const body = h('div', { class: 'seg-body' });
  const logout = h('button', { class: 'btn ghost sm', onclick: async () => { if (!await confirmBox({ title: 'Log out?', text: 'You can log back in anytime with your email.', ok: 'Log out', cancel: 'Stay logged in' })) return; await api('/auth/logout', { method: 'POST' }); me.customer = null; ls.del('sy_wish'); draft.del('checkout'); draft.del('login'); wish.ids.clear(); guardOff(); location.href = '/'; } }, t('logout'));
  const show = async k => {
    if (k === 'addresses') addresses();
    else { profile(); }
  };
  const first = me.customer.first_name || (me.customer.name || '').split(' ')[0] || '';
  view.append(gwrap(pageHead(first ? `Hi ${first}` : 'Profile', me.customer.email, logout), segTabs([['profile', 'Profile'], ['addresses', 'Addresses']], location.hash === '#addresses' ? 'addresses' : 'profile', show), body));
  function profile() {
    const c = me.customer, val = { fn: c.first_name || '', ln: c.last_name || '', ph: c.phone || '', mk: !!c.marketing_optin };
    const fn = h('input', { class: 'inp', value: val.fn }), ln = h('input', { class: 'inp', value: val.ln }), phone = h('input', { class: 'inp', value: val.ph, inputmode: 'numeric', maxlength: 10 });
    const mk = h('input', { type: 'checkbox', role: 'switch', checked: val.mk });
    const old = h('input', { class: 'inp', type: 'password', autocomplete: 'current-password' }), np = h('input', { class: 'inp', type: 'password', autocomplete: 'new-password' });
    const saveBtn = h('button', { class: 'btn sv-btn', disabled: true }, t('save')), cancelBtn = h('button', { class: 'btn ghost sm sv-cancel', disabled: true }, 'Undo'), hint = h('span', { class: 'sv-hint' }, 'No changes yet');
    const dirty = () => fn.value !== val.fn || ln.value !== val.ln || phone.value !== val.ph || mk.checked !== val.mk;
    const check = () => { const d = dirty(); saveBtn.disabled = !d; cancelBtn.disabled = !d; bar.classList.toggle('dirty', d); hint.textContent = d ? 'You have unsaved changes' : 'No changes yet'; };
    [fn, ln, phone].forEach(x => x.addEventListener('input', check)); mk.addEventListener('change', check);
    cancelBtn.addEventListener('click', () => { fn.value = val.fn; ln.value = val.ln; phone.value = val.ph; mk.checked = val.mk; check(); });
    saveBtn.addEventListener('click', async () => { try { const r = await busy(saveBtn, () => api('/account/me', { method: 'PATCH', body: { first_name: fn.value, last_name: ln.value, phone: phone.value, marketing_optin: mk.checked, complete: true } })); me.customer = r.customer; val.fn = fn.value; val.ln = ln.value; val.ph = phone.value; val.mk = mk.checked; check(); toast('Saved'); } catch (x) { toast(x.message, { err: true }); } });
    const bar = h('div', { class: 'savebar' }, hint, h('div', { class: 'row', style: { gap: '8px' } }, cancelBtn, saveBtn));
    swap(body, h('div', { class: 'co' }, h('div', { class: 'stack-lg' },
      h('div', { class: 'card stack glass-card' }, h('h3', null, t('profile')), h('div', { class: 'fl-two' }, field('First name', fn), field('Last name', ln)), field(t('phone'), phone), h('p', { class: 'muted small' }, 'Email: ' + c.email), h('label', { class: 'check sw' }, mk, h('span', null, t('marketing_ok')))),
      settingsCard(),
      h('div', { class: 'card stack glass-card' }, h('h3', null, 'Your data'), h('p', { class: 'muted small' }, 'Download what we hold about you, or delete your account. Order records needed for tax and law are kept without your login.'), h('a', { class: 'btn ghost', href: '/api/account/export', download: 'my-data.json' }, 'Download my data'), h('button', { class: 'btn ghost', style: { color: 'var(--err)' }, onclick: () => { const pw = h('input', { class: 'inp', type: c.has_password ? 'password' : 'text', placeholder: c.has_password ? 'Your password' : 'Type DELETE to confirm' }); const m = modal(h('div', { class: 'stack' }, h('h3', null, 'Delete account?'), h('p', { class: 'muted' }, c.has_password ? 'This cannot be undone. Enter your password to confirm.' : 'This cannot be undone. Type the word DELETE below to confirm.'), pw, h('button', { class: 'btn', onclick: async () => { try { const r = await api('/account/delete', { method: 'POST', body: { password: pw.value } }); me.customer = null; m.close(); toast(r.message); nav('/'); } catch (x) { toast(x.message, { err: true }); } } }, 'Delete my account'))); } }, 'Delete account')),
      bar)));
  }
  async function addresses() {
    swap(body, skeletons(1));
    const openForm = a => {
      const v = a || {}, f = {};
      const mk = (k, label, extra) => { f[k] = h('input', Object.assign({ class: 'inp', value: v[k] || '' }, extra || {})); return field(label, f[k]); };
      let m; const save = async btn => { const payload = {}; Object.keys(f).forEach(k => { payload[k] = f[k].value; });
        try { await busy(btn, () => api(a ? '/account/addresses/' + a.id : '/account/addresses', { method: a ? 'PUT' : 'POST', body: payload })); m.close(); toast('Address saved'); addresses(); } catch (x) { toast(x.message, { err: true }); } };
      m = modal(h('div', { class: 'stack' }, h('h3', null, a ? 'Edit address' : 'Add a new address'), mk('name', 'Full name', { autocomplete: 'name', value: v.name || [me.customer.first_name, me.customer.last_name].filter(Boolean).join(' ') }), mk('phone', 'Mobile number', { inputmode: 'numeric', maxlength: 10, value: v.phone || me.customer.phone || '' }), mk('line1', 'House no., street, area'), mk('line2', 'Landmark (optional)'),
        h('div', { class: 'fl-two' }, mk('pincode', 'Pincode', { inputmode: 'numeric', maxlength: 6 }), mk('city', 'City')), mk('district', 'District'), mk('state', 'State'), h('button', { class: 'btn', onclick: e => save(e.currentTarget) }, 'Save address')));
    };
    try {
      const list = await api('/account/addresses');
      swap(body, h('div', { class: 'stack' }, h('div', { class: 'row between' }, h('p', { class: 'muted small', style: { margin: 0 } }, list.length ? `${list.length} saved address${list.length > 1 ? 'es' : ''}` : 'No saved address yet'), h('button', { class: 'btn sm', onclick: () => openForm(null) }, '+ Add new address')),
        list.map(a => h('div', { class: 'card glass-card addr' }, h('div', { class: 'small' }, h('div', { class: 'row', style: { gap: '8px' } }, h('b', null, a.name), a.is_default ? h('span', { class: 'badge soft' }, 'Default') : null), h('div', null, `${a.line1}${a.line2 ? ', ' + a.line2 : ''}, ${a.city}${a.district && a.district !== a.city ? ', ' + a.district : ''}, ${a.state} - ${a.pincode}`), h('div', { class: 'muted' }, a.phone)),
          h('div', { class: 'row', style: { gap: '8px', marginTop: '10px', flexWrap: 'wrap' } }, h('button', { class: 'btn ghost sm', onclick: () => openForm(a) }, 'Edit'), a.is_default ? null : h('button', { class: 'btn ghost sm', onclick: async () => { await api('/account/addresses/' + a.id + '/default', { method: 'POST' }); addresses(); } }, 'Make default'), h('button', { class: 'btn ghost sm', style: { color: 'var(--err)' }, onclick: async () => { if (!await confirmBox({ title: 'Remove this address?', text: 'It will be deleted from your saved addresses.', ok: 'Remove', cancel: 'Keep it', danger: true })) return; await api('/account/addresses/' + a.id, { method: 'DELETE' }); addresses(); } }, t('remove')))))));
    } catch (e) { swap(body, h('p', { class: 'muted' }, e.message)); }
  }
  show(location.hash === '#addresses' ? 'addresses' : 'profile');
});
function loginView(view, opt = {}) {
  // 4 steps: 1 email -> 2 code -> 3 name + mobile -> 4 address (can be skipped). Each step has its own glass card.
  let step = 1, tick = null, prevStep = 1; const keep = { email: (draft.get('login') || {}).email || '' };
  const wrapEl = h('div', { class: 'auth-wrap' }, h('div', { class: 'auth-orb o1' }), h('div', { class: 'auth-orb o2' }));
  const card = h('div', { class: 'auth-card' }); const prog = h('div', { class: 'auth-prog' });
  wrapEl.append(h('div', { class: 'auth-col' }, prog, card));
  const finish = () => { const nx = afterLogin.take(); draft.del('login'); guardOff(); nav(nx && !/^\/(login|account)/.test(nx) ? nx : '/orders', true); location.reload(); };
  const afterAuth = async r => { me.customer = r.customer; await wish.sync(); const c = r.customer; if (!c.first_name || !c.phone) { step = 3; paint(); } else finish(); };
  const bar = () => { clear(prog); for (let k = 1; k <= 4; k++) prog.append(h('i', { class: k < step ? 'done' : k === step ? 'on' : '' })); };
  const head = (title, sub) => h('div', { class: 'auth-head' }, h('div', { class: 'auth-mark' }, icon('user')), h('h2', null, title), sub ? h('p', { class: 'muted' }, sub) : null);
  const fld = (label, input) => h('label', { class: 'fl' }, input, h('span', null, label));
  const mk = (type, ph, extra) => h('input', Object.assign({ class: 'fl-in', type, placeholder: ' ' }, extra || {}));
  const paint = () => {
    clear(card); if (tick) { clearInterval(tick); tick = null; } bar(); card.className = 'auth-card gl' + step; slideIn(card, step >= prevStep ? 1 : -1); prevStep = step;
    if (step === 1) {
      const email = mk('email', '', { autocomplete: 'email', inputmode: 'email', value: keep.email });
      const send = async btn => { keep.email = email.value.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(keep.email)) return toast('Enter a valid email address.', { err: true });
        try { await busy(btn, () => api('/auth/otp/send', { method: 'POST', body: { email: keep.email } })); step = 2; paint(); } catch (x) { toast(x.message, { err: true }); } };
      card.append(head(opt.gate ? 'Log in to place your order' : 'Welcome to ' + BOOT.brand.name, opt.gate ? 'Your cart is safe. Log in with your email and you will come straight back to checkout.' : 'Log in or create your account with just your email. No password needed.'), fld('Email address', email),
        h('button', { class: 'btn auth-btn', onclick: e => send(e.currentTarget) }, 'Continue'),
        h('p', { class: 'auth-fine' }, 'By continuing you agree to our ', h('a', { class: 'link', href: '/policy/terms', target: '_blank' }, 'Terms'), ' and ', h('a', { class: 'link', href: '/policy/privacy', target: '_blank' }, 'Privacy Policy'), '.'));
      email.addEventListener('input', () => { const v = email.value.trim(); if (v) draft.set('login', { email: v }); else draft.del('login'); }); email.addEventListener('keydown', e => { if (e.key === 'Enter') send(card.querySelector('.auth-btn')); }); setTimeout(() => email.focus(), 60);
    } else if (step === 2) {
      const boxes = Array.from({ length: 6 }, () => h('input', { class: 'otp-b', inputmode: 'numeric', maxlength: 1, autocomplete: 'one-time-code' }));
      const row = h('div', { class: 'otp-row' }, boxes); let busyNow = false;
      const value = () => boxes.map(b => b.value).join('');
      const verify = async () => { if (busyNow || value().length !== 6) return; busyNow = true;
        try { afterAuth(await api('/auth/otp/verify', { method: 'POST', body: { email: keep.email, code: value(), terms: true } })); } catch (x) { toast(x.message, { err: true }); boxes.forEach(b => { b.value = ''; }); boxes[0].focus(); busyNow = false; } };
      boxes.forEach((b, k) => {
        b.addEventListener('input', () => { b.value = b.value.replace(/\D/g, '').slice(-1); if (b.value && boxes[k + 1]) boxes[k + 1].focus(); verify(); });
        b.addEventListener('keydown', e => { if (e.key === 'Backspace' && !b.value && boxes[k - 1]) boxes[k - 1].focus(); });
        b.addEventListener('paste', e => { const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (!d) return; e.preventDefault(); d.split('').forEach((c, q) => { boxes[q].value = c; }); (boxes[Math.min(d.length, 5)]).focus(); verify(); });
      });
      const resend = h('button', { class: 'link auth-link', disabled: true }, 'Resend code'); let left = 45;
      const upd = () => { resend.disabled = left > 0; resend.textContent = left > 0 ? `Resend code in ${left}s` : 'Resend code'; }; upd();
      tick = setInterval(() => { if (!card.isConnected) { clearInterval(tick); return; } left = Math.max(0, left - 1); upd(); }, 1000);
      const spamBox = h('div', { class: 'spam-note hide', role: 'status' });
      const showSpam = () => { clear(spamBox).append(icon('info'), h('div', null, h('b', null, 'A new code was sent to ', h('u', null, keep.email), '.'), h('div', null, 'Not in your Inbox? Check your ', h('b', null, 'Spam'), ' or ', h('b', null, 'Promotions'), ' folder.'))); spamBox.classList.remove('hide'); };
      resend.addEventListener('click', async () => { try { await api('/auth/otp/send', { method: 'POST', body: { email: keep.email } }); left = 45; upd(); showSpam(); toast('A new code is on its way.'); } catch (x) { toast(x.message, { err: true }); } });
      card.append(head('Check your email', `We sent a 6-digit code to ${keep.email}. It works for 10 minutes. Check Spam if you do not see it.`), row, spamBox,
        h('button', { class: 'btn auth-btn', onclick: verify }, 'Verify'), h('div', { class: 'row between' }, resend, h('button', { class: 'link auth-link', onclick: () => { step = 1; paint(); } }, 'Change email')));
      setTimeout(() => boxes[0].focus(), 60);
    } else if (step === 3) {
      const c = me.customer || {};
      const fn = mk('text', '', { autocomplete: 'given-name', value: c.first_name || '' }), ln = mk('text', '', { autocomplete: 'family-name', value: c.last_name || '' }), ph = mk('tel', '', { autocomplete: 'tel-national', inputmode: 'numeric', maxlength: 10, value: c.phone || '' });
      const save = async btn => { const phone = ph.value.replace(/\D/g, '');
        if (fn.value.trim().length < 2) return toast('Please enter your first name.', { err: true }); if (!/^[6-9]\d{9}$/.test(phone)) return toast('Enter a valid 10-digit mobile number.', { err: true });
        try { const r = await busy(btn, () => api('/account/me', { method: 'PATCH', body: { first_name: fn.value, last_name: ln.value, phone, complete: true } })); me.customer = r.customer; step = 4; paint(); } catch (x) { toast(x.message, { err: true }); } };
      card.append(head('Tell us about you', 'So we can deliver your orders and reach you if needed.'), h('div', { class: 'fl-two' }, fld('First name', fn), fld('Last name', ln)),
        h('div', { class: 'fl-phone' }, h('span', { class: 'cc' }, '+91'), fld('Mobile number', ph)), h('button', { class: 'btn auth-btn', onclick: e => save(e.currentTarget) }, 'Continue'));
      setTimeout(() => fn.focus(), 60);
    } else {
      const l1 = mk('text', '', { autocomplete: 'address-line1' }), l2 = mk('text', '', { autocomplete: 'address-line2' }), pin = mk('text', '', { inputmode: 'numeric', maxlength: 6, autocomplete: 'postal-code' }), city = mk('text', '', { autocomplete: 'address-level2' }), st = mk('text', '', { autocomplete: 'address-level1' });
      const save = async btn => { const a = { name: [me.customer.first_name, me.customer.last_name].filter(Boolean).join(' '), phone: me.customer.phone, line1: l1.value, line2: l2.value, pincode: pin.value.trim(), city: city.value, state: st.value, is_default: 1 };
        try { await busy(btn, () => api('/account/addresses', { method: 'POST', body: a })); finish(); } catch (x) { toast(x.message, { err: true }); } };
      card.append(head('Where should we deliver?', 'You can skip this now and add it when you place your first order.'), fld('House no., street, area', l1), fld('Landmark (optional)', l2),
        h('div', { class: 'fl-two' }, fld('Pincode', pin), fld('City', city)), fld('State', st),
        h('button', { class: 'btn auth-btn', onclick: e => save(e.currentTarget) }, 'Save and continue'), h('button', { class: 'link auth-link center', onclick: finish }, 'Skip for now'));
      setTimeout(() => l1.focus(), 60);
    }
  };
  if (me.customer && (!me.customer.first_name || !me.customer.phone)) step = 3;
  paint(); view.append(wrapEl); guardWatch(wrapEl, () => step === 2 || step === 3, false, { title: 'Finish your account setup?', text: 'Your name and mobile number are still needed to deliver your orders. If you leave now, you will have to add them later.', ok: 'Leave anyway', cancel: 'Continue setup' });
}
route(/^\/reset$/, async (view, m, q) => {
  const pw = h('input', { class: 'inp', type: 'password', autocomplete: 'new-password' });
  view.append(wrap(h('div', { class: 'card stack', style: { maxWidth: '440px', margin: '0 auto' } }, h('h2', null, 'Choose a new password'), field('New password (8+ characters)', pw), h('button', { class: 'btn', onclick: async e => { try { await busy(e.currentTarget, () => api('/auth/reset', { method: 'POST', body: { token: q.get('token'), password: pw.value } })); toast('Password changed. Please log in.'); nav('/account'); } catch (x) { toast(x.message, { err: true }); } } }, t('save')))));
});

/* ================= INFO PAGES ================= */
route(/^\/policy\/([a-z0-9-]+)$/, async (view, m) => {
  const p = await api('/policies/' + m[1]); setTitle(tr(p, 'title'));
  view.append(wrap(h('div', { style: { maxWidth: '760px', margin: '0 auto' } }, h('h1', { style: { fontSize: 'clamp(1.8rem,5vw,2.6rem)' } }, tr(p, 'title')), h('p', { class: 'muted small', style: { margin: '8px 0 24px' } }, `Version ${p.version} · Updated ${new Date(p.updated_at).toLocaleDateString('en-IN', { dateStyle: 'long' })}`), h('div', { class: 'rte', html: (lang() === 'hi' && p.body_hi) || p.body }))));
});
route(/^\/about$/, (view) => nav('/policy/about', true));
route(/^\/faq$/, async view => { setTitle('FAQ'); const f = await api('/faqs'); view.append(wrap(h('div', { style: { maxWidth: '760px', margin: '0 auto' } }, h('h1', { style: { fontSize: 'clamp(1.8rem,5vw,2.6rem)', marginBottom: '16px' } }, 'FAQ'), f.length ? faqList(f) : h('p', { class: 'muted' }, 'No questions yet.'), h('p', { style: { marginTop: '20px' } }, h('a', { class: 'btn', href: '/contact' }, t('support')))))); });
function contactForm(kind, q) {
  const B = BOOT.brand, c = me.customer || {};
  const f = { name: h('input', { class: 'inp', value: c.name || '', autocomplete: 'name' }), email: h('input', { class: 'inp', type: 'email', value: c.email || '', autocomplete: 'email' }), phone: h('input', { class: 'inp', inputmode: 'numeric', maxlength: 10, value: c.phone || '' }), order: h('input', { class: 'inp', value: q.get('order') || '' }), subject: h('input', { class: 'inp' }), message: h('textarea', { class: 'inp', maxlength: 3000, rows: 5 }) };
  const out = h('div');
  let touched = false; const root = (() => {
  return h('div', { class: 'card stack' }, field(t('name'), f.name), h('div', { class: 'grid2' }, field('Email', f.email), field(t('phone'), f.phone)), h('div', { class: 'grid2' }, field(t('order_no') + ' (optional)', f.order), field('Subject', f.subject)), field(t('msg'), f.message),
    h('button', { class: 'btn', onclick: async e => { try { touched = false; const r = await busy(e.currentTarget, () => api('/contact', { method: 'POST', body: { kind, name: f.name.value, email: f.email.value, phone: f.phone.value, order_number: f.order.value, subject: f.subject.value, message: f.message.value } })); clear(out).append(h('div', { class: 'box-note' }, icon('check'), h('span', null, r.message + ' Reference: ', h('b', null, r.ref)))); Object.values(f).forEach(x => { x.value = ''; }); } catch (x) { toast(x.message, { err: true }); } } }, t('send')), out);
  })(); root.addEventListener('input', () => { touched = true; }); guardWatch(root, () => touched, true); return root;
}
route(/^\/contact$/, async (view, m, q) => {
  setTitle(t('support')); const B = BOOT.brand;
  view.append(wrap(h('div', { class: 'co' }, h('div', null, h('h1', { style: { fontSize: 'clamp(1.8rem,5vw,2.6rem)', marginBottom: '16px' } }, t('support')), contactForm('contact', q)),
    h('aside', { class: 'card stack' }, h('h3', null, 'Talk to us'), B.phone ? h('p', null, h('a', { href: 'tel:' + B.phone }, B.phone)) : null, (B.whatsapp || B.phone) ? h('a', { class: 'btn', style: { background: '#25a244', color: '#fff' }, href: `https://wa.me/91${String(B.whatsapp || B.phone).replace(/\D/g, '').slice(-10)}`, target: '_blank', rel: 'noopener' }, 'WhatsApp') : null, B.email ? h('p', null, h('a', { href: 'mailto:' + B.email }, B.email)) : null,
      B.support_hours ? h('p', { class: 'muted small' }, B.support_hours) : null, B.holiday_notice ? h('p', { class: 'box-note warn' }, B.holiday_notice) : null, h('p', { class: 'small muted' }, [B.legal_name, B.address, B.city, B.state, B.pincode].filter(Boolean).join(', '))))));
});
route(/^\/grievance$/, async (view, m, q) => {
  setTitle(t('grievance')); const g = BOOT.brand.grievance || {};
  view.append(wrap(h('div', { class: 'co' }, h('div', null, h('h1', { style: { fontSize: 'clamp(1.8rem,5vw,2.6rem)', marginBottom: '8px' } }, t('grievance')), h('p', { class: 'muted', style: { marginBottom: '16px' } }, 'If you are not happy with an order, product or our service, write to us here. We acknowledge your complaint within 48 hours and aim to resolve it within one month.'), contactForm('grievance', q)),
    h('aside', { class: 'card stack' }, h('h3', null, 'Grievance Officer'), g.name ? h('p', null, h('b', null, g.name), g.designation ? `, ${g.designation}` : '') : h('p', { class: 'muted' }, 'Details will be shown here.'), g.email ? h('p', null, h('a', { href: 'mailto:' + g.email }, g.email)) : null, g.phone ? h('p', null, h('a', { href: 'tel:' + g.phone }, g.phone)) : null, g.address ? h('p', { class: 'small muted' }, g.address) : null))));
});
