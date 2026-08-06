import React from 'react';

/**
 * AddressSummary — compact one-line address, for Checkout's order
 * review and the Admin customer-360 quick view.
 */
export default function AddressSummary({ address, emptyLabel = 'Not set' }) {
  if (!address) return <p className="text-sm text-brand-400 italic">{emptyLabel}</p>;

  const parts = [
    address.fullName,
    address.address1,
    address.address2,
    address.city,
    address.state && address.postalCode ? `${address.state} ${address.postalCode}` : (address.state || address.postalCode),
    address.country,
  ].filter(Boolean);

  return <p className="text-sm text-brand-700 leading-snug">{parts.join(', ')}</p>;
}
