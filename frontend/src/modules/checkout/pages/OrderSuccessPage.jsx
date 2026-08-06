import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle, ShoppingBag, Package, Calendar, User, CreditCard, ReceiptText } from 'lucide-react';
import { useNavigationStore } from '../../shared/store/navigationStore';
import { accountAPI } from '../../../services/api';
import CheckoutProgress from '../components/CheckoutProgress';
import ViewPhotoButton from '../../shared/components/ViewPhotoButton';

export default function OrderSuccessPage() {
  const location = useLocation();
  const order = location.state?.order;

  // ── Clear cart on order success
  useEffect(() => {
    if (order) {
      // Clear each cart item after successful order
      const { cartItems: storeCart } = useNavigationStore.getState();
      storeCart.forEach((item) => {
        useNavigationStore.getState().removeItem(item.id);
      });
    }
  }, []); // run once on mount

  // If navigated directly without order data, redirect to home
  if (!order) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6 py-20 px-4 text-center">
        <CheckCircle className="w-16 h-16 text-gray-300" />
        <h2 className="text-xl font-bold text-gray-800">No order found</h2>
        <p className="text-sm text-gray-500">Please complete checkout to view your order confirmation.</p>
        <Link
          to="/"
          className="px-6 py-2.5 bg-[#5b3d8e] text-white text-sm font-bold rounded-[3px] hover:bg-[#4a3075] transition-colors uppercase tracking-wide"
        >
          Go to Homepage
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] bg-white pb-20">
      {/* ── Page Header ──────────────────────────────────────── */}
      <div className="w-full bg-[#5b3d8e] text-white py-12 text-center select-none">
        <h1 className="text-5xl font-semibold font-display">Order Received</h1>
        <p className="text-md mt-1.5 opacity-80 font-sans">
          <Link to="/" className="hover:underline">Home</Link>
          {' / '}
          <span>Order Received</span>
        </p>
      </div>

      {/* ── Checkout Progress (step 2 = complete) ──────────── */}
      <CheckoutProgress activeStep={2} />

      {/* ── Success Content ───────────────────────────────── */}
      <div className="max-w-3xl mx-auto px-4 pt-12">

        {/* Thank You Banner */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-50 border-2 border-green-200 mb-6">
            <CheckCircle className="w-10 h-10 text-green-500" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Thank You! 🎉</h2>
          <p className="text-sm text-gray-500">
            Your order has been received. We'll send you a confirmation email shortly.
          </p>
        </div>

        {/* Order Details Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-0 border border-gray-200 rounded-[6px] overflow-hidden mb-8">
          {[
            { icon: ReceiptText, label: 'Order', value: `#${order.orderNumber}` },
            { icon: Calendar,    label: 'Date',  value: order.date },
            { icon: CreditCard,  label: 'Payment', value: order.paymentMethod },
            { icon: Package,     label: 'Total', value: `₹${order.total.toFixed(2)}` },
          ].map(({ icon: Icon, label, value }, idx) => (
            <div
              key={label}
              className={`flex flex-col items-center justify-center py-5 px-3 text-center bg-gray-50/50 ${
                idx < 3 ? 'border-r border-gray-200' : ''
              }`}
            >
              <Icon className="w-4 h-4 text-[#5b3d8e] mb-2" />
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest block mb-1">
                {label}
              </span>
              <span className="text-xs font-bold text-gray-800 break-words text-center leading-snug">
                {value}
              </span>
            </div>
          ))}
        </div>

        {/* Order Items */}
        <div className="border border-gray-200 rounded-[6px] overflow-hidden mb-8">
          <div className="bg-gray-50 border-b border-gray-200 px-5 py-4">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Order Details</h3>
          </div>

          <div className="divide-y divide-gray-100">
            {order.items.map((item, idx) => (
              <div key={`${item.productId || item.id}-${idx}`} className="flex items-center gap-4 px-5 py-4">
                <div className="w-14 h-14 rounded-[4px] border border-gray-100 overflow-hidden bg-gray-50 shrink-0">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 line-clamp-2 leading-tight">{item.name}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] text-gray-400 font-medium">
                    {item.size && <span>Size: {item.size}</span>}
                    {item.color && <span>Color: {item.color}</span>}
                    {item.customName && <span>Printed name: {item.customName}</span>}
                    <span>Qty: {item.quantity}</span>
                    <ViewPhotoButton photoKey={item.customPhotoKey} getViewUrl={accountAPI.getPhotoViewUrl} />
                  </div>
                </div>
                <span className="text-sm font-bold text-gray-800 whitespace-nowrap">
                  ₹{((item.salePrice ?? item.price) * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          {/* Order total footer */}
          <div className="bg-gray-50 border-t border-gray-200 px-5 py-4 space-y-2">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span className="font-semibold">₹{order.subtotal.toFixed(2)}</span>
            </div>
            {order.festivalSavings > 0 && (
              <div className="flex justify-between text-sm text-green-700">
                <span>Festival Savings</span>
                <span className="font-semibold">−₹{order.festivalSavings.toFixed(2)}</span>
              </div>
            )}
            {order.discount > 0 && (
              <div className="flex justify-between text-sm text-green-700">
                <span>Discount</span>
                <span className="font-semibold">−₹{order.discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm text-gray-600">
              <span>Shipping</span>
              <span className={order.shipping > 0 ? 'font-semibold text-gray-800' : 'font-semibold text-green-600'}>
                {order.shipping > 0 ? `₹${order.shipping.toFixed(2)}` : 'Free'}
              </span>
            </div>
            <div className="border-t border-gray-200 pt-3 flex justify-between items-baseline">
              <span className="text-base font-bold text-gray-900">Total</span>
              <span className="text-xl font-bold text-[#5b3d8e]">₹{order.total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Billing & Shipping info */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${order.orderNotes ? 'mb-6' : 'mb-10'}`}>
          <div className="border border-gray-200 rounded-[6px] px-5 py-4 bg-gray-50/30">
            <div className="flex items-start gap-3">
              <CreditCard className="w-4 h-4 text-[#5b3d8e] mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-1">Billing Address</p>
                <p className="text-xs font-bold text-gray-700 mb-0.5">{order.billingAddress?.fullName || order.customerName}</p>
                {order.customerEmail && <p className="text-xs text-gray-500">{order.customerEmail}</p>}
                {(order.billingAddress?.phone || order.customerPhone) && (
                  <p className="text-xs text-gray-500 mt-0.5">{order.billingAddress?.phone || order.customerPhone}</p>
                )}
                {order.billingAddress && (
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                    {order.billingAddress.address}{order.billingAddress.landmark ? `, ${order.billingAddress.landmark}` : ''}, {order.billingAddress.city}, {order.billingAddress.state} - {order.billingAddress.pincode}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="border border-gray-200 rounded-[6px] px-5 py-4 bg-gray-50/30">
            <div className="flex items-start gap-3">
              <User className="w-4 h-4 text-[#5b3d8e] mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-1">Shipping Address</p>
                <p className="text-xs font-bold text-gray-700 mb-0.5">{order.shippingAddress?.fullName || order.customerName}</p>
                {(order.shippingAddress?.phone || order.customerPhone) && (
                  <p className="text-xs text-gray-500 mt-0.5">{order.shippingAddress?.phone || order.customerPhone}</p>
                )}
                {order.shippingAddress && (
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                    {order.shippingAddress.address}{order.shippingAddress.landmark ? `, ${order.shippingAddress.landmark}` : ''}, {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {order.orderNotes && (
          <div className="border border-gray-200 rounded-[6px] px-5 py-4 bg-gray-50/30 mb-10">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-1">Order Notes</p>
            <p className="text-xs text-gray-600 leading-relaxed">{order.orderNotes}</p>
          </div>
        )}

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/categories"
            className="flex items-center justify-center gap-2 px-8 py-3 border border-[#5b3d8e] text-[#5b3d8e] hover:bg-[#5b3d8e] hover:text-white text-sm font-bold rounded-[3px] uppercase tracking-wider transition-all duration-200"
          >
            <ShoppingBag className="w-4 h-4" />
            Continue Shopping
          </Link>
          <Link
            to="/my-account/orders"
            className="flex items-center justify-center gap-2 px-8 py-3 bg-[#5b3d8e] hover:bg-[#4a3075] text-white text-sm font-bold rounded-[3px] uppercase tracking-wider transition-all duration-200 shadow-md shadow-purple-600/15"
          >
            <Package className="w-4 h-4" />
            My Orders
          </Link>
        </div>

      </div>
    </div>
  );
}
