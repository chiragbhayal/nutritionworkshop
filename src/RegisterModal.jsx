// Booking + payment for the FGIIT 1-day workshops (same file in all 4 landing pages).
// Flow: choose package (this workshop or a combo), batch and seats → details → FG API creates the order
// (server prices it; Razorpay: Gomzi Consulting) → Razorpay Checkout → FG API verifies the payment, marks the
// order paid and emails the invoice. The paid order shows in Gomzi admin > FGIIT > All Order.
// Prices shown here mirror fg-api/src/controllers/public/fgiit-workshop/catalog.js; the server's price is final.
import { useEffect, useRef, useState } from 'react';
import { COMBOS, SITE, WORKSHOP, WORKSHOP_LABELS } from './data.js';
import { BOOKING_API, formatDate, formatINR, Icon, waLink } from './shared.jsx';
import { isEarly, openBatches, quoteBooking, selectBatch } from './workshop-booking.js';

const API = BOOKING_API;
const ROLES = ['Trainer', 'Student', 'Athlete', 'Other'];
const SOURCES = ['Instagram', 'Friend', 'Gym', 'WhatsApp', 'Other'];
const DIET_OPTIONS = [
  { value: 'veg', label: 'Veg' },
  { value: 'non-veg', label: 'Non-veg' },
];

