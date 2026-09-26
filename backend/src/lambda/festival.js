// Site-wide festival theme: which festival the storefront is dressed for.
//
// Stored as ONE config record (PK SITE#CONFIG / SK FESTIVAL) rather than on the
// THEME records: every theme already carries `isActive: true` (there it means
// "listed under Shop By Theme"), so reusing that flag would make every festival
// "live" at once. One record also makes "two festivals live" unrepresentable.
//
// Pure functions only (no AWS calls) so the date/validation rules are unit
// tested offline - see tests/festival.test.js. api.js does the reads/writes.

const IST = '+05:30'; // the business runs on Indian time; windows are whole IST days
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const CONFIG_KEY = { PK: 'SITE#CONFIG', SK: 'FESTIVAL' };

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function isRealDate(value) {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value; // rejects 2026-02-31
}

function normalizeDate(value, label) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || !isRealDate(value)) {
    throw badRequest(`${label} must be a real date in YYYY-MM-DD format`);
  }
  return value;
}

/**
 * Validates an admin request and returns the normalized config to store.
 * `knownSlugs` is the set of THEME slugs, so a typo can't switch the site to a
 * festival that has no theme. `festival: null` (or '') means the Default look.
 */
function validateFestivalInput(input, knownSlugs) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw badRequest('Request body must be a JSON object');
  }
  const raw = input.festival;
  if (raw === undefined) throw badRequest('"festival" is required (a festival slug, or null for the Default look)');

  if (raw === null || raw === '') return { festival: null, startDate: null, endDate: null };

  if (typeof raw !== 'string' || !SLUG_RE.test(raw)) throw badRequest('"festival" must be a festival slug like "diwali"');
  if (!knownSlugs.has(raw)) throw badRequest(`Unknown festival "${raw}" - create its theme first`);

  const startDate = normalizeDate(input.startDate, 'startDate');
  const endDate = normalizeDate(input.endDate, 'endDate');
  if (startDate && endDate && startDate > endDate) throw badRequest('startDate must not be after endDate');

  return { festival: raw, startDate, endDate };
}

/**
 * Which festival is live at `now`? `reason` says why the answer is what it is,
 * so the admin screen can show "scheduled for 15 Oct" instead of a bare null.
 */
function resolveActiveFestival(config, now = new Date()) {
  if (!config || !config.festival) return { festival: null, reason: 'default' };

  if (config.startDate) {
    const start = new Date(`${config.startDate}T00:00:00.000${IST}`);
    if (now < start) return { festival: null, reason: 'scheduled' };
  }
  if (config.endDate) {
    const end = new Date(`${config.endDate}T23:59:59.999${IST}`);
    if (now > end) return { festival: null, reason: 'ended' };
  }
  return { festival: config.festival, reason: 'active' };
}

module.exports = { CONFIG_KEY, validateFestivalInput, resolveActiveFestival };
