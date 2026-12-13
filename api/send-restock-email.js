/**
 * ============================================================================
 * HOUSE OF NINA: RESTOCK WAITLIST & NEWSLETTER EMAIL API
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
  const isNewsletterSignup = type === 'signup' && /newsletter/i.test(String(productName || ''));
  const isRestockSignup = type === 'signup' && !isNewsletterSignup;
  const isRestockDrop = !isSignupType(type);

  const subject = isNewsletterSignup
    ? `Welcome to House of Nina`
    : isRestockSignup
      ? `You're on the list for ${productName}`
      : `She's back: ${productName}`;

  const emailHtml = isNewsletterSignup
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
    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#2E2520;">Hi ${firstName},</p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#2E2520;">
      Thank you for subscribing to House of Nina. You're in.
    </p>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#2E2520;">
      You'll be the first to hear about new arrivals, restocks, exclusive drops, and hair inspiration, beautifully curated and never spammy.
    </p>
    <a href="https://houseofnina.co.uk" style="display:inline-block;padding:12px 24px;background:#1C1614;color:#FAF7F2;text-decoration:none;border-radius:999px;font-size:13px;font-weight:600;">
      Explore the collection
    </a>
    <p style="margin:28px 0 0;font-size:13.5px;color:#7A6E62;line-height:1.5;">
      With love,<br/>House of Nina
    </p>
  </div>
</body>
</html>`.trim()
    : isRestockSignup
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
    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#2E2520;">Hi ${firstName},</p>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#2E2520;">
      You're officially on the restock list for <strong>${productName}</strong>. We'll email you the moment it's back.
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
    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#2E2520;">Hi ${firstName},</p>
    <p style="margin:0 0 22px;font-size:15px;line-height:1.65;color:#2E2520;">
      Good news! <strong>${productName}</strong> is back in stock. Grab yours before it disappears again.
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
      const replyToEmail = process.env.REPLY_TO_EMAIL || process.env.ORDER_ALERT_EMAIL || 'houseofnina2026@gmail.com';
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [email],
          reply_to: replyToEmail,
          subject,
          html: emailHtml
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return res.status(502).json({ error: data?.message || 'Resend email failed.' });
      }

      if (isNewsletterSignup || isRestockSignup) {
        const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || 'houseofnina2026@gmail.com';
        const adminSubject = isNewsletterSignup
          ? `New newsletter subscriber: ${email}`
          : `Restock request: ${productName}`;
        const adminHtml = isNewsletterSignup
          ? `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1C1614;padding:16px 0;"><p style="margin:0 0 8px;font-size:15px;"><strong>${clientName}</strong> (${email}) subscribed to the House of Nina newsletter.</p></div>`
          : `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1C1614;padding:16px 0;"><p style="margin:0 0 8px;font-size:15px;"><strong>${clientName}</strong> (${email}) asked to be notified when <strong>${productName}</strong> is back in stock.</p></div>`;
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [adminEmail],
            subject: adminSubject,
            html: adminHtml
          })
        }).catch(() => {});
      }

      return res.status(200).json({ ok: true, id: data?.id || null, mode: 'resend' });
    } catch (err) {
      return res.status(500).json({ error: err?.message || 'Failed to send email.' });
    }
  }

  return res.status(200).json({ ok: true, mode: 'simulated' });
}

function isSignupType(type) {
  return type === 'signup' || type === 'newsletter_signup';
}
