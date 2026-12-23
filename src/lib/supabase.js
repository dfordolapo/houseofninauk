import { createClient } from '@supabase/supabase-js';
import {
  fileToWebpFile,
  videoFileToWebm,
  getVideoMetadata,
  MAX_PRODUCT_VIDEO_DURATION_SEC
} from './webpMedia';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('your-project-ref')
);

export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: true },
      realtime: { params: { eventsPerSecond: 10 } }
    })
  : null;

// ============================================================================
// ORDERS API
// ============================================================================

/**
 * Persists a new customer order to Supabase.
 * Falls back to localStorage if Supabase is not configured yet.
 */
export async function createOrderInDb(orderPayload) {
  if (!isSupabaseConfigured || !supabase) {
    console.info('[House of Nina] Supabase credentials not set; persisting order locally.');
    return { data: orderPayload, error: null, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .insert([
        {
          reference: orderPayload.reference || orderPayload.orderNumber || orderPayload.orderId || orderPayload.id || `HN-${Math.floor(1000 + Math.random() * 9000)}`,
          client_name: orderPayload.client_name || orderPayload.customer?.fullName || orderPayload.customer?.name || 'Valued Client',
          email: orderPayload.email || orderPayload.customer?.email || 'client@houseofnina.co.uk',
          phone: orderPayload.phone || orderPayload.customer?.phone || null,
          shipping_address: orderPayload.shipping_address || orderPayload.customer || orderPayload.shipping || {},
          cart_items: orderPayload.cart_items || orderPayload.items || [],
          subtotal: Number(orderPayload.subtotal || orderPayload.pricing?.subtotal || 0),
          shipping_fee: Number(orderPayload.shipping_fee || orderPayload.shippingCost || orderPayload.pricing?.shipping || 0),
          total_amount: Number(orderPayload.total_amount || orderPayload.total || orderPayload.pricing?.total || 0),
          currency: orderPayload.currency || 'GBP',
          payment_method: orderPayload.payment_method || orderPayload.paymentMethod || 'card',
          payment_status: orderPayload.payment_status || 'paid',
          stripe_payment_intent_id: orderPayload.stripe_payment_intent_id || null,
          fulfillment_status: orderPayload.fulfillment_status || 'Confirmed',
          tracking_number: orderPayload.tracking_number || orderPayload.trackingNumber || null,
          notes: orderPayload.notes || null
        }
      ])
      .select()
      .single();

    if (error) {
      console.warn('[House of Nina] Supabase insert failed, falling back:', error.message);
      return { data: orderPayload, error, source: 'fallback' };
    }

    return { data, error: null, source: 'supabase' };
  } catch (err) {
    console.error('[House of Nina] Order creation exception:', err);
    return { data: orderPayload, error: err, source: 'fallback' };
  }
}

/**
 * Fetches all store orders for the Admin Dashboard.
 */
export async function fetchOrdersFromDb() {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: new Error('Supabase not configured'), source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    const visible = Array.isArray(data)
      ? data.filter(o => String(o?.fulfillment_status || '').toLowerCase() !== 'deleted')
      : data;

    return { data: visible, error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

/**
 * Updates order lifeline status, tracking number, or notes.
 */
export async function updateOrderInDb(referenceOrId, updates) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: null, source: 'local' };
  }

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(referenceOrId);
    const query = supabase.from('orders').update(updates);
    const { data, error } = isUuid 
      ? await query.eq('id', referenceOrId).select().single()
      : await query.eq('reference', referenceOrId).select().single();

    return { data, error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

/**
 * Permanently deletes an order from Supabase by UUID or HN-* reference.
 */
export async function deleteOrderInDb(referenceOrId) {
  if (!isSupabaseConfigured || !supabase || !referenceOrId) {
    return { data: null, error: null, source: 'local' };
  }

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(referenceOrId);
    const delQuery = supabase.from('orders').delete();
    const { data: deletedRows, error: delError } = isUuid
      ? await delQuery.eq('id', referenceOrId).select('id')
      : await delQuery.eq('reference', referenceOrId).select('id');

    // If hard DELETE succeeded and removed the row, we're done
    if (!delError && Array.isArray(deletedRows) && deletedRows.length > 0) {
      return { data: deletedRows, error: null, source: 'supabase' };
    }

    // Fallback when Supabase RLS has no DELETE policy on orders: mark as deleted via UPDATE
    const updQuery = supabase.from('orders').update({ fulfillment_status: 'deleted' });
    const { data: updatedRows, error: updError } = isUuid
      ? await updQuery.eq('id', referenceOrId).select('id')
      : await updQuery.eq('reference', referenceOrId).select('id');

    return { data: updatedRows, error: updError || delError, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

/**
 * Looks up an order by customer reference for the Track Order Concierge modal.
 */
export async function lookupOrderByReference(reference) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: null, source: 'local' };
  }

  try {
    const cleanRef = reference.trim().toUpperCase();
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .ilike('reference', cleanRef)
      .maybeSingle();

    if (data && String(data.fulfillment_status || '').toLowerCase() === 'deleted') {
      return { data: null, error: null, source: 'supabase' };
    }

    return { data, error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

/**
 * Looks up all non-deleted orders for a customer email address (used by My Orders modal).
 */
export async function lookupOrdersByEmail(email) {
  if (!isSupabaseConfigured || !supabase || !email) {
    return { data: [], error: null, source: 'local' };
  }

  try {
    const cleanEmail = String(email).trim().toLowerCase();
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .ilike('email', cleanEmail)
      .order('created_at', { ascending: false })
      .limit(20);

    const visible = Array.isArray(data)
      ? data.filter(o => String(o?.fulfillment_status || '').toLowerCase() !== 'deleted')
      : [];

    return { data: visible, error, source: 'supabase' };
  } catch (err) {
    return { data: [], error: err, source: 'fallback' };
  }
}

// ============================================================================
// SHIPPING RATES & SETTINGS API
// ============================================================================

/**
 * Fetches live shipping rates from Supabase.
 */
export async function fetchShippingRatesFromDb() {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: null, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('shipping_rates')
      .select('*')
      .order('price', { ascending: true });

    return { data, error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

/**
 * Updates a shipping rate in Supabase.
 */
export async function updateShippingRateInDb(code, updates) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: null, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('shipping_rates')
      .update(updates)
      .eq('code', code)
      .select()
      .single();

    return { data, error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

// ============================================================================
// REVIEWS (public submissions are always created as 'pending')
// ============================================================================

function toDbReview(review) {
  return {
    id: review.id,
    product_id: review.productId || null,
    product_name: review.productName || null,
    client: review.client || review.author || 'House of Nina Client',
    author: review.author || review.client || 'House of Nina Client',
    rating: Number(review.rating) || 5,
    text: review.text || '',
    date: review.date || new Date().toISOString().split('T')[0],
    status: review.status || 'pending',
    verified: Boolean(review.verified)
  };
}

function fromDbReview(row) {
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    client: row.client,
    author: row.author || row.client,
    rating: Number(row.rating) || 5,
    text: row.text,
    date: row.date,
    status: row.status,
    verified: Boolean(row.verified),
    time: row.time || null
  };
}

export async function submitReviewInDb(review) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: { ...review, status: 'pending' }, error: null, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('reviews')
      .insert([toDbReview({ ...review, status: 'pending' })])
      .select()
      .single();

    return { data: error ? null : fromDbReview(data), error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

export async function upsertReviewInDb(review) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: review, error: null, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('reviews')
      .upsert(toDbReview(review), { onConflict: 'id' })
      .select()
      .single();

    return { data: error ? null : fromDbReview(data), error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

export async function fetchReviewsFromDb({ productId, statuses } = {}) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: null, source: 'local' };
  }

  try {
    let query = supabase.from('reviews').select('*').order('created_at', { ascending: false });
    if (productId) query = query.eq('product_id', productId);
    if (statuses && statuses.length) query = query.in('status', statuses);
    const { data, error } = await query;
    return { data: error ? null : data.map(fromDbReview), error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

export async function updateReviewStatusInDb(id, status) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: null, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('reviews')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    return { data: error ? null : fromDbReview(data), error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

export async function deleteReviewInDb(id) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: null, source: 'local' };
  }

  try {
    const { error } = await supabase.from('reviews').delete().eq('id', id);
    return { data: null, error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

// ============================================================================
// PRODUCTS & IMAGE STORAGE
// ============================================================================

function toDbProduct(product) {
  return {
    id: product.id,
    name: product.name,
    category: product.category || product.categoryName || 'Wigs',
    price: Number(product.price) || 0,
    stock_count: Number(product.stockCount) || 0,
    in_stock: product.inStock !== false,
    image: product.image || null,
    images: product.images || (product.image ? [product.image] : []),
    description: product.description || null,
    details: product.details || [],
    tag: product.tag || null,
    options: {
      ...(product.options || {}),
      ...(product.video ? { video: product.video } : {})
    },
    rating: Number(product.rating) || 5,
    reviews_count: Number(product.reviewsCount) || 0,
    is_active: product.isActive !== false && product.inStock !== false
  };
}

function fromDbProduct(row) {
  return {
    id: row.id,
    name: row.name,
    categoryName: row.category,
    category: row.category,
    price: Number(row.price),
    stockCount: Number(row.stock_count),
    inStock: Boolean(row.in_stock),
    image: row.image,
    images: row.images || (row.image ? [row.image] : []),
    video: row.video || row.options?.video || '',
    description: row.description || '',
    details: row.details || [],
    tag: row.tag || '',
    options: row.options || {},
    rating: Number(row.rating) || 5,
    reviewsCount: Number(row.reviews_count) || 0,
    isActive: Boolean(row.is_active)
  };
}

export async function fetchProductsFromDb() {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: null, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });
    return { data: error ? null : data.map(fromDbProduct), error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

export async function upsertProductInDb(product) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: product, error: null, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .upsert(toDbProduct(product), { onConflict: 'id' })
      .select()
      .single();

    return { data: error ? null : fromDbProduct(data), error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

export async function deleteProductInDb(id) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: null, source: 'local' };
  }

  try {
    const { error } = await supabase.from('products').delete().eq('id', id);
    return { data: null, error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

export async function uploadProductImages(files) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: [], error: null, source: 'local' };
  }

  const uploaded = [];
  try {
    for (const rawFile of files) {
      let file = rawFile;
      try {
        file = await fileToWebpFile(rawFile);
      } catch {}
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
      const { error } = await supabase.storage
        .from('product-images')
        .upload(path, file, {
          contentType: file.type || 'image/webp',
          cacheControl: '31536000',
          upsert: false
        });
      if (error) throw error;
      const { data: publicData } = supabase.storage.from('product-images').getPublicUrl(path);
      if (publicData?.publicUrl) uploaded.push(publicData.publicUrl);
    }
    return { data: uploaded, error: null, source: 'supabase' };
  } catch (err) {
    return { data: uploaded, error: err, source: 'fallback' };
  }
}

export async function uploadProductVideo(rawFile) {
  if (!rawFile) return { data: null, error: new Error('No video file provided'), source: 'local' };

  try {
    const meta = await getVideoMetadata(rawFile);
    if (meta.duration > MAX_PRODUCT_VIDEO_DURATION_SEC + 0.5) {
      return {
        data: null,
        error: new Error(
          `This video is ${Math.round(meta.duration)}s long. Maximum length is ${MAX_PRODUCT_VIDEO_DURATION_SEC} seconds.`
        ),
        source: 'local'
      };
    }
  } catch {
    // If metadata can't be read up front, continue with upload/compression
  }

  let file = rawFile;
  try {
    file = await videoFileToWebm(rawFile);
  } catch (encodeErr) {
    console.warn('[House of Nina] Video compression skipped, uploading original file:', encodeErr?.message || encodeErr);
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = `videos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
      const { error } = await supabase.storage
        .from('product-images')
        .upload(path, file, {
          contentType: file.type || 'video/mp4',
          cacheControl: '31536000',
          upsert: false
        });
      if (error) throw error;
      const { data: publicData } = supabase.storage.from('product-images').getPublicUrl(path);
      if (publicData?.publicUrl) {
        return { data: publicData.publicUrl, error: null, source: 'supabase' };
      }
    } catch (err) {
      return { data: null, error: err, source: 'fallback' };
    }
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve({ data: null, error: new Error('Unable to read video file'), source: 'local' });
    reader.onload = () => resolve({ data: reader.result, error: null, source: 'local' });
    reader.readAsDataURL(file);
  });
}

export function fileToOptimizedDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Unable to decode image'));
      image.onload = () => {
        const maxDimension = 1000;
        const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const webp = canvas.toDataURL('image/webp', 0.76);
        resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.76));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// ============================================================================
// SUBSCRIBERS / RESTOCK / NEWSLETTER (live admin sync)
// ============================================================================

function toDbSubscriber(sub) {
  return {
    id: sub.id,
    email: (sub.email || '').trim().toLowerCase(),
    name: sub.name || null,
    product_name: sub.productName || sub.product_name || null,
    product_id: sub.productId || sub.product_id || null,
    type: sub.type || 'VIP Restock Drop',
    source: sub.source || null,
    status: sub.status || 'pending',
    date: sub.date || new Date().toISOString().split('T')[0],
  };
}

function fromDbSubscriber(row) {
  return {
    id: row.id || ('sub-' + Math.random().toString(36).slice(2)),
    email: row.email,
    name: row.name || (row.email ? row.email.split('@')[0] : 'Subscriber'),
    productName: row.product_name || '',
    productId: row.product_id || '',
    type: row.type || 'VIP Restock Drop',
    source: row.source || '',
    status: row.status || 'pending',
    date: row.date || (row.created_at ? String(row.created_at).split('T')[0] : ''),
  };
}

export async function fetchSubscribersFromDb() {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: null, source: 'local' };
  }
  try {
    const { data, error } = await supabase
      .from('subscribers')
      .select('*')
      .order('created_at', { ascending: false });
    return { data: error ? null : (data || []).map(fromDbSubscriber), error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

export async function upsertSubscriberInDb(sub) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: sub, error: null, source: 'local' };
  }
  try {
    const payload = toDbSubscriber(sub);
    const { data, error } = await supabase
      .from('subscribers')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();
    return { data: error ? null : fromDbSubscriber(data), error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

export async function deleteSubscriberInDb(id) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: null, source: 'local' };
  }
  try {
    const { error } = await supabase.from('subscribers').delete().eq('id', id);
    return { data: null, error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

export async function fetchStoreSettingFromDb(key) {
  if (!isSupabaseConfigured || !supabase || !key) {
    return { data: null, error: null, source: 'local' };
  }
  try {
    const { data, error } = await supabase
      .from('store_settings')
      .select('value')
      .eq('key', key)
      .maybeSingle();
    return { data: error ? null : (data?.value ?? null), error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}

export async function upsertStoreSettingInDb(key, value) {
  if (!isSupabaseConfigured || !supabase || !key) {
    return { data: value, error: null, source: 'local' };
  }
  try {
    const { error } = await supabase
      .from('store_settings')
      .upsert({ key, value }, { onConflict: 'key' });
    return { data: value, error, source: 'supabase' };
  } catch (err) {
    return { data: null, error: err, source: 'fallback' };
  }
}
