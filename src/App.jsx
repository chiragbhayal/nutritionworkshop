import { useCallback, useState } from 'react';
import { SITE, WORKSHOP, DIETITIAN, TESTIMONIALS, WORKSHOP_PHOTOS, PROBLEMS, SWAPS, SAMPLE_MACROS, OUTCOMES, CATEGORIES, AUDIENCE, SCHEDULE, INCLUDES, FAQS } from './data.js';
import { useReveal, useOffer, seatLine, formatINR, waLink, pad, Faq, Logo, Icon, MobileBar, TopBar, bookable } from './shared.jsx';
import RegisterModal from './RegisterModal.jsx';
import SiteFooter from './SiteFooter.jsx';
import CertificateCarousel from './CertificateCarousel.jsx';

function Leaf({ className = '' }) {
  return (
    <svg className={'leaf ' + className} viewBox="0 0 60 60" aria-hidden="true">
      <path d="M8 52C8 24 26 8 54 6c0 28-16 46-46 46z" />
      <path d="M10 50C22 36 32 26 46 14" className="vein" />
    </svg>
  );
}

// One line icon per AUDIENCE entry, in the same order: student, trainer, home cook, weight loss.
const AUD_ICONS = [
  <>
    <path d="M2 9l10-5 10 5-10 5z" />
    <path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v6" />
  </>,
  <path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12" />,
  <>
    <path d="M4 10h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" />
    <path d="M2 10h2M20 10h2M9.5 6.5c0-1.2 1.2-1.3 1.2-2.5M13.5 6.5c0-1.2 1.2-1.3 1.2-2.5" />
  </>,
  <path d="M3 6l6.5 6.5 4-4L21 16M15 16h6v-6" />,
];

function Squiggle() {
  return (
    <svg className="squiggle" viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true">
      <path d="M4 16 C 40 4, 70 24, 110 12 S 180 4, 220 14 S 280 20, 296 8" />
    </svg>
  );
}

function SwapCard({ s, i }) {
  return (
    <article className="swap" data-reveal style={{ '--d': i }}>
      <span className="swap-label">Instead of</span>
      <span className="swap-from">{s.from}</span>
      <span className="swap-arrow" aria-hidden="true">
        <Icon name="arrow" size={22} />
      </span>
      <span className="swap-to">{s.to}</span>
      <span className="swap-d">{s.d}</span>
      <span className="swap-cta">Swapped ✓</span>
    </article>
  );
}

function MacroCard() {
  const m = SAMPLE_MACROS;
  const parts = [
    { k: 'Protein', g: m.protein, kcal: m.protein * 4, c: 'var(--accent)' },
    { k: 'Carbs', g: m.carbs, kcal: m.carbs * 4, c: 'var(--saffron)' },
    { k: 'Fat', g: m.fat, kcal: m.fat * 9, c: 'var(--ink)' },
  ];
  const sum = parts.reduce((a, p) => a + p.kcal, 0);
  let acc = 0;
  const C = 2 * Math.PI * 52;
  return (
    <div className="macro-card" data-reveal style={{ '--d': 1 }}>
      <span className="tape" aria-hidden="true" />
      <div className="mc-head">
        <span className="script">Recipe card</span>
        <h3>{m.dish}</h3>
        <small>Serving: {m.serving}</small>
      </div>
      <div className="mc-body">
        <div className="donut">
          <svg viewBox="0 0 140 140" aria-hidden="true">
            <circle cx="70" cy="70" r="52" className="donut-bg" />
            {parts.map((p) => {
              const len = (p.kcal / sum) * C;
              const el = <circle key={p.k} cx="70" cy="70" r="52" className="donut-seg" style={{ stroke: p.c, strokeDasharray: `${len - 3} ${C}`, strokeDashoffset: -acc }} />;
              acc += len;
              return el;
            })}
          </svg>
          <span>
            <b>{m.kcal}</b>
            <small>kcal</small>
          </span>
        </div>
        <ul className="bars">
          {parts.map((p) => (
            <li key={p.k}>
              <span>
                {p.k} <b>{p.g} g</b>
              </span>
              <i>
                <em style={{ width: `${Math.round((p.kcal / sum) * 100)}%`, background: p.c }} />
              </i>
            </li>
          ))}
        </ul>
      </div>
      <p className="mc-note">Sample card for illustration. Every recipe in your e-book gets one.</p>
    </div>
  );
}

