import React, { useState, useEffect } from 'react';
import { guardOnline, isNetworkError, useConnectivityStore } from '../../shared/store/connectivityStore';
import { useNavigate } from 'react-router-dom';
import { useNavigationStore } from '../../shared/store/navigationStore';
import { checkoutAPI, accountAPI, couponsAPI } from '../../../services/api';
import { AddressFields } from '../../shared/components';
import CheckoutProgress from '../components/CheckoutProgress';
import BillingInput from '../components/BillingInput';
import OrderSummary from '../components/OrderSummary';
import FestivalSavingsCard from '../components/FestivalSavingsCard';
import PaymentMethod from '../components/PaymentMethod';
import EmptyState from '../../account/components/EmptyState';
import { RAZORPAY_MOCK_ENABLED } from '../../../config/features';

// ── Razorpay checkout.js loader ────────────────────────────────────────────────
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

// ── WooCommerce-style section heading ─────────────────────────────────────────
function WooHeading({ children }) {
  return (
    <h2 className="text-[17px] font-bold text-[#333] uppercase tracking-wider mb-5">
      {children}
    </h2>
  );
}

const EMPTY_ADDRESS = { country: 'India' };

function validateAddress(value) {
  const errs = {};
  const req = ['fullName', 'phone', 'address1', 'city', 'state', 'postalCode'];
  req.forEach((f) => {
    if (!value[f] || !String(value[f]).trim()) errs[f] = 'This field is required.';
  });
  if (value.email && !/\S+@\S+\.\S+/.test(value.email)) errs.email = 'Enter a valid email address.';
  if (value.postalCode && !/^\d{6}$/.test(value.postalCode)) errs.postalCode = 'Postal code must be 6 digits.';
  if (value.phone && !/^\d{10}$/.test(String(value.phone).replace(/\s/g, ''))) errs.phone = 'Phone number must be 10 digits.';
  return errs;
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { isLoggedIn, user, cartItems, setLoginDrawerOpen, addOrder, clearCart } = useNavigationStore();

  // ── Auth guard ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isLoggedIn) {
      setLoginDrawerOpen(true);
      navigate('/cart', { replace: true });
    }
  }, [isLoggedIn, navigate, setLoginDrawerOpen]);

  // Reached via a cached page or a saved link while offline: nothing on this
  // page can work without the network, so say so and go back to the cart.
  useEffect(() => {
    if (!navigator.onLine) {
      useConnectivityStore.getState().showNoInternet('Please connect to the internet to continue to checkout.');
      navigate('/cart', { replace: true });
    }
  }, [navigate]);

  // ── Address state — auto-filled from the saved profile when available ──────
  const [billing, setBilling] = useState(() => ({
    ...EMPTY_ADDRESS,
    fullName: user?.name || user?.username || '',
    email: user?.email || '',
  }));
  const [shipping, setShipping] = useState(EMPTY_ADDRESS);
  const [sameAsBilling, setSameAsBilling] = useState(true);
  const [saveToProfile, setSaveToProfile] = useState(false);
  const [addressesLoaded, setAddressesLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    accountAPI.getAddresses()
      .then((res) => {
        if (cancelled) return;
        if (res.billing) setBilling((b) => ({ ...b, ...res.billing }));
        if (res.shipping) setShipping((s) => ({ ...s, ...res.shipping }));
        setSameAsBilling(res.billing ? !!res.useBillingAsShipping : true);
      })
      .catch(() => {
        // No saved addresses (or API hiccup) — the form just starts blank.
      })
      .finally(() => { if (!cancelled) setAddressesLoaded(true); });
    return () => { cancelled = true; };
  }, []);

  const [billingErrors, setBillingErrors] = useState({});
  const [shippingErrors, setShippingErrors] = useState({});
  const [orderNotes, setOrderNotes] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState('');
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null); // { code, discount, freeShipping }
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Razorpay'); // 'Razorpay' | 'COD'

  // ── Cart calculations ──────────────────────────────────────────────────────
  // This is only ever a pre-submit estimate — the backend re-derives every
  // one of these numbers from the verified product catalog and re-checks
  // the coupon itself at checkout time, so what actually gets charged is
  // whatever handleCheckout computes, not this.
  const subtotal = cartItems.reduce((s, i) => s + (i.salePrice ?? i.price) * i.quantity, 0);
  let festivalSavings = 0;
  if      (subtotal >= 2396) festivalSavings = 300;
  else if (subtotal >= 1797) festivalSavings = 200;
  else if (subtotal >= 1198) festivalSavings = 100;
  const couponDiscount = appliedCoupon?.discount || 0;
  // Must match handleCheckout's shipping calc exactly (api.js): COD carries
  // a flat ₹50 handling fee, online payment is free at any order size.
  const shippingFee = paymentMethod === 'COD' ? 50 : 0;
  const total = Math.max(0, subtotal - festivalSavings - couponDiscount) + shippingFee;

  async function handleApplyCoupon() {
    if (!couponCode.trim()) return;
    setApplyingCoupon(true);
    setCouponError('');
    try {
      const result = await couponsAPI.validate(couponCode.trim(), subtotal);
      setAppliedCoupon({ code: result.code, discount: result.discount, freeShipping: result.freeShipping });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message || 'Invalid coupon code');
    } finally {
      setApplyingCoupon(false);
    }
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError('');
  }

  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState('');
  // Demo-mode "processing" state — see handlePlaceOrder's paymentDetails.mock
  // branch. Distinct from `placing` so the UI can show a clearly-labeled
  // simulated-payment message instead of the generic "Placing order..." one.
  const [mockProcessing, setMockProcessing] = useState(false);

  // ── Place Order ────────────────────────────────────────────────────────────
  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!guardOnline('Please connect to the internet to place your order.')) return;

    const billErrs = validateAddress(billing);
    const shipErrs = sameAsBilling ? {} : validateAddress(shipping);
    if (Object.keys(billErrs).length > 0 || Object.keys(shipErrs).length > 0) {
      setBillingErrors(billErrs);
      setShippingErrors(shipErrs);
      const firstField = Object.keys(billErrs)[0] || Object.keys(shipErrs)[0];
      document.getElementById(firstField)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setBillingErrors({});
    setShippingErrors({});

    if (!termsAccepted) {
      setTermsError('Please read and accept the terms and conditions to proceed with your purchase.');
      return;
    }
    setTermsError('');
    setPlaceError('');
    setPlacing(true);

    const effectiveShipping = sameAsBilling ? billing : shipping;
    const shippingAddress = {
      fullName: effectiveShipping.fullName,
      phone: effectiveShipping.phone,
      address: `${effectiveShipping.address1}${effectiveShipping.address2 ? ', ' + effectiveShipping.address2 : ''}`,
      landmark: effectiveShipping.landmark || '',
      city: effectiveShipping.city,
      state: effectiveShipping.state,
      pincode: effectiveShipping.postalCode,
      country: effectiveShipping.country,
    };
    const billingAddress = {
      fullName: billing.fullName,
      phone: billing.phone,
      email: billing.email,
      companyName: billing.companyName || '',
      address: `${billing.address1}${billing.address2 ? ', ' + billing.address2 : ''}`,
      landmark: billing.landmark || '',
      city: billing.city,
      state: billing.state,
      pincode: billing.postalCode,
      country: billing.country,
    };

    // Explicit opt-in only — checkout edits are order-scoped by default and
    // never silently overwrite the saved profile addresses.
    if (saveToProfile) {
      try {
        await accountAPI.setUseBillingAsShipping(sameAsBilling);
        const existing = await accountAPI.getAddresses();
        const billingPayload = { ...billing, type: 'billing' };
        if (existing.billing) {
          await accountAPI.updateAddress(existing.billing.id, billingPayload);
        } else {
          await accountAPI.addAddress(billingPayload);
        }
        if (!sameAsBilling) {
          const shippingPayload = { ...shipping, type: 'shipping' };
          if (existing.shipping) {
            await accountAPI.updateAddress(existing.shipping.id, shippingPayload);
          } else {
            await accountAPI.addAddress(shippingPayload);
          }
        }
      } catch (saveErr) {
        // Don't block checkout over a profile-save hiccup — just don't
        // silently claim it was saved.
        console.warn('Could not save address to profile:', saveErr.message);
      }
    }

    // Create the order server-side first. If this fails, stop here and show
    // a real error — no fake success, no local-only fallback order.
    let response;
    try {
      response = await checkoutAPI.createOrder({
        items: cartItems.map(i => ({
          productId: i.productId,
          name: i.name,
          color: i.color,
          size: i.size,
          quantity: i.quantity,
          salePrice: i.price,
          image: i.image || '',
          customName: i.customName || '',
          customPhotoKey: i.customPhotoKey || null,
        })),
        subtotal,
        total,
        couponCode: appliedCoupon?.code || null,
        shippingAddress,
        billingAddress,
        customerName: billing.fullName,
        customerEmail: billing.email,
        customerPhone: billing.phone,
        orderNotes,
        paymentMethod,
      });
    } catch (apiErr) {
      setPlacing(false);
      if (isNetworkError(apiErr)) {
        useConnectivityStore.getState().showNoInternet("We couldn't reach the server. Please check your internet connection and try again. Your cart is saved.");
        return;
      }
      setPlaceError(apiErr.message || 'Could not start checkout. Please try again.');
      return;
    }

    const { order: backendOrder, paymentDetails } = response;

    // COD: the order is already placed server-side with nothing to pay
    // online right now — no Razorpay popup, no signature to verify. Same
    // final steps finalizePayment takes on success, minus the payment
    // confirmation call that doesn't apply here.
    if (paymentDetails.codOrder) {
      const order = {
        ...backendOrder,
        orderId: backendOrder.orderId,
        date: backendOrder.createdAt
          ? new Date(backendOrder.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })
          : new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }),
      };
      addOrder(order);
      clearCart();
      navigate('/order-success', { state: { order } });
      return;
    }

    // Shared by both the real Razorpay success handler and the demo-mode
    // path below — confirms payment server-side, then builds the same
    // order shape every other order view (account history, admin detail,
    // track-order, invoice) already expects.
    const finalizePayment = async (paymentId, razorpayOrderId, razorpaySignature) => {
      try {
        await checkoutAPI.verifyPayment({
          orderId: backendOrder.orderId,
          paymentId,
          razorpayOrderId,
          razorpaySignature,
        });
      } catch (verifyErr) {
        console.error('Payment verification failed:', verifyErr.message);
        setPlacing(false);
        setPlaceError(
          `Payment was received but could not be confirmed automatically. Please contact support with your order number: ${backendOrder.orderNumber}`
        );
        return;
      }

      const order = {
        ...backendOrder,
        orderId: backendOrder.orderId,
        date: backendOrder.createdAt
          ? new Date(backendOrder.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })
          : new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }),
      };

      addOrder(order);
      clearCart();
      navigate('/order-success', { state: { order } });
    };

    // Demo mode — no real Razorpay credentials on this account yet (see
    // PROJECT_STATUS.md §3 Problem 3). The backend flags this via
    // paymentDetails.mock instead of ever opening the real widget with a
    // fake key, which would just fail Razorpay's own client-side checks.
    // Simulates a brief "processing" delay so the flow reads naturally,
    // then confirms the same way a real payment would.
    if (paymentDetails.mock) {
      setMockProcessing(true);
      setTimeout(() => {
        setMockProcessing(false);
        finalizePayment(
          `mock_payment_${Date.now()}`,
          paymentDetails.razorpayOrderId,
          'mock_signature'
        );
      }, 1200);
      return;
    }

    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded || !window.Razorpay) {
      setPlacing(false);
      setPlaceError('Unable to load the payment gateway. Please check your connection and try again.');
      return;
    }

    const rzp = new window.Razorpay({
      key: paymentDetails.keyId,
      amount: paymentDetails.amount,
      currency: paymentDetails.currency,
      order_id: paymentDetails.razorpayOrderId,
      name: 'Witty Prints',
      description: `Order ${backendOrder.orderNumber}`,
      prefill: {
        name: billing.fullName,
        email: billing.email,
        contact: billing.phone,
      },
      theme: { color: '#5b3d91' },
      handler: async function (rzpResponse) {
        // Payment succeeded per Razorpay — now confirm it server-side
        // before treating the order as placed.
        await finalizePayment(
          rzpResponse.razorpay_payment_id,
          rzpResponse.razorpay_order_id,
          rzpResponse.razorpay_signature
        );
      },
      modal: {
        ondismiss: function () {
          setPlacing(false);
          setPlaceError('Payment was cancelled. Your cart has been kept — you can try again whenever you\'re ready.');
        },
      },
    });

    rzp.on('payment.failed', function () {
      setPlacing(false);
      setPlaceError('Payment failed. Please try again or use a different payment method.');
    });

    rzp.open();
  };

  // ── Empty cart ─────────────────────────────────────────────────────────────
  if (cartItems.length === 0) {
    return (
      <div className="min-h-[60vh] bg-white flex flex-col">
        <CheckoutProgress activeStep={1} />
        <div className="flex-1 py-16">
          <EmptyState
            message="Your cart is empty. Add products before checking out."
            buttonLabel="Continue Shopping"
            buttonTo="/categories"
            centered={true}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] bg-white pb-20">
      {/* ── Full-width purple progress bar ── */}
      <CheckoutProgress activeStep={1} />

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-8">
        {/* ── Coupon Box ── */}
        <div className="   py-3.5 text-[16px] font-bold text-[#333333] mb-8">
          {appliedCoupon ? (
            <div className="flex items-center gap-3 flex-wrap font-normal text-[14px]">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 text-green-700 rounded">
                Coupon <strong>{appliedCoupon.code}</strong> applied — saved ₹{appliedCoupon.discount.toFixed(2)}
                {appliedCoupon.freeShipping ? ' + free shipping' : ''}
              </span>
              <button
                type="button"
                onClick={handleRemoveCoupon}
                className="text-[#9b30b6] font-semibold hover:underline"
              >
                Remove
              </button>
            </div>
          ) : (
            <>
              Have a coupon?{' '}
              <button
                type="button"
                onClick={() => setCouponOpen((v) => !v)}
                className="text-[#9b30b6] font-semibold hover:underline"
              >
                Click here to enter your code
              </button>

              {couponOpen && (
                <div className="mt-3.5 max-w-sm">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Coupon code"
                      value={couponCode}
                      onChange={(e) => { setCouponCode(e.target.value); setCouponError(''); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleApplyCoupon(); } }}
                      className="flex-1 h-10 px-3 text-[14px] border border-[#ddd] outline-none bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      disabled={applyingCoupon || !couponCode.trim()}
                      className="px-5 h-10 bg-[#5b3d8e] hover:bg-[#4a3075] text-white text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {applyingCoupon ? 'Checking...' : 'Apply Coupon'}
                    </button>
                  </div>
                  {couponError && (
                    <p className="text-[13px] text-red-600 mt-1.5 font-normal">{couponError}</p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Main Form Columns ── */}
        <form onSubmit={handlePlaceOrder} noValidate>
          <div className="flex flex-col lg:flex-row gap-10 xl:gap-12 items-start">

            {/* ── LEFT COLUMN: Billing + Shipping (45%) ── */}
            <div className="w-full lg:w-[45%] space-y-8">

              <div>
                <WooHeading>Billing Address</WooHeading>
                <AddressFields value={billing} onChange={setBilling} errors={billingErrors} />
              </div>

              <div>
                <WooHeading>Shipping Address</WooHeading>
                <label className="flex items-center gap-2 mb-4 text-sm text-[#333]">
                  <input
                    type="checkbox"
                    checked={sameAsBilling}
                    onChange={(e) => setSameAsBilling(e.target.checked)}
                    className="rounded border-gray-300 text-[#5b3d8e] focus:ring-[#5b3d8e]"
                  />
                  Ship to the same address
                </label>
                {!sameAsBilling && (
                  <AddressFields value={shipping} onChange={setShipping} errors={shippingErrors} />
                )}
              </div>

              {addressesLoaded && (
                <label className="flex items-center gap-2 text-sm text-[#333]">
                  <input
                    type="checkbox"
                    checked={saveToProfile}
                    onChange={(e) => setSaveToProfile(e.target.checked)}
                    className="rounded border-gray-300 text-[#5b3d8e] focus:ring-[#5b3d8e]"
                  />
                  Save this address to my profile for next time
                </label>
              )}

              {/* Additional Information */}
              <div>
                <WooHeading>Additional Information</WooHeading>
                <BillingInput
                  id="orderNotes"
                  label={<>Order notes <span className="text-[#999] text-[13px] font-normal">(optional)</span></>}
                  as="textarea"
                  rows={5}
                  placeholder="Notes about your order, e.g. special notes for delivery."
                  value={orderNotes} onChange={(e) => setOrderNotes(e.target.value)}
                />
              </div>

            </div>

            {/* ── RIGHT COLUMN: Receipt-style order column (38%) ── */}
            <div className="w-full lg:w-[53%] shrink-0 lg:sticky lg:top-24">

              {/* Receipt Wrapper (serrated edges, border, shadow) */}
              <div className="relative bg-white border-l border-r border-[#e5e5e5] pt-5 pb-6 px-5 sm:px-6">

                {/* Serrated Top SVG */}
                <div className="absolute top-0 left-0 right-0 h-[6px] overflow-hidden leading-none translate-y-[-100%] select-none pointer-events-none">
                  <svg className="w-full h-[6px] text-gray-200 fill-current" viewBox="0 0 100 10" preserveAspectRatio="none">
                    <polygon points="0,10 5,0 10,10 15,0 20,10 25,0 30,10 35,0 40,10 45,0 50,10 55,0 60,10 65,0 70,10 75,0 80,10 85,0 90,10 95,0 100,10" />
                  </svg>
                </div>

                <div className="space-y-6">
                  {/* Your Order details table */}
                  <OrderSummary
                    cartItems={cartItems}
                    subtotal={subtotal}
                    festivalSavings={festivalSavings}
                    couponCode={appliedCoupon?.code}
                    couponDiscount={couponDiscount}
                    shippingFee={shippingFee}
                    total={total}
                  />

                  {/* Festival savings info */}
                  <FestivalSavingsCard subtotal={subtotal} />

                  {/* Payment method: Razorpay (online) or Cash on Delivery */}
                  <PaymentMethod value={paymentMethod} onChange={setPaymentMethod} />

                  {/* Demo payment mode notice — see PROJECT_STATUS.md §3
                      Problem 3. Only shown while this account has no real
                      Razorpay credentials; remove once real keys land and
                      RAZORPAY_MOCK_ENABLED is turned off. */}
                  {RAZORPAY_MOCK_ENABLED && (
                    <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2">
                      <strong>Demo payment mode</strong> — no real Razorpay account is connected yet. Placing an order here simulates a successful payment; no charge is made.
                    </p>
                  )}

                  {/* Privacy note */}
                  <p className="text-[16px] text-[#777] leading-relaxed">
                    Your personal data will be used to process your order, support your experience throughout this website, and for other purposes described in our{' '}
                    <span className="font-bold text-[#333] underline underline-offset-2 cursor-help" title="Privacy policy details will be finalized during backend deployment">
                      privacy policy
                    </span>.
                  </p>

                  {/* Terms checkbox */}
                  <div>
                    <label htmlFor="terms" className="flex items-start gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        id="terms"
                        checked={termsAccepted}
                        onChange={(e) => {
                          setTermsAccepted(e.target.checked);
                          if (e.target.checked) setTermsError('');
                        }}
                        className="mt-1.5 w-[14px] h-[14px] shrink-0 accent-[#5b3d8e] cursor-pointer"
                      />
                      <span className="text-[17px] text-[#333] leading-relaxed">
                        I have read and agree to the website{' '}
                        <span className="font-bold">terms and conditions</span>
                        <span className="text-[#cc0000]"> *</span>
                      </span>
                    </label>
                    {termsError && (
                      <p className="text-[12px] text-red-500 mt-1 ml-[24px] font-medium">
                        {termsError}
                      </p>
                    )}
                  </div>

                  {/* Place Order submit */}
                  {placeError && (
                    <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2 mb-2">{placeError}</p>
                  )}
                  <button
                    type="submit"
                    disabled={placing}
                    className="w-full h-13 bg-[#5b3d91] hover:bg-[#4a3075] active:bg-[#3c2768] text-white text-[17px] font-semibold uppercase tracking-wider transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {mockProcessing ? 'Simulating demo payment...' : placing ? 'Placing order...' : 'Place order'}
                  </button>
                </div>

                {/* Serrated Bottom SVG */}
                <div className="absolute bottom-0 left-0 right-0 h-[6px] overflow-hidden leading-none translate-y-[100%] select-none pointer-events-none">
                  <svg className="w-full h-[6px] text-gray-200 fill-current rotate-180" viewBox="0 0 100 10" preserveAspectRatio="none">
                    <polygon points="0,10 5,0 10,10 15,0 20,10 25,0 30,10 35,0 40,10 45,0 50,10 55,0 60,10 65,0 70,10 75,0 80,10 85,0 90,10 95,0 100,10" />
                  </svg>
                </div>

              </div>

            </div>

          </div>
        </form>
      </div>
    </div>
  );
}
