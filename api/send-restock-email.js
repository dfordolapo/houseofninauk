/**
 * ============================================================================
 * HOUSE OF NINA: INDIVIDUAL RESTOCK ALERT EMAIL API
 * ============================================================================
 * Sends a bespoke back-in-stock notification email to a single waitlisted
 * client for the specific item they requested.
 * ============================================================================
 */

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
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
    email,
    clientName = 'Valued Client',
    productName = 'Your Saved House of Nina Piece',
    type = 'restock'
  } = req.body || {};

  if (!email || !String(email).includes('@')) {
    return res.status(400).json({ error: 'A valid subscriber email is required.' });
  }

  const isSignup = type === 'signup';
  const subject = isSignup
    ? `Restock Waitlist Confirmed: ${productName} — House of Nina`
    : `Back in Stock: ${productName} — House of Nina`;

  const emailHtml = isSignup
    ? `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#F8F5F0;font-family:Georgia,serif;color:#1C1614;">
  <div style="max-width:560px;margin:24px auto;background:#FFFFFF;border:1px solid #E8DFD1;border-radius:14px;padding:28px;">
    <p style="margin:0 0 12px;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#8A6A2F;">House of Nina • Restock Waitlist</p>
    <h1 style="margin:0 0 14px;font-size:22px;font-weight:600;color:#1C1614;">You're on the list for ${productName}.</h1>
    <p style="margin:0 0 18px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#4B4037;">
      Hello ${clientName},<br/><br/>
      Thank you for joining the restock waitlist for <strong>${productName}</strong>. We'll email you as soon as it returns to stock.
    </p>
    <a href="https://houseofnina.co.uk" style="display:inline-block;padding:12px 22px;background:#1C1614;color:#F8F5F0;text-decoration:none;border-radius:999px;font-family:Arial,sans-serif;font-size:13px;font-weight:600;">
      Explore House of Nina
    </a>
  </div>
</body>
</html>
    `.trim()
    : `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#F8F5F0;font-family:Georgia,serif;color:#1C1614;">
  <div style="max-width:560px;margin:24px auto;background:#FFFFFF;border:1px solid #E8DFD1;border-radius:14px;padding:28px;">
    <p style="margin:0 0 12px;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#8A6A2F;">House of Nina • Restock Alert</p>
    <h1 style="margin:0 0 14px;font-size:22px;font-weight:600;color:#1C1614;">${productName} is back in stock.</h1>
    <p style="margin:0 0 18px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#4B4037;">
      Hello ${clientName},<br/><br/>
      Good news — the piece you requested a restock alert for (<strong>${productName}</strong>) is now available in limited quantities.
    </p>
    <a href="https://houseofnina.co.uk" style="display:inline-block;padding:12px 22px;background:#1C1614;color:#F8F5F0;text-decoration:none;border-radius:999px;font-family:Arial,sans-serif;font-size:13px;font-weight:600;">
      Shop Now on House of Nina
    </a>
  </div>
</body>
</html>
  `.trim();

  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey) {
    try {
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'House of Nina <orders@houseofnina.co.uk>';
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [email],
          subject,
          html: emailHtml
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return res.status(502).json({ error: data?.message || 'Resend email failed.' });
      }

      if (isSignup) {
        const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || 'houseofnina2026@gmail.com';
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [adminEmail],
            subject: `New Restock Request: ${productName}`,
            html: `<p><strong>${clientName}</strong> (${email}) requested a restock alert for <strong>${productName}</strong>.</p>`
          })
        }).catch(() => {});
      }

      return res.status(200).json({ ok: true, id: data?.id || null, mode: 'resend' });
    } catch (err) {
      return res.status(500).json({ error: err?.message || 'Failed to send restock email.' });
    }
  }

  return res.status(200).json({ ok: true, mode: 'simulated' });
}
