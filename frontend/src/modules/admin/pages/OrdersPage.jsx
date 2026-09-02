import { useState, useEffect } from 'react';
import { Search, Eye, X, Printer, Download, Sparkles } from 'lucide-react';
import { adminAPI } from '../../../services/api';
import { printOrderInvoice } from '../../shared/utils/printInvoice';
import { downloadCsv } from '../../shared/utils/exportCsv';
import ViewPhotoButton from '../../shared/components/ViewPhotoButton';
import { useAdminOrdersStore } from '../store/adminOrdersStore';

const CSV_COLUMNS = [
  { label: 'Order Number', value: (o) => o.orderNumber || o.orderId },
  { label: 'Date', value: (o) => (o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN') : '') },
  { label: 'Status', value: (o) => o.status || 'pending' },
  { label: 'Payment Status', value: (o) => o.paymentStatus || 'pending' },
  { label: 'Payment Method', value: (o) => o.paymentMethod || '' },
  { label: 'Customer Name', value: (o) => o.customerName || '' },
  { label: 'Customer Email', value: (o) => o.customerEmail || '' },
  { label: 'Customer Phone', value: (o) => o.customerPhone || '' },
  { label: 'Billing Name', value: (o) => o.billingAddress?.fullName || '' },
  { label: 'Billing Phone', value: (o) => o.billingAddress?.phone || '' },
  { label: 'Billing Address', value: (o) => o.billingAddress?.address || '' },
  { label: 'Billing Landmark', value: (o) => o.billingAddress?.landmark || '' },
  { label: 'Billing City', value: (o) => o.billingAddress?.city || '' },
  { label: 'Billing State', value: (o) => o.billingAddress?.state || '' },
  { label: 'Billing Postal Code', value: (o) => o.billingAddress?.pincode || '' },
  { label: 'Billing Country', value: (o) => o.billingAddress?.country || '' },
  { label: 'Shipping Name', value: (o) => o.shippingAddress?.fullName || '' },
  { label: 'Shipping Phone', value: (o) => o.shippingAddress?.phone || '' },
  { label: 'Shipping Address', value: (o) => o.shippingAddress?.address || '' },
  { label: 'Shipping Landmark', value: (o) => o.shippingAddress?.landmark || '' },
  { label: 'Shipping City', value: (o) => o.shippingAddress?.city || '' },
  { label: 'Shipping State', value: (o) => o.shippingAddress?.state || '' },
  { label: 'Shipping Postal Code', value: (o) => o.shippingAddress?.pincode || '' },
  { label: 'Shipping Country', value: (o) => o.shippingAddress?.country || '' },
  { label: 'Items', value: (o) => (o.items || []).map((i) => `${i.name}${i.color ? ` (${i.color}${i.size ? ', ' + i.size : ''})` : ''} x${i.quantity}`).join('; ') },
  { label: 'Item Count', value: (o) => (o.items || []).reduce((sum, i) => sum + (i.quantity || 0), 0) },
  { label: 'Coupon Code', value: (o) => o.couponCode || '' },
  { label: 'Subtotal', value: (o) => o.subtotal ?? '' },
  { label: 'Discount', value: (o) => o.discount ?? '' },
  { label: 'Festival Savings', value: (o) => o.festivalSavings ?? '' },
  { label: 'Shipping Fee', value: (o) => o.shipping ?? '' },
  { label: 'Total', value: (o) => o.total ?? '' },
];

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const markOrderViewed = useAdminOrdersStore((s) => s.markOrderViewed);

  // WhatsApp-style: a new order is highlighted until an admin opens it, then
  // it reverts to normal permanently (viewedByAdmin is stored on the order
  // itself, see backend api.js's handleCheckout) — updates this page's own
  // list optimistically and nudges the shared store so the header bell's
  // unread count stays in sync without either needing to know about the other.
  function handleOpenOrder(order) {
    setSelectedOrder(order);
    if (!order.viewedByAdmin) {
      setOrders((prev) => prev.map((o) => (o === order ? { ...o, viewedByAdmin: true } : o)));
      markOrderViewed(order);
    }
  }

  async function loadOrders() {
    try {
      setLoading(true);
      const response = await adminAPI.listOrders({ search: searchQuery, status: filterStatus });
      setOrders(response.orders || []);
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setLoading(false);
    }
  }

  // Server-side search/filter (M9) — was fetching up to 100 orders
  // unfiltered and filtering/exporting client-side; debounced so typing
  // doesn't fire a request per keystroke.
  useEffect(() => {
    const handle = setTimeout(loadOrders, 300);
    return () => clearTimeout(handle);
  }, [searchQuery, filterStatus]);

  async function handleStatusUpdate(order, newStatus) {
    const orderId = order.orderId || order.PK?.replace('ORDER#', '');
    try {
      await adminAPI.updateOrderStatus(orderId, newStatus);
      setOrders(orders.map((o) => ((o.orderId === orderId || o.PK === `ORDER#${orderId}`) ? { ...o, status: newStatus } : o)));
      setSelectedOrder(null);
    } catch {
      alert('Failed to update order status');
    }
  }

  // COD orders start (and stay) paymentStatus: 'pending' forever — there's
  // no online payment to confirm — until an admin confirms cash was
  // actually collected on delivery. Keeps the detail modal open (unlike
  // handleStatusUpdate above) so the updated "Paid" state is visible
  // immediately rather than needing to reopen the order.
  async function handleMarkPaid(order) {
    const orderId = order.orderId || order.PK?.replace('ORDER#', '');
    try {
      await adminAPI.markOrderPaid(orderId);
      const updated = { ...order, paymentStatus: 'paid' };
      setOrders(orders.map((o) => ((o.orderId === orderId || o.PK === `ORDER#${orderId}`) ? updated : o)));
      setSelectedOrder(updated);
    } catch {
      alert('Failed to mark order as paid');
    }
  }

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800',
    confirmed: 'bg-blue-100 text-blue-800',
    processing: 'bg-purple-100 text-purple-800',
    shipped: 'bg-indigo-100 text-indigo-800',
    delivered: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
    returned: 'bg-orange-100 text-orange-800',
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Orders</h1>
          <p className="text-gray-500 mt-1">{orders.length} total orders</p>
        </div>
        <button
          onClick={() => downloadCsv(`orders-${new Date().toISOString().slice(0, 10)}.csv`, orders, CSV_COLUMNS)}
          disabled={orders.length === 0}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Download className="w-4 h-4" />
          Export CSV{(searchQuery || filterStatus) ? ' (filtered)' : ''}
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by order number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="returned">Returned</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mx-auto" />
            <p className="mt-4 text-gray-500">Loading orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No orders found</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order #</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Items</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((order) => (
                <tr
                  key={order.PK}
                  onClick={() => handleOpenOrder(order)}
                  className={`cursor-pointer transition-colors ${
                    order.viewedByAdmin === false ? 'bg-green-50 hover:bg-green-100' : 'hover:bg-gray-50'
                  }`}
                >
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    <div className="flex items-center gap-2">
                      {order.viewedByAdmin === false && (
                        <span
                          title="New — not yet viewed"
                          className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-green-700 bg-green-100 rounded-full"
                        >
                          <Sparkles className="w-3 h-3" />
                          New
                        </span>
                      )}
                      {order.orderNumber || order.orderId || order.PK?.replace('ORDER#', '').substring(0, 12)}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {order.customerName || order.userId?.substring(0, 12) + '...'}
                    {order.customerEmail && <span className="text-xs text-gray-400 block">{order.customerEmail}</span>}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {order.items?.length || 0} items
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    ₹{(order.total || 0).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${statusColors[order.status] || 'bg-gray-100 text-gray-800'}`}>
                      {order.status || 'pending'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '-'}
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleOpenOrder(order); }}
                      className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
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

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Order Details</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => printOrderInvoice(selectedOrder)}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Invoice
                </button>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  aria-label="Close"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Order Number</p>
                  <p className="font-medium">{selectedOrder.orderNumber || selectedOrder.orderId || selectedOrder.PK}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <select
                    value={selectedOrder.status}
                    onChange={(e) => handleStatusUpdate(selectedOrder, e.target.value)}
                    className="mt-1 px-3 py-1 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="returned">Returned</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Customer</p>
                  <p className="font-medium">{selectedOrder.customerName || 'N/A'}</p>
                  <p className="text-xs text-gray-400">{selectedOrder.customerEmail || ''}</p>
                  <p className="text-xs text-gray-400">{selectedOrder.customerPhone || ''}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Payment</p>
                  <p className="font-medium">{selectedOrder.paymentStatus || 'pending'}</p>
                  <p className="text-xs text-gray-400">{selectedOrder.paymentMethod || 'Razorpay'}</p>
                  {selectedOrder.paymentMethod === 'COD' && selectedOrder.paymentStatus !== 'paid' && (
                    <button
                      onClick={() => handleMarkPaid(selectedOrder)}
                      className="mt-1.5 px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-lg transition-colors"
                    >
                      Mark as Paid
                    </button>
                  )}
                </div>
              </div>

              {(selectedOrder.billingAddress || selectedOrder.shippingAddress) && (
                <div className="grid grid-cols-2 gap-4">
                  {selectedOrder.billingAddress && (
                    <div>
                      <p className="text-sm text-gray-500">Billing Address</p>
                      <p className="text-sm">{selectedOrder.billingAddress.fullName}, {selectedOrder.billingAddress.address}, {selectedOrder.billingAddress.city}, {selectedOrder.billingAddress.state} - {selectedOrder.billingAddress.pincode}</p>
                    </div>
                  )}
                  {selectedOrder.shippingAddress && (
                    <div>
                      <p className="text-sm text-gray-500">Shipping Address</p>
                      <p className="text-sm">{selectedOrder.shippingAddress.fullName}, {selectedOrder.shippingAddress.address}, {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} - {selectedOrder.shippingAddress.pincode}</p>
                    </div>
                  )}
                </div>
              )}

              <div>
                <p className="text-sm text-gray-500">Items</p>
                <div className="mt-2 space-y-2">
                  {selectedOrder.items?.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{item.name || item.productId}</span>
                        {item.color && <span className="text-xs text-gray-400">{item.color}</span>}
                        {item.size && <span className="text-xs text-gray-400">({item.size})</span>}
                        {item.customName && <span className="text-xs text-gray-400">— "{item.customName}"</span>}
                        <ViewPhotoButton photoKey={item.customPhotoKey} getViewUrl={adminAPI.getPhotoViewUrl} />
                      </div>
                      <span className="text-sm font-medium">₹{(item.salePrice || item.price || 0).toLocaleString()} × {item.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedOrder.orderNotes && (
                <div>
                  <p className="text-sm text-gray-500">Order Notes</p>
                  <p className="text-sm mt-1 p-2 bg-gray-50 rounded-lg">{selectedOrder.orderNotes}</p>
                </div>
              )}

              <div className="border-t pt-4 space-y-1">
                {selectedOrder.subtotal != null && (
                  <div className="flex justify-between text-sm"><span className="text-gray-500">Subtotal</span><span>₹{selectedOrder.subtotal.toLocaleString()}</span></div>
                )}
                {selectedOrder.festivalSavings > 0 && (
                  <div className="flex justify-between text-sm text-green-600"><span>Festival Savings</span><span>-₹{selectedOrder.festivalSavings.toLocaleString()}</span></div>
                )}
                {selectedOrder.discount > 0 && (
                  <div className="flex justify-between text-sm"><span className="text-gray-500">Discount</span><span className="text-green-600">-₹{selectedOrder.discount.toLocaleString()}</span></div>
                )}
                {selectedOrder.shipping > 0 && (
                  <div className="flex justify-between text-sm"><span className="text-gray-500">Shipping</span><span>₹{selectedOrder.shipping}</span></div>
                )}
                <div className="flex justify-between border-t pt-2">
                  <span className="font-medium">Total</span>
                  <span className="font-bold text-lg">₹{(selectedOrder.total || 0).toLocaleString()}</span>
                </div>
              </div>

              <p className="text-xs text-gray-400">Created: {selectedOrder.createdAt ? new Date(selectedOrder.createdAt).toLocaleString() : 'N/A'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
