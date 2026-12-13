/**
 * ============================================================================
 * HOUSE OF NINA: RESEND INBOUND EMAIL AUTO-FORWARDER WEBHOOK
 * ============================================================================
 * Receives Resend `email.received` webhook events for orders@houseofnina.co.uk,
 * fetches the full received email body via Resend Receiving API, and forwards
 * it straight to houseofnina2026@gmail.com with reply_to set to the sender.
 * ============================================================================
 */

function extractEmailAddress(raw = '') {
  const str = String(raw || '').trim();
  const match = str.match(/<([^>]+)>/);
  return (match ? match[1] : str).trim().toLowerCase();
}

function escapeHtml(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, svix-id, svix-timestamp, svix-signature');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      service: 'House of Nina Resend Inbound Forwarder',
      forwardTo: process.env.ORDER_ALERT_EMAIL || 'houseofnina2026@gmail.com'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return res.status(500).json({ error: 'RESEND_API_KEY is not configured.' });
  }

  try {
    const event = req.body || {};
    if (event.type && event.type !== 'email.received') {
      return res.status(200).json({ ok: true, ignored: true, type: event.type });
    }

    const data = event.data || event;
    const emailId = data.email_id || data.id || '';
    const originalFrom = data.from || 'Unknown Sender';
    const senderAddress = extractEmailAddress(originalFrom);
    const originalTo = Array.isArray(data.to) ? data.to.join(', ') : (data.to || 'orders@houseofnina.co.uk');
    const originalSubject = data.subject || '(No Subject)';

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'House of Nina <orders@houseofnina.co.uk>';
    const ownAddress = extractEmailAddress(fromEmail);
    const forwardTo = process.env.ORDER_ALERT_EMAIL || 'houseofnina2026@gmail.com';

    // Loop protection: ignore messages sent by our own system address
    if (senderAddress && senderAddress === ownAddress) {
      return res.status(200).json({ ok: true, ignored: true, reason: 'self_sender_loop_guard' });
    }

    // Fetch full received email content (html / text) from Resend Receiving API
    let receivedHtml = data.html || '';
    let receivedText = data.text || '';

    if (emailId && !receivedHtml && !receivedText) {
      try {
        const fetchRes = await fetch(`https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json'
          }
        });
        if (fetchRes.ok) {
          const fullEmail = await fetchRes.json();
          receivedHtml = fullEmail.html || '';
          receivedText = fullEmail.text || '';
        } else {
          console.warn('[Resend Inbound] Could not fetch full email body:', fetchRes.status);
        }
      } catch (fetchErr) {
        console.warn('[Resend Inbound] Error fetching full email body:', fetchErr);
      }
    }

    const bodyContent = receivedHtml
      ? receivedHtml
      : `<div style="white-space:pre-wrap;font-size:14px;line-height:1.6;color:#1C1614;">${escapeHtml(receivedText || '(Empty message body)')}</div>`;

    const forwardedHtml = `
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1614;">
  <div style="background:#FAF7F2;border-radius:8px;padding:12px 14px;margin-bottom:18px;font-size:12.5px;color:#4A3E39;line-height:1.5;">
    <div><strong>From:</strong> ${escapeHtml(originalFrom)}</div>
    <div><strong>To:</strong> ${escapeHtml(originalTo)}</div>
    <div><strong>Subject:</strong> ${escapeHtml(originalSubject)}</div>
  </div>
  <div>${bodyContent}</div>
</div>
    `.trim();

    const forwardRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [forwardTo],
        ...(senderAddress && senderAddress.includes('@') ? { reply_to: senderAddress } : {}),
        subject: `Fwd: ${originalSubject}`,
        html: forwardedHtml
      })
    });

    const forwardData = await forwardRes.json().catch(() => ({}));
    if (!forwardRes.ok) {
      console.error('[Resend Inbound Forward Error]:', forwardData);
      return res.status(502).json({ error: forwardData?.message || 'Failed to forward inbound email.' });
    }

    console.log(`[House of Nina] Forwarded inbound email from ${originalFrom} to ${forwardTo} (ID: ${forwardData.id})`);
    return res.status(200).json({
      ok: true,
      forwardedId: forwardData.id,
      forwardTo,
      replyTo: senderAddress
    });
  } catch (err) {
    console.error('[Resend Inbound Exception]:', err);
    return res.status(500).json({ error: err?.message || 'Inbound webhook error.' });
  }
}
