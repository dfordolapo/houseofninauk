import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

const COUNTRY_NAME_MAP = {
  GB: 'United Kingdom',
  US: 'United States',
  CA: 'Canada',
  IE: 'Ireland',
  FR: 'France',
  DE: 'Germany',
  NL: 'Netherlands',
  BE: 'Belgium',
  ES: 'Spain',
  IT: 'Italy',
  PT: 'Portugal',
  AT: 'Austria',
  CH: 'Switzerland',
  SE: 'Sweden',
  NO: 'Norway',
  DK: 'Denmark',
  PL: 'Poland',
  AU: 'Australia',
  NZ: 'New Zealand',
  NG: 'Nigeria',
  GH: 'Ghana',
  ZA: 'South Africa',
  AE: 'United Arab Emirates'
};

function isPlaceholderName(name) {
  const clean = String(name || '').trim().toLowerCase();
  return !clean || clean === 'client' || clean === 'valued client';
}

function isPlaceholderEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  return !clean || clean === 'client@houseofnina.co.uk';
}

function resolvePaymentMethodFromIntent(pi) {
  const charge = pi?.latest_charge && typeof pi.latest_charge === 'object' ? pi.latest_charge : null;
  const pm = pi?.payment_method && typeof pi.payment_method === 'object' ? pi.payment_method : null;
  const details = charge?.payment_method_details || null;
  const rawType = String(details?.type || pm?.type || pi?.metadata?.paymentMethodHint || '').toLowerCase();

  if (rawType === 'klarna') {
    return { key: 'klarna', label: 'Klarna Pay in 3' };
  }
  if (rawType === 'revolut_pay' || rawType === 'revolut') {
    return { key: 'revolut', label: 'Revolut Pay' };
  }
  if (rawType === 'card') {
    const cardDetails = details?.card || pm?.card || {};
    const walletType = String(cardDetails?.wallet?.type || '').toLowerCase();
    if (walletType === 'apple_pay') {
      return { key: 'apple_pay', label: 'Apple Pay' };
    }
    if (walletType === 'google_pay') {
      return { key: 'google_pay', label: 'Google Pay' };
    }
    const brand = cardDetails.brand
      ? cardDetails.brand.charAt(0).toUpperCase() + cardDetails.brand.slice(1)
      : 'Card';
    const last4 = cardDetails.last4 ? ` •••• ${cardDetails.last4}` : '';
    return { key: 'card', label: `${brand}${last4}` };
  }
  if (rawType === 'apple_pay') return { key: 'apple_pay', label: 'Apple Pay' };
  if (rawType === 'google_pay') return { key: 'google_pay', label: 'Google Pay' };
  if (rawType === 'link') return { key: 'link', label: 'Stripe Link' };
  if (rawType === 'ideal') return { key: 'ideal', label: 'iDEAL' };
  if (rawType === 'bancontact') return { key: 'bancontact', label: 'Bancontact' };
  if (rawType === 'eps') return { key: 'eps', label: 'EPS' };
  if (rawType === 'blik') return { key: 'blik', label: 'BLIK' };
  if (rawType === 'mb_way' || rawType === 'mbway') return { key: 'mbway', label: 'MB WAY' };
  if (rawType === 'satispay') return { key: 'satispay', label: 'Satispay' };
  if (rawType) {
    return { key: rawType, label: rawType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) };
  }
  return { key: 'card', label: 'Stripe Verified Payment' };
}

