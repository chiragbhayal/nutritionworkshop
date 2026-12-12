import { useEffect, useRef, useState } from 'react';
import './certificate-carousel.css';

export default function CertificateCarousel({ photos }) {
  const [active, setActive] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const playing = !reducedMotion && !hovered && !focused;
  const gesture = useRef(null);
  const swiped = useRef(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotionPreference = () => setReducedMotion(media.matches);
    media.addEventListener('change', updateMotionPreference);
    return () => media.removeEventListener('change', updateMotionPreference);
  }, []);

  useEffect(() => {
    if (!playing || photos.length < 2) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setActive((current) => (current + 1) % photos.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [playing, active, photos.length]);

  function show(index) {
    setActive((index + photos.length) % photos.length);
  }

  function finishSwipe(event) {
    const start = gesture.current;
    gesture.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      swiped.current = true;
      show(active + (dx < 0 ? 1 : -1));
    }
  }

  return (
    <div
      className="certificate-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Certificate photos"
      tabIndex={0}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          event.currentTarget.focus();
          show(active + (event.key === 'ArrowRight' ? 1 : -1));
        }
      }}
    >
      <div
        className="certificate-slides"
        aria-live={playing ? 'off' : 'polite'}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          swiped.current = false;
          gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }}
        onPointerUp={finishSwipe}
        onPointerCancel={() => { gesture.current = null; }}
        onClickCapture={(event) => {
          if (swiped.current) {
            event.preventDefault();
            swiped.current = false;
          }
        }}
      >
        {photos.map((photo, i) => (
          <figure className="certificate-preview certificate-slide" key={photo.src} hidden={i !== active} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${photos.length}`}>
            <a href={photo.src} target="_blank" rel="noreferrer" aria-label={`Open certificate photo ${i + 1} at full size`} draggable="false">
              <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} style={{ objectFit: photo.fit }} loading="lazy" decoding="async" draggable="false" />
            </a>
          </figure>
        ))}
      </div>
    </div>
  );
}
