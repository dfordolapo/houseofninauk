/**
 * ============================================================================
 * HOUSE OF NINA: ORDER NOTIFICATION & CONFIRMATION EMAIL API
 * ============================================================================
 * Sends a clean, direct order notification email via Resend when an order
 * is placed on the site.
 * 
 * Target recipient: Client / Store Owner (and optional customer confirmation)
 * Format: No large header blocks, no eyebrow tagline, straight to body details.
 * ============================================================================
 */

export default async function handler(req, res) {
  // CORS configuration
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const {
    orderNumber = 'HN-ORDER',
    clientName = 'Valued Customer',
    customerEmail = '',
    phone = '',
    shippingAddress = null,
    items = [],
    total = 0,
    currency = 'GBP',
    paymentMethod = 'Online Card Payment',
    subtotal = 0,
    shippingCost = 0,
    discount = 0,
    promoCode = null,
    orderNote = null,
    previewCustomerOnly = false
  } = req.body || {};

  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    console.warn('[House of Nina Email] RESEND_API_KEY is not configured in Vercel environment.');
    return res.status(200).json({
      success: true,
      provider: 'simulated',
      message: 'Email simulated. Add RESEND_API_KEY in Vercel to send live emails.'
    });
  }

  // Recipient: Owner email configured in Vercel, or registered Resend account email
  const ownerRecipient = process.env.ORDER_ALERT_EMAIL || 'houseofnina2026@gmail.com';
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'House of Nina <orders@houseofnina.co.uk>';

  const subject = `New Order Placed: #${orderNumber} (${currency === 'GBP' ? '£' : currency}${Number(total).toFixed(2)})`;

  // Format currency
  const formatMoney = (val) => {
    const symbol = currency === 'GBP' ? '£' : currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '';
    return `${symbol}${Number(val || 0).toFixed(2)}`;
  };

  // Base URL for admin dashboard
  const siteUrl = process.env.VERCEL_URL 
    ? `https://${process.env.VERCEL_URL}` 
    : 'https://houseofnina.co.uk';
  const adminUrl = `${siteUrl}/admin`;

  // Clean, borderless editorial email (no outward stroke, no header stroke)
  const emailHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body { margin: 0; padding: 32px 20px; background-color: #FFFFFF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1C1614; -webkit-font-smoothing: antialiased; }
    .wrapper { width: 100%; max-width: 540px; margin: 0 auto; }
    .title { font-family: Georgia, serif; font-size: 20px; font-weight: 600; color: #1C1614; margin: 0 0 12px 0; }
    .lead-text { font-size: 14.5px; line-height: 1.6; color: #3A302A; margin: 0 0 18px 0; }
    .summary-card { background-color: #FAF7F2; border-radius: 10px; padding: 18px 20px; margin: 18px 0; }
    .card-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13.5px; }
    .card-label { color: #7A6E62; font-weight: 500; }
    .card-val { color: #1C1614; font-weight: 600; }
    .items-list { margin-top: 20px; }
    .items-heading { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #7A6E62; margin-bottom: 10px; }
    .item-row { font-size: 13.5px; color: #3A302A; margin-bottom: 10px; line-height: 1.5; }
    .address-card { background-color: #FAF7F2; border-radius: 10px; padding: 14px 16px; margin: 18px 0; font-size: 13px; color: #4A3E39; line-height: 1.5; }
    .btn-admin { display: inline-block; background-color: #1C1614; color: #FAF7F2 !important; padding: 11px 22px; font-size: 13px; font-weight: 600; text-decoration: none; border-radius: 999px; }
    .cta-container { margin: 22px 0 18px 0; }
    .sign-off { margin-top: 24px; font-size: 13px; color: #7A6E62; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="wrapper">
    <h2 class="title">New Order Received: #${orderNumber}</h2>

    <p class="lead-text">
      An order has been successfully placed on House of Nina. Here are the order details:
    </p>

    <!-- Order Overview -->
    <div class="summary-card">
      <div class="card-row">
        <span class="card-label">Order Number:</span>
        <span class="card-val">#${orderNumber}</span>
      </div>
      <div class="card-row">
        <span class="card-label">Client Name:</span>
        <span class="card-val">${clientName}</span>
      </div>
      <div class="card-row">
        <span class="card-label">Client Email:</span>
        <span class="card-val">${customerEmail || 'Not provided'}</span>
      </div>
      ${phone ? `
      <div class="card-row">
        <span class="card-label">Client Phone:</span>
        <span class="card-val">${phone}</span>
      </div>
      ` : ''}
      <div class="card-row">
        <span class="card-label">Payment Method:</span>
        <span class="card-val">${paymentMethod}</span>
      </div>
      ${discount > 0 ? `
      <div class="card-row">
        <span class="card-label">Discount${promoCode ? ` (${promoCode})` : ''}:</span>
        <span class="card-val" style="color: #1E7E34;">−${formatMoney(discount)}</span>
      </div>
      ` : ''}
      <div class="card-row" style="margin-top: 10px; padding-top: 8px; border-top: 1px dashed #D6C7B8;">
        <span class="card-label" style="font-weight: 700; color: #1C1614;">Total Paid:</span>
        <span class="card-val" style="font-size: 16px; font-weight: 700; color: #1C1614;">${formatMoney(total)}</span>
      </div>
    </div>

    <!-- CTA to view order in admin -->
    <div class="cta-container">
      <a href="${adminUrl}" target="_blank" class="btn-admin">View Order in Admin &rarr;</a>
    </div>

    <!-- Items Ordered -->
    ${items && items.length > 0 ? `
    <div class="items-list">
      <div class="items-heading">Items Ordered (${items.length})</div>
      ${items.map(it => {
        const customization = it.customization || {};
        const trimLace = customization.trimLace || customization.ripOffLace;
        const customDetails = [
          customization.capSize ? `Cap: ${customization.capSize}` : '',
          customization.parting ? `Parting: ${customization.parting}` : '',
          customization.lagosHairline ? `Lagos hairline: ${customization.lagosHairline}` : '',
          trimLace ? `Trim lace: ${trimLace}` : ''
        ].filter(Boolean).join(' • ');

        return `
        <div class="item-row">
          <strong>${it.name || it.title || 'Luxury Hair Unit'}</strong>
          ${it.selectedLength ? ` • ${it.selectedLength}` : ''}
          ${it.selectedLace ? ` (${it.selectedLace})` : ''}
          ${it.quantity ? ` × ${it.quantity}` : ' × 1'}
          <br>
          ${customDetails ? `<span style="color: #7A6E62; font-size: 12.5px;">${customDetails}</span><br>` : ''}
          ${customization.note ? `<span style="color: #7A6E62; font-size: 12.5px;">Note: ${customization.note}</span><br>` : ''}
          <span style="color: #7A6E62; font-size: 12.5px;">Price: ${formatMoney((it.price || 0) * (it.quantity || 1))}</span>
        </div>
        `;
      }).join('')}
    </div>
    ` : ''}

    ${orderNote ? `
    <div class="items-heading" style="margin-top: 20px;">Client Note</div>
    <div class="address-card">${orderNote}</div>
    ` : ''}

    <!-- Delivery Address -->
    ${shippingAddress ? `
    <div class="items-heading" style="margin-top: 20px;">Delivery Address</div>
    <div class="address-card">
      <strong>${shippingAddress.fullName || clientName}</strong><br>
      ${shippingAddress.address || ''}<br>
      ${shippingAddress.city || ''}${shippingAddress.state ? `, ${shippingAddress.state}` : ''} ${shippingAddress.postalCode || ''}<br>
      ${shippingAddress.country || 'United Kingdom'}
    </div>
    ` : ''}

    <div class="sign-off">
      House of Nina
    </div>
  </div>
</body>
</html>
  `.trim();

  const firstName = String(clientName || 'lovely').trim().split(' ')[0] || 'lovely';
  const customerSubject = `Order confirmed #${orderNumber}`;
  const replyToEmail = process.env.REPLY_TO_EMAIL || 'orders@houseofnina.co.uk';

  const customerItemsHtml = Array.isArray(items) && items.length > 0
    ? items.map((it) => {
        const customization = it.customization || {};
        const trimLace = customization.trimLace === 'Yes' ? 'Trim lace (+£5)' : customization.trimLace === 'No' ? 'Do not trim lace' : '';
        const customDetails = [
          customization.capSize ? `Cap: ${customization.capSize}` : '',
          customization.parting ? `Parting: ${customization.parting}` : '',
          customization.lagosHairline ? `Lagos hairline: ${customization.lagosHairline}` : '',
          trimLace ? `Trim lace: ${trimLace}` : ''
        ].filter(Boolean).join(' • ');
        return `
        <div style="font-size:13.5px;color:#3A302A;margin-bottom:10px;line-height:1.5;">
          <strong>${it.name || it.title || 'Luxury Hair Unit'}</strong>${it.selectedLength ? ` • ${it.selectedLength}` : ''}${it.selectedLace ? ` (${it.selectedLace})` : ''}${it.quantity ? ` × ${it.quantity}` : ' × 1'}<br/>
          ${customDetails ? `<span style="color:#7A6E62;font-size:12px;">${customDetails}</span><br/>` : ''}
          ${customization.note ? `<span style="color:#7A6E62;font-size:12px;">Note: ${customization.note}</span><br/>` : ''}
          <span style="color:#7A6E62;font-size:12.5px;">${formatMoney((it.price || 0) * (it.quantity || 1))}</span>
        </div>`;
      }).join('')
    : '';

  const customerHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${customerSubject}</title>
</head>
<body style="margin:0;padding:32px 20px;background-color:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1614;-webkit-font-smoothing:antialiased;">
  <div style="max-width:520px;margin:0 auto;">
    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#2E2520;">Hi ${firstName},</p>

    <p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:#2E2520;">
      Thank you for your order with <strong>House of Nina</strong>. We've received your order and our team is preparing it with care.
    </p>

    <div style="background-color:#FAF7F2;border-radius:10px;padding:18px 20px;margin:20px 0;">
      <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:#7A6E62;margin-bottom:4px;">Order Reference</div>
      <div style="font-size:18px;font-weight:700;color:#1C1614;font-family:'Courier New',Courier,monospace;letter-spacing:0.05em;margin-bottom:14px;">#${orderNumber}</div>
      <div style="font-size:13px;color:#4A3E39;margin-bottom:4px;">Payment: <strong>${paymentMethod}</strong></div>
      ${discount > 0 ? `<div style="font-size:13px;color:#2E7D32;margin-bottom:4px;">Discount${promoCode ? ` (${promoCode})` : ''}: <strong>-${formatMoney(discount)}</strong></div>` : ''}
      ${shippingCost > 0 ? `<div style="font-size:13px;color:#4A3E39;margin-bottom:4px;">Shipping: <strong>${formatMoney(shippingCost)}</strong></div>` : ''}
      <div style="font-size:14px;color:#1C1614;margin-top:8px;padding-top:8px;border-top:1px solid #EBE3D5;">Total Paid: <strong>${formatMoney(total)}</strong></div>
    </div>

    ${customerItemsHtml ? `
    <div style="margin-top:20px;">
      <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#7A6E62;margin-bottom:10px;">Your Order</div>
      ${customerItemsHtml}
    </div>
    ` : ''}

    ${shippingAddress ? `
    <div style="margin-top:18px;">
      <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#7A6E62;margin-bottom:8px;">Delivery Address</div>
      <div style="background-color:#FAF7F2;border-radius:10px;padding:14px 16px;font-size:13px;color:#4A3E39;line-height:1.55;">
        <strong>${shippingAddress.fullName || clientName}</strong><br/>
        ${shippingAddress.address || ''}<br/>
        ${shippingAddress.city || ''}${shippingAddress.state ? `, ${shippingAddress.state}` : ''} ${shippingAddress.postalCode || ''}<br/>
        ${shippingAddress.country || 'United Kingdom'}
      </div>
    </div>
    ` : ''}

    <p style="margin:22px 0 16px;font-size:13.5px;line-height:1.6;color:#4A3E39;">
      Keep your order reference (<strong>#${orderNumber}</strong>) handy. You can enter it anytime on our website to view live progress and dispatch details. We'll also email you your delivery company and tracking number the moment your parcel is dispatched.
    </p>

    <a href="https://www.houseofnina.co.uk/?track=${encodeURIComponent(orderNumber)}" target="_blank" style="display:inline-block;background-color:#1C1614;color:#FAF7F2 !important;padding:11px 22px;font-size:13px;font-weight:600;text-decoration:none;border-radius:999px;">Track Your Order</a>

    <p style="margin:26px 0 0;font-size:13px;color:#7A6E62;line-height:1.6;">
      Questions? Reply here or message us on <a href="https://wa.me/447776759731" style="color:#1C1614;text-decoration:underline;">WhatsApp</a>.<br/>
      With love, House of Nina
    </p>
  </div>
</body>
</html>
  `.trim();

  try {
    let ownerResult = null;
    let customerResult = null;

    // 1. Send store owner alert (unless previewCustomerOnly is requested)
    if (!previewCustomerOnly) {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [ownerRecipient],
          ...(customerEmail && String(customerEmail).includes('@') ? { reply_to: customerEmail } : {}),
          subject: subject,
          html: emailHtml
        })
      });
      ownerResult = await resendRes.json();
      if (!resendRes.ok) {
        console.warn('[Resend Order Notification Error]:', ownerResult);
      } else {
        console.log(`[House of Nina] Order notification email sent to ${ownerRecipient} (ID: ${ownerResult.id})`);
      }
    }

    // 2. Send customer order confirmation email
    if (customerEmail && String(customerEmail).includes('@')) {
      const custRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [customerEmail],
          reply_to: replyToEmail,
          subject: customerSubject,
          html: customerHtml
        })
      });
      customerResult = await custRes.json();
      if (!custRes.ok) {
        console.warn('[Resend Customer Order Confirmation Error]:', customerResult);
      } else {
        console.log(`[House of Nina] Customer order confirmation sent to ${customerEmail} (ID: ${customerResult.id})`);
      }
    }

    return res.status(200).json({
      success: true,
      provider: 'resend',
      orderNumber,
      ownerEmailId: ownerResult?.id || null,
      customerEmailId: customerResult?.id || null,
      customerRecipient: customerEmail || null
    });
  } catch (err) {
    console.error('[Resend Notification Exception]:', err);
    return res.status(500).json({ error: 'Failed to dispatch order notification email.' });
  }
}
