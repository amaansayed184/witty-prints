import React, { useState } from 'react';
import { guardOnline } from '../../shared/store/connectivityStore';
import { Link, useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Tag } from 'lucide-react';
import { useNavigationStore } from '../../shared/store/navigationStore';
import EmptyState from '../../account/components/EmptyState';

export default function CartPage() {
  const { cartItems, updateQty, removeItem, isLoggedIn, setLoginDrawerOpen } = useNavigationStore();
  const navigate = useNavigate();

  // Subtotal calculations
  const subtotal = cartItems.reduce((sum, item) => sum + ((item.salePrice ?? item.price) * item.quantity), 0);

  // Festival Savings Logic — every branch below assigns both before use
  let festivalSavings;
  let nextTierMessage;

  if (subtotal >= 2396) {
    festivalSavings = 300;
    nextTierMessage = '🎉 Maximum savings of ₹300 unlocked!';
  } else if (subtotal >= 1797) {
    festivalSavings = 200;
    const diff = 2396 - subtotal;
    nextTierMessage = `Add ₹${diff.toFixed(2)} more to get ₹300 OFF!`;
  } else if (subtotal >= 1198) {
    festivalSavings = 100;
    const diff = 1797 - subtotal;
    nextTierMessage = `Add ₹${diff.toFixed(2)} more to get ₹200 OFF!`;
  } else {
    festivalSavings = 0;
    const diff = 1198 - subtotal;
    nextTierMessage = `Add ₹${diff.toFixed(2)} more to get ₹100 OFF!`;
  }

  const handleCheckout = () => {
    if (!guardOnline('Please connect to the internet to continue to checkout.')) return;
    if (isLoggedIn) {
      navigate('/checkout');
    } else {
      setLoginDrawerOpen(true);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="min-h-[60vh] bg-white flex flex-col">
        {/* Reuse banner but force "Cart" titles */}
        <div className="w-full bg-[#5b3d8e] text-white py-12 text-center select-none">
          <h1 className="text-5xl font-bold font-display">Cart</h1>
          <p className="text-md mt-1.5 opacity-80 font-sans">Home / Cart</p>
        </div>
        <div className="flex-1 py-16">
          <EmptyState
            message="Your cart is currently empty."
            buttonLabel="Continue Shopping"
            buttonTo="/categories"
            centered={true}
          />
        </div>
      </div>
    );
  }

  const finalTotal = Math.max(0, subtotal - festivalSavings);

  return (
    <div className="min-h-[70vh] bg-white pb-16">
      {/* ── Page Header ────────────────────────────────────────── */}
      <div className="w-full bg-[#5b3d8e] text-white py-12 text-center select-none mb-10">
        <h1 className="text-5xl font-semibold font-display">Cart</h1>
        <p className="text-md mt-1.5 opacity-80 font-sans">Home / Cart</p>
      </div>

      <div className="w-full max-w-7xl mx-auto px-4">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* ────────────────────────────────────────────────────
              LEFT COLUMN: Product Table / Cards
          ──────────────────────────────────────────────────── */}
          <div className="w-full lg:flex-1">
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto border border-gray-200 rounded-[6px] mb-6">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    <th className="py-3 px-4 w-10"></th>
                    <th className="py-3 px-4 w-20"></th>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4 w-28">Price</th>
                    <th className="py-3 px-4 w-36">Quantity</th>
                    <th className="py-3 px-4 w-28 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {cartItems.map((item) => { const price = item.salePrice ?? item.price; return (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      {/* Remove button */}
                      <td className="py-4 px-4">
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                          aria-label="Remove item"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </td>

                      {/* Image */}
                      <td className="py-4 px-4">
                        <div className="w-16 h-16 rounded-[4px] border border-gray-100 overflow-hidden bg-gray-50 flex items-center justify-center">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </td>

                      {/* Name & Options */}
                      <td className="py-4 px-4">
                        <Link
                          to={`/products/${item.productId}`}
                          className="font-medium text-sm text-gray-800 hover:text-[#5b3d8e] transition-colors line-clamp-2 leading-tight"
                        >
                          {item.name}
                        </Link>
                        <div className="flex gap-2.5 mt-1 text-[11px] text-gray-400 font-medium">
                          {item.size && <span>Size: {item.size}</span>}
                          {item.color && <span>Color: {item.color}</span>}
                        </div>
                      </td>

                      {/* Price */}
                      <td className="py-4 px-4 text-sm text-gray-700 font-semibold">
                        ₹{price.toFixed(2)}
                      </td>

                      {/* Quantity Selector */}
                      <td className="py-4 px-4">
                        <div className="flex items-center border border-gray-300 rounded-[3px] w-24 h-9 overflow-hidden">
                          <button
                            onClick={() => updateQty(item.id, item.quantity - 1)}
                            className="w-8 h-full hover:bg-gray-50 flex items-center justify-center text-gray-600 active:bg-gray-100 transition-all"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="flex-1 text-center text-xs font-semibold text-gray-800 select-none">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQty(item.id, item.quantity + 1)}
                            className="w-8 h-full hover:bg-gray-50 flex items-center justify-center text-gray-600 active:bg-gray-100 transition-all"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>

                      {/* Subtotal */}
                      <td className="py-4 px-4 text-right text-sm font-bold text-gray-800">
                        ₹{(price * item.quantity).toFixed(2)}
                      </td>
                    </tr>
                  ); })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Card View */}
            <div className="flex flex-col gap-4 md:hidden mb-6">
              {cartItems.map((item) => { const price = item.salePrice ?? item.price; return (
                <div
                  key={item.id}
                  className="border border-gray-200 rounded-[8px] p-4 bg-white relative flex gap-4 shadow-xs"
                >
                  {/* Remove Button */}
                  <button
                    onClick={() => removeItem(item.id)}
                    className="absolute top-3 right-3 text-gray-400 hover:text-red-500"
                    aria-label="Remove item"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  {/* Image */}
                  <div className="w-20 h-20 rounded-[6px] border border-gray-100 overflow-hidden bg-gray-50 flex items-center justify-center shrink-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0 pr-6 flex flex-col justify-between">
                    <div>
                      <Link
                        to={`/products/${item.productId}`}
                        className="font-semibold text-sm text-gray-800 hover:text-[#5b3d8e] line-clamp-2 leading-tight"
                      >
                        {item.name}
                      </Link>
                      <div className="flex gap-2.5 mt-1 text-[11px] text-gray-400 font-medium">
                        {item.size && <span>Size: {item.size}</span>}
                        {item.color && <span>Color: {item.color}</span>}
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      {/* Qty */}
                      <div className="flex items-center border border-gray-300 rounded-[3px] w-24 h-8 overflow-hidden">
                        <button
                          onClick={() => updateQty(item.id, item.quantity - 1)}
                          className="w-8 h-full hover:bg-gray-50 flex items-center justify-center text-gray-600"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <span className="flex-1 text-center text-xs font-semibold text-gray-800">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQty(item.id, item.quantity + 1)}
                          className="w-8 h-full hover:bg-gray-50 flex items-center justify-center text-gray-600"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>

                      {/* Pricing */}
                      <div className="text-right">
                        <span className="block text-xs text-gray-400">
                          ₹{price.toFixed(2)} each
                        </span>
                        <span className="text-sm font-bold text-gray-800">
                          ₹{(price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ); })}
            </div>
          </div>

          {/* ────────────────────────────────────────────────────
              RIGHT COLUMN: Cart Totals Sidebar
          ──────────────────────────────────────────────────── */}
          <div className="w-full lg:w-[360px] flex flex-col gap-5">
            {/* Festival Savings Card */}
            <div className="border border-yellow-200 bg-yellow-50/50 rounded-[6px] p-5">
              <h3 className="text-sm font-bold text-yellow-800 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-yellow-700" />
                <span>Festival Savings</span>
              </h3>
              
              <ul className="text-xs text-yellow-800 font-medium space-y-1.5 list-disc pl-4 mb-4">
                <li>Shop for ₹1198 &amp; Get ₹100 OFF</li>
                <li>Shop for ₹1797 &amp; Get ₹200 OFF</li>
                <li>Shop for ₹2396 &amp; Get ₹300 OFF</li>
              </ul>

              <div className="border-t border-yellow-200/60 pt-3">
                <p className="text-xs font-bold text-yellow-950">
                  {nextTierMessage}
                </p>
              </div>
            </div>

            {/* Cart Totals Box */}
            <div className="border border-gray-200 rounded-[6px] p-6 bg-gray-50/30">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b border-gray-200 pb-3 mb-4">
                Cart Totals
              </h3>

              <div className="flex flex-col gap-3.5 text-sm text-gray-700 pb-4 border-b border-gray-200">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-gray-900">₹{subtotal.toFixed(2)}</span>
                </div>
                {festivalSavings > 0 && (
                  <div className="flex justify-between text-green-700">
                    <span>Festival Offer</span>
                    <span>-₹{festivalSavings.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="text-xs text-gray-500 font-medium">Calculated at checkout</span>
                </div>
                <div className="flex justify-between">
                  <span>Coupon</span>
                  <span className="text-xs text-gray-500 font-medium">Apply at checkout</span>
                </div>
              </div>

              <div className="flex justify-between items-baseline py-4 mb-6">
                <span className="text-base font-bold text-gray-900">Total</span>
                <span className="text-xl font-bold text-[#5b3d8e]">₹{finalTotal.toFixed(2)}</span>
              </div>

              <button
                onClick={handleCheckout}
                className="w-full h-12 bg-[#5b3d8e] hover:bg-[#4a3075] text-white text-sm font-bold rounded-[3px] uppercase tracking-wider transition-colors duration-200 flex items-center justify-center gap-1.5 shadow-md shadow-purple-600/10"
              >
                <span>Proceed to Checkout</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
