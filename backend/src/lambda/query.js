const { GetCommand, PutCommand, UpdateCommand, DeleteCommand, QueryCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { docClient } = require('./db');

const MAIN_TABLE = process.env.MAIN_TABLE;
const CART_TABLE = process.env.CART_TABLE;

// ── Generic helpers ──

async function getItem(tableName, key) {
  const result = await docClient.send(new GetCommand({ TableName: tableName, Key: key }));
  return result.Item || null;
}

// `condition` (optional) is a DynamoDB ConditionExpression; the write fails with
// ConditionalCheckFailedException if it is not met.
async function putItem(tableName, item, { condition } = {}) {
  await docClient.send(new PutCommand({
    TableName: tableName, Item: item, ...(condition ? { ConditionExpression: condition } : {}),
  }));
  return item;
}

async function deleteItem(tableName, key) {
  await docClient.send(new DeleteCommand({ TableName: tableName, Key: key }));
}

async function queryByPK(tableName, pkValue, skPrefix, indexName) {
  const params = {
    TableName: tableName,
    KeyConditionExpression: skPrefix ? 'PK = :pk AND begins_with(SK, :sk)' : 'PK = :pk',
    ExpressionAttributeValues: { ':pk': pkValue },
  };
  if (skPrefix) params.ExpressionAttributeValues[':sk'] = skPrefix;
  if (indexName) {
    params.IndexName = indexName;
    params.KeyConditionExpression = 'GSI1PK = :pk' + (skPrefix ? ' AND begins_with(GSI1SK, :sk)' : '');
    params.ExpressionAttributeValues = { ':pk': pkValue };
    if (skPrefix) params.ExpressionAttributeValues[':sk'] = skPrefix;
  }
  const result = await docClient.send(new QueryCommand(params));
  return result.Items || [];
}

async function queryGSI1(gsi1pk, gsi1skPrefix) {
  const params = {
    TableName: MAIN_TABLE,
    IndexName: 'GSI1',
    KeyConditionExpression: gsi1skPrefix ? 'GSI1PK = :pk AND begins_with(GSI1SK, :sk)' : 'GSI1PK = :pk',
    ExpressionAttributeValues: { ':pk': gsi1pk },
  };
  if (gsi1skPrefix) params.ExpressionAttributeValues[':sk'] = gsi1skPrefix;
  const result = await docClient.send(new QueryCommand(params));
  return result.Items || [];
}

// Single-page GSI1 query with real DynamoDB Limit + ExclusiveStartKey, for
// cursor-based pagination callers (see fetchProductPage in api.js). Unlike
// queryGSI1 above, this does NOT drain every page automatically — the
// caller controls how many raw pages to fetch.
async function queryGSI1Page(gsi1pk, gsi1skPrefix, { limit, exclusiveStartKey, filterExpression, filterValues, filterNames } = {}) {
  const params = {
    TableName: MAIN_TABLE,
    IndexName: 'GSI1',
    KeyConditionExpression: gsi1skPrefix ? 'GSI1PK = :pk AND begins_with(GSI1SK, :sk)' : 'GSI1PK = :pk',
    ExpressionAttributeValues: { ':pk': gsi1pk, ...(filterValues || {}) },
  };
  if (gsi1skPrefix) params.ExpressionAttributeValues[':sk'] = gsi1skPrefix;
  if (limit) params.Limit = limit;
  if (exclusiveStartKey) params.ExclusiveStartKey = exclusiveStartKey;
  if (filterExpression) {
    params.FilterExpression = filterExpression;
    if (filterNames) params.ExpressionAttributeNames = filterNames;
  }
  const result = await docClient.send(new QueryCommand(params));
  return { items: result.Items || [], lastEvaluatedKey: result.LastEvaluatedKey || null };
}

async function queryGSI2(gsi2pk, gsi2skPrefix) {
  const params = {
    TableName: MAIN_TABLE,
    IndexName: 'GSI2',
    KeyConditionExpression: gsi2skPrefix ? 'GSI2PK = :pk AND begins_with(GSI2SK, :sk)' : 'GSI2PK = :pk',
    ExpressionAttributeValues: { ':pk': gsi2pk },
  };
  if (gsi2skPrefix) params.ExpressionAttributeValues[':sk'] = gsi2skPrefix;
  const result = await docClient.send(new QueryCommand(params));
  return result.Items || [];
}

async function queryGSI3(gsi3pk, gsi3skPrefix) {
  const params = {
    TableName: MAIN_TABLE,
    IndexName: 'GSI3',
    KeyConditionExpression: gsi3skPrefix ? 'GSI3PK = :pk AND begins_with(GSI3SK, :sk)' : 'GSI3PK = :pk',
    ExpressionAttributeValues: { ':pk': gsi3pk },
  };
  if (gsi3skPrefix) params.ExpressionAttributeValues[':sk'] = gsi3skPrefix;
  const result = await docClient.send(new QueryCommand(params));
  return result.Items || [];
}

async function updateItem(tableName, key, updates, { condition } = {}) {
  const expressions = [];
  const values = {};
  const names = {};
  Object.entries(updates).forEach(([k, v], i) => {
    expressions.push(`#f${i} = :v${i}`);
    values[`:v${i}`] = v;
    names[`#f${i}`] = k;
  });
  await docClient.send(new UpdateCommand({
    TableName: tableName,
    Key: key,
    UpdateExpression: `SET ${expressions.join(', ')}`,
    ExpressionAttributeValues: values,
    ExpressionAttributeNames: names,
    ...(condition ? { ConditionExpression: condition } : {}),
  }));
}

// Atomically increments one or more numeric attributes via DynamoDB's ADD
// (not a read-then-write) - the correct way to maintain a running counter
// like a review count or rating sum without a race condition between two
// concurrent writers. ADD also creates the attribute starting from 0 if it
// doesn't exist yet, so callers don't need to pre-initialize it.
async function incrementItem(tableName, key, increments) {
  const expressions = [];
  const values = {};
  const names = {};
  Object.entries(increments).forEach(([k, v], i) => {
    expressions.push(`#f${i} :v${i}`);
    values[`:v${i}`] = v;
    names[`#f${i}`] = k;
  });
  await docClient.send(new UpdateCommand({
    TableName: tableName,
    Key: key,
    UpdateExpression: `ADD ${expressions.join(', ')}`,
    ExpressionAttributeValues: values,
    ExpressionAttributeNames: names,
  }));
}

// Exact-match GSI3 query (GSI3SK = :sk, not begins_with) - needed when a SK
// suffix could otherwise prefix-collide with another value, e.g. checking
// "has USER#123 already reviewed PRODUCT#ABC" via begins_with would also
// match a review of PRODUCT#ABC123 if that product existed.
async function queryGSI3Exact(gsi3pk, gsi3sk) {
  const result = await docClient.send(new QueryCommand({
    TableName: MAIN_TABLE,
    IndexName: 'GSI3',
    KeyConditionExpression: 'GSI3PK = :pk AND GSI3SK = :sk',
    ExpressionAttributeValues: { ':pk': gsi3pk, ':sk': gsi3sk },
  }));
  return result.Items || [];
}

async function scanTable(tableName, filterExpression, expressionValues, expressionNames) {
  const params = { TableName: tableName };
  if (filterExpression) {
    params.FilterExpression = filterExpression;
    params.ExpressionAttributeValues = expressionValues;
    if (expressionNames) params.ExpressionAttributeNames = expressionNames;
  }
  const result = await docClient.send(new ScanCommand(params));
  return result.Items || [];
}

module.exports = {
  getItem, putItem, deleteItem, updateItem, incrementItem, scanTable,
  queryByPK, queryGSI1, queryGSI1Page, queryGSI2, queryGSI3, queryGSI3Exact,
  MAIN_TABLE, CART_TABLE,
};
