const DAY = 864e5;

export const batchEnd = (date) => Date.parse(`${date}T23:59:59+05:30`);
export const isEarly = (date, now, days) => now <= batchEnd(date) - days * DAY;

/** Only dates returned by the admin-managed API may be offered for booking. */
export function openBatches(availability, slug, now) {
  const batches = availability?.workshops?.[slug]?.batches || [];
  return batches
    .filter((batch) => batch && batch.enabled !== false && /^\d{4}-\d{2}-\d{2}$/.test(batch.date) && batchEnd(batch.date) >= now)
    .filter((batch, i, all) => all.findIndex((other) => other.date === batch.date) === i)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function selectBatch(batches, preferred = '') {
  return batches.find((batch) => batch.date === preferred && batch.seats_left > 0)?.date
    || batches.find((batch) => batch.seats_left > 0)?.date
    || batches[0]?.date
    || '';
}

export function quoteBooking(pkg, batch, seats, now, workshop, combos, group) {
  if (pkg === 'single') {
    const early = isEarly(batch, now, workshop.earlyBirdDays);
    const seatPrice = early ? workshop.price - workshop.earlyBirdOff : workshop.price;
    const discounted = seats >= group.min_seats;
    const unit = discounted ? Math.round(seatPrice * (100 - group.discount_pct) / 100) : seatPrice;
    return {
      unit,
      gross: workshop.price * seats,
      total: unit * seats,
      lines: [
        early && { label: `Early bird · ₹${workshop.earlyBirdOff.toLocaleString('en-IN')} off each seat`, value: -workshop.earlyBirdOff * seats },
        discounted && { label: `Group of ${seats} · ${group.discount_pct}% off each seat`, value: -(seatPrice - unit) * seats },
      ].filter(Boolean),
    };
  }
  const combo = combos.find((item) => item.id === pkg);
  return { unit: combo.price, gross: combo.was * seats, total: combo.price * seats, lines: [{ label: `${combo.name} combo saving`, value: -(combo.was - combo.price) * seats }] };
}
