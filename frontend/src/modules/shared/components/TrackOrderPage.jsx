import { useState } from 'react';
import { Search, Package, Truck, MapPin, Calendar, Clock, CreditCard, Loader2, AlertCircle } from 'lucide-react';
import { trackOrderAPI } from '../../../services/api';
import StaticPageLayout from './StaticPageLayout';

/**
 * Helper to map status to display badge
 */
function StatusBadge({ status }) {
  const styles = {
    pending: 'bg-yellow-100 text-yellow-800',
    confirmed: 'bg-blue-100 text-blue-800',
    paid: 'bg-green-100 text-green-800',
    processing: 'bg-purple-100 text-purple-800',
    shipped: 'bg-indigo-100 text-indigo-800',
    delivered: 'bg-emerald-100 text-emerald-800',
    cancelled: 'bg-red-100 text-red-800',
  };
  return (
    <span className={`px-3 py-1 text-sm font-semibold rounded-full ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
      {(status || 'unknown').charAt(0).toUpperCase() + (status || 'unknown').slice(1)}
    </span>
  );
}

/**
 * TrackOrderPage
 * Allows customers to look up their order status by order number and email.
 * Calls the backend POST /track-order API to look up real order data from DynamoDB.
 */
export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [orderResult, setOrderResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setOrderResult(null);

    if (!orderNumber.trim()) {
      setError('Please enter your order number.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);

    try {
      const response = await trackOrderAPI.lookup(orderNumber.trim(), email.trim());
      setOrderResult(response);
    } catch (err) {
      // If the API returns a 404, show the order not found state with the API's message
      if (err.status === 404) {
        setOrderResult({ found: false, message: err.message || 'No order found with that order number and email combination.' });
      } else {
        setError(err.message || 'Failed to look up order. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <StaticPageLayout
      title="Track Your Order"
      description="Track your Witty Prints order — enter your order number to check the current status and delivery updates."
    >
      <div className="max-w-2xl">
        <p className="text-brand-500 mb-6">
          Enter your order number and email to check your order status. You can also find your tracking link in the shipping confirmation email or WhatsApp message we sent you.
        </p>

        {/* Search Form */}
        <form onSubmit={handleSubmit} className="bg-brand-50 border border-brand-100 rounded-2xl p-6 sm:p-8 mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label htmlFor="order-number" className="block text-xs font-semibold text-brand-700 uppercase tracking-wider mb-1.5">
                Order Number <span className="text-red-500">*</span>
              </label>
              <input
                id="order-number"
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="e.g., WP-1001 or ORD-2025..."
                className="w-full px-4 py-3 bg-white border border-brand-200 rounded-xl text-sm text-brand-900 placeholder:text-brand-300 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all"
              />
            </div>
            <div>
              <label htmlFor="order-email" className="block text-xs font-semibold text-brand-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <input
                id="order-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-4 py-3 bg-white border border-brand-200 rounded-xl text-sm text-brand-900 placeholder:text-brand-300 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                Track Order
              </>
            )}
          </button>
        </form>

        {/* Result Area — Order Found */}
        {orderResult?.found && orderResult?.order && (
          <div className="bg-white border border-brand-100 rounded-2xl overflow-hidden shadow-sm mb-8">
            {/* Header */}
            <div className="bg-gradient-to-r from-brand-600 to-brand-700 px-6 py-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-brand-100 text-xs uppercase tracking-wider font-semibold">Order #{orderResult.order.orderId}</p>
                  <p className="text-white font-display font-bold text-xl mt-1">
                    Order {orderResult.order.status === 'delivered' ? 'Delivered' : 'In Progress'}
                  </p>
                </div>
                <StatusBadge status={orderResult.order.status} />
              </div>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5">
              {/* Status Timeline */}
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-brand-400" />
                  <span className="text-brand-600">Placed: {new Date(orderResult.order.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-brand-400" />
                  <span className="text-brand-600 capitalize">{orderResult.order.paymentStatus}</span>
                </div>
              </div>

              {/* Tracking Info */}
              {(orderResult.order.trackingUrl || orderResult.order.trackingNumber) && (
                <div className="bg-brand-50 border border-brand-100 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Truck className="w-5 h-5 text-brand-600" />
                    <span className="font-semibold text-brand-800">Tracking Information</span>
                  </div>
                  {orderResult.order.trackingNumber && (
                    <p className="text-sm text-brand-600">Tracking #: {orderResult.order.trackingNumber}</p>
                  )}
                  {orderResult.order.trackingUrl && (
                    <a
                      href={orderResult.order.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-brand-600 underline hover:text-brand-800 mt-1"
                    >
                      Track your shipment <span>&rarr;</span>
                    </a>
                  )}
                </div>
              )}

              {/* Order Items */}
              <div>
                <h3 className="font-display font-bold text-sm text-brand-950 mb-3">Items ({orderResult.order.items?.length || 0})</h3>
                <div className="space-y-2">
                  {orderResult.order.items?.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 bg-brand-50/50 rounded-xl">
                      {item.image && (
                        <img src={item.image} alt={item.name} className="w-12 h-12 rounded-lg object-cover border border-brand-100" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-brand-900 truncate">{item.name}</p>
                        <p className="text-xs text-brand-500">
                          {item.color} &middot; {item.size} &middot; Qty: {item.quantity}
                          {item.customName ? ` · Printed name: ${item.customName}` : ''}
                        </p>
                      </div>
                      <p className="text-sm font-semibold text-brand-800">₹{item.salePrice}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Billing & Shipping Addresses */}
              {(orderResult.order.billingAddress || orderResult.order.shippingAddress) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {orderResult.order.billingAddress && (
                    <div className="bg-brand-50/50 border border-brand-100 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <CreditCard className="w-4 h-4 text-brand-600" />
                        <span className="font-semibold text-brand-800 text-sm">Billing Address</span>
                      </div>
                      <p className="text-xs text-brand-600 leading-relaxed">
                        <span className="font-semibold text-brand-800 block mb-0.5">{orderResult.order.billingAddress.fullName}</span>
                        {orderResult.order.billingAddress.address}
                        {orderResult.order.billingAddress.landmark ? `, ${orderResult.order.billingAddress.landmark}` : ''},{' '}
                        {orderResult.order.billingAddress.city}, {orderResult.order.billingAddress.state} - {orderResult.order.billingAddress.pincode}
                      </p>
                      {orderResult.order.billingAddress.phone && (
                        <p className="text-xs text-brand-500 mt-1">Phone: {orderResult.order.billingAddress.phone}</p>
                      )}
                    </div>
                  )}

                  {orderResult.order.shippingAddress && (
                    <div className="bg-brand-50/50 border border-brand-100 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <MapPin className="w-4 h-4 text-brand-600" />
                        <span className="font-semibold text-brand-800 text-sm">Shipping Address</span>
                      </div>
                      <p className="text-xs text-brand-600 leading-relaxed">
                        <span className="font-semibold text-brand-800 block mb-0.5">{orderResult.order.shippingAddress.fullName}</span>
                        {orderResult.order.shippingAddress.address}
                        {orderResult.order.shippingAddress.landmark ? `, ${orderResult.order.shippingAddress.landmark}` : ''},{' '}
                        {orderResult.order.shippingAddress.city}, {orderResult.order.shippingAddress.state} - {orderResult.order.shippingAddress.pincode}
                      </p>
                      {orderResult.order.shippingAddress.phone && (
                        <p className="text-xs text-brand-500 mt-1">Phone: {orderResult.order.shippingAddress.phone}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Order Notes */}
              {orderResult.order.orderNotes && (
                <div className="bg-brand-50/50 border border-brand-100 rounded-xl p-4">
                  <span className="font-semibold text-brand-800 text-sm block mb-1">Order Notes</span>
                  <p className="text-xs text-brand-600 leading-relaxed">{orderResult.order.orderNotes}</p>
                </div>
              )}

              {/* Totals */}
              <div className="border-t border-brand-100 pt-4 space-y-1">
                <div className="flex justify-between text-sm text-brand-600">
                  <span>Subtotal</span>
                  <span>₹{(orderResult.order.subtotal || 0).toLocaleString()}</span>
                </div>
                {orderResult.order.festivalSavings > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Festival Savings</span>
                    <span>-₹{(orderResult.order.festivalSavings || 0).toLocaleString()}</span>
                  </div>
                )}
                {orderResult.order.discount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount</span>
                    <span>-₹{(orderResult.order.discount || 0).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm text-brand-600">
                  <span>Shipping</span>
                  <span>{orderResult.order.shipping > 0 ? `₹${orderResult.order.shipping}` : 'Free'}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-brand-950 pt-2 border-t border-brand-100">
                  <span>Total</span>
                  <span>₹{(orderResult.order.total || 0).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Result Area — Not Found */}
        {orderResult && !orderResult.found && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <Package className="w-8 h-8 text-amber-600 shrink-0 mt-1" />
              <div>
                <h2 className="font-display font-bold text-lg text-amber-900 mb-2">Tracking Information</h2>
                <p className="text-amber-800 text-sm leading-relaxed mb-4">
                  {orderResult.message}
                </p>
                <div className="space-y-3 text-sm text-amber-700">
                  <div className="flex items-start gap-2">
                    <Truck className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>Check your <strong>email inbox</strong> (and spam folder) for a shipping confirmation with your tracking link.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>If you provided a WhatsApp number during checkout, you&rsquo;ll receive the tracking details there.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>Orders are typically delivered within 5&ndash;7 business days after dispatch.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Need Help Section */}
        <div className="border-t border-brand-100 pt-8 mt-8">
          <h2 className="font-display font-bold text-xl text-brand-950 mb-4">Need help?</h2>
          <p className="text-brand-500 text-sm mb-4">
            If you haven&rsquo;t received a tracking link or need assistance, contact us directly:
          </p>
          <div className="bg-brand-50 rounded-xl p-4 space-y-1">
            <p className="text-sm text-brand-700">
              <strong>Email:</strong>{' '}
              <a href="mailto:wittyhubs@gmail.com" className="text-brand-600 hover:text-brand-800 underline">wittyhubs@gmail.com</a>
            </p>
            <p className="text-sm text-brand-700">
              <strong>Phone / WhatsApp:</strong>{' '}
              <a href="tel:+918340040018" className="text-brand-600 hover:text-brand-800 underline">+91 8340040018</a>
            </p>
            <p className="text-sm text-brand-500">Monday&ndash;Saturday, 11:00 AM to 11:00 PM</p>
          </div>
        </div>
      </div>
    </StaticPageLayout>
  );
}
