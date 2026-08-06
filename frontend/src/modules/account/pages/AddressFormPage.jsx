import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { AddressForm } from '../../shared/components';
import { accountAPI } from '../../../services/api';

/**
 * AddressFormPage
 * Add/edit form for either a billing or shipping address, wired to the
 * real GET/POST/PUT /account/addresses API plus the live-link
 * preference endpoint. Route: /my-account/addresses/:type where :type
 * is 'billing' or 'shipping'. Built on the shared AddressForm — see
 * addressService.js on the backend for the live-link design (shipping
 * has no separate saved record while linked to billing).
 */
export default function AddressFormPage() {
  const { type } = useParams();
  const navigate = useNavigate();
  const isShipping = type === 'shipping';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [addressId, setAddressId] = useState(null);
  const [billing, setBilling] = useState(null);
  const [initialValue, setInitialValue] = useState({});
  const [sameAsBilling, setSameAsBilling] = useState(false);

  useEffect(() => {
    let cancelled = false;

    accountAPI.getAddresses()
      .then((res) => {
        if (cancelled) return;
        setBilling(res.billing || null);
        setSameAsBilling(!!res.useBillingAsShipping);
        const existing = type === 'billing' ? res.billing : res.shipping;
        if (existing) {
          setAddressId(existing.id);
          setInitialValue(existing);
        }
      })
      .catch(() => setError('Could not load your saved address. You can still fill in the form below.'))
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [type]);

  async function handleToggleSameAsBilling(checked) {
    const previous = sameAsBilling;
    setSameAsBilling(checked);
    try {
      await accountAPI.setUseBillingAsShipping(checked);
    } catch (err) {
      setError(err.message || 'Failed to update preference.');
      setSameAsBilling(previous);
    }
  }

  async function handleSave(value) {
    setError(null);

    if (isShipping && sameAsBilling) {
      // The preference call already took effect on toggle — nothing more to save.
      navigate('/my-account/addresses');
      return;
    }

    setSaving(true);
    try {
      const payload = { ...value, type };
      if (addressId) {
        await accountAPI.updateAddress(addressId, payload);
      } else {
        await accountAPI.addAddress(payload);
      }
      navigate('/my-account/addresses');
    } catch (err) {
      setError(err.message || 'Failed to save address.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-4 max-w-lg">
        <div className="h-10 bg-gray-100 rounded" />
        <div className="h-10 bg-gray-100 rounded" />
        <div className="h-10 bg-gray-100 rounded" />
      </div>
    );
  }

  return (
    <div className="max-w-lg">
      <h2 className="text-lg font-bold text-gray-900 mb-4">
        {isShipping ? 'Shipping address' : 'Billing address'}
      </h2>

      {error && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-[4px] mb-5 text-sm bg-red-50 border border-red-200 text-red-800">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      <AddressForm
        initialValue={initialValue}
        showSameAsBilling={isShipping}
        sameAsBilling={sameAsBilling}
        onToggleSameAsBilling={handleToggleSameAsBilling}
        billingPreview={billing}
        onSave={handleSave}
        onCancel={() => navigate('/my-account/addresses')}
        saving={saving}
      />
    </div>
  );
}