export default function App() {
  useReveal();
  const offer = useOffer();
  const [open, setOpen] = useState(false);
  const [pkg, setPkg] = useState('single');
  // register() from a button opens the workshop; register('all-4' | 'cupping-peptide' | 'group') preselects a package.
  const register = useCallback((p) => {
    setPkg(typeof p === 'string' ? p : 'single');
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);
  const cta = offer.soldOut ? 'Join the waitlist' : 'Save my seat';

  return (
    <>
      <TopBar offer={offer} onReserve={register} />
      <header className="nav">
        <a href="#top" className="brand" aria-label="FGIIT Fitness Academy home">
          <Logo size={38} />
          <span>
            <b>FGIIT</b>
            <small>Fitness Academy</small>
          </span>
        </a>
        <nav className="nav-links" aria-label="Sections">
          <a href="#swaps">Swaps</a>
          <a href="#learn">What you learn</a>
          <a href="#menu">Today's menu</a>
          <a href="#price">Price</a>
          <a href="#faq">FAQ</a>
        </nav>
        <button className="btn btn-sm" onClick={register}>
          Save my seat · {formatINR(offer.price)}
        </button>
      </header>

      <main id="top">
        {/* HERO */}
        <section className="hero">
          <Leaf className="lf1" />
          <Leaf className="lf2" />
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <p className="sticker-row" data-reveal>
                <span className="pill">1-day workshop</span>
                <span className="pill pill-line">{WORKSHOP.hours} hrs · Surat</span>
                <span className="pill pill-line">Veg &amp; Non-veg</span>
              </p>
              <h1 data-reveal style={{ '--d': 1 }}>
                Eat clean.
                <span className="script-line">
                  Taste real.
                  <Squiggle />
                </span>
              </h1>
              <p className="lead" data-reveal style={{ '--d': 2 }}>
                Healthy food doesn't have to be boring. Learn to cook high-protein, weight-loss friendly versions of the food you love, with the macros worked out for every dish.
              </p>
              <a className="hero-certificate" href="#certificate" data-reveal style={{ '--d': 3 }}>
                <span className="certificate-icon"><Icon name="cert" size={26} /></span>
                <span><b>Learn live. Take home a certificate.</b><small>FGIIT Certificate of Participation included</small></span>
              </a>
              <div className="hero-cta" data-reveal style={{ '--d': 3 }}>
                <button className="btn" onClick={register}>
                  {cta} · {formatINR(offer.price)} <Icon name="arrow" />
                </button>
                <a className="btn btn-soft" href={waLink()} target="_blank" rel="noreferrer">
                  <Icon name="chat" /> Ask on WhatsApp
                </a>
              </div>
              <p className="hand-note" data-reveal style={{ '--d': 4 }}>
                <svg viewBox="0 0 60 40" aria-hidden="true">
                  <path d="M4 34 C 14 10, 34 6, 54 14" />
                  <path d="M46 6 L 55 14 L 45 20" />
                </svg>
                30–50 recipes to take home!
              </p>
            </div>

            <div className="plate-wrap" data-reveal style={{ '--d': 2 }}>
              <svg className="ring-text" viewBox="0 0 400 400" aria-hidden="true">
                <defs>
                  <path id="ring" d="M200,200 m-182,0 a182,182 0 1,1 364,0 a182,182 0 1,1 -364,0" />
                </defs>
                <text>
                  <textPath href="#ring">Healthy • Weight loss • Recipes • Macros on every dish • Live cooking • </textPath>
                </text>
              </svg>
              <div className="plate">
                <img src="./poster.jpeg" alt="Grilled chicken, quinoa and fresh vegetables in a bowl" width="1254" height="1254" fetchPriority="high" />
              </div>
              <span className="badge b-price">
                <small>{offer.early ? 'Early bird' : 'Fee'}</small>
                <b>{formatINR(offer.price)}</b>
              </span>
            </div>
          </div>
        </section>

        {/* FACTS — ticket stub */}
        <section className="wrap stub" aria-label="Key facts">
          {[
            ['calendar', 'Date', offer.dateLabel],
            ['clock', 'Time', WORKSHOP.timeLabel],
            ['pin', 'Venue', SITE.address],
            ['users', 'Batch', `${offer.seatsTotal} seats`],
            ['rupee', 'Fee', formatINR(offer.full)],
          ].map(([ic, k, v], i) => (
            <div key={k} data-reveal style={{ '--d': i }}>
              <Icon name={ic} />
              <span>
                <small>{k}</small>
                <b>{v}</b>
              </span>
            </div>
          ))}
        </section>

        {/* PROBLEM */}
        <section className="section wrap problem">
          <h2 data-reveal>
            Most diets fail in the{' '}
            <span className="circled">
              kitchen
              <svg viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true">
                <path d="M30 14 C 90 -4, 190 8, 192 40 C 194 72, 60 82, 14 58 C -10 44, 18 14, 70 10" />
              </svg>
            </span>
            , not the gym.
          </h2>
          <div className="problem-grid">
            {PROBLEMS.map((p, i) => (
              <div className="p-card" key={i} data-reveal style={{ '--d': i }}>
                <span className="script">{['Sound familiar?', 'Every time.', 'The fix.'][i]}</span>
                <p>{p}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SWAPS */}
        <section className="section swaps-sec" id="swaps">
          <div className="wrap">
            <div className="sec-head center" data-reveal>
              <span className="kicker">Healthy swaps</span>
              <h2>
                Keep the taste. <span className="script">Lose the guilt.</span>
              </h2>
              <p>The everyday swaps you'll learn to make in the kitchen.</p>
            </div>
            <div className="swaps">
              {SWAPS.map((s, i) => (
                <SwapCard key={s.from} s={s} i={i} />
              ))}
            </div>
          </div>
        </section>

        {/* MACROS */}
        <section className="section wrap macro-sec">
          <div className="macro-copy" data-reveal>
            <span className="kicker">Macros made simple</span>
            <h2>
              Every dish,
              <br />
              <span className="script">worked out.</span>
            </h2>
            <p>Calories, protein, carbs and fat are calculated live for every recipe we cook, so you can plan meals for yourself or your clients with real numbers.</p>
            <div className="chips">
              {CATEGORIES.map((c) => (
                <span key={c}>{c}</span>
              ))}
            </div>
          </div>
          <MacroCard />
        </section>

        {/* OUTCOMES */}
        <section className="section wrap" id="learn">
          <div className="sec-head" data-reveal>
            <span className="kicker">What you walk out with</span>
            <h2>
              By 5:30 PM, <span className="script">you'll be able to</span>
            </h2>
          </div>
          <div className="outcomes">
            {OUTCOMES.map((o, i) => (
              <article key={o.t} data-reveal style={{ '--d': i % 3 }}>
                <span className="o-num">#{i + 1}</span>
                <h3>{o.t}</h3>
                <p>{o.d}</p>
              </article>
            ))}
          </div>
        </section>

        {/* AUDIENCE */}
        <section className="section audience-sec">
          <div className="wrap">
            <div className="sec-head center" data-reveal>
              <span className="kicker">Built for</span>
              <h2>Anyone who cooks, coaches or wants to eat better.</h2>
            </div>
            <div className="audience">
              {AUDIENCE.map((a, i) => (
                <div className="aud" key={a.t} data-reveal style={{ '--d': i }}>
                  <span className="aud-ico" aria-hidden="true">
                    <span className="aud-dot">
                      <svg viewBox="0 0 24 24">{AUD_ICONS[i]}</svg>
                    </span>
                  </span>
                  <h3>{a.t}</h3>
                  <p>{a.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* MENU */}
        <section className="section wrap" id="menu">
          <div className="menu" data-reveal>
            <Leaf className="menu-leaf" />
            <span className="kicker">The day</span>
            <h2>Today's menu</h2>
            <p className="menu-sub">Theory in the morning. Hands-on cooking all afternoon. Small batch of {offer.seatsTotal}.</p>
            <ol>
              {SCHEDULE.map((s, i) => (
                <li key={i} className={s.course === 'Lunch' ? 'is-lunch' : ''} data-reveal style={{ '--d': i }}>
                  <span className="course script">{s.course}</span>
                  <span className="dish">{s.title}</span>
                  <i aria-hidden="true" />
                  <span className="time">{s.time}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {WORKSHOP_PHOTOS.length > 0 && (
          <section className="section wrap" aria-labelledby="workshop-photos-title">
            <div className="sec-head" data-reveal>
              <span className="kicker">Inside the workshop</span>
              <h2 id="workshop-photos-title">Learn it. <span className="script">Cook it.</span></h2>
            </div>
            <div className="workshop-photos">
              {WORKSHOP_PHOTOS.map((photo, i) => (
                <figure key={photo.src} data-reveal style={{ '--d': i }}>
                  <img src={photo.src} alt={photo.alt} loading="lazy" width="720" height="540" />
                  {photo.caption && <figcaption>{photo.caption}</figcaption>}
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* WORKSHOP TEAM */}
        <section className="section founder-sec" aria-labelledby="workshop-team-title">
          <div className="wrap founder" data-reveal>
            <div className="f-photo">
              <img src={DIETITIAN.photo} alt={DIETITIAN.photoAlt} style={{ objectPosition: DIETITIAN.photoPos }} loading="lazy" width="260" height="260" />
            </div>
            <div>
              <span className="kicker">Learn from FGIIT</span>
              <h2 id="workshop-team-title">
                Nutrition science, <span className="script">served hot.</span>
              </h2>
              <p><b>{DIETITIAN.name}</b> · {DIETITIAN.role}</p>
            </div>
          </div>
        </section>

        {TESTIMONIALS.length > 0 && (
          <section className="section wrap">
            <div className="quotes">
              {TESTIMONIALS.map((t, i) => (
                <figure key={i} data-reveal style={{ '--d': i }}>
                  <blockquote>“{t.quote}”</blockquote>
                  <figcaption>
                    {t.name} · {t.role}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* CERTIFICATE */}
        <section className="section wrap certificate-section" id="certificate" aria-labelledby="certificate-title">
          <div className="certificate-copy" data-reveal>
            <span className="kicker">FGIIT certification</span>
            <h2 id="certificate-title">A closer look at <span className="script">our certificates.</span></h2>
            <p>A glimpse of FGIIT certificate presentations and graduates holding their Diploma in Nutrition certificates.</p>
            <p className="certificate-note"><Icon name="cert" size={22} /><span>Your 1-day Healthy Recipes workshop includes an FGIIT Certificate of Participation.</span></p>
          </div>
          <CertificateCarousel photos={[
            { src: './nutrition-graduate-1.png', alt: 'An FGIIT graduate seated at a desk holding her Diploma in Nutrition certificate', caption: 'FGIIT Diploma in Nutrition', width: 1500, height: 1500 },
            { src: './nutrition-graduate-2.png', alt: 'An FGIIT graduate standing in front of gold curtains holding her Diploma in Nutrition certificate', caption: 'FGIIT Diploma in Nutrition', width: 1500, height: 1500 },
          ]} />
        </section>

        {/* PRICE */}
        <section className="section wrap price" id="price">
          <div className="price-copy" data-reveal>
            <span className="kicker">Reserve your seat</span>
            <h2>
              One day. One fee. <span className="script">Everything included.</span>
            </h2>
            <h3 className="ing-title">Ingredients</h3>
            <ul className="ingredients">
              {INCLUDES.map((x) => (
                <li key={x}>
                  <span className="cb">
                    <Icon name="check" size={14} />
                  </span>
                  {x}
                </li>
              ))}
            </ul>
            <div className="offers">
              {offer.combos.map((c) => (
                <span key={c.name} {...bookable(() => register(c.id))}>
                  {c.name}: <b>{formatINR(c.price)}</b> <s>{formatINR(c.was)}</s>
                </span>
              ))}
              <span {...bookable(() => register('group'))}>
                3 or more friends: <b>10% off each</b>
              </span>
            </div>
          </div>

          <div className="order" data-reveal style={{ '--d': 1 }}>
            <span className="tape t1" aria-hidden="true" />
            <span className="tape t2" aria-hidden="true" />
            <span className="script order-k">Your order</span>
            <h3>{WORKSHOP.short} workshop</h3>
            <p className="order-certificate"><Icon name="cert" size={17} /> Certificate of Participation included</p>
            <p className="order-date">
              {offer.dateLabel} · {WORKSHOP.timeLabel}
            </p>
            <div className="order-price">
              <b>{formatINR(offer.price)}</b>
              {offer.early && (
                <span>
                  <s>{formatINR(offer.full)}</s>
                  <em>save {formatINR(offer.save)}</em>
                </span>
              )}
            </div>
            {offer.early ? (
              <div className="timer">
                <small>Early bird ends in</small>
                <div>
                  {[
                    ['d', 'days'],
                    ['h', 'hrs'],
                    ['m', 'min'],
                    ['s', 'sec'],
                  ].map(([k, l]) => (
                    <span key={k}>
                      <b>{pad(offer.cd[k])}</b>
                      <small>{l}</small>
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p className="order-note">{offer.upcoming.length ? 'Early bird has closed for this batch.' : 'New batch dates will be announced soon.'}</p>
            )}
            <p className="order-seats">
              <Icon name="users" size={16} /> {seatLine(offer)}
            </p>
            <button className="btn btn-block" onClick={register}>
              {cta} <Icon name="arrow" />
            </button>
            <p className="order-fine">UPI, cards and net banking · Non-refundable</p>
          </div>
        </section>

        {/* FAQ */}
        <section className="section wrap faq-sec" id="faq">
          <div className="sec-head center" data-reveal>
            <span className="kicker">FAQ</span>
            <h2>
              Questions, <span className="script">answered.</span>
            </h2>
          </div>
          <div className="faqs" data-reveal>
            {FAQS.map((f, i) => (
              <Faq key={f.q} q={f.q} a={f.a} defaultOpen={i === 0} />
            ))}
          </div>
        </section>

        {/* FINAL */}
        <section className="wrap final">
          <div className="final-card" data-reveal>
            <Leaf className="fl1" />
            <Leaf className="fl2" />
            <h2>
              Make healthy food
              <br />
              <span className="script">the easy choice.</span>
            </h2>
            <div className="hero-cta center">
              <button className="btn btn-dark" onClick={register}>
                {cta} · {formatINR(offer.price)} <Icon name="arrow" />
              </button>
              <a className="btn btn-soft" href={waLink()} target="_blank" rel="noreferrer">
                <Icon name="chat" /> Ask on WhatsApp
              </a>
            </div>
            <p className="final-note">{seatLine(offer)}</p>
          </div>
        </section>
      </main>

      <SiteFooter />

      <MobileBar offer={offer} onRegister={register} />
      <RegisterModal open={open} onClose={close} offer={offer} initialPackage={pkg} />
    </>
  );
}
