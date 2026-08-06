const { updateItem, getItem, MAIN_TABLE } = require('./query');

const headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': process.env.SITE_URL,
};

const respond = (statusCode, body) => ({
  statusCode,
  headers,
  body: JSON.stringify(body),
});

/**
 * Order Processing Lambda
 * Triggered by SQS when new orders are placed
 * Handles: email notifications, inventory updates, analytics
 */
exports.handler = async (event) => {
  console.log('Processing order events:', JSON.stringify(event.Records?.length || 0));

  for (const record of event.Records || []) {
    try {
      const messageBody = JSON.parse(record.body);
      await processOrder(messageBody);
    } catch (err) {
      console.error('Error processing order record:', err);
      // Don't throw - let other records continue processing
    }
  }

  return respond(200, { message: 'Orders processed' });
};

async function processOrder(orderData) {
  const { orderId, userId, action } = orderData;

  switch (action) {
    case 'created':
      await handleOrderCreated(orderData);
      break;
    case 'paid':
      await handleOrderPaid(orderData);
      break;
    case 'shipped':
      await handleOrderShipped(orderData);
      break;
    case 'delivered':
      await handleOrderDelivered(orderData);
      break;
    case 'cancelled':
      await handleOrderCancelled(orderData);
      break;
    default:
      console.log('Unknown order action:', action);
  }
}

async function handleOrderCreated({ orderId, userId, total }) {
  // Update order status
  await updateItem(MAIN_TABLE,
    { PK: `ORDER#${orderId}`, SK: 'META' },
    { status: 'confirmed', confirmedAt: new Date().toISOString() }
  );

  // Update user's order count
  const profile = await getItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' });
  if (profile) {
    await updateItem(MAIN_TABLE,
      { PK: `USER#${userId}`, SK: 'PROFILE' },
      { totalOrders: (profile.totalOrders || 0) + 1, totalSpent: (profile.totalSpent || 0) + total }
    );
  }

  // TODO: Send order confirmation email via SES
  console.log(`Order ${orderId} confirmed for user ${userId}`);
}

async function handleOrderPaid({ orderId }) {
  await updateItem(MAIN_TABLE,
    { PK: `ORDER#${orderId}`, SK: 'META' },
    { paymentStatus: 'paid', paidAt: new Date().toISOString() }
  );
  console.log(`Payment confirmed for order ${orderId}`);
}

async function handleOrderShipped({ orderId, trackingNumber, carrier }) {
  await updateItem(MAIN_TABLE,
    { PK: `ORDER#${orderId}`, SK: 'META' },
    {
      status: 'shipped',
      trackingNumber,
      carrier,
      shippedAt: new Date().toISOString(),
    }
  );
  // TODO: Send shipping notification email via SES
  console.log(`Order ${orderId} shipped via ${carrier}`);
}

async function handleOrderDelivered({ orderId }) {
  await updateItem(MAIN_TABLE,
    { PK: `ORDER#${orderId}`, SK: 'META' },
    { status: 'delivered', deliveredAt: new Date().toISOString() }
  );
  console.log(`Order ${orderId} delivered`);
}

async function handleOrderCancelled({ orderId, reason }) {
  await updateItem(MAIN_TABLE,
    { PK: `ORDER#${orderId}`, SK: 'META' },
    { status: 'cancelled', cancelReason: reason, cancelledAt: new Date().toISOString() }
  );
  // TODO: Send cancellation email, initiate refund
  console.log(`Order ${orderId} cancelled: ${reason}`);
}
