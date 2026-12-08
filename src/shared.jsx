// Shared helpers, hooks and small components.
// Identical in all four workshop folders so each folder stays a standalone app.
import { useEffect, useState } from 'react';
import { SITE, WORKSHOP } from './data.js';

export const formatINR = (n) => '₹' + Number(n).toLocaleString('en-IN');

export const formatDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', opts);

export const waLink = (text = `Hi FGIIT, I have a question about the ${WORKSHOP.name} workshop.`) =>
  `https://wa.me/${SITE.whatsapp || ''}?text=${encodeURIComponent(text)}`;

/**
 * Reveals every [data-reveal] element once it is on screen or above it, by adding the
 * attribute data-in (an attribute, not a class, so React re-renders can't remove it).
 * Checking rects on scroll also covers pages opened mid-way (restored scroll, #price links).
 */
export function useReveal() {
  useEffect(() => {
    let pending = [...document.querySelectorAll('[data-reveal]:not([data-in])')];
    let raf = 0;
    const stop = () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
    const check = () => {
      raf = 0;
      const limit = window.innerHeight - 40;
      pending = pending.filter((el) => {
        if (el.getBoundingClientRect().top < limit) {
          el.setAttribute('data-in', '');
          return false;
        }
        return true;
      });
      if (!pending.length) stop();
    };
    function onScroll() {
      if (!raf) raf = requestAnimationFrame(check);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    check();
    return () => {
      stop();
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
 * Everything price- and seat-related, worked out from data.js:
 * next open batch, early-bird price (ends WORKSHOP.earlyBirdDays before the batch), live countdown, seats left.
 */
export function useOffer() {
  const now = useNow();
  const batches = WORKSHOP.batches;
  const upcoming = batches.filter((b) => new Date(b.date + 'T23:59:59').getTime() >= now);
  const batch = upcoming[0] || batches[batches.length - 1];
  const ebEnd = new Date(batch.date + 'T23:59:59');
  ebEnd.setDate(ebEnd.getDate() - WORKSHOP.earlyBirdDays);
  const diff = Math.max(0, ebEnd.getTime() - now);
  const early = diff > 0;
  const seatsTaken = batch.seatsTaken || 0;
  const seatsLeft = Math.max(0, WORKSHOP.seatsTotal - seatsTaken);
  return {
    batch,
    upcoming: upcoming.length ? upcoming : [batch],
    early,
    ebEnd,
    price: early ? WORKSHOP.price - WORKSHOP.earlyBirdOff : WORKSHOP.price,
    full: WORKSHOP.price,
    save: WORKSHOP.earlyBirdOff,
    cd: {
      d: Math.floor(diff / 864e5),
      h: Math.floor(diff / 36e5) % 24,
      m: Math.floor(diff / 6e4) % 60,
      s: Math.floor(diff / 1e3) % 60,
    },
    seatsTaken,
    seatsLeft,
    soldOut: seatsLeft === 0,
  };
}

/** Short human line about seats. Only shows urgency when it is true. */
export const seatLine = (o) =>
  o.soldOut
    ? 'This batch is full. Join the waitlist.'
    : o.seatsTaken > 0
      ? `Only ${o.seatsLeft} of ${WORKSHOP.seatsTotal} seats left`
      : `Only ${WORKSHOP.seatsTotal} seats per batch`;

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
export function TopBar({ offer, onReserve }) {
  const time = /tba/i.test(WORKSHOP.timeLabel) ? `${WORKSHOP.hours} hours` : WORKSHOP.timeLabel;
  return (
    <div className="topbar" role="region" aria-label="Workshop at a glance">
      <div className="topbar-in">
        <span className="tb-badge">
          <i aria-hidden="true" /> 1-Day Workshop
        </span>
        <ul className="tb-facts">
          <li>
            <Icon name="calendar" size={15} /> {formatDate(offer.batch.date)}
          </li>
          <li className="tb-hide">
            <Icon name="clock" size={15} /> {time}
          </li>
          <li className="tb-hide">
            <Icon name="pin" size={15} /> {SITE.address}
          </li>
          <li className="tb-hide-md">
            <Icon name="users" size={15} /> {offer.seatsTaken > 0 ? `${offer.seatsLeft} seats left` : `Only ${WORKSHOP.seatsTotal} seats`}
          </li>
        </ul>
        <button type="button" className="tb-cta" onClick={onReserve} disabled={offer.soldOut}>
          {offer.soldOut ? 'Batch full' : 'Reserve your seat'} <Icon name="arrow" size={15} />
        </button>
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
