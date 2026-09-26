// Offline unit tests for the festival-theme rules (no AWS, no network).
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateFestivalInput, resolveActiveFestival } = require('../src/lambda/festival');

const known = new Set(['diwali', 'christmas', 'raksha-bandhan']);
const at = (iso) => new Date(iso);

// ── resolveActiveFestival ──

test('no config, or festival null -> Default', () => {
  assert.deepEqual(resolveActiveFestival(null), { festival: null, reason: 'default' });
  assert.deepEqual(resolveActiveFestival({ festival: null }), { festival: null, reason: 'default' });
  assert.deepEqual(resolveActiveFestival({}), { festival: null, reason: 'default' });
});

test('a festival with no dates is live indefinitely', () => {
  const r = resolveActiveFestival({ festival: 'diwali' }, at('2030-01-01T00:00:00Z'));
  assert.deepEqual(r, { festival: 'diwali', reason: 'active' });
});

test('before the start date -> Default, reason "scheduled"', () => {
  const cfg = { festival: 'diwali', startDate: '2026-10-15', endDate: '2026-11-05' };
  assert.deepEqual(resolveActiveFestival(cfg, at('2026-10-14T12:00:00Z')), { festival: null, reason: 'scheduled' });
});

test('start date begins at 00:00 IST (18:30 UTC the day before)', () => {
  const cfg = { festival: 'diwali', startDate: '2026-10-15' };
  assert.equal(resolveActiveFestival(cfg, at('2026-10-14T18:29:59Z')).festival, null);
  assert.equal(resolveActiveFestival(cfg, at('2026-10-14T18:30:00Z')).festival, 'diwali');
});

test('end date is inclusive through 23:59:59 IST, then -> Default, reason "ended"', () => {
  const cfg = { festival: 'diwali', startDate: '2026-10-15', endDate: '2026-11-05' };
  assert.equal(resolveActiveFestival(cfg, at('2026-11-05T18:29:59Z')).festival, 'diwali'); // 23:59:59 IST
  assert.deepEqual(resolveActiveFestival(cfg, at('2026-11-05T18:30:01Z')), { festival: null, reason: 'ended' });
});

test('only an end date, or only a start date, both work', () => {
  assert.equal(resolveActiveFestival({ festival: 'diwali', endDate: '2026-11-05' }, at('2026-10-01T00:00:00Z')).festival, 'diwali');
  assert.equal(resolveActiveFestival({ festival: 'diwali', startDate: '2026-10-15' }, at('2027-06-01T00:00:00Z')).festival, 'diwali');
});

// ── validateFestivalInput ──

test('null / empty festival selects the Default look and drops any dates', () => {
  const expected = { festival: null, startDate: null, endDate: null };
  assert.deepEqual(validateFestivalInput({ festival: null }, known), expected);
  assert.deepEqual(validateFestivalInput({ festival: '', startDate: '2026-10-15' }, known), expected);
});

test('a known festival with a window is normalized', () => {
  assert.deepEqual(
    validateFestivalInput({ festival: 'diwali', startDate: '2026-10-15', endDate: '2026-11-05' }, known),
    { festival: 'diwali', startDate: '2026-10-15', endDate: '2026-11-05' },
  );
  assert.deepEqual(
    validateFestivalInput({ festival: 'raksha-bandhan', startDate: '', endDate: null }, known),
    { festival: 'raksha-bandhan', startDate: null, endDate: null },
  );
});

const rejects = (input, pattern) => assert.throws(
  () => validateFestivalInput(input, known),
  (err) => err.statusCode === 400 && pattern.test(err.message),
);

test('rejects bad input with a 400', () => {
  rejects(null, /JSON object/);
  rejects([], /JSON object/);
  rejects({}, /"festival" is required/);
  rejects({ festival: 42 }, /slug/);
  rejects({ festival: 'Diwali!' }, /slug/);
  rejects({ festival: 'holi' }, /Unknown festival/); // well-formed but has no theme
  rejects({ festival: 'diwali', startDate: '15-10-2026' }, /YYYY-MM-DD/);
  rejects({ festival: 'diwali', endDate: '2026-02-31' }, /real date/);
  rejects({ festival: 'diwali', startDate: '2026-11-06', endDate: '2026-11-05' }, /not be after/);
});

test('a one-day window (start == end) is allowed', () => {
  assert.equal(validateFestivalInput({ festival: 'diwali', startDate: '2026-11-01', endDate: '2026-11-01' }, known).festival, 'diwali');
});
