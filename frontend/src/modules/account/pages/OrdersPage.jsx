import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ChevronDown, ChevronUp, Package, Calendar, MapPin, CreditCard, Printer } from 'lucide-react';
import { ordersAPI, accountAPI } from '../../../services/api';

// Statuses a customer can still self-cancel from — must match the backend's
// CUSTOMER_CANCELLABLE_STATUSES in api.js.
const CANCELLABLE_STATUSES = new Set(['pending', 'confirmed', 'processing']);
import { printOrderInvoice } from '../../shared/utils/printInvoice';
import ViewPhotoButton from '../../shared/components/ViewPhotoButton';

const STATUS_COLORS = {
  pending: 'bg-yellow-50 text-yellow-700 border-yellow-100',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-100',
  processing: 'bg-purple-50 text-purple-700 border-purple-100',
  shipped: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  delivered: 'bg-green-50 text-green-700 border-green-100',
  cancelled: 'bg-red-50 text-red-700 border-red-100',
  returned: 'bg-orange-50 text-orange-700 border-orange-100',
};

function formatAddress(addr) {
  if (!addr) return '';
  return `${addr.address}${addr.landmark ? ', ' + addr.landmark : ''}, ${addr.city}, ${addr.state} - ${addr.pincode}`;
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [cancelError, setCancelError] = useState(null);

  useEffect(() => {
    loadOrders();
  }, []);

  async function handleCancelOrder(order) {
    const confirmed = window.confirm(
      `Cancel order #${order.orderNumber}? This can't be undone.` +
      (order.paymentStatus === 'paid' ? ' Your payment was already collected — refunds are processed manually, our team will reach out.' : '')
    );
    if (!confirmed) return;

    setCancelError(null);
    setCancellingOrderId(order.orderId);
    try {
      await ordersAPI.cancel(order.orderId);
      await loadOrders();
    } catch (err) {
      setCancelError(err.message || 'Could not cancel this order. Please try again.');
    } finally {
      setCancellingOrderId(null);
    }
  }

  async function loadOrders() {
    try {
      setLoading(true);
      setError(null);
      const response = await ordersAPI.list();
      setOrders(response.orders || []);
    } catch (err) {
      setError(err.message || 'Could not load your orders. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const toggleExpandOrder = (id) => {
    setExpandedOrderId(expandedOrderId === id ? null : id);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-[#5b3d8e] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-start gap-3 bg-red-50 text-red-700 border border-red-100 px-5 py-4 rounded-[4px] font-sans">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-[14px] leading-snug">{error}</p>
        </div>
        <button
          onClick={loadOrders}
          className="text-xs font-semibold text-[#5b3d8e] hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }

  // If there are no orders, display the WooCommerce-accurate notice bar
  if (!orders || orders.length === 0) {
    return (
      <div
        className="flex items-start gap-3 bg-[#c9a227] text-white px-5 py-4 rounded-[4px] font-sans shadow-sm"
        role="alert"
      >
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-white" />
        <p className="text-[14px] leading-snug">
          No order has been made yet.{' '}
          <Link
            to="/categories"
            className="underline font-semibold hover:no-underline text-white transition-all"
          >
            Browse products
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <h2 className="text-[20px] font-bold text-[#333] border-b border-gray-200 pb-3 uppercase tracking-wide">
        My Orders
      </h2>

      {cancelError && (
        <div className="flex items-start gap-3 bg-red-50 text-red-700 border border-red-100 px-5 py-4 rounded-[4px] font-sans">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-[14px] leading-snug">{cancelError}</p>
        </div>
      )}

      {/* Orders Table */}
      <div className="overflow-x-auto border border-gray-200 rounded-[4px]">
        <table className="w-full text-left border-collapse font-sans">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-[12px] font-bold text-gray-500 uppercase tracking-wider">
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Total</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {orders.map((order) => {
              const isExpanded = expandedOrderId === order.orderId;
              const itemCount = (order.items || []).reduce((sum, item) => sum + item.quantity, 0);

              return (
                <React.Fragment key={order.orderId}>
                  <tr className="hover:bg-gray-50/50 transition-colors text-[14px] text-gray-700">
                    {/* Order Number */}
                    <td className="py-4 px-4 font-semibold text-[#5b3d8e]">
                      #{order.orderNumber}
                    </td>

                    {/* Date */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      {formatDate(order.createdAt)}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_COLORS[order.status] || 'bg-gray-50 text-gray-700 border-gray-100'}`}>
                        {(order.status || 'pending').charAt(0).toUpperCase() + (order.status || 'pending').slice(1)}
                      </span>
                    </td>

                    {/* Total */}
                    <td className="py-4 px-4 whitespace-nowrap font-medium">
                      ₹{(order.total ?? 0).toFixed(2)} <span className="text-gray-400 text-xs font-normal">for {itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {CANCELLABLE_STATUSES.has(order.status) && (
                          <button
                            onClick={() => handleCancelOrder(order)}
                            disabled={cancellingOrderId === order.orderId}
                            title="Cancel order"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-red-200 hover:border-red-300 bg-white text-xs font-semibold rounded-[3px] text-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {cancellingOrderId === order.orderId ? 'Cancelling...' : 'Cancel'}
                          </button>
                        )}
                        <button
                          onClick={() => printOrderInvoice(order)}
                          title="Print invoice"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-gray-300 hover:border-gray-400 bg-white text-xs font-semibold rounded-[3px] text-gray-700 transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => toggleExpandOrder(order.orderId)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 hover:border-gray-400 bg-white text-xs font-semibold rounded-[3px] text-gray-700 transition-colors"
                        >
                          <span>{isExpanded ? 'Hide' : 'View'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Expanded Detail Panel */}
                  {isExpanded && (
                    <tr>
                      <td colSpan="5" className="bg-gray-50/40 p-5 border-t border-b border-gray-150">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                          {/* Order Products */}
                          <div className="space-y-3.5">
                            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                              <Package className="w-4 h-4 text-gray-400" />
                              <span>Order Items</span>
                            </h4>

                            <div className="divide-y divide-gray-200 border border-gray-200 rounded-[4px] bg-white">
                              {(order.items || []).map((item, idx) => (
                                <div key={`${item.productId}-${idx}`} className="flex items-center gap-3.5 p-3">
                                  <div className="w-12 h-12 rounded-[3px] border border-gray-200 overflow-hidden bg-gray-50 shrink-0">
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <span className="text-xs font-semibold text-gray-800 line-clamp-1">
                                      {item.name}
                                    </span>
                                    <div className="flex items-center gap-2 text-[10px] text-gray-400 font-medium mt-0.5">
                                      {item.size && <span>Size: {item.size}</span>}
                                      {item.color && <span>Color: {item.color}</span>}
                                      {item.customName && <span>Printed name: {item.customName}</span>}
                                      <span>Qty: {item.quantity}</span>
                                      <ViewPhotoButton photoKey={item.customPhotoKey} getViewUrl={accountAPI.getPhotoViewUrl} />
                                    </div>
                                  </div>
                                  <span className="text-xs font-bold text-gray-800 shrink-0">
                                    ₹{(item.salePrice * item.quantity).toFixed(2)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Order Meta & Delivery Details */}
                          <div className="space-y-4">
                            {/* Address details */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              {order.billingAddress && (
                                <div className="space-y-2">
                                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                                    <CreditCard className="w-4 h-4 text-gray-400" />
                                    <span>Billing Address</span>
                                  </h4>
                                  <p className="text-xs text-gray-600 leading-relaxed pl-5.5">
                                    <span className="font-bold text-gray-700 block mb-0.5">{order.billingAddress.fullName || order.customerName}</span>
                                    {formatAddress(order.billingAddress)}
                                  </p>
                                </div>
                              )}

                              {order.shippingAddress && (
                                <div className="space-y-2">
                                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                                    <MapPin className="w-4 h-4 text-gray-400" />
                                    <span>Shipping Address</span>
                                  </h4>
                                  <p className="text-xs text-gray-600 leading-relaxed pl-5.5">
                                    <span className="font-bold text-gray-700 block mb-0.5">{order.shippingAddress.fullName || order.customerName}</span>
                                    {formatAddress(order.shippingAddress)}
                                  </p>
                                </div>
                              )}
                            </div>
                            <p className="text-xs text-gray-400 pl-0">
                              Phone: {order.customerPhone} | Email: {order.customerEmail}
                            </p>

                            {order.orderNotes && (
                              <div className="space-y-1">
                                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Order Notes</h4>
                                <p className="text-xs text-gray-600 leading-relaxed pl-0">{order.orderNotes}</p>
                              </div>
                            )}

                            {order.refundStatus === 'pending_manual_refund' && (
                              <div className="flex items-start gap-2 bg-amber-50 text-amber-800 border border-amber-200 rounded-[4px] px-3 py-2">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <p className="text-xs leading-relaxed">
                                  This order was cancelled after payment. Your refund is being processed manually — our team will reach out.
                                </p>
                              </div>
                            )}

                            {/* Cost Breakdown */}
                            <div className="space-y-1.5 pt-1">
                              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                                <Calendar className="w-4 h-4 text-gray-400" />
                                <span>Payment details</span>
                              </h4>
                              <div className="text-xs text-gray-600 space-y-1 pl-5.5">
                                <div className="flex justify-between max-w-[240px]">
                                  <span>Subtotal:</span>
                                  <span className="font-semibold text-gray-800">₹{(order.subtotal ?? 0).toFixed(2)}</span>
                                </div>
                                {order.festivalSavings > 0 && (
                                  <div className="flex justify-between max-w-[240px] text-green-600">
                                    <span>Festival Savings:</span>
                                    <span className="font-semibold">−₹{order.festivalSavings.toFixed(2)}</span>
                                  </div>
                                )}
                                {order.discount > 0 && (
                                  <div className="flex justify-between max-w-[240px] text-green-600">
                                    <span>Discount:</span>
                                    <span className="font-semibold">−₹{order.discount.toFixed(2)}</span>
                                  </div>
                                )}
                                <div className="flex justify-between max-w-[240px]">
                                  <span>Shipping:</span>
                                  <span className={order.shipping > 0 ? 'font-semibold text-gray-800' : 'text-green-600 font-semibold'}>
                                    {order.shipping > 0 ? `₹${order.shipping.toFixed(2)}` : 'Free Shipping'}
                                  </span>
                                </div>
                                <div className="flex justify-between max-w-[240px] pt-1.5 border-t border-gray-200 font-bold text-[13px] text-gray-800">
                                  <span>Paid via {order.paymentMethod || 'Razorpay'}:</span>
                                  <span className="text-[#5b3d8e]">₹{(order.total ?? 0).toFixed(2)}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
