import Stripe from 'stripe';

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

  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecretKey) {
    return res.status(500).json({ 
      error: 'Stripe secret key not configured on server. Please set STRIPE_SECRET_KEY in environment variables.' 
    });
  }

  const stripe = new Stripe(stripeSecretKey);

  try {
    const { 
      cartItems = [], 
      shippingOption = {}, 
      customer = {}, 
      orderReference,
      currency = 'GBP',
      discount = 0,
      promoCode = '',
      selectedGift = '',
      orderNote = '',
      deliveryMethod = '',
      paymentMethodHint = ''
    } = req.body || {};

    // Calculate subtotal from items
    const subtotal = cartItems.reduce((acc, item) => {
      const price = Number(item.price || 0);
      const qty = Number(item.quantity || 1);
      return acc + (price * qty);
    }, 0);

    const shippingPrice = Number(shippingOption.price || 0);
    const discountAmount = Math.max(0, Number(discount || 0));
    const totalAmount = Math.max(0, subtotal - discountAmount + shippingPrice);

    // Minimum charge check (e.g. £0.50 minimum for Stripe)
    if (totalAmount <= 0) {
      return res.status(400).json({ error: 'Order total must be greater than zero.' });
    }

    // Stripe amount in lowest currency denomination (pence for GBP, cents for USD/EUR)
    const amountInMinorUnits = Math.round(totalAmount * 100);
    const cleanRef = orderReference || `HN-${Date.now().toString().slice(-5)}`;
    const customerName = String(customer.name || customer.fullName || '').trim();
    const customerEmail = String(customer.email || '').trim();
    const customerPhone = String(customer.phone || '').trim();
    const addr = customer.address || {};
    const line1 = String(addr.line1 || addr.address || '').trim();
    const city = String(addr.city || '').trim();
    const state = String(addr.state || '').trim();
    const postalCode = String(addr.postalCode || addr.postal_code || '').trim();
    const countryCode = String(addr.country || addr.countryCode || 'GB').trim().toUpperCase();
    const countryName = String(addr.countryName || '').trim();

    const paymentIntentPayload = {
      amount: amountInMinorUnits,
      currency: currency.toLowerCase(),
      automatic_payment_methods: {
        enabled: true
      },
      ...(customerEmail ? { receipt_email: customerEmail } : {}),
      ...(customerName && line1
        ? {
            shipping: {
              name: customerName,
              ...(customerPhone ? { phone: customerPhone } : {}),
              address: {
                line1,
                ...(city ? { city } : {}),
                ...(state ? { state } : {}),
                ...(postalCode ? { postal_code: postalCode } : {}),
                country: countryCode.length === 2 ? countryCode : 'GB'
              }
            }
          }
        : {}),
      metadata: {
        orderReference: cleanRef,
        customerName: customerName.slice(0, 200),
        customerEmail: customerEmail.slice(0, 200),
        customerPhone: customerPhone.slice(0, 60),
        shippingAddressLine1: line1.slice(0, 200),
        shippingCity: city.slice(0, 100),
        shippingState: state.slice(0, 100),
        shippingPostalCode: postalCode.slice(0, 40),
        shippingCountry: countryCode.slice(0, 10),
        shippingCountryName: countryName.slice(0, 80),
        deliveryMethod: String(deliveryMethod || shippingOption.name || '').slice(0, 140),
        subtotal: subtotal.toFixed(2),
        shippingCost: shippingPrice.toFixed(2),
        discount: discountAmount.toFixed(2),
        promoCode: String(promoCode || '').slice(0, 60),
        selectedGift: String(selectedGift || '').slice(0, 100),
        orderNote: String(orderNote || '').slice(0, 250),
        paymentMethodHint: String(paymentMethodHint || '').slice(0, 40),
        itemCount: String(cartItems.length)
      },
      description: `House of Nina Order ${cleanRef}`
    };

    // Create PaymentIntent with modern automated payment methods (Apple Pay, Google Pay, Cards, Klarna)
    const paymentIntent = await stripe.paymentIntents.create(paymentIntentPayload);

    return res.status(200).json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: totalAmount,
      currency: currency.toUpperCase()
    });
  } catch (error) {
    console.error('[House of Nina Stripe Error]:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to initialize payment intent with Stripe.' 
    });
  }
}