function extractCustomerFromIntent(pi) {
  const charge = pi?.latest_charge && typeof pi.latest_charge === 'object' ? pi.latest_charge : null;
  const pm = pi?.payment_method && typeof pi.payment_method === 'object' ? pi.payment_method : null;
  const billing = charge?.billing_details || pm?.billing_details || {};
  const pmBilling = pm?.billing_details || {};
  const shipping = pi?.shipping || charge?.shipping || {};
  const meta = pi?.metadata || {};

  const pickName = (...candidates) => {
    for (const c of candidates) {
      if (c && !isPlaceholderName(c)) return String(c).trim();
    }
    return '';
  };

  const pickEmail = (...candidates) => {
    for (const c of candidates) {
      if (c && !isPlaceholderEmail(c)) return String(c).trim();
    }
    return '';
  };

  const line1 = shipping.address?.line1 || billing.address?.line1 || pmBilling.address?.line1 || meta.shippingAddressLine1 || '';
  const line2 = shipping.address?.line2 || billing.address?.line2 || pmBilling.address?.line2 || meta.shippingAddressLine2 || '';
  const address = [line1, line2].filter(Boolean).join(', ');
  const city = shipping.address?.city || billing.address?.city || pmBilling.address?.city || meta.shippingCity || '';
  const state = shipping.address?.state || billing.address?.state || pmBilling.address?.state || meta.shippingState || '';
  const postalCode = shipping.address?.postal_code || billing.address?.postal_code || pmBilling.address?.postal_code || meta.shippingPostalCode || '';
  const countryCode = String(
    shipping.address?.country || billing.address?.country || pmBilling.address?.country || meta.shippingCountry || 'GB'
  ).toUpperCase();
  const country = meta.shippingCountryName || COUNTRY_NAME_MAP[countryCode] || countryCode || 'United Kingdom';

  return {
    fullName: pickName(shipping.name, billing.name, pmBilling.name, meta.customerName),
    email: pickEmail(billing.email, pmBilling.email, pi?.receipt_email, meta.customerEmail),
    phone: String(shipping.phone || billing.phone || pmBilling.phone || meta.customerPhone || '').trim(),
    address,
    city,
    state,
    postalCode,
    country,
    countryCode
  };
}

