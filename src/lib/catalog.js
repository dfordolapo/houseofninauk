import { useEffect, useState } from 'react';
import { FEATURED_PRODUCTS } from '../data/wigData';
import { fetchProductsFromDb, upsertSubscriberInDb, fetchStoreSettingFromDb, upsertStoreSettingInDb } from './supabase';

export const INVENTORY_STORAGE_KEY = 'house_of_nina_admin_inventory_v3';
const DELETED_PRODUCTS_STORAGE_KEY = 'house_of_nina_admin_deleted_products_v3';
const CATALOG_EVENT = 'house_of_nina_catalog_updated';

const CATEGORY_MAP = {
  'Ready-to-Wear Wigs': 'Wigs',
  'Silk Styling Care': 'Scarves',
  'HD Swiss Lace Frontals': 'Accessories',
  'Lace Closures': 'Accessories'
};

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1589156280159-27698a70f29e?auto=format&fit=crop&w=800&q=80&fm=webp';

function normalizeCategory(category) {
  return CATEGORY_MAP[category] || category || 'Wigs';
}

export function isProductAvailable(product) {
  if (!product) return false;
  if (product.inStock === false) return false;
  if (typeof product.stockCount === 'number' && product.stockCount <= 0) return false;
  return true;
}

export function saveRestockAlert({ email, name = '', product }) {
  const trimmedEmail = String(email || '').trim();
  if (!trimmedEmail || !trimmedEmail.includes('@')) {
    return { ok: false, message: 'Please enter a valid email address.' };
  }

  const SUBSCRIBERS_KEY = 'house_of_nina_admin_subscribers_v3';
  const today = new Date().toISOString().split('T')[0];
  const productName = product?.name || 'House of Nina Unit';
  const productId = product?.id || '';

  try {
    const existing = JSON.parse(localStorage.getItem(SUBSCRIBERS_KEY) || '[]');
    const list = Array.isArray(existing) ? existing : [];
    const alreadyExists = list.some(
      s =>
        String(s.email || '').toLowerCase() === trimmedEmail.toLowerCase() &&
        String(s.productName || '').toLowerCase() === productName.toLowerCase() &&
        s.type === 'Restock Alert'
    );

    if (alreadyExists) {
      return { ok: true, alreadyRegistered: true };
    }

    const entry = {
      id: `sub-${Date.now()}`,
      name: String(name || '').trim() || trimmedEmail.split('@')[0],
      email: trimmedEmail,
      productId,
      productName,
      type: 'Restock Alert',
      date: today,
      status: 'pending'
    };

    localStorage.setItem(SUBSCRIBERS_KEY, JSON.stringify([entry, ...list]));
    window.dispatchEvent(new CustomEvent('house_of_nina_subscribers_updated', { detail: entry }));
    // Persist to cloud so admin sees it on live site
    upsertSubscriberInDb(entry).catch(() => {});
    // Send confirmation to customer + notify admin (server also emails admin for type=signup)
    fetch('/api/send-restock-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: entry.email,
        clientName: entry.name,
        productName: entry.productName,
        type: 'signup'
      })
    }).catch(() => {});
    return { ok: true, entry };
  } catch {
    return { ok: false, message: 'Could not save restock request.' };
  }
}

export function hasQuickViewVideo(product) {
  if (!product) return false;
  if (typeof product.video === 'string' && product.video.trim()) return true;
  return FEATURED_PRODUCTS.some(base => base.id === product.id);
}

function isLegacyPlaceholderImage(url) {
  return typeof url === 'string' && url.includes('images.unsplash.com');
}

function toPublicProduct(product, base) {
  const rawImages = product.images?.length
    ? product.images
    : (product.image ? [product.image] : (base?.images || []));
  const filteredImages = rawImages.filter(url => url && !isLegacyPlaceholderImage(url));
  const baseImages = base?.images?.length ? base.images : (base?.image ? [base.image] : []);
  const images = filteredImages.length
    ? (filteredImages.length === 1 && baseImages.length > 1 && filteredImages[0] === baseImages[0] ? baseImages : filteredImages)
    : baseImages;

  return {
    ...(base || {}),
    id: product.id,
    name: product.name,
    category: normalizeCategory(product.category || product.categoryName),
    price: Number(product.price) || 0,
    image: images[0] || base?.image || DEFAULT_IMAGE,
    images,
    video: product.video || product.options?.video || base?.video || '',
    description: product.description || base?.description || '',
    details: product.details || base?.details || [],
    tag: product.tag || base?.tag || '',
    options: product.options || base?.options || {},
    rating: Number(product.rating) || base?.rating || 5,
    reviewsCount: Number(product.reviewsCount) || base?.reviewsCount || 0,
    inStock: product.inStock !== false,
    stockCount: Number(product.stockCount) || 0,
    isActive: product.isActive !== false,
    reviewsList: base?.reviewsList || []
  };
}

