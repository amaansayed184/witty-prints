/**
 * Opens a new window with a clean, self-contained invoice for one order and
 * triggers the browser's print dialog. Shared between the admin order
 * detail view and the customer's own order history so both print the exact
 * same layout from the exact same order shape (orderNumber, items,
 * subtotal/discount/shipping/total, billingAddress/shippingAddress,
 * customerName/Email/Phone, status, paymentMethod, createdAt).
 */
// Every string below can originate from customer-entered free text (order
// notes, the printed/personalized name, billing/shipping fields) and this
// invoice can be opened by an admin viewing someone else's order — an
// unescaped value here is a stored-XSS path into an authenticated admin
// session, not just a self-XSS in the customer's own browser. Escape
// everything interpolated into the HTML string below.
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

export function printOrderInvoice(order) {
  const money = (n) => `₹${(Number(n) || 0).toFixed(2)}`;
  const dateStr = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })
    : (order.date || '');

  const formatAddress = (addr) => {
    if (!addr) return '';
    const line2 = addr.landmark ? `, ${escapeHtml(addr.landmark)}` : '';
    return `${escapeHtml(addr.fullName)}<br/>${escapeHtml(addr.address)}${line2}<br/>${escapeHtml(addr.city)}, ${escapeHtml(addr.state)} - ${escapeHtml(addr.pincode)}<br/>${escapeHtml(addr.country || 'India')}${addr.phone ? `<br/>Phone: ${escapeHtml(addr.phone)}` : ''}`;
  };

  const itemsRows = (order.items || []).map((item) => `
    <tr>
      <td>${escapeHtml(item.name)}${item.size ? ` (${escapeHtml(item.size)})` : ''}${item.color ? `, ${escapeHtml(item.color)}` : ''}${item.customName ? `<br/><span style="color:#6b7280;font-size:11px">Printed name: ${escapeHtml(item.customName)}</span>` : ''}</td>
      <td class="num">${item.quantity}</td>
      <td class="num">${money(item.salePrice ?? item.price)}</td>
      <td class="num">${money((item.salePrice ?? item.price) * item.quantity)}</td>
    </tr>
  `).join('');

  const notesBlock = order.orderNotes
    ? `<div style="margin-bottom:24px"><h3 style="font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#6b7280;margin:0 0 6px">Order Notes</h3><p style="font-size:13px;line-height:1.6;margin:0">${escapeHtml(order.orderNotes)}</p></div>`
    : '';

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Invoice ${escapeHtml(order.orderNumber)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Segoe UI, Arial, sans-serif; color: #1f2937; margin: 0; padding: 40px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .muted { color: #6b7280; font-size: 13px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #5b3d8e; padding-bottom: 16px; margin-bottom: 24px; }
  .brand-block { display: flex; flex-direction: column; gap: 6px; }
  .brand-logo { height: 40px; width: auto; object-fit: contain; }
  .addresses { display: flex; gap: 32px; margin-bottom: 24px; }
  .addresses > div { flex: 1; }
  .addresses h3 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; margin: 0 0 6px; }
  .addresses p { font-size: 13px; line-height: 1.6; margin: 0; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
  th { text-align: left; font-size: 11px; text-transform: uppercase; color: #6b7280; border-bottom: 1px solid #e5e7eb; padding: 8px 4px; }
  td { padding: 10px 4px; border-bottom: 1px solid #f3f4f6; font-size: 13px; }
  .num { text-align: right; }
  .totals { width: 280px; margin-left: auto; font-size: 13px; }
  .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
  .totals .grand { font-weight: 700; font-size: 15px; border-top: 2px solid #1f2937; margin-top: 6px; padding-top: 8px; }
  @media print { body { padding: 20px; } }
</style>
</head>
<body>
  <div class="header">
    <div class="brand-block">
      <img src="${window.location.origin}/logos/Witty-prints-logo-scaled-1-300x117.webp" alt="Witty Prints" class="brand-logo" />
      <div class="muted">Personalized Baby &amp; Kids Apparel</div>
    </div>
    <div style="text-align: right">
      <h1>Invoice</h1>
      <div class="muted">Order #${escapeHtml(order.orderNumber || order.orderId)}</div>
      <div class="muted">${escapeHtml(dateStr)}</div>
      <div class="muted">Status: ${escapeHtml(order.status || 'pending')} · Payment: ${escapeHtml(order.paymentMethod || 'Razorpay')}</div>
    </div>
  </div>

  <div class="addresses">
    <div>
      <h3>Billing Address</h3>
      <p>${order.billingAddress ? formatAddress(order.billingAddress) : escapeHtml(order.customerName || order.customer || '-')}</p>
    </div>
    <div>
      <h3>Shipping Address</h3>
      <p>${order.shippingAddress ? formatAddress(order.shippingAddress) : escapeHtml(order.address || '-')}</p>
    </div>
  </div>

  <table>
    <thead>
      <tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Amount</th></tr>
    </thead>
    <tbody>${itemsRows}</tbody>
  </table>

  ${notesBlock}

  <div class="totals">
    <div><span>Subtotal</span><span>${money(order.subtotal)}</span></div>
    ${order.festivalSavings ? `<div><span>Festival Savings</span><span>-${money(order.festivalSavings)}</span></div>` : ''}
    ${order.discount ? `<div><span>Discount</span><span>-${money(order.discount)}</span></div>` : ''}
    <div><span>Shipping</span><span>${order.shipping ? money(order.shipping) : 'Free'}</span></div>
    <div class="grand"><span>Total</span><span>${money(order.total)}</span></div>
  </div>
</body>
</html>`;

  const printWindow = window.open('', '_blank', 'width=800,height=900');
  if (!printWindow) {
    alert('Please allow pop-ups to print the invoice.');
    return;
  }
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.onload = () => {
    printWindow.focus();
    printWindow.print();
  };
}
