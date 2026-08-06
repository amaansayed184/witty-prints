// Service layer — the admin "customer 360" aggregation. Assembles
// profile + addresses + order history + activity summary from records
// that are all already queryable via GSI3 (USER#{id} prefix pattern,
// the same one addresses/orders/wishlist already use) — no new indexes,
// no cross-table joins beyond what's already in place.
const { CognitoIdentityProviderClient, AdminGetUserCommand } = require('@aws-sdk/client-cognito-identity-provider');
const { getItem, queryGSI3, MAIN_TABLE } = require('../query');
const addressService = require('./addressService');

const cognito = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION });
const USER_POOL_ID = process.env.USER_POOL_ID;

const COMPLETED_STATUSES = ['delivered'];
const CANCELLED_STATUSES = ['cancelled'];
const RETURNED_STATUSES = ['returned'];

async function getEmailVerified(email) {
  try {
    const result = await cognito.send(new AdminGetUserCommand({ UserPoolId: USER_POOL_ID, Username: email }));
    const attr = result.UserAttributes?.find((a) => a.Name === 'email_verified');
    return attr?.Value === 'true';
  } catch {
    // Don't fail the whole 360 view over a Cognito lookup hiccup — the
    // caller renders this as "unknown" rather than a false positive.
    return null;
  }
}

async function getWalletSummary(userId) {
  if (process.env.WALLET_ENABLED !== 'true') return null;
  const wallet = await getItem(MAIN_TABLE, { PK: `WALLET#${userId}`, SK: 'META' });
  return { balance: wallet?.balance || 0 };
}

// Derived, not persisted — same design choice already made for couponsUsed
// below: it's cheap to recompute from order records every read, and a
// persisted duplicate would just be another place for it to drift out of
// sync with the orders it's summarizing.
function recentlyPurchased(orders, limit = 10) {
  const sorted = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const seen = new Set();
  const products = [];
  for (const order of sorted) {
    for (const item of order.items || []) {
      if (seen.has(item.productId)) continue;
      seen.add(item.productId);
      products.push({
        productId: item.productId, name: item.name, image: item.image,
        salePrice: item.salePrice, purchasedAt: order.createdAt,
      });
      if (products.length >= limit) return products;
    }
  }
  return products;
}

function summarizeOrders(orders) {
  const totalOrders = orders.length;
  const completedOrders = orders.filter((o) => COMPLETED_STATUSES.includes(o.status)).length;
  const cancelledOrders = orders.filter((o) => CANCELLED_STATUSES.includes(o.status)).length;
  const returnedOrders = orders.filter((o) => RETURNED_STATUSES.includes(o.status)).length;
  const pendingOrders = totalOrders - completedOrders - cancelledOrders - returnedOrders;
  const paidOrders = orders.filter((o) => o.paymentStatus === 'paid');
  const totalSpent = paidOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  const averageOrderValue = paidOrders.length > 0 ? Math.round(totalSpent / paidOrders.length) : 0;
  const sorted = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return {
    totalOrders, completedOrders, pendingOrders, cancelledOrders, returnedOrders,
    totalSpent, averageOrderValue,
    lastOrderDate: sorted[0]?.createdAt || null,
    latestOrderStatus: sorted[0]?.status || null,
  };
}

async function getCustomer360(userId) {
  const profile = await getItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' });
  if (!profile) return null;

  const [addresses, orders, wishlistItems, recentlyViewed, wallet, emailVerified] = await Promise.all([
    addressService.list(userId),
    queryGSI3(`USER#${userId}`, 'ORDER#'),
    queryGSI3(`USER#${userId}`, 'WISHLIST#'),
    queryGSI3(`USER#${userId}`, 'VIEW#'),
    getWalletSummary(userId),
    getEmailVerified(profile.email),
  ]);

  const couponsUsed = [...new Set(orders.filter((o) => o.couponCode).map((o) => o.couponCode))];
  const sortedViews = recentlyViewed
    .sort((a, b) => new Date(b.viewedAt) - new Date(a.viewedAt))
    .slice(0, 10)
    .map((v) => ({ productId: v.productId, name: v.name, image: v.image, salePrice: v.salePrice, viewedAt: v.viewedAt }));

  return {
    profile: {
      ...profile,
      emailVerified,
      // No SMS/OTP verification flow exists anywhere in this app yet — this
      // is always false for every user, honestly, rather than a stored
      // field that could be mistaken for a working verification check like
      // emailVerified (which is a real, live Cognito lookup) above it.
      // Add a real flow before ever displaying this as anything other than
      // "not verified."
      phoneVerified: false,
    },
    addresses,
    orderSummary: summarizeOrders(orders),
    orders: orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    activity: {
      wishlistCount: wishlistItems.length,
      couponsUsed,
      recentlyViewedProducts: sortedViews,
      recentlyPurchasedProducts: recentlyPurchased(orders),
      wallet,
    },
  };
}

module.exports = { getCustomer360 };
