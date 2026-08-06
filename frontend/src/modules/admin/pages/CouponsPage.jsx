import { useState, useEffect } from 'react';
import { Plus, Tag, Search, Percent, IndianRupee, Truck, Pencil, Power } from 'lucide-react';
import { adminAPI } from '../../../services/api';

export default function CouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [togglingCode, setTogglingCode] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadCoupons();
  }, []);

  async function loadCoupons() {
    try {
      setLoading(true);
      const response = await adminAPI.listCoupons();
      setCoupons(response.coupons || []);
    } catch (error) {
      console.error('Failed to load coupons:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleActive(coupon) {
    const code = coupon.code || coupon.PK?.replace('COUPON#', '');
    const currentlyActive = coupon.isActive !== false;
    setTogglingCode(code);
    try {
      await adminAPI.updateCoupon(code, { isActive: !currentlyActive });
      setCoupons((prev) => prev.map((c) => {
        const cCode = c.code || c.PK?.replace('COUPON#', '');
        return cCode === code ? { ...c, isActive: !currentlyActive } : c;
      }));
    } catch (error) {
      alert(error.message || 'Failed to update coupon status');
    } finally {
      setTogglingCode(null);
    }
  }

  const filteredCoupons = coupons.filter((c) => {
    const code = (c.code || c.PK?.replace('COUPON#', '') || '').toLowerCase();
    const query = searchQuery.toLowerCase();
    return code.includes(query);
  });

  function getTypeIcon(type) {
    switch (type) {
      case 'percent': return <Percent className="w-4 h-4" />;
      case 'flat': return <IndianRupee className="w-4 h-4" />;
      case 'free_shipping': return <Truck className="w-4 h-4" />;
      default: return <Tag className="w-4 h-4" />;
    }
  }

  function getTypeLabel(type) {
    switch (type) {
      case 'percent': return 'Percentage';
      case 'flat': return 'Flat Amount';
      case 'free_shipping': return 'Free Shipping';
      default: return type;
    }
  }

  function getStatusBadge(coupon) {
    const isExpired = coupon.expiresAt && new Date(coupon.expiresAt) < new Date();
    const isActive = coupon.isActive !== false && !isExpired;
    if (isExpired) return <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">Expired</span>;
    if (isActive) return <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">Active</span>;
    return <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-800">Inactive</span>;
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Coupons</h1>
          <p className="text-gray-500 mt-1">{coupons.length} total coupons</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create Coupon
        </button>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="max-w-md relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by coupon code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Coupons Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mx-auto" />
            <p className="mt-4 text-gray-500">Loading coupons...</p>
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="p-12 text-center">
            <Tag className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No coupons found</h3>
            <p className="text-gray-500">
              {searchQuery ? 'Try a different search term.' : 'Create your first coupon to start offering discounts.'}
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Code</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Value</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Min Cart</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usage</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expires</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredCoupons.map((coupon, index) => {
                const code = coupon.code || coupon.PK?.replace('COUPON#', '');
                const valueDisplay = coupon.type === 'percent' ? `${coupon.value}%` : `₹${coupon.value}`;
                const expiresAt = coupon.expiresAt ? new Date(coupon.expiresAt).toLocaleDateString() : 'Never';
                const usageCount = coupon.usageCount || 0;
                const usageLimit = coupon.usageLimit || '∞';
                const currentlyActive = coupon.isActive !== false;
                return (
                  <tr key={code || index} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-mono font-bold text-sm text-indigo-700">{code || '-'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-sm text-gray-600">
                        {getTypeIcon(coupon.type)}
                        <span>{getTypeLabel(coupon.type)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{valueDisplay}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">₹{coupon.minCartValue || 0}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{usageCount} / {usageLimit}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{expiresAt}</td>
                    <td className="px-6 py-4">{getStatusBadge(coupon)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setEditingCoupon(coupon)}
                          className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Edit coupon"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleToggleActive(coupon)}
                          disabled={togglingCode === code}
                          className={`p-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                            currentlyActive
                              ? 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                              : 'text-gray-400 hover:text-green-600 hover:bg-green-50'
                          }`}
                          title={currentlyActive ? 'Deactivate coupon' : 'Activate coupon'}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Create Coupon Modal */}
      {showCreateModal && (
        <CouponModal
          onClose={() => setShowCreateModal(false)}
          onSaved={() => { setShowCreateModal(false); loadCoupons(); }}
        />
      )}

      {/* Edit Coupon Modal */}
      {editingCoupon && (
        <CouponModal
          coupon={editingCoupon}
          onClose={() => setEditingCoupon(null)}
          onSaved={() => { setEditingCoupon(null); loadCoupons(); }}
        />
      )}
    </div>
  );
}

function CouponModal({ coupon, onClose, onSaved }) {
  const isEditing = !!coupon;
  const existingCode = coupon?.code || coupon?.PK?.replace('COUPON#', '') || '';
  const [formData, setFormData] = useState({
    code: existingCode,
    type: coupon?.type || 'percent',
    value: coupon?.value ?? 10,
    minCartValue: coupon?.minCartValue ?? 500,
    maxDiscount: coupon?.maxDiscount ?? null,
    usageLimit: coupon?.usageLimit ?? null,
    expiresAt: coupon?.expiresAt ? coupon.expiresAt.slice(0, 16) : '',
  });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (isEditing) {
        await adminAPI.updateCoupon(existingCode, formData);
      } else {
        await adminAPI.createCoupon(formData);
      }
      onSaved();
    } catch (error) {
      alert(error.message || `Failed to ${isEditing ? 'update' : 'create'} coupon`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-md shadow-2xl">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-semibold">{isEditing ? `Edit Coupon — ${existingCode}` : 'Create Coupon'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Coupon Code *</label>
            <input
              type="text"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-500"
              placeholder="e.g., DIWALI20"
              required
              disabled={isEditing}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                <option value="percent">Percentage (%)</option>
                <option value="flat">Flat (₹)</option>
                <option value="free_shipping">Free Shipping</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Value *</label>
              <input
                type="number"
                value={formData.value}
                onChange={(e) => setFormData({ ...formData, value: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                required
                min="1"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min Cart Value (₹)</label>
              <input
                type="number"
                value={formData.minCartValue}
                onChange={(e) => setFormData({ ...formData, minCartValue: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Discount (₹)</label>
              <input
                type="number"
                value={formData.maxDiscount || ''}
                onChange={(e) => setFormData({ ...formData, maxDiscount: e.target.value ? parseFloat(e.target.value) : null })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                placeholder="Optional"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Usage Limit</label>
              <input
                type="number"
                value={formData.usageLimit || ''}
                onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value ? parseInt(e.target.value) : null })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                placeholder="Unlimited"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expires At</label>
              <input
                type="datetime-local"
                value={formData.expiresAt}
                onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 font-medium transition-colors"
            >
              {saving ? (isEditing ? 'Saving...' : 'Creating...') : (isEditing ? 'Save Changes' : 'Create Coupon')}
            </button>
            <button type="button" onClick={onClose} className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