/** Custom accessible dropdown matching the modal's rounded-paper UI. */
function SelectField({ value, onChange, options, placeholder, ...ariaProps }) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const rootRef = useRef(null);
  const btnRef = useRef(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    setOpen((was) => {
      if (!was) {
        const idx = options.findIndex((o) => o.value === value && !o.disabled);
        setActiveIdx(idx >= 0 ? idx : options.findIndex((o) => !o.disabled));
      }
      return !was;
    });
  };

  const pick = (opt) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
    btnRef.current?.focus();
  };

  const onKeyDown = (e) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        toggle();
      }
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      for (let i = 1; i <= options.length; i++) {
        const next = (activeIdx + step * i + options.length) % options.length;
        if (!options[next].disabled) {
          setActiveIdx(next);
          break;
        }
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (activeIdx >= 0 && options[activeIdx]) pick(options[activeIdx]);
    }
  };

  return (
    <div className="rf-select" ref={rootRef}>
      <button
        ref={btnRef}
        type="button"
        className={'rf-select-btn' + (!selected ? ' is-placeholder' : '')}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggle}
        onKeyDown={onKeyDown}
        {...ariaProps}
      >
        <span>{selected ? selected.label : placeholder || 'Select…'}</span>
        <svg className="rf-select-chev" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="rf-select-menu" role="listbox">
          {options.map((opt, idx) => (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={opt.value === value}
              disabled={opt.disabled}
              className={'rf-select-opt' + (idx === activeIdx ? ' is-active' : '')}
              onMouseEnter={() => !opt.disabled && setActiveIdx(idx)}
              onClick={() => pick(opt)}
            >
              <span>{opt.label}</span>
              {opt.value === value && (
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M3.5 8.5l3 3 6-6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function readUTM() {
  const p = new URLSearchParams(window.location.search);
  return {
    utm_source: p.get('utm_source') || '',
    utm_campaign: p.get('utm_campaign') || '',
    utm_content: p.get('utm_content') || p.get('ad_name') || '',
  };
}

const FRIENDLY = 'We couldn’t reach the booking server. Please check your connection and try again.';
async function api(path, body) {
  let res;
  try {
    res = await fetch(API + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  } catch {
    throw new Error(FRIENDLY);
  }
  const json = await res.json().catch(() => ({}));
  // 400s carry customer-safe messages (sold out, invalid batch…); anything else gets a plain one.
  if (!res.ok) throw new Error(res.status === 400 && json.message ? json.message : json.message && res.status >= 500 ? json.message : FRIENDLY);
  return json.data;
}

let checkoutScript;
const loadCheckout = () =>
  window.Razorpay
    ? Promise.resolve(true)
    : (checkoutScript ||= new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
        s.onload = () => resolve(true);
        s.onerror = () => {
          checkoutScript = null;
          resolve(false);
        };
        document.body.appendChild(s);
      }));

const emptyForm = (batch) => ({
  pkg: 'single',
  batch,
  seats: 1,
  dates: {}, // combo: { [other workshop slug]: date }
  attendees: [],
  dietaryPreferences: [''],
  name: '',
  phone: '',
  email: '',
  role: '',
  city: 'Surat',
  source: '',
});

const seatFields = (form, seats) => ({
  seats,
  attendees: Array.from({ length: seats - 1 }, (_, i) => form.attendees[i] || ''),
  dietaryPreferences: Array.from({ length: seats }, (_, i) => form.dietaryPreferences[i] || ''),
});

export default function RegisterModal({ open, onClose, offer, initialPackage = 'single' }) {
  const [form, setForm] = useState(() => emptyForm(''));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | creating | paying | verifying | done
  const [notice, setNotice] = useState(null); // { tone: 'error' | 'info', text }
  const [booking, setBooking] = useState(null);
  const live = offer.availability;
  const GROUP_MIN = offer.group.min_seats;
  const GROUP_PCT = offer.group.discount_pct;
  const MAX_SEATS = live?.max_seats || 10;
  const firstField = useRef(null);
  const dialog = useRef(null);
  const busy = status === 'creating' || status === 'paying' || status === 'verifying';
  const busyRef = useRef(false);
  busyRef.current = busy;

  // Opening: start from the package the visitor clicked; load live seats; preload checkout.
  useEffect(() => {
    if (!open) return;
    // initialPackage: 'single' | a COMBOS id | 'group' (this workshop, starting at the group size)
    if (initialPackage === 'group') setForm((f) => ({ ...f, pkg: 'single', ...seatFields(f, Math.max(f.seats, GROUP_MIN)) }));
    else setForm((f) => ({ ...f, pkg: COMBOS.some((c) => c.id === initialPackage) ? initialPackage : 'single' }));
    offer.refresh();
    loadCheckout();
  }, [open, initialPackage, offer.refresh, GROUP_MIN]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    document.body.style.overflow = 'hidden';
    // Touch screens: focus the dialog, not the first input, so the keyboard doesn't cover the package choice.
    const t = setTimeout(() => (window.matchMedia('(pointer: coarse)').matches ? dialog.current : firstField.current)?.focus({ preventScroll: true }), 60);
    const onKey = (e) => {
      if (busyRef.current) return; // Razorpay is on top
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && dialog.current) {
        const f = dialog.current.querySelectorAll('button:not(:disabled), a[href], input, select');
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  const now = Date.now();
  // One date per workshop in the package: this page's workshop (form.batch) first, then the combo's others (form.dates).
  const combo = offer.combos.find((c) => c.id === form.pkg);
  const slugs = combo ? [WORKSHOP.slug, ...combo.workshops.filter((s) => s !== WORKSHOP.slug)] : [WORKSHOP.slug];
  const seatsLeftFor = (slug, date) => live?.workshops?.[slug]?.batches?.find((b) => b.date === date)?.seats_left;
  const openDates = (slug) => openBatches(live, slug, now).map((batch) => batch.date);
  const dateOf = (slug) => slug === WORKSHOP.slug ? form.batch : form.dates[slug] || '';
  const shortOf = (slug) => WORKSHOP_LABELS[slug] || live?.workshops?.[slug]?.name || slug;
  const dateKey = (slug) => (slug === WORKSHOP.slug ? 'batch' : `date-${slug}`);
  const quote = (pkg, batch, seats, at) => quoteBooking(pkg, batch, seats, at, offer.pricing, offer.combos, offer.group);
  const price = quote(form.pkg, form.batch, form.seats, now);
  const datesAvailable = slugs.every((slug) => openBatches(live, slug, now).some((batch) => batch.seats_left > 0));
  const canPay = Boolean(live) && !offer.refreshing && !offer.availabilityError && datesAvailable;

  useEffect(() => {
    if (!open || !live || busy || status === 'done') return;
    const batch = selectBatch(openBatches(live, WORKSHOP.slug, Date.now()), form.batch);
    const dates = Object.fromEntries(slugs.filter((slug) => slug !== WORKSHOP.slug).map((slug) => [slug, selectBatch(openBatches(live, slug, Date.now()), form.dates[slug])]));
    if (batch !== form.batch || JSON.stringify(dates) !== JSON.stringify(form.dates)) {
      const changed = Boolean(form.batch && batch !== form.batch) || Object.entries(dates).some(([slug, date]) => form.dates[slug] && date !== form.dates[slug]);
      setForm((current) => ({ ...current, batch, dates }));
      setErrors({});
      if (changed) setNotice({ tone: 'info', text: 'Workshop dates were updated. Please review your batch dates before paying.' });
    }
  }, [open, live, busy, status, form.pkg, form.batch, form.dates]);

  if (!open) return null;

  const update = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setNotice(null);
  };
  const set = (k) => (e) => {
    update({ [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };
  const setSeats = (n) => {
    const seats = Math.max(1, Math.min(MAX_SEATS, n));
    update(seatFields(form, seats));
    setErrors((er) => Object.fromEntries(Object.entries(er).filter(([k]) => !k.startsWith('diet-') || Number(k.slice(5)) < seats)));
  };
  const setAttendee = (i) => (e) => {
    const attendees = [...form.attendees];
    attendees[i] = e.target.value;
    update({ attendees });
  };

  const validate = () => {
    const er = {};
    const digits = form.phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    if (form.name.trim().length < 2) er.name = 'Please enter your full name';
    if (!/^[6-9]\d{9}$/.test(digits)) er.phone = 'Enter a 10-digit Indian mobile number';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) er.email = 'Enter a valid email';
    if (!form.role) er.role = 'Choose one';
    form.dietaryPreferences.forEach((preference, i) => {
      if (!DIET_OPTIONS.some((option) => option.value === preference)) er[`diet-${i}`] = 'Choose Veg or Non-veg';
    });
    if (form.city.trim().length < 2) er.city = 'Enter your city';
    for (const slug of slugs) {
      const date = dateOf(slug);
      const left = seatsLeftFor(slug, date);
      if (!date || !openDates(slug).includes(date)) er[dateKey(slug)] = 'Choose an available date';
      else if (left !== undefined && left < form.seats) er[dateKey(slug)] = left ? `Only ${left} seats left on this date` : 'This date is full. Choose another one.';
    }
    setErrors(er);
    return { ok: Object.keys(er).length === 0, digits };
  };

  const confirm = async (rzp) => {
    setStatus('verifying');
    try {
      const done = await api('/verify-payment', rzp);
      setBooking(done);
    } catch {
      // Paid, but the confirmation call failed: the Razorpay webhook will still confirm it and email the invoice.
      setBooking((b) => ({ ...b, pendingConfirm: true }));
    }
    setStatus('done');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy || !canPay) return;
    const { ok, digits } = validate();
    if (!ok) {
      setTimeout(() => dialog.current?.querySelector('[aria-invalid="true"]')?.focus(), 0);
      return;
    }
    setNotice(null);
    setStatus('creating');
    const customer = { name: form.name.trim(), email: form.email.trim(), mobile: digits, city: form.city.trim(), role: form.role };
    let order;
    try {
      [order] = await Promise.all([
        api('/create-order', {
          package: form.pkg,
          workshop: WORKSHOP.slug,
          batch_date: form.batch,
          batch_dates: combo ? Object.fromEntries(slugs.map((s) => [s, dateOf(s)])) : undefined,
          seats: form.seats,
          expected_amount: price.total,
          customer,
          attendees: form.attendees.map((a) => a.trim()).filter(Boolean),
          dietary_preferences: form.dietaryPreferences.map((preference, i) => ({
            attendee_name: (i === 0 ? form.name : form.attendees[i - 1]).trim() || `Attendee ${i + 1}`,
            preference,
          })),
          heard_from: form.source,
          utm: readUTM(),
          page_url: window.location.href.slice(0, 300),
        }),
        loadCheckout(),
      ]);
    } catch (err) {
      setStatus('idle');
      setNotice({ tone: 'error', text: err.message });
      offer.refresh();
      return;
    }
    if (order?.amount !== price.total || order?.razorpay?.amount !== price.total * 100 || order?.razorpay?.currency !== 'INR' || order?.seats !== form.seats) {
      setStatus('idle');
      setNotice({ tone: 'error', text: 'The checkout total does not match your booking. Please refresh the page and check the price before paying.' });
      return;
    }
    if (!window.Razorpay) {
      setStatus('idle');
      setNotice({ tone: 'error', text: "The payment window couldn't load. Check your connection and try again." });
      return;
    }
    setBooking({ receipt_id: order.receipt_id, amount: order.amount, package_name: order.package_name, seats: order.seats, email: customer.email });
    setStatus('paying');
    const rzp = new window.Razorpay({
      key: order.razorpay.key,
      order_id: order.razorpay.order_id,
      amount: order.razorpay.amount,
      currency: order.razorpay.currency,
      name: SITE.brand,
      description: `${order.package_name} · ${order.seats} seat${order.seats > 1 ? 's' : ''}`,
      prefill: { name: customer.name, email: customer.email, contact: '+91' + digits },
      notes: { receipt_id: order.receipt_id },
      theme: { color: '#99c229' },
      handler: confirm,
      modal: {
        ondismiss: () => {
          setStatus((s) => (s === 'paying' ? 'idle' : s));
          setNotice((n) => n || { tone: 'info', text: 'Payment not completed, so your seat isn’t booked yet. You can try again.' });
        },
      },
    });
    rzp.on('payment.failed', (r) => setNotice({ tone: 'error', text: (r?.error?.description || 'Payment failed') + '. No money was taken. Please try again.' }));
    rzp.open();
  };

  const close = () => {
    if (busy) return;
    onClose();
    setTimeout(() => {
      setStatus('idle');
      setForm(emptyForm(''));
      setErrors({});
      setNotice(null);
      setBooking(null);
    }, 250);
  };

  const field = (k, label, input, hint) => (
    <label className={'rf-field' + (errors[k] ? ' has-error' : '')}>
      <span className="rf-label">{label}</span>
      {input}
      {errors[k] ? (
        <span className="rf-error" id={`err-${k}`}>
          {errors[k]}
        </span>
      ) : hint ? (
        <span className="rf-hint">{hint}</span>
      ) : null}
    </label>
  );
  const aria = (k) => ({ 'aria-invalid': errors[k] ? 'true' : 'false', 'aria-describedby': errors[k] ? `err-${k}` : undefined });
  const dietField = (i) => {
    const key = `diet-${i}`;
    return (
      <fieldset className={'rf-diet' + (errors[key] ? ' has-error' : '')}>
        <legend className="rf-label">{i === 0 ? 'Your recipe preference' : `Attendee ${i + 1} recipe preference`}</legend>
        <div className="rf-diet-options">
          {DIET_OPTIONS.map((option) => (
            <label key={option.value} className={'rf-diet-option' + (form.dietaryPreferences[i] === option.value ? ' on' : '')}>
              <input
                type="radio"
                name={key}
                value={option.value}
                checked={form.dietaryPreferences[i] === option.value}
                required
                {...aria(key)}
                onChange={() => {
                  const dietaryPreferences = [...form.dietaryPreferences];
                  dietaryPreferences[i] = option.value;
                  update({ dietaryPreferences });
                  setErrors((er) => ({ ...er, [key]: undefined }));
                }}
              />
              <span className={'diet-mark ' + option.value} aria-hidden="true" />
              {option.label}
            </label>
          ))}
        </div>
        {errors[key] && <span className="rf-error" id={`err-${key}`}>{errors[key]}</span>}
      </fieldset>
    );
  };

  const packages = [
    { id: 'single', name: WORKSHOP.short, note: '1-day workshop · Certificate included', price: quote('single', form.batch, 1, now).unit, was: isEarly(form.batch, now, offer.pricing.earlyBirdDays) ? offer.pricing.price : null },
    ...offer.combos.map((c) => ({ id: c.id, name: c.name, note: c.includes, price: c.price, was: c.was })),
  ];
  const pickDate = (slug) => (nextDate) => {
    update(slug === WORKSHOP.slug ? { batch: nextDate } : { dates: { ...form.dates, [slug]: nextDate } });
    if (errors[dateKey(slug)]) setErrors((er) => ({ ...er, [dateKey(slug)]: undefined }));
  };
  const dateField = (slug) => {
    const value = dateOf(slug);
    const left = seatsLeftFor(slug, value);
    const own = slug === WORKSHOP.slug;
    const hint = left !== undefined && left > 0 && left <= 10 ? `Only ${left} seats left` : own && WORKSHOP.timeLabel && !/tba/i.test(WORKSHOP.timeLabel) ? WORKSHOP.timeLabel : null;
    const dateOptions = openDates(slug).map((d) => {
      const l = seatsLeftFor(slug, d);
      return { value: d, label: `${formatDate(d)}${l === 0 ? ' · Full' : ''}`, disabled: l === 0 };
    });
    return (
      <div key={slug}>
        {field(
          dateKey(slug),
          combo ? `${shortOf(slug)} date` : 'Batch date',
          <SelectField value={value} onChange={pickDate(slug)} options={dateOptions} placeholder="No dates available" {...aria(dateKey(slug))} />,
          hint
        )}
      </div>
    );
  };
  const payLabel = status === 'creating' ? 'Starting secure payment…' : status === 'paying' ? 'Complete payment in the Razorpay window…' : status === 'verifying' ? 'Confirming your booking…' : `Pay ${formatINR(price.total)} securely`;

  return (
    <div className="rf-overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="rf-dialog" role="dialog" aria-modal="true" aria-labelledby="rf-title" ref={dialog} tabIndex={-1}>
        <button className="rf-close" onClick={close} aria-label="Close" disabled={busy}>
          <Icon name="x" size={20} />
        </button>

        {status === 'done' && booking ? (
          <div className="rf-done">
            <div className="rf-done-badge">
              <Icon name="check" size={34} />
            </div>
            <h2 id="rf-title">You’re booked, {form.name.trim().split(' ')[0]}!</h2>
            <p className="rf-muted">
              {booking.pendingConfirm
                ? 'Payment received. We’re confirming it with the bank; your workshop ticket and invoice will reach your email shortly.'
                : `Payment received. Your workshop ticket and invoice${booking.invoice_number ? ` (${booking.invoice_number})` : ''} are on the way to ${booking.email}.`}
            </p>
            <div className="rf-ticket">
              <div className="rf-ticket-row">
                <span>Booking ID</span>
                <b>{booking.receipt_id}</b>
              </div>
              <div className="rf-ticket-row">
                <span>Package</span>
                <b>
                  {booking.package_name} · {booking.seats} seat{booking.seats > 1 ? 's' : ''}
                </b>
              </div>
              {(booking.workshops || []).map((w) => (
                <div className="rf-ticket-row" key={w.name}>
                  <span>{w.name}</span>
                  <b>
                    {w.date_label}
                    {w.time && !/announced/i.test(w.time) ? ` · ${w.time}` : ''}
                  </b>
                </div>
              ))}
              <div className="rf-ticket-row">
                <span>Venue</span>
                <b>{SITE.address}</b>
              </div>
              {(booking.dietary_preferences || []).map((diet, i) => (
                <div className="rf-ticket-row" key={`diet-${i}`}>
                  <span>{diet.attendee_name} · Recipe preference</span>
                  <b>{DIET_OPTIONS.find((option) => option.value === diet.preference)?.label}</b>
                </div>
              ))}
              <div className="rf-ticket-row total">
                <span>Paid</span>
                <b>{formatINR(booking.amount)}</b>
              </div>
            </div>
            {booking.invoice_url && (
              <a className="rf-submit" href={booking.invoice_url} target="_blank" rel="noreferrer">
                Download invoice <Icon name="arrow" />
              </a>
            )}
            <a className="rf-wa" href={waLink(`Hi FGIIT, I just booked ${booking.package_name} (Booking ID ${booking.receipt_id}).`)} target="_blank" rel="noreferrer">
              <Icon name="chat" size={18} /> Questions? Chat with us on WhatsApp
            </a>
          </div>
        ) : (
          <form onSubmit={submit} noValidate aria-busy={busy}>
            <div className="rf-head">
              <span className="rf-kicker">1-day workshop · Certificate included</span>
              <h2 id="rf-title">{WORKSHOP.name}</h2>
            </div>

            {offer.refreshing && <p className="rf-alert info" role="status">Checking workshop dates…</p>}
            {offer.availabilityError && <p className="rf-alert error" role="alert">{offer.availabilityError} <button type="button" className="rf-refresh" onClick={offer.refresh}>Try again</button></p>}
            {!offer.refreshing && !offer.availabilityError && !datesAvailable && <p className="rf-alert info" role="status">{combo ? 'This package does not currently have an available date for every workshop. Choose another package or check back for new dates.' : 'No workshop dates are currently open for booking. New dates will be announced soon.'}</p>}

            <fieldset className="rf-block">
              <legend className="rf-label">Choose your package</legend>
              <div className="rf-pkgs" role="radiogroup">
                {packages.map((p) => (
                  <label key={p.id} className={'rf-pkg' + (form.pkg === p.id ? ' on' : '')}>
                    <input type="radio" name="pkg" value={p.id} checked={form.pkg === p.id} onChange={() => update({ pkg: p.id })} />
                    <span className="rf-pkg-name">{p.name}</span>
                    <span className="rf-pkg-note">{p.note}</span>
                    <span className="rf-pkg-price">
                      <b>{formatINR(p.price)}</b>
                      {p.was && <s>{formatINR(p.was)}</s>}
                      <small>/seat</small>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {combo && <p className="rf-label rf-dates-title">Choose a date for each workshop</p>}
            <div className="rf-grid rf-block">
              {slugs.map(dateField)}
              <div className="rf-field">
                <span className="rf-label" id="rf-seats-label">
                  Seats
                </span>
                <div className="rf-stepper" role="group" aria-labelledby="rf-seats-label">
                  <button type="button" onClick={() => setSeats(form.seats - 1)} disabled={form.seats <= 1} aria-label="One seat less">
                    −
                  </button>
                  <output aria-live="polite">{form.seats}</output>
                  <button type="button" onClick={() => setSeats(form.seats + 1)} disabled={form.seats >= MAX_SEATS} aria-label="One seat more">
                    +
                  </button>
                </div>
                <span className="rf-hint">
                  {form.pkg !== 'single'
                    ? 'Combo price per seat'
                    : form.seats >= GROUP_MIN
                      ? `Group discount on: ${GROUP_PCT}% off each seat`
                      : `Book ${GROUP_MIN} or more: ${GROUP_PCT}% off each seat`}
                  {form.seats >= MAX_SEATS && ' · more than 10? WhatsApp us'}
                </span>
              </div>
            </div>

            <div className="rf-grid">
              {field('name', 'Full name', <input ref={firstField} value={form.name} onChange={set('name')} autoComplete="name" placeholder="Your name" {...aria('name')} />)}
              {field(
                'phone',
                'WhatsApp number',
                <div className="rf-phone">
                  <span>+91</span>
                  <input value={form.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel-national" placeholder="98765 43210" {...aria('phone')} />
                </div>
              )}
              {field('email', 'Email (ticket & invoice are sent here)', <input type="email" value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@example.com" {...aria('email')} />)}
              {field(
                'role',
                'I am a',
                <SelectField
                  value={form.role}
                  onChange={(val) => {
                    update({ role: val });
                    if (errors.role) setErrors((er) => ({ ...er, role: undefined }));
                  }}
                  options={ROLES.map((r) => ({ value: r, label: r }))}
                  placeholder="Select…"
                  {...aria('role')}
                />
              )}
              {field('city', 'City', <input value={form.city} onChange={set('city')} autoComplete="address-level2" {...aria('city')} />)}
              {field(
                'source',
                'How did you hear about us? (optional)',
                <SelectField
                  value={form.source}
                  onChange={(val) => update({ source: val })}
                  options={SOURCES.map((r) => ({ value: r, label: r }))}
                  placeholder="Select…"
                />
              )}
            </div>

            <div className="rf-block">
              {dietField(0)}
              <p className="rf-hint">Both vegetarian and non-vegetarian recipes are covered. Select your preference for the live cooking session.</p>
            </div>

            {form.seats > 1 && (
              <fieldset className="rf-block rf-attendees">
                <legend className="rf-label">Who else is coming? Names are optional; choose a recipe preference for each seat.</legend>
                <div className="rf-grid">
                  {form.attendees.map((a, i) => (
                    <div className="rf-attendee" key={i}>
                      {field(`attendee-${i}`, `Attendee ${i + 2} name (for the certificate)`, <input value={a} onChange={setAttendee(i)} placeholder={`Attendee ${i + 2} name`} />)}
                      {dietField(i + 1)}
                    </div>
                  ))}
                </div>
              </fieldset>
            )}

            <div className="rf-sum" aria-live="polite">
              <div className="rf-sum-row">
                <span>
                  {combo ? combo.name : WORKSHOP.short} × {form.seats} seat{form.seats > 1 ? 's' : ''}
                </span>
                <span>{formatINR(price.gross)}</span>
              </div>
              {price.lines.map((l) => (
                <div className="rf-sum-row save" key={l.label}>
                  <span>{l.label}</span>
                  <span>−{formatINR(-l.value)}</span>
                </div>
              ))}
              <div className="rf-sum-row total">
                <span>Total</span>
                <b>{formatINR(price.total)}</b>
              </div>
            </div>

            {notice && (
              <p className={'rf-alert ' + notice.tone} role={notice.tone === 'error' ? 'alert' : 'status'}>
                {notice.text}{' '}
                <a href={waLink(`Hi FGIIT, I need help booking ${WORKSHOP.name}.`)} target="_blank" rel="noreferrer">
                  WhatsApp us
                </a>
              </p>
            )}

            <button className="rf-submit" type="submit" disabled={busy || !canPay}>
              {busy && <span className="rf-spin" aria-hidden="true" />}
              {payLabel}
              {!busy && <Icon name="arrow" />}
            </button>
            <p className="rf-fine">
              <Icon name="shield" size={14} /> UPI, cards and net banking via Razorpay · Ticket &amp; invoice emailed instantly · Non-refundable
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
