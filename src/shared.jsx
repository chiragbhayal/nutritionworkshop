// Shared helpers, hooks and small components.
// Identical in all four workshop folders so each folder stays a standalone app.
import { useCallback, useEffect, useRef, useState } from 'react';
import { COMBOS, SITE, WORKSHOP } from './data.js';
import { batchEnd, openBatches, selectBatch } from './workshop-booking.js';

export const BOOKING_API = (import.meta.env.VITE_BOOKING_API || SITE.api).replace(/\/$/, '');

export const formatINR = (n) => '₹' + Number(n).toLocaleString('en-IN');

export const formatDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) =>
  iso ? new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', opts) : 'Dates coming soon';

export const waLink = (text = `Hi FGIIT, I have a question about the ${WORKSHOP.name} workshop.`) =>
  `https://wa.me/${SITE.whatsapp || ''}?text=${encodeURIComponent(text)}`;

/**
 * Reveals every [data-reveal] element once it is on screen or above it, by adding the
 * attribute data-in (an attribute, not a class, so React re-renders can't remove it).
 * Checking rects on scroll also covers pages opened mid-way (restored scroll, #price links).
 * It re-queries on every check and watches the DOM, so elements that are added or re-created
 * later (tabs, live edits, re-renders) are revealed too — no element can stay invisible.
 */
export function useReveal() {
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const limit = window.innerHeight - 40;
      document.querySelectorAll('[data-reveal]:not([data-in])').forEach((el) => {
        if (el.getBoundingClientRect().top < limit) el.setAttribute('data-in', '');
      });
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    check();
    return () => {
      mo.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(raf);
    };
  }, []);
}

function useNow(interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}

/**
 * The page and checkout share one admin-managed catalog. Refresh on focus, every minute,
 * and when checkout opens; never restore removed dates from a local fallback.
 */
export function useOffer() {
  const now = useNow();
  const [availability, setAvailability] = useState(null);
  const [availabilityError, setAvailabilityError] = useState('');
  const [refreshing, setRefreshing] = useState(true);
  const request = useRef(null);
  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setRefreshing(true);
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(`${BOOKING_API}/availability`, { cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error('Could not load workshop dates. Please try again.');
      const json = await response.json();
      if (!Array.isArray(json.data?.workshops?.[WORKSHOP.slug]?.batches)) throw new Error('Could not load workshop dates. Please try again.');
      if (request.current !== controller) return null;
      setAvailability(json.data);
      setAvailabilityError('');
      return json.data;
    } catch {
      if (request.current === controller) setAvailabilityError('Could not load workshop dates. Please try again.');
      return null;
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 60000);
    const focus = () => { if (document.visibilityState === 'visible') refresh(); };
    window.addEventListener('focus', focus);
    document.addEventListener('visibilitychange', focus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', focus);
      document.removeEventListener('visibilitychange', focus);
      request.current?.abort();
      request.current = null;
    };
  }, [refresh]);
  const live = availability?.workshops?.[WORKSHOP.slug];
  const pricing = {
    price: live?.price ?? WORKSHOP.price,
    earlyBirdOff: live?.early_bird_off ?? WORKSHOP.earlyBirdOff,
    earlyBirdDays: live?.early_bird_days ?? WORKSHOP.earlyBirdDays,
  };
  const seatsTotal = live?.seats_total ?? WORKSHOP.seatsTotal;
  const upcoming = openBatches(availability, WORKSHOP.slug, now).map((batch) => ({ ...batch, id: batch.date, seatsTaken: batch.seats_taken, seatsLeft: batch.seats_left }));
  const date = selectBatch(upcoming);
  const batch = upcoming.find((batch) => batch.date === date) || { id: '', date: '', seatsTaken: 0, seatsLeft: 0 };
  const ebEnd = new Date(batch.date ? batchEnd(batch.date) - pricing.earlyBirdDays * 864e5 : now);
  const diff = Math.max(0, ebEnd.getTime() - now);
  const early = Boolean(batch.date) && now <= ebEnd.getTime();
  const seatsTaken = batch.seatsTaken || 0;
  const seatsLeft = batch.seatsLeft;
  return {
    availability,
    availabilityError,
    refreshing,
    loading: !availability && refreshing,
    refresh,
    pricing,
    seatsTotal,
    combos: COMBOS.map((combo) => ({ ...combo, ...availability?.combos?.[combo.id] })),
    group: availability?.group || { min_seats: 3, discount_pct: 10 },
    batch,
    dateLabel: !availability && refreshing ? 'Loading dates…' : availabilityError && !availability ? 'Dates unavailable' : formatDate(batch.date),
    upcoming,
    early,
    ebEnd,
    price: early ? pricing.price - pricing.earlyBirdOff : pricing.price,
    full: pricing.price,
    save: pricing.earlyBirdOff,
    cd: {
      d: Math.floor(diff / 864e5),
      h: Math.floor(diff / 36e5) % 24,
      m: Math.floor(diff / 6e4) % 60,
      s: Math.floor(diff / 1e3) % 60,
    },
    seatsTaken,
    seatsLeft,
    soldOut: upcoming.length > 0 && seatsLeft === 0,
  };
}

