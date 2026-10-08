// Service layer — validation and the billing/shipping business rule.
// The live-link design: while useBillingAsShipping is true, no separate
// shipping record exists at all — shipping is computed from billing at
// read time, so there's nothing that can go stale when billing changes.
const repo = require('./addressRepository');
const { pickAddress } = require('./fieldAllowlist');

const REQUIRED_FIELDS = ['fullName', 'phone', 'address1', 'city', 'state', 'country', 'postalCode'];

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function validate(data) {
  for (const field of REQUIRED_FIELDS) {
    if (!data[field] || !String(data[field]).trim()) {
      throw badRequest(`${field} is required.`);
    }
  }
  if (!/^\d{6}$/.test(String(data.postalCode))) {
    throw badRequest('Postal code must be 6 digits.');
  }
  if (data.email && !/\S+@\S+\.\S+/.test(data.email)) {
    throw badRequest('Enter a valid email address.');
  }
}

async function list(userId) {
  const addresses = await repo.listByUser(userId);
  const useBillingAsShipping = await repo.getUseBillingAsShippingFlag(userId);
  const billing = addresses.find((a) => a.type === 'billing') || null;
  const shipping = useBillingAsShipping
    ? (billing ? { ...billing, id: null, type: 'shipping' } : null)
    : (addresses.find((a) => a.type === 'shipping') || null);
  return { billing, shipping, useBillingAsShipping };
}

async function create(userId, rawData) {
  // Only known address fields get this far - never keys, role, etc.
  const data = pickAddress(rawData);
  validate(data);
  const addressId = await repo.create(userId, data);
  // Saving an explicit shipping address means it's no longer linked to billing.
  if (data.type === 'shipping') await repo.setUseBillingAsShippingFlag(userId, false);
  return addressId;
}

async function update(userId, addressId, rawData) {
  const data = pickAddress(rawData);
  validate(data);
  await repo.update(userId, addressId, data);
  if (data.type === 'shipping') await repo.setUseBillingAsShippingFlag(userId, false);
}

async function setUseBillingAsShipping(userId, value) {
  if (value) {
    // Going live-linked — the separate shipping record (if any) is now
    // redundant since nothing reads it; remove it rather than leave an
    // orphaned record that could confusingly resurface later.
    const existing = await repo.findByType(userId, 'shipping');
    if (existing) await repo.remove(userId, existing.id);
  } else {
    // Going independent — seed a real, editable shipping record from
    // billing's current values so there's something to start from,
    // instead of an empty form. Only if one doesn't already exist.
    const existing = await repo.findByType(userId, 'shipping');
    if (!existing) {
      const billing = await repo.findByType(userId, 'billing');
      if (billing) {
        const { id, PK, SK, GSI3PK, GSI3SK, addressId, userId: _u, entityType, createdAt, updatedAt, type, ...fields } = billing;
        await repo.create(userId, { ...fields, type: 'shipping' });
      }
    }
  }
  await repo.setUseBillingAsShippingFlag(userId, value);
}

module.exports = { validate, list, create, update, setUseBillingAsShipping };
