import React from 'react';
import Input from './Input';
import StateSelect from './StateSelect';

/**
 * AddressFields — the raw controlled field set shared by Profile and
 * Checkout. No fetching, no saving, no "same as billing" logic — just
 * the fields, over a plain {value, onChange, errors} contract.
 */
export default function AddressFields({ value, onChange, errors = {} }) {
  const set = (field) => (e) => onChange({ ...value, [field]: e.target.value });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Full name" required value={value.fullName || ''} onChange={set('fullName')} error={errors.fullName} />
        <Input label="Phone number" type="tel" required value={value.phone || ''} onChange={set('phone')} error={errors.phone} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Email" type="email" value={value.email || ''} onChange={set('email')} error={errors.email} />
        <Input label="Company name (optional)" value={value.companyName || ''} onChange={set('companyName')} />
      </div>

      <Input label="Address line 1" required value={value.address1 || ''} onChange={set('address1')} error={errors.address1} />
      <Input label="Address line 2" value={value.address2 || ''} onChange={set('address2')} />
      <Input label="Landmark" value={value.landmark || ''} onChange={set('landmark')} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="City" required value={value.city || ''} onChange={set('city')} error={errors.city} />
        <StateSelect required value={value.state || ''} onChange={set('state')} error={errors.state} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Country" required value={value.country || 'India'} disabled />
        <Input label="Postal code" required value={value.postalCode || ''} onChange={set('postalCode')} error={errors.postalCode} />
      </div>
    </div>
  );
}
