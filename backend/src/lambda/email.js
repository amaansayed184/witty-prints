const { SESv2Client, SendEmailCommand } = require('@aws-sdk/client-sesv2');

const ses = new SESv2Client({ region: process.env.AWS_REGION });
const FROM_ADDRESS = process.env.ORDER_EMAIL_FROM;
// Routes every send through the SES configuration set that publishes
// bounce/complaint events (see the SES monitoring block in the CDK stack).
// Spread into each SendEmailCommand so an unset env var just omits it.
const CONFIG_SET = process.env.SES_CONFIGURATION_SET
  ? { ConfigurationSetName: process.env.SES_CONFIGURATION_SET }
  : {};

function formatAddress(addr) {
  if (!addr) return '';
  const line2 = addr.line2 || addr.address2 || '';
  return [addr.fullName, addr.line1 || addr.address, line2, `${addr.city}, ${addr.state} ${addr.pincode}`, addr.country]
    .filter(Boolean)
    .join('<br>');
}

function itemsTableRows(items) {
  return (items || []).map(i => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #eee;">
        ${i.name}${i.color ? ` — ${i.color}` : ''}${i.size ? `, ${i.size}` : ''}${i.customName ? ` (Name: ${i.customName})` : ''}
        <br><span style="color:#888;font-size:13px;">Qty: ${i.quantity}</span>
      </td>
      <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">₹${(i.salePrice * i.quantity).toFixed(2)}</td>
    </tr>`).join('');
}

function buildHtml(order) {
  return `
  <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#1f1a3d;">
    <h2 style="color:#5b3d91;">Thanks for your order, ${order.customerName || ''}!</h2>
    <p>Your order <strong>#${order.orderNumber}</strong> is confirmed.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0;">
      ${itemsTableRows(order.items)}
    </table>
    <table style="width:100%;font-size:14px;">
      <tr><td>Subtotal</td><td style="text-align:right;">₹${(order.subtotal || 0).toFixed(2)}</td></tr>
      ${order.festivalSavings ? `<tr><td>Festival Savings</td><td style="text-align:right;">-₹${order.festivalSavings.toFixed(2)}</td></tr>` : ''}
      ${order.discount ? `<tr><td>Discount</td><td style="text-align:right;">-₹${order.discount.toFixed(2)}</td></tr>` : ''}
      <tr><td>Shipping</td><td style="text-align:right;">${order.shipping ? `₹${order.shipping.toFixed(2)}` : 'Free'}</td></tr>
      <tr style="font-weight:bold;"><td style="padding-top:8px;">Total</td><td style="text-align:right;padding-top:8px;">₹${(order.total || 0).toFixed(2)}</td></tr>
    </table>
    <h3 style="margin-top:24px;">Shipping to</h3>
    <p style="font-size:14px;">${formatAddress(order.shippingAddress)}</p>
    <p style="margin-top:24px;font-size:13px;color:#888;">
      Track this order any time at wittyprints.in/track-order using order number ${order.orderNumber}.
    </p>
  </div>`;
}

/**
 * Fire-and-log, never throws — a failed confirmation email must not fail
 * the payment-verification response the customer is waiting on.
 */
async function sendOrderConfirmationEmail(order) {
  if (!FROM_ADDRESS || !order.customerEmail) return;

  try {
    await ses.send(new SendEmailCommand({
      ...CONFIG_SET,
      FromEmailAddress: `Witty Prints <${FROM_ADDRESS}>`,
      Destination: { ToAddresses: [order.customerEmail] },
      Content: {
        Simple: {
          Subject: { Data: `Order confirmed — #${order.orderNumber}` },
          Body: { Html: { Data: buildHtml(order) } },
        },
      },
    }));
  } catch (err) {
    console.error('Order confirmation email failed:', err.message);
  }
}

/**
 * Unlike sendOrderConfirmationEmail, this throws on failure - the caller
 * (handleRequestOtp) needs to know sending genuinely failed rather than
 * silently telling the customer "code sent" for a code that never arrives.
 */
async function sendOtpEmail(email, code) {
  if (!FROM_ADDRESS) throw new Error('Email sending is not configured.');

  await ses.send(new SendEmailCommand({
    ...CONFIG_SET,
    FromEmailAddress: `Witty Prints <${FROM_ADDRESS}>`,
    Destination: { ToAddresses: [email] },
    Content: {
      Simple: {
        Subject: { Data: `${code} is your Witty Prints verification code` },
        Body: {
          Html: {
            Data: `
              <div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1f1a3d;">
                <h2 style="color:#5b3d91;">Your verification code</h2>
                <p style="font-size:32px;font-weight:bold;letter-spacing:4px;margin:24px 0;">${code}</p>
                <p style="font-size:14px;color:#555;">This code expires in 5 minutes. If you didn't request this, you can safely ignore this email.</p>
              </div>`,
          },
        },
      },
    },
  }));
}

module.exports = { sendOrderConfirmationEmail, sendOtpEmail };
