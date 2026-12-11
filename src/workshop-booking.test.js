import test from 'node:test';
import assert from 'node:assert/strict';
import { batchEnd, openBatches, selectBatch, quoteBooking } from './workshop-booking.js';

const now = Date.parse('2026-12-11T12:00:00+05:30');
const batch = (date, seats_left = 25) => ({ date, seats_left, seats_taken: 25 - seats_left });
const availability = (batches) => ({ workshops: { nutrition: { batches } } });

test('new admin dates replace removed dates and are sorted for the page and checkout', () => {
  const first = openBatches(availability([batch('2027-06-13'), batch('2027-04-18')]), 'nutrition', now);
  assert.equal(selectBatch(first), '2027-04-18');
  const changed = openBatches(availability([batch('2027-06-13')]), 'nutrition', now);
  assert.equal(selectBatch(changed, '2027-04-18'), '2027-06-13');
  assert.equal(selectBatch(changed, '2027-06-13'), '2027-06-13');
});

test('closed, past and duplicate dates are excluded; full batches are not chosen ahead of open ones', () => {
  const dates = openBatches(availability([
    { ...batch('2027-01-31'), enabled: false }, batch('2026-12-10'),
    batch('2027-04-18', 0), batch('2027-06-13'), batch('2027-06-13'), null,
  ]), 'nutrition', now);
  assert.deepEqual(dates.map((item) => item.date), ['2027-04-18', '2027-06-13']);
  assert.equal(selectBatch(dates, '2027-04-18'), '2027-06-13');
});

test('empty or missing admin schedules never revive local dates', () => {
  for (const live of [null, {}, availability([])]) {
    assert.deepEqual(openBatches(live, 'nutrition', now), []);
    assert.equal(selectBatch(openBatches(live, 'nutrition', now), '2027-01-31'), '');
  }
});

test('dates remain open through the end of their day in India', () => {
  const live = availability([batch('2027-04-18')]);
  assert.equal(openBatches(live, 'nutrition', batchEnd('2027-04-18')).length, 1);
  assert.equal(openBatches(live, 'nutrition', batchEnd('2027-04-18') + 1).length, 0);
});

test('changing a batch date recalculates its early-bird price and preserves group/combo totals', () => {
  const workshop = { price: 1999, earlyBirdOff: 1000, earlyBirdDays: 10 };
  const group = { min_seats: 3, discount_pct: 10 };
  const combos = [{ id: 'all-4', name: 'All 4 workshops', price: 2499, was: 5998 }];
  const quote = (date, seats = 1, pkg = 'single') => quoteBooking(pkg, date, seats, now, workshop, combos, group);
  assert.equal(quote('2027-04-18').total, 999);
  assert.equal(quote('2026-12-15').total, 1999);
  assert.equal(quote('2027-04-18', 3).total, 2697);
  assert.equal(quote('2027-04-18', 2, 'all-4').total, 4998);
});
