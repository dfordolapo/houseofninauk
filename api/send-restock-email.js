/**
 * ============================================================================
 * HOUSE OF NINA: RESTOCK WAITLIST & BACK-IN-STOCK EMAIL API
 * ============================================================================
 * Clean, borderless editorial emails (no outward stroke or header stroke).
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
    clientName = 'lovely',
    productName = 'your saved piece',
    type = 'restock'
  } = req.body || {};

  if (!email || !String(email).includes('@')) {
    return res.status(400).json({ error: 'A valid subscriber email is required.' });
  }

  const firstName = String(clientName || 'lovely').trim().split(' ')[0] || 'lovely';
  const isSignup = type === 'signup';
  const subject = isSignup
    ? `You're on the list for ${productName}`
    : `She's back: ${productName}`;

  const emailHtml = isSignup
    ? `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:32px 20px;background:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1614;-webkit-font-smoothing:antialiased;">
  <div style="max-width:520px;margin:0 auto;">
    <p style="margin:0 0 18px;font-family:Georgia,serif;font-size:22px;font-weight:600;color:#1C1614;">House of Nina</p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#2E2520;">Hi ${firstName},</p>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#2E2520;">
      You're officially on the restock list for <strong>${productName}</strong>. Good taste takes a second — we'll drop you a note the moment it's back.
    </p>
    <p style="margin:26px 0 0;font-size:13.5px;color:#7A6E62;line-height:1.5;">
      With love,<br/>House of Nina
    </p>
  </div>
</body>
</html>`.trim()
    : `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:32px 20px;background:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1614;-webkit-font-smoothing:antialiased;">
  <div style="max-width:520px;margin:0 auto;">
    <p style="margin:0 0 18px;font-family:Georgia,serif;font-size:22px;font-weight:600;color:#1C1614;">House of Nina</p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#2E2520;">Hi ${firstName},</p>
    <p style="margin:0 0 22px;font-size:15px;line-height:1.65;color:#2E2520;">
      Good news — <strong>${productName}</strong> just landed back in stock. Grab yours before it disappears again.
    </p>
    <a href="https://houseofnina.co.uk" style="display:inline-block;padding:12px 24px;background:#1C1614;color:#FAF7F2;text-decoration:none;border-radius:999px;font-size:13px;font-weight:600;">
      Shop ${productName}
    </a>
    <p style="margin:28px 0 0;font-size:13.5px;color:#7A6E62;line-height:1.5;">
      With love,<br/>House of Nina
    </p>
  </div>
</body>
</html>`.trim();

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
            subject: `Restock Request: ${productName}`,
            html: `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1C1614;padding:16px 0;"><p style="margin:0 0 8px;font-size:15px;"><strong>${clientName}</strong> (${email}) asked to be alerted when <strong>${productName}</strong> is back in stock.</p></div>`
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
