// Repository layer — thin DynamoDB access for addresses and the
// billing/shipping-link preference. No validation or business rules here;
// that belongs in addressService.js.
const { getItem, putItem, updateItem, deleteItem, queryGSI3, MAIN_TABLE } = require('../query');

function toAddress(item) {
  return { id: item.SK?.replace('ADDRESS#', ''), ...item };
}

async function listByUser(userId) {
  const items = await queryGSI3(`USER#${userId}`, 'ADDRESS#');
  return items.map(toAddress);
}

async function findByType(userId, type) {
  const items = await listByUser(userId);
  return items.find((a) => a.type === type) || null;
}

async function create(userId, data) {
  const addressId = `ADDR-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  // `data` goes FIRST so the system fields below always win, and the condition
  // makes sure this can only ever create a new record, never replace one.
  await putItem(MAIN_TABLE, {
    ...data,
    PK: `USER#${userId}`, SK: `ADDRESS#${addressId}`, entityType: 'ADDRESS',
    GSI3PK: `USER#${userId}`, GSI3SK: `ADDRESS#${addressId}`,
    addressId, userId,
    createdAt: new Date().toISOString(),
  }, { condition: 'attribute_not_exists(PK)' });
  return addressId;
}

async function update(userId, addressId, data) {
  try {
    await updateItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: `ADDRESS#${addressId}` }, {
      ...data, updatedAt: new Date().toISOString(),
    }, { condition: 'attribute_exists(PK)' });   // update only: never upsert a made-up address id
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') {
      const notFound = new Error('Address not found.');
      notFound.statusCode = 404;
      throw notFound;
    }
    throw err;
  }
}

async function remove(userId, addressId) {
  await deleteItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: `ADDRESS#${addressId}` });
}

async function getUseBillingAsShippingFlag(userId) {
  const profile = await getItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' });
  return !!(profile && profile.useBillingAsShipping);
}

async function setUseBillingAsShippingFlag(userId, value) {
  await updateItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' }, {
    useBillingAsShipping: value, updatedAt: new Date().toISOString(),
  });
}

module.exports = {
  listByUser, findByType, create, update, remove,
  getUseBillingAsShippingFlag, setUseBillingAsShippingFlag,
};