function getDeletedProductIds() {
  try {
    const raw = localStorage.getItem(DELETED_PRODUCTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function setDeletedProductIds(ids, syncToCloud = true) {
  const list = [...ids];
  try {
    localStorage.setItem(DELETED_PRODUCTS_STORAGE_KEY, JSON.stringify(list));
  } catch {}
  if (syncToCloud) {
    upsertStoreSettingInDb('deleted_product_ids', list).catch(() => {});
  }
}

export function markProductDeleted(id) {
  const ids = getDeletedProductIds();
  ids.add(id);
  setDeletedProductIds(ids, true);
}

export function restoreProduct(id) {
  const ids = getDeletedProductIds();
  ids.delete(id);
  setDeletedProductIds(ids, true);
}

export function buildPublicProducts(adminProducts) {
  const deleted = getDeletedProductIds();
  const byId = new Map((Array.isArray(adminProducts) ? adminProducts : []).map(p => [p.id, p]));
  const merged = FEATURED_PRODUCTS
    .filter(p => !deleted.has(p.id))
    .map(p => toPublicProduct(byId.get(p.id) || p, p));
  const added = (Array.isArray(adminProducts) ? adminProducts : [])
    .filter(p => !FEATURED_PRODUCTS.some(base => base.id === p.id) && !deleted.has(p.id))
    .map(p => toPublicProduct(p, null));

  return [...added, ...merged].filter(p => p.isActive);
}

let memoryInventory = null;

export function getAdminInventory() {
  try {
    const raw = localStorage.getItem(INVENTORY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed)) {
      memoryInventory = parsed;
      return parsed;
    }
  } catch {}
  return memoryInventory;
}

export function getPublicProducts() {
  return buildPublicProducts(getAdminInventory());
}

export function subscribeToCatalog(listener) {
  window.addEventListener(CATALOG_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CATALOG_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export function saveAdminInventory(products) {
  memoryInventory = Array.isArray(products) ? products : null;
  try {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(products));
  } catch (err) {
    console.warn('[House of Nina] Could not save product inventory locally', err);
  }
  try {
    window.dispatchEvent(new CustomEvent(CATALOG_EVENT));
  } catch {}
}

let inFlightRefresh = null;

export async function refreshCatalogFromDb() {
  if (inFlightRefresh) return inFlightRefresh;
  inFlightRefresh = (async () => {
    try {
      const [{ data, error }, deletedRes] = await Promise.all([
        fetchProductsFromDb(),
        fetchStoreSettingFromDb('deleted_product_ids')
      ]);

      if (!deletedRes?.error && Array.isArray(deletedRes?.data)) {
        setDeletedProductIds(new Set(deletedRes.data), false);
      }

      if (error || !Array.isArray(data)) return getPublicProducts();

      // Use Supabase products as authoritative source so deletions in Admin propagate to PWA/other devices
      if (data.length > 0) {
        saveAdminInventory(data);
        return buildPublicProducts(data);
      }

      return getPublicProducts();
    } finally {
      inFlightRefresh = null;
    }
  })();
  return inFlightRefresh;
}

export function useCatalog() {
  const [products, setProducts] = useState(getPublicProducts);

  useEffect(() => {
    const sync = () => setProducts(getPublicProducts());
    const unsubscribe = subscribeToCatalog(sync);
    refreshCatalogFromDb()
      .then(setProducts)
      .catch(() => {});
    return unsubscribe;
  }, []);

  return products;
}

const IG_FEED_STORAGE_KEY = 'house_of_nina_admin_ig_feed_v3';
const IG_FEED_EVENT = 'house_of_nina_ig_feed_updated';
const COMBO_DEALS_STORAGE_KEY = 'house_of_nina_admin_combos_v3';
const COMBO_DEALS_EVENT = 'house_of_nina_combos_updated';

export function getIgFeedIds() {
  try {
    const raw = localStorage.getItem(IG_FEED_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveIgFeedIds(ids) {
  try {
    if (ids === null) {
      localStorage.removeItem(IG_FEED_STORAGE_KEY);
    } else {
      localStorage.setItem(IG_FEED_STORAGE_KEY, JSON.stringify(ids));
    }
  } catch {}
  try {
    window.dispatchEvent(new CustomEvent(IG_FEED_EVENT));
  } catch {}
  upsertStoreSettingInDb('ig_feed_ids', ids).catch(() => {});
}

export async function refreshIgFeedFromDb() {
  const { data, error } = await fetchStoreSettingFromDb('ig_feed_ids');
  if (error || data === undefined) return getIgFeedIds();
  if (Array.isArray(data)) {
    try { localStorage.setItem(IG_FEED_STORAGE_KEY, JSON.stringify(data)); } catch {}
    try { window.dispatchEvent(new CustomEvent(IG_FEED_EVENT)); } catch {}
    return data;
  }
  if (data === null) {
    try { localStorage.removeItem(IG_FEED_STORAGE_KEY); } catch {}
    try { window.dispatchEvent(new CustomEvent(IG_FEED_EVENT)); } catch {}
    return null;
  }
  return getIgFeedIds();
}

export function subscribeToIgFeed(listener) {
  window.addEventListener(IG_FEED_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(IG_FEED_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export function getComboDeals() {
  try {
    const raw = localStorage.getItem(COMBO_DEALS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveComboDeals(combos) {
  try {
    localStorage.setItem(COMBO_DEALS_STORAGE_KEY, JSON.stringify(combos));
  } catch {}
  try {
    window.dispatchEvent(new CustomEvent(COMBO_DEALS_EVENT));
  } catch {}
  upsertStoreSettingInDb('combo_deals', combos).catch(() => {});
}

export async function refreshComboDealsFromDb() {
  const { data, error } = await fetchStoreSettingFromDb('combo_deals');
  if (error || !Array.isArray(data)) return getComboDeals();
  try { localStorage.setItem(COMBO_DEALS_STORAGE_KEY, JSON.stringify(data)); } catch {}
  try { window.dispatchEvent(new CustomEvent(COMBO_DEALS_EVENT)); } catch {}
  return data;
}

export function subscribeToComboDeals(listener) {
  window.addEventListener(COMBO_DEALS_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(COMBO_DEALS_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}
