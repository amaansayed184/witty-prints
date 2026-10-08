// Request bodies are untrusted. Anything a customer sends that ends up in a
// database write must go through here first, so a caller can only ever set
// the fields we expect - never keys (PK/SK/GSI*), role, status, prices, etc.
//
// Unknown fields are dropped silently (the frontend sends the whole address
// object it loaded, which includes server-side fields like PK/SK), but a known
// field with the wrong type or an absurd length is rejected.

const PROFILE_FIELDS = { firstName: 80, lastName: 80, displayName: 120, name: 160, phone: 20 };

const ADDRESS_FIELDS = {
  fullName: 120, email: 160, companyName: 160, phone: 20,
  address1: 200, address2: 200, landmark: 160,
  city: 80, state: 80, country: 80, postalCode: 10,
};
const ADDRESS_TYPES = ['billing', 'shipping'];

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// JSON.parse for a request body: a clean 400 instead of a crash on bad input.
function parseBody(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw badRequest('Request body must be valid JSON.');
  }
  if (!isPlainObject(parsed)) throw badRequest('Request body must be a JSON object.');
  return parsed;
}

function pick(input, spec) {
  if (!isPlainObject(input)) throw badRequest('Invalid request body.');
  const out = {};
  for (const [field, max] of Object.entries(spec)) {
    if (!Object.prototype.hasOwnProperty.call(input, field)) continue;
    const v = input[field];
    if (v === undefined || v === null) continue;
    if (typeof v !== 'string' && typeof v !== 'number') throw badRequest(`${field} must be text.`);
    const s = String(v).trim();
    if (s.length > max) throw badRequest(`${field} is too long.`);
    out[field] = s;
  }
  return out;
}

// PUT /account - only these profile fields may be changed by the customer.
function pickProfileUpdate(input) {
  const out = pick(input, PROFILE_FIELDS);
  if (Object.keys(out).length === 0) throw badRequest('Nothing to update.');
  return out;
}

// POST/PUT /account/addresses - address fields plus a billing/shipping type.
function pickAddress(input) {
  const out = pick(input, ADDRESS_FIELDS);
  if (!ADDRESS_TYPES.includes(input.type)) throw badRequest('Address type must be billing or shipping.');
  out.type = input.type;
  return out;
}

module.exports = { parseBody, pickProfileUpdate, pickAddress, PROFILE_FIELDS, ADDRESS_FIELDS, ADDRESS_TYPES };