function mergeOrderUpdatesFromIntent(existingRow, pi) {
  const extracted = extractCustomerFromIntent(pi);
  const pm = resolvePaymentMethodFromIntent(pi);
  const existingAddr = (existingRow?.shipping_address && typeof existingRow.shipping_address === 'object')
    ? existingRow.shipping_address
    : {};

  const mergedFullName = !isPlaceholderName(existingRow?.client_name)
    ? existingRow.client_name
    : (extracted.fullName || existingRow?.client_name || 'Client');

  const mergedEmail = !isPlaceholderEmail(existingRow?.email)
    ? existingRow.email
    : (extracted.email || existingRow?.email || '');

  const mergedPhone = existingRow?.phone || extracted.phone || existingAddr.phone || null;

  const mergedAddress = {
    ...existingAddr,
    fullName: !isPlaceholderName(existingAddr.fullName) ? existingAddr.fullName : (extracted.fullName || mergedFullName),
    email: !isPlaceholderEmail(existingAddr.email) ? existingAddr.email : (extracted.email || mergedEmail),
    phone: existingAddr.phone || extracted.phone || '',
    address: existingAddr.address || existingAddr.line1 || extracted.address || '',
    city: existingAddr.city || extracted.city || '',
    state: existingAddr.state || extracted.state || '',
    postalCode: existingAddr.postalCode || existingAddr.postal_code || extracted.postalCode || '',
    country: existingAddr.country || extracted.country || 'United Kingdom',
    countryCode: existingAddr.countryCode || extracted.countryCode || 'GB'
  };

  const updates = {
    client_name: mergedFullName,
    email: mergedEmail,
    phone: mergedPhone,
    shipping_address: mergedAddress,
    payment_method: pm.label,
    stripe_payment_intent_id: pi.id,
    updated_at: new Date().toISOString()
  };

  if (pi.status === 'succeeded' && existingRow?.payment_status !== 'paid') {
    updates.payment_status = 'paid';
  }

  return { updates, extracted, paymentMethod: pm };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecretKey) {
    return res.status(500).json({ error: 'STRIPE_SECRET_KEY is not configured.' });
  }

  const stripe = new Stripe(stripeSecretKey);
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const supabase = (supabaseUrl && supabaseKey) ? createClient(supabaseUrl, supabaseKey) : null;

  try {
    const body = req.method === 'POST' ? (req.body || {}) : {};
    const paymentIntentId = body.paymentIntentId || req.query?.payment_intent_id || req.query?.paymentIntentId || '';
    const reference = body.reference || req.query?.reference || '';
    const orderId = body.orderId || '';
    const reconcileAll = Boolean(body.reconcileAll || req.query?.reconcileAll === 'true');
    const updateDb = body.updateDb !== false;

    // Mode 1: Reconcile recent Supabase orders against Stripe PaymentIntents
    if (reconcileAll) {
      if (!supabase) {
        return res.status(500).json({ error: 'Supabase is not configured on server.' });
      }

      const { data: rows, error: fetchErr } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (fetchErr) {
        return res.status(500).json({ error: fetchErr.message });
      }

      const activeRows = (rows || []).filter(
        (r) => String(r?.fulfillment_status || '').toLowerCase() !== 'deleted'
      );

      let recentIntents = null;
      const repaired = [];
      const diagnostics = [];

      for (const row of activeRows) {
        let pi = null;
        let retrieveError = null;
        if (row.stripe_payment_intent_id) {
          try {
            pi = await stripe.paymentIntents.retrieve(row.stripe_payment_intent_id, {
              expand: ['latest_charge', 'payment_method']
            });
          } catch (e) {
            retrieveError = e.message;
            console.warn(`[sync-stripe-order] Could not retrieve ${row.stripe_payment_intent_id}:`, e.message);
          }
        }
        if (!pi) {
          // Fallback: match by metadata.orderReference, or succeeded intent near order timestamp
          if (!recentIntents) {
            const list = await stripe.paymentIntents.list({
              limit: 30,
              expand: ['data.latest_charge', 'data.payment_method']
            });
            recentIntents = list.data || [];
          }
          const rowTime = row.created_at ? new Date(row.created_at).getTime() : 0;
          const rowAmountMinor = Math.round(Number(row.total_amount || 0) * 100);
          pi = recentIntents.find((candidate) => {
            if (candidate.metadata?.orderReference && candidate.metadata.orderReference === row.reference) {
              return true;
            }
            if (candidate.status === 'succeeded' && rowTime) {
              const piTime = (candidate.created || 0) * 1000;
              const withinWindow = Math.abs(piTime - rowTime) <= 60 * 60 * 1000;
              const exactOrCloseAmount =
                candidate.amount === rowAmountMinor ||
                Math.abs((candidate.amount || 0) - rowAmountMinor) <= 3000;
              return withinWindow && exactOrCloseAmount;
            }
            return false;
          }) || null;
        }

        if (!pi) {
          diagnostics.push({
            reference: row.reference,
            hasStripePiId: Boolean(row.stripe_payment_intent_id),
            piMatched: false,
            retrieveError,
            rowPaymentMethod: row.payment_method,
            hasName: !isPlaceholderName(row.client_name),
            hasEmail: !isPlaceholderEmail(row.email),
            hasAddress: Boolean(row.shipping_address?.address || row.shipping_address?.line1)
          });
          continue;
        }

        const { updates, extracted, paymentMethod } = mergeOrderUpdatesFromIntent(row, pi);
        const existingAddr = row.shipping_address || {};
        const needsUpdate =
          updates.client_name !== row.client_name ||
          updates.email !== row.email ||
          (updates.phone && updates.phone !== row.phone) ||
          updates.payment_method !== row.payment_method ||
          updates.stripe_payment_intent_id !== row.stripe_payment_intent_id ||
          (updates.shipping_address?.address && updates.shipping_address.address !== (existingAddr.address || existingAddr.line1)) ||
          (updates.shipping_address?.city && updates.shipping_address.city !== existingAddr.city) ||
          (updates.shipping_address?.postalCode && updates.shipping_address.postalCode !== (existingAddr.postalCode || existingAddr.postal_code));

        let updateError = null;
        let didRepair = false;

        if (needsUpdate) {
          let { data: updatedRow, error: updErr } = await supabase
            .from('orders')
            .update(updates)
            .eq('id', row.id)
            .select()
            .single();

          if (updErr) {
            const { updated_at: _omit, ...withoutUpdatedAt } = updates;
            const retry = await supabase
              .from('orders')
              .update(withoutUpdatedAt)
              .eq('id', row.id)
              .select()
              .single();
            updatedRow = retry.data;
            updErr = retry.error;
          }

          if (updErr) {
            updateError = updErr.message;
          } else if (updatedRow) {
            didRepair = true;
            repaired.push({
              id: updatedRow.id,
              reference: updatedRow.reference,
              payment_method: updatedRow.payment_method,
              hasName: !isPlaceholderName(updatedRow.client_name),
              hasEmail: !isPlaceholderEmail(updatedRow.email),
              hasAddress: Boolean(updatedRow.shipping_address?.address || updatedRow.shipping_address?.line1),
              hasCity: Boolean(updatedRow.shipping_address?.city),
              hasPostalCode: Boolean(updatedRow.shipping_address?.postalCode)
            });
          }
        }

        diagnostics.push({
          reference: row.reference,
          hasStripePiId: Boolean(row.stripe_payment_intent_id),
          piMatched: true,
          piStatus: pi.status,
          piPaymentMethod: paymentMethod.label,
          rowPaymentMethod: didRepair ? updates.payment_method : row.payment_method,
          needsUpdate,
          didRepair,
          updateError,
          hasName: !isPlaceholderName(didRepair ? updates.client_name : row.client_name),
          hasEmail: !isPlaceholderEmail(didRepair ? updates.email : row.email),
          hasAddress: Boolean((didRepair ? updates.shipping_address : existingAddr)?.address || (didRepair ? updates.shipping_address : existingAddr)?.line1),
          hasCity: Boolean((didRepair ? updates.shipping_address : existingAddr)?.city),
          hasPostalCode: Boolean((didRepair ? updates.shipping_address : existingAddr)?.postalCode || (didRepair ? updates.shipping_address : existingAddr)?.postal_code),
          extractedHasName: Boolean(extracted.fullName),
          extractedHasEmail: Boolean(extracted.email),
          extractedHasAddress: Boolean(extracted.address)
        });
      }

      return res.status(200).json({ ok: true, checked: activeRows.length, repairedCount: repaired.length, repaired, diagnostics });
    }

    // Mode 2: Retrieve (and optionally repair) a single Stripe PaymentIntent
    if (!paymentIntentId) {
      return res.status(400).json({ error: 'paymentIntentId is required.' });
    }

    const pi = await stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ['latest_charge', 'payment_method']
    });

    const customer = extractCustomerFromIntent(pi);
    const paymentMethod = resolvePaymentMethodFromIntent(pi);
    const meta = pi.metadata || {};

    let updatedRow = null;
    if (supabase && updateDb && (orderId || reference)) {
      const lookup = orderId
        ? supabase.from('orders').select('*').eq('id', orderId).maybeSingle()
        : supabase.from('orders').select('*').eq('reference', reference).maybeSingle();
      const { data: existingRow } = await lookup;

      if (existingRow) {
        const { updates } = mergeOrderUpdatesFromIntent(existingRow, pi);
        const { data: saved } = await supabase
          .from('orders')
          .update(updates)
          .eq('id', existingRow.id)
          .select()
          .single();
        updatedRow = saved || null;
      }
    }

    return res.status(200).json({
      ok: true,
      paymentIntentId: pi.id,
      status: pi.status,
      amount: (pi.amount || 0) / 100,
      currency: String(pi.currency || 'gbp').toUpperCase(),
      orderReference: meta.orderReference || reference || '',
      paymentMethodKey: paymentMethod.key,
      paymentMethodLabel: paymentMethod.label,
      customer,
      deliveryMethod: meta.deliveryMethod || '',
      subtotal: meta.subtotal ? Number(meta.subtotal) : null,
      shippingCost: meta.shippingCost ? Number(meta.shippingCost) : null,
      discount: meta.discount ? Number(meta.discount) : null,
      promoCode: meta.promoCode || null,
      selectedGift: meta.selectedGift || null,
      orderNote: meta.orderNote || null,
      updatedRow
    });
  } catch (err) {
    console.error('[House of Nina sync-stripe-order error]:', err);
    return res.status(500).json({ error: err?.message || 'Could not sync Stripe order.' });
  }
}
