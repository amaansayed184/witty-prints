import { useState, useEffect } from 'react';
import { Search, Eye, Users, AlertCircle, ShieldPlus, ShieldMinus, UserPlus, X, Lock, Unlock, BadgeCheck, BadgeX, ChevronDown, ChevronUp } from 'lucide-react';
import { adminAPI } from '../../../services/api';
import { AddressCard } from '../../shared/components';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [error, setError] = useState(null);

  // Server-side search/filter (M9) — was fetching every user unfiltered
  // and filtering client-side; debounced so typing doesn't fire a request
  // per keystroke.
  useEffect(() => {
    const handle = setTimeout(loadUsers, 300);
    return () => clearTimeout(handle);
  }, [searchQuery, filterRole]);

  async function loadUsers() {
    try {
      setLoading(true);
      setError(null);
      const response = await adminAPI.listUsers({ search: searchQuery, role: filterRole });
      setUsers(response.users || []);
    } catch (err) {
      console.error('Failed to load users:', err);
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }


  function getStatusBadge(user) {
    if (user.status === 'blocked') {
      return <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">Blocked</span>;
    }
    return <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">Active</span>;
  }

  function getRoleBadge(role) {
    const styles = {
      admin: 'bg-purple-100 text-purple-800',
      user: 'bg-blue-100 text-blue-800',
      customer: 'bg-gray-100 text-gray-800',
    };
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[role] || 'bg-gray-100 text-gray-800'}`}>
        {role || 'user'}
      </span>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Users</h1>
          <p className="text-gray-500 mt-1">{users.length} total users</p>
        </div>
        <button
          onClick={() => setShowCreateAdmin(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          <UserPlus className="w-4 h-4" />
          Create Admin
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="user">User</option>
          <option value="customer">Customer</option>
        </select>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
          <p className="text-sm text-red-700">{error}</p>
          <button onClick={loadUsers} className="ml-auto px-4 py-1.5 bg-red-100 text-red-700 rounded-lg text-sm hover:bg-red-200">
            Retry
          </button>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mx-auto" />
            <p className="mt-4 text-gray-500">Loading users...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
            <p className="text-gray-500">
              {searchQuery || filterRole ? 'Try adjusting your search or filters.' : 'No users have registered yet.'}
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Joined</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((user) => (
                <tr key={user.userId || user.email || user.PK} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                        {(user.name || user.email || '?').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{user.name || 'Unnamed'}</p>
                        <p className="text-xs text-gray-400">{user.userId?.substring(0, 12) || '-'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{user.email || '-'}</td>
                  <td className="px-6 py-4">{getRoleBadge(user.role)}</td>
                  <td className="px-6 py-4">{getStatusBadge(user)}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => setSelectedUser(user)}
                      className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title="View details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* User Detail Modal */}
      {selectedUser && (
        <UserDetailModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onUpdate={loadUsers}
        />
      )}

      {/* Create Admin Modal */}
      {showCreateAdmin && (
        <CreateAdminModal
          onClose={() => setShowCreateAdmin(false)}
          onCreated={() => { setShowCreateAdmin(false); loadUsers(); }}
        />
      )}
    </div>
  );
}

const ORDER_STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-purple-100 text-purple-800',
  shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  returned: 'bg-orange-100 text-orange-800',
};

function StatCell({ label, value }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-base font-bold text-gray-900">{value}</p>
    </div>
  );
}

// Compact thumbnail list for a customer's real recently-viewed/purchased
// products (M8) — both server-driven from customerService.getCustomer360,
// not assembled from a separate client-side fetch.
function ProductMiniList({ title, products, priceKey }) {
  return (
    <div className="mt-3">
      <p className="text-xs text-gray-500 mb-1.5">{title}</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {products.map((p, i) => (
          <div key={`${p.productId}-${i}`} className="shrink-0 w-16 text-center" title={p.name}>
            <div className="w-16 h-16 rounded-lg bg-gray-100 border border-gray-200 overflow-hidden">
              {p.image && <img src={p.image} alt={p.name} className="w-full h-full object-cover" />}
            </div>
            <p className="text-[10px] text-gray-500 truncate mt-1">{p.name}</p>
            {p[priceKey] != null && <p className="text-[10px] font-medium text-gray-700">₹{p[priceKey]}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function UserDetailModal({ user: userSummary, onClose, onUpdate }) {
  const [detail, setDetail] = useState(null);
  const [billing, setBilling] = useState(null);
  const [shipping, setShipping] = useState(null);
  const [useBillingAsShipping, setUseBillingAsShipping] = useState(false);
  const [orderSummary, setOrderSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [activity, setActivity] = useState(null);
  const [showOrders, setShowOrders] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingRole, setUpdatingRole] = useState(false);
  const [roleError, setRoleError] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    adminAPI.getUser(userSummary.userId)
      .then((res) => {
        if (cancelled) return;
        setDetail(res.user);
        setBilling(res.billing || null);
        setShipping(res.shipping || null);
        setUseBillingAsShipping(!!res.useBillingAsShipping);
        setOrderSummary(res.orderSummary || null);
        setOrders(res.orders || []);
        setActivity(res.activity || null);
      })
      .catch(() => { /* fall back to the summary row data below */ })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [userSummary.userId]);

  const user = detail || userSummary;

  async function handleRoleChange(newRole) {
    const verb = newRole === 'admin' ? 'promote this user to admin' : 'demote this admin to a regular user';
    if (!confirm(`Are you sure you want to ${verb}?`)) return;

    setRoleError(null);
    setUpdatingRole(true);
    try {
      await adminAPI.updateUserRole(user.userId, newRole);
      setDetail({ ...user, role: newRole });
      onUpdate();
    } catch (err) {
      setRoleError(err.message || 'Failed to update role.');
    } finally {
      setUpdatingRole(false);
    }
  }

  async function handleStatusChange(newStatus) {
    const verb = newStatus === 'blocked' ? 'block this account (they will no longer be able to sign in)' : 'unblock this account';
    if (!confirm(`Are you sure you want to ${verb}?`)) return;

    setStatusError(null);
    setUpdatingStatus(true);
    try {
      await adminAPI.updateUserStatus(user.userId, newStatus);
      setDetail({ ...user, status: newStatus });
      onUpdate();
    } catch (err) {
      setStatusError(err.message || 'Failed to update account status.');
    } finally {
      setUpdatingStatus(false);
    }
  }

  const isBlocked = user.status === 'blocked';

  function startEditingProfile() {
    setProfileForm({ name: user.name || '', phone: user.phone || '' });
    setProfileError(null);
    setEditingProfile(true);
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileError(null);
    setSavingProfile(true);
    try {
      await adminAPI.updateUserProfile(user.userId, profileForm);
      setDetail({ ...user, name: profileForm.name, phone: profileForm.phone });
      setEditingProfile(false);
      onUpdate();
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold">
              {(user.name || user.email || '?').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-semibold">{user.name || 'Unnamed User'}</h2>
              <p className="text-sm text-gray-500">{user.role || 'user'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {!editingProfile && (
              <button
                onClick={startEditingProfile}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Edit name/phone
              </button>
            )}
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {roleError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{roleError}</div>
          )}
          {statusError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{statusError}</div>
          )}

          {editingProfile && (
            <form onSubmit={handleSaveProfile} className="bg-indigo-50 border border-indigo-100 rounded-lg p-4 space-y-3">
              {profileError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-2 text-sm text-red-700">{profileError}</div>
              )}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingProfile ? 'Saving...' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="px-3 py-1.5 border border-gray-300 text-gray-700 text-xs font-medium rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-4">
            <DetailField label="User ID" value={user.userId || user.PK || '-'} />
            <DetailField label="Email" value={user.email || '-'} />
            <DetailField label="Phone" value={user.phone || '-'} />
            <DetailField label="Role" value={user.role || 'user'} />
            <DetailField label="Status" value={isBlocked ? 'Blocked' : 'Active'} />
            <DetailField label="Registered" value={user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'} />
            <DetailField label="Last Login" value={user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Never'} />
            <DetailField
              label="Email Verified"
              value={
                <span className="inline-flex items-center gap-1">
                  {user.emailVerified ? (
                    <><BadgeCheck className="w-3.5 h-3.5 text-green-600" /> Verified</>
                  ) : (
                    <><BadgeX className="w-3.5 h-3.5 text-gray-400" /> Not verified</>
                  )}
                </span>
              }
            />
            <DetailField
              label="Phone Verified"
              value={
                // Always "Not verified" — there's no SMS/OTP verification
                // flow in this app yet (unlike Email Verified above, which
                // is a real live Cognito check). Shown honestly rather than
                // hidden, so it reads as "not built" and not "unknown."
                <span className="inline-flex items-center gap-1 text-gray-400">
                  <BadgeX className="w-3.5 h-3.5" /> Not verified
                </span>
              }
            />
          </div>

          {/* Role + status management */}
          <div className="flex flex-wrap gap-2">
            {user.role === 'admin' ? (
              <button
                onClick={() => handleRoleChange('user')}
                disabled={updatingRole}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-red-700 bg-red-50 rounded-lg hover:bg-red-100 disabled:opacity-50"
              >
                <ShieldMinus className="w-4 h-4" />
                Demote to user
              </button>
            ) : (
              <button
                onClick={() => handleRoleChange('admin')}
                disabled={updatingRole}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-indigo-700 bg-indigo-50 rounded-lg hover:bg-indigo-100 disabled:opacity-50"
              >
                <ShieldPlus className="w-4 h-4" />
                Promote to admin
              </button>
            )}
            {isBlocked ? (
              <button
                onClick={() => handleStatusChange('active')}
                disabled={updatingStatus}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-green-700 bg-green-50 rounded-lg hover:bg-green-100 disabled:opacity-50"
              >
                <Unlock className="w-4 h-4" />
                Unblock account
              </button>
            ) : (
              <button
                onClick={() => handleStatusChange('blocked')}
                disabled={updatingStatus}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-red-700 bg-red-50 rounded-lg hover:bg-red-100 disabled:opacity-50"
              >
                <Lock className="w-4 h-4" />
                Block account
              </button>
            )}
          </div>

          {/* Addresses */}
          {loading ? (
            <div className="animate-pulse space-y-2">
              <div className="h-16 bg-gray-100 rounded" />
              <div className="h-16 bg-gray-100 rounded" />
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AddressCard title="Billing address" address={billing} />
                <AddressCard title="Shipping address" address={useBillingAsShipping ? billing : shipping} />
              </div>
              {useBillingAsShipping && (
                <p className="text-xs text-gray-400 mt-2">Shipping is set to match billing.</p>
              )}
            </div>
          )}

          {/* Order Summary */}
          {orderSummary && (
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Orders</p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                <StatCell label="Total" value={orderSummary.totalOrders} />
                <StatCell label="Completed" value={orderSummary.completedOrders} />
                <StatCell label="Pending" value={orderSummary.pendingOrders} />
                <StatCell label="Cancelled" value={orderSummary.cancelledOrders} />
                <StatCell label="Returned" value={orderSummary.returnedOrders} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
                <StatCell label="Total Spent" value={`₹${orderSummary.totalSpent.toLocaleString()}`} />
                <StatCell label="Avg Order Value" value={`₹${orderSummary.averageOrderValue.toLocaleString()}`} />
                <StatCell
                  label="Last Order"
                  value={orderSummary.lastOrderDate ? new Date(orderSummary.lastOrderDate).toLocaleDateString() : '-'}
                />
              </div>

              {orders.length > 0 && (
                <div className="mt-3">
                  <button
                    onClick={() => setShowOrders((v) => !v)}
                    className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                  >
                    {showOrders ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    {showOrders ? 'Hide' : 'View'} order history ({orders.length})
                  </button>
                  {showOrders && (
                    <div className="mt-2 divide-y divide-gray-100 border border-gray-100 rounded-lg max-h-56 overflow-y-auto">
                      {orders.map((o) => (
                        <div key={o.orderId} className="px-3 py-2 flex items-center justify-between text-sm">
                          <div>
                            <span className="font-medium text-gray-900">{o.orderNumber || o.orderId}</span>
                            <span className="text-xs text-gray-400 block">
                              {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : '-'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${ORDER_STATUS_COLORS[o.status] || 'bg-gray-100 text-gray-800'}`}>
                              {o.status || 'pending'}
                            </span>
                            <span className="font-medium text-gray-900">₹{(o.total || 0).toLocaleString()}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Activity */}
          {activity && (
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Activity</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <StatCell label="Wishlist Items" value={activity.wishlistCount} />
                <StatCell label="Coupons Used" value={activity.couponsUsed?.length || 0} />
                {activity.wallet && <StatCell label="Wallet Balance" value={`₹${activity.wallet.balance.toLocaleString()}`} />}
              </div>

              {activity.recentlyPurchasedProducts?.length > 0 && (
                <ProductMiniList title="Recently Purchased" products={activity.recentlyPurchasedProducts} priceKey="salePrice" />
              )}
              {activity.recentlyViewedProducts?.length > 0 && (
                <ProductMiniList title="Recently Viewed" products={activity.recentlyViewedProducts} priceKey="salePrice" />
              )}
            </div>
          )}

          {/* Referral Info */}
          {user.referralCode && (
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-sm text-gray-500 mb-1">Referral Code</p>
              <p className="font-mono font-bold text-gray-900">{user.referralCode}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CreateAdminModal({ onClose, onCreated }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const response = await adminAPI.createAdmin({ email, name });
      setResult(response);
    } catch (err) {
      setError(err.message || 'Failed to create admin.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Create Admin Account</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {result ? (
          <div className="p-6 space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-sm text-green-800">
              Admin account created for <strong>{email}</strong>.
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Temporary password</p>
              <p className="font-mono font-bold text-gray-900 bg-gray-50 rounded-lg p-3">{result.temporaryPassword}</p>
              <p className="text-xs text-gray-500 mt-2">
                Share this password with the new admin securely — it won't be shown again. They can change it from
                Account Details after logging in.
              </p>
            </div>
            <button
              onClick={onCreated}
              className="w-full px-4 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{error}</div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 font-medium"
              >
                {saving ? 'Creating...' : 'Create Admin'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function DetailField({ label, value }) {
  return (
    <div>
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">{label}</p>
      <p className="text-sm font-medium text-gray-900 truncate">{value}</p>
    </div>
  );
}
