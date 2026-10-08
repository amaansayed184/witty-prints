// Offline unit tests for the mass-assignment fixes (no AWS, no network):
//  - PUT /account used to copy the whole request body into the user's profile,
//    so {"role":"admin"} made a customer an admin.
//  - POST /account/addresses spread the body over the item's own keys, so a
//    customer could overwrite any record (price, order, another profile).
// Run with: node --test tests/allowlist.test.js
const test = require('node:test');
const assert = require('node:assert/strict');

// Stub the DynamoDB helper module BEFORE the code under test loads it.
const calls = { put: [], update: [] };
let failUpdateWith = null;
const queryPath = require.resolve('../src/lambda/query');
require.cache[queryPath] = {
  id: queryPath, filename: queryPath, loaded: true,
  exports: {
    MAIN_TABLE: 'main',
    getItem: async () => null,
    putItem: async (table, item, opts) => { calls.put.push({ table, item, opts }); return item; },
    updateItem: async (table, key, updates, opts) => {
      if (failUpdateWith) { const e = new Error('x'); e.name = failUpdateWith; throw e; }
      calls.update.push({ table, key, updates, opts });
    },
    deleteItem: async () => {},
    queryGSI3: async () => [],
  },
};

const { pickProfileUpdate, pickAddress, parseBody } = require('../src/lambda/domain/fieldAllowlist');
const addressService = require('../src/lambda/domain/addressService');
const addressRepository = require('../src/lambda/domain/addressRepository');

const validAddress = {
  type: 'billing', fullName: 'A B', phone: '9999999999', address1: '1 Road',
  city: 'Pune', state: 'MH', country: 'IN', postalCode: '411001',
};

test.beforeEach(() => { calls.put.length = 0; calls.update.length = 0; failUpdateWith = null; });

test('profile update keeps only the allowed fields', () => {
  const out = pickProfileUpdate({
    name: ' Asha ', phone: '99', role: 'admin', status: 'active', email: 'x@y.z',
    GSI1PK: 'ADMIN', PK: 'PRODUCT#1', SK: 'META', isAdmin: true,
  });
  assert.deepEqual(out, { name: 'Asha', phone: '99' });
});

test('profile update with only forbidden fields is rejected, not silently saved', () => {
  assert.throws(() => pickProfileUpdate({ role: 'admin' }), (e) => e.statusCode === 400);
  assert.throws(() => pickProfileUpdate({}), (e) => e.statusCode === 400);
});

test('profile update rejects non-text values and oversize values', () => {
  assert.throws(() => pickProfileUpdate({ name: { $set: 1 } }), (e) => e.statusCode === 400);
  assert.throws(() => pickProfileUpdate({ name: ['a'] }), (e) => e.statusCode === 400);
  assert.throws(() => pickProfileUpdate({ name: 'x'.repeat(500) }), (e) => e.statusCode === 400);
});

test('request bodies must be valid JSON objects', () => {
  assert.deepEqual(parseBody('{"a":1}'), { a: 1 });
  for (const bad of ['', 'not json', '[]', '"s"', 'null', undefined]) {
    assert.throws(() => parseBody(bad), (e) => e.statusCode === 400, String(bad));
  }
});

test('address: attacker-supplied keys are dropped', () => {
  const out = pickAddress({ ...validAddress, PK: 'PRODUCT#X', SK: 'META', salePrice: 1, role: 'admin', GSI3PK: 'z', userId: 'victim' });
  assert.deepEqual(Object.keys(out).sort(), Object.keys(validAddress).sort());
});

test('address: type must be billing or shipping', () => {
  assert.throws(() => pickAddress({ ...validAddress, type: 'admin' }), (e) => e.statusCode === 400);
  assert.throws(() => pickAddress({ ...validAddress, type: undefined }), (e) => e.statusCode === 400);
});

test('REVIEWER ATTACK 1: POST address with PK/SK/role cannot overwrite another record', async () => {
  await addressService.create('me', {
    ...validAddress, PK: 'USER#me', SK: 'PROFILE', role: 'admin', entityType: 'PRODUCT', salePrice: 1,
  });
  assert.equal(calls.put.length, 1);
  const { item, opts } = calls.put[0];
  assert.equal(item.PK, 'USER#me');
  assert.match(item.SK, /^ADDRESS#ADDR-/);
  assert.equal(item.entityType, 'ADDRESS');
  assert.equal(item.role, undefined);
  assert.equal(item.salePrice, undefined);
  assert.equal(opts.condition, 'attribute_not_exists(PK)');
});

test('REVIEWER ATTACK 2: even if the repository is handed hostile data, system keys win', async () => {
  await addressRepository.create('me', { PK: 'PRODUCT#X', SK: 'META', GSI3PK: 'evil', userId: 'victim', fullName: 'n' });
  const { item } = calls.put[0];
  assert.equal(item.PK, 'USER#me');
  assert.match(item.SK, /^ADDRESS#/);
  assert.equal(item.GSI3PK, 'USER#me');
  assert.equal(item.userId, 'me');
});

test('address update only updates an existing address, and cannot touch keys', async () => {
  await addressService.update('me', 'ADDR-1', { ...validAddress, PK: 'X', SK: 'Y', role: 'admin' });
  const { key, updates, opts } = calls.update[0];
  assert.deepEqual(key, { PK: 'USER#me', SK: 'ADDRESS#ADDR-1' });
  assert.equal(updates.PK, undefined);
  assert.equal(updates.SK, undefined);
  assert.equal(updates.role, undefined);
  assert.equal(opts.condition, 'attribute_exists(PK)');
});

test('updating a made-up address id is a 404, not a new record', async () => {
  failUpdateWith = 'ConditionalCheckFailedException';
  await assert.rejects(() => addressService.update('me', 'ADDR-nope', validAddress), (e) => e.statusCode === 404);
});