/** Short human line about seats. Only shows urgency when it is true. */
export const seatLine = (o) => {
  if (o.loading) return 'Loading workshop dates…';
  if (o.availabilityError) return 'Check availability before booking.';
  if (!o.upcoming.length) return 'New workshop dates will be announced soon.';
  if (o.soldOut) return 'This batch is full. Join the waitlist.';
  return o.seatsTaken > 0
    ? `Only ${o.seatsLeft} of ${o.seatsTotal} seats left`
    : `Only ${o.seatsTotal} seats per batch`;
};

export const pad = (n) => String(n).padStart(2, '0');

/** Accordion item using native <details> for accessibility. */
export function Faq({ q, a, defaultOpen = false }) {
  return (
    <details className="faq-item" open={defaultOpen}>
      <summary>
        <span>{q}</span>
        <i className="faq-plus" aria-hidden="true" />
      </summary>
      <div className="faq-a">
        <p>{a}</p>
      </div>
    </details>
  );
}

/** The FGIIT logo (public/fgiit-logo.png). Decorative: the name is always written beside it. */
export function Logo({ size = 38 }) {
  return <img src="./fgiit-logo.png" width={size} height={size} alt="" className="logo-mark" />;
}

const ICONS = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="M4 12.5l5 5L20 6.5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.7.8 2.8 2.5 3 5.2" />
    </>
  ),
  rupee: <path d="M7 4h11M7 9h11M7 4c6 0 7.5 2.2 7.5 5S12 14 7 14l8.5 7" />,
  chat: (
    <>
      <path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.4-4.1A8 8 0 1 1 20 11.5z" />
      <path d="M9 9.5c.3 2.6 2.4 4.7 5 5l1-1.4 2 .8" />
    </>
  ),
  cert: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <circle cx="12" cy="17" r="3" />
      <path d="M10.5 19.5 10 22l2-1 2 1-.5-2.5M7 8h10M7 11h6" />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" />
      <path d="M8.5 12l2.5 2.5 4.5-5" />
    </>
  ),
  spark: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
};

export function Icon({ name, size = 20, className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={'icon ' + className}
    >
      {ICONS[name]}
    </svg>
  );
}

/** Sticky bottom bar on phones: Register + WhatsApp, always one tap away. */
export function MobileBar({ offer, onRegister }) {
  return (
    <div className="mbar" role="region" aria-label="Quick register">
      <button className="mbar-cta" onClick={onRegister}>
        <span>{offer.soldOut ? 'Join waitlist' : 'Register now'}</span>
        <strong>{formatINR(offer.price)}</strong>
      </button>
      <a className="mbar-wa" href={waLink()} target="_blank" rel="noreferrer" aria-label="Ask on WhatsApp">
        <Icon name="chat" size={22} />
      </a>
    </div>
  );
}

/** Announcement bar above the nav: says plainly this is a 1-day workshop, when, where, and how to book. */
export function TopBar({ offer }) {
  const time = /tba/i.test(WORKSHOP.timeLabel) ? `${WORKSHOP.hours} hours` : WORKSHOP.timeLabel;
  return (
    <div className="topbar" role="region" aria-label="Workshop at a glance">
      <div className="topbar-in">
        <span className="tb-badge">
          <i aria-hidden="true" /> 1-Day Workshop
        </span>
        <ul className="tb-facts">
          <li>
            <Icon name="calendar" size={15} /> {offer.dateLabel}
          </li>
          <li className="tb-hide">
            <Icon name="clock" size={15} /> {time}
          </li>
          <li className="tb-hide">
            <Icon name="pin" size={15} /> {SITE.address}
          </li>
          <li className="tb-hide-md">
            <Icon name="users" size={15} /> {offer.seatsTaken > 0 ? `${offer.seatsLeft} seats left` : `Only ${offer.seatsTotal} seats`}
          </li>
        </ul>
      </div>
    </div>
  );
}

/** Makes a combo / group row open the booking form with that package selected. */
export const bookable = (onBook) => ({
  role: 'button',
  tabIndex: 0,
  'data-book': '',
  onClick: onBook,
  onKeyDown: (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onBook();
    }
  },
});
