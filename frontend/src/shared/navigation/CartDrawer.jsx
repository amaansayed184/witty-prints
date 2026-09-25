import React, { useEffect, useRef } from 'react';
import { guardOnline } from '../../modules/shared/store/connectivityStore';
import { useNavigate, Link } from 'react-router-dom';
import { useNavigationStore } from '../../modules/shared/store/navigationStore';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react';
import gsap from 'gsap';

export default function CartDrawer() {
  const { isCartOpen, setCartOpen, cartItems, removeItem, updateQty, isLoggedIn, setLoginDrawerOpen } = useNavigationStore();
  const navigate = useNavigate();
  const drawerRef = useRef(null);
  const backdropRef = useRef(null);
  const contentRef = useRef(null);

  // GSAP animation triggers
  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = 'hidden';
      
      // Open GSAP sequences
      gsap.to(backdropRef.current, { opacity: 1, duration: 0.3, ease: 'power2.out' });
      gsap.to(drawerRef.current, { x: 0, duration: 0.4, ease: 'power3.out' });
      gsap.fromTo(contentRef.current?.children || [], 
        { y: 15, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.3, stagger: 0.05, ease: 'power2.out', delay: 0.1 }
      );
    } else {
      document.body.style.overflow = 'unset';

      // Close GSAP sequences
      if (backdropRef.current) gsap.to(backdropRef.current, { opacity: 0, duration: 0.3, ease: 'power2.in' });
      if (drawerRef.current) gsap.to(drawerRef.current, { x: '100%', duration: 0.4, ease: 'power3.in' });
    }
  }, [isCartOpen]);

  // Calculate prices
  const subtotal = cartItems.reduce((acc, item) => acc + (item.salePrice || item.price) * item.quantity, 0);
  const shippingCost = subtotal >= 999 ? 0 : 99;
  const totalAmount = subtotal + shippingCost;

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Cart">
      
      {/* Backdrop */}
      <div 
        ref={backdropRef}
        onClick={() => setCartOpen(false)}
        className="fixed inset-0 bg-brand-950/40 backdrop-blur-xs opacity-0"
      ></div>

      {/* Drawer */}
      <div 
        ref={drawerRef}
        className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col translate-x-full z-10"
      >
        {/* Header */}
        <div className="p-4 border-b border-brand-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-brand-600" />
            <span className="font-display font-bold text-base text-brand-900">Your Cart</span>
            <span className="text-xs bg-brand-100 text-brand-800 font-bold px-2 py-0.5 rounded-full">
              {cartItems.length}
            </span>
          </div>
          <button 
            onClick={() => setCartOpen(false)}
            className="w-8 h-8 rounded-full bg-brand-50 hover:bg-brand-100 flex items-center justify-center text-brand-800 transition-colors active:scale-95"
            aria-label="Close cart"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Items Container */}
        {cartItems.length === 0 ? (
          /* Empty Cart State */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-brand-50 flex items-center justify-center mb-4">
              <ShoppingBag className="w-8 h-8 text-brand-400" />
            </div>
            <h4 className="font-display font-bold text-lg text-brand-900">Your cart is empty</h4>
            <p className="text-xs text-brand-500 max-w-xs mt-2">Add custom printed outfits to celebrate your festival occasions.</p>
            <button 
              onClick={() => setCartOpen(false)}
              className="mt-6 inline-flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white font-medium text-xs px-6 py-3 rounded-xl transition-all shadow-md shadow-brand-500/10 active:scale-95"
            >
              <span>Continue Shopping</span>
            </button>
          </div>
        ) : (
          /* Cart List */
          <div ref={contentRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {cartItems.map((item) => (
              <div key={item.id} className="flex gap-4 p-3 rounded-xl border border-brand-100 hover:shadow-md transition-shadow">
                
                {/* Image */}
                <div className="w-20 h-20 bg-brand-50 rounded-xl overflow-hidden border border-brand-50 flex-shrink-0">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
                
                {/* Meta details */}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <h5 className="text-xs font-semibold text-brand-950 line-clamp-1">{item.name}</h5>
                    <div className="flex gap-2 text-[10px] text-brand-500 font-medium mt-1">
                      <span>Size: {item.size}</span>
                      <span>•</span>
                      <span>Color: {item.color}</span>
                    </div>
                  </div>

                  {/* Quantity & Actions */}
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center border border-brand-200 rounded-lg overflow-hidden bg-white">
                      <button 
                        onClick={() => updateQty(item.id, item.quantity - 1)}
                        className="p-1 text-brand-600 hover:bg-brand-50 active:scale-90"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-semibold text-brand-850 select-none">{item.quantity}</span>
                      <button 
                        onClick={() => updateQty(item.id, item.quantity + 1)}
                        className="p-1 text-brand-600 hover:bg-brand-50 active:scale-90"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button 
                      onClick={() => removeItem(item.id)}
                      className="text-red-400 hover:text-red-600 p-1 transition-colors"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Price Display */}
                <div className="flex flex-col items-end justify-between">
                  <span className="text-xs font-bold text-brand-900">
                    ₹{(item.salePrice || item.price) * item.quantity}
                  </span>
                  <span className="text-[10px] text-brand-400">
                    {item.quantity} x ₹{item.salePrice || item.price}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer Summary / Checkout Buttons */}
        {cartItems.length > 0 && (
          <div className="border-t border-brand-100 p-4 bg-brand-50/30 space-y-4">
            
            {/* Calculations summary */}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-brand-500">
                <span>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-brand-500">
                <span>Shipping</span>
                <span>{shippingCost === 0 ? "FREE" : `₹${shippingCost}`}</span>
              </div>
              <div className="flex justify-between font-display font-bold text-sm text-brand-950 pt-1.5 border-t border-brand-100">
                <span>Total Amount</span>
                <span>₹{totalAmount}</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link 
                to="/cart"
                onClick={() => setCartOpen(false)}
                className="inline-flex items-center justify-center border border-brand-200 bg-white hover:bg-brand-50 text-brand-850 font-medium text-xs py-3 rounded-xl transition-all active:scale-95"
              >
                View Cart
              </Link>
              <button 
                onClick={(e) => {
                  e.preventDefault();
                  if (!guardOnline('Please connect to the internet to continue to checkout.')) return;
                  setCartOpen(false);
                  if (isLoggedIn) {
                    navigate('/checkout');
                  } else {
                    setLoginDrawerOpen(true);
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 bg-[#5b3d8e] hover:bg-[#4a3075] text-white font-medium text-xs py-3 rounded-xl transition-all shadow-md shadow-brand-500/10 active:scale-95 cursor-pointer"
              >
                <span>Checkout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button 
              onClick={() => setCartOpen(false)}
              className="w-full text-center text-[11px] font-semibold text-brand-500 hover:text-brand-600 transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
