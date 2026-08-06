import React, { useState, useEffect } from 'react';
import { AddressCard } from '../../shared/components';
import { accountAPI } from '../../../services/api';

/**
 * AddressesPage
 * Shows Billing and Shipping addresses in two columns, loaded from the
 * real API. When "use billing as shipping" is on, the shipping card
 * mirrors billing directly (there's no separate saved record for it).
 */
export default function AddressesPage() {
  const [loading, setLoading] = useState(true);
  const [billing, setBilling] = useState(null);
  const [shipping, setShipping] = useState(null);
  const [useBillingAsShipping, setUseBillingAsShipping] = useState(false);

  useEffect(() => {
    let cancelled = false;

    accountAPI.getAddresses()
      .then((res) => {
        if (cancelled) return;
        setBilling(res.billing || null);
        setShipping(res.shipping || null);
        setUseBillingAsShipping(!!res.useBillingAsShipping);
      })
      .catch(() => {
        // Leave everything as null — the cards below already handle that state.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  return (
    <div>
      <p className="text-sm text-gray-600 mb-6">
        The following addresses will be used on the checkout page by default.
      </p>

      {loading ? (
        <div className="animate-pulse flex gap-8">
          <div className="flex-1 h-32 bg-gray-100 rounded" />
          <div className="flex-1 h-32 bg-gray-100 rounded" />
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-8">
            <AddressCard
              title="Billing address"
              address={billing}
              editTo="/my-account/addresses/billing"
            />
            <AddressCard
              title="Shipping address"
              address={useBillingAsShipping ? billing : shipping}
              editTo="/my-account/addresses/shipping"
            />
          </div>
          {useBillingAsShipping && (
            <p className="text-xs text-brand-500 mt-3">
              Shipping is currently set to match your billing address — edit shipping to change this.
            </p>
          )}
        </>
      )}
    </div>
  );
}
