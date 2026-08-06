import React, { useState, useEffect } from 'react';
import AddressFields from './AddressFields';
import Button from './Button';

const REQUIRED_FIELDS = ['fullName', 'phone', 'address1', 'city', 'state', 'country', 'postalCode'];

function validate(value) {
  const errors = {};
  REQUIRED_FIELDS.forEach((f) => {
    if (!value[f] || !String(value[f]).trim()) errors[f] = 'This field is required.';
  });
  if (value.postalCode && !/^\d{6}$/.test(value.postalCode)) {
    errors.postalCode = 'Postal code must be 6 digits.';
  }
  if (value.email && !/\S+@\S+\.\S+/.test(value.email)) {
    errors.email = 'Enter a valid email address.';
  }
  return errors;
}

/**
 * AddressForm — AddressFields plus save/cancel actions and, for the
 * shipping variant, the "same as billing" toggle. While that toggle is
 * on, the field set is hidden entirely (there's no separate record to
 * edit — see addressService.js's live-link design on the backend).
 */
export default function AddressForm({
  initialValue = {},
  showSameAsBilling = false,
  sameAsBilling = false,
  onToggleSameAsBilling,
  billingPreview = null,
  onSave,
  onCancel,
  saving = false,
  saveLabel = 'Save address',
}) {
  const [value, setValue] = useState({ country: 'India', ...initialValue });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setValue({ country: 'India', ...initialValue });
  }, [initialValue]);

  function handleSubmit(e) {
    e.preventDefault();
    if (showSameAsBilling && sameAsBilling) {
      onSave(null); // billing-linked — nothing new to save, just the preference
      return;
    }
    const errs = validate(value);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    onSave(value);
  }

  const linked = showSameAsBilling && sameAsBilling;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {showSameAsBilling && (
        <label className="flex items-center gap-2 text-sm text-brand-800">
          <input
            type="checkbox"
            checked={sameAsBilling}
            onChange={(e) => onToggleSameAsBilling(e.target.checked)}
            className="rounded border-brand-300 text-brand-600 focus:ring-brand-500"
          />
          Use billing address as shipping address
        </label>
      )}

      {linked ? (
        billingPreview && (
          <div className="text-sm text-brand-700 leading-relaxed bg-brand-50/40 rounded-xl p-3">
            <div className="font-medium text-brand-900">{billingPreview.fullName}</div>
            <div>{billingPreview.address1}</div>
            {billingPreview.address2 && <div>{billingPreview.address2}</div>}
            <div>{billingPreview.city}, {billingPreview.state} {billingPreview.postalCode}</div>
            <div>{billingPreview.country}</div>
          </div>
        )
      ) : (
        <AddressFields value={value} onChange={setValue} errors={errors} />
      )}

      <div className="flex gap-3 pt-2">
        <Button type="submit" loading={saving}>{saveLabel}</Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        )}
      </div>
    </form>
  );
}
