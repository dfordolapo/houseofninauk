import React, { useState, useEffect, useRef } from 'react';
import { useScrollLock } from '../lib/scrollLock';
import { downloadOrderPdf, printPortalDocument } from '../lib/receiptPdf';
import { createPortal } from 'react-dom';
import { 
  LayoutDashboard, ShoppingBag, Package, Star, Settings, 
  ChevronDown, ChevronLeft, ChevronRight, Menu, X, BellRing, Search,
  Plus, Trash2, Edit2, Truck, CheckCircle2, Printer, Download,
  Tag, Calendar, TrendingUp, MoreVertical, Store, ArrowRight,
  Layers, Check, Clock, Eye, RotateCcw, Copy, MessageCircle, Mail, LoaderCircle
} from 'lucide-react';
import { FEATURED_PRODUCTS, BRAND_INFO } from '../data/wigData';
import {
  fetchOrdersFromDb,
  updateOrderInDb,
  deleteOrderInDb,
  fetchReviewsFromDb,
  updateReviewStatusInDb,
  deleteReviewInDb,
  upsertReviewInDb,
  fetchProductsFromDb,
  upsertProductInDb,
  deleteProductInDb,
  fetchSubscribersFromDb,
  upsertSubscriberInDb,
  deleteSubscriberInDb,
  uploadProductImages,
  fileToOptimizedDataUrl,
  fetchStoreSettingFromDb,
  upsertStoreSettingInDb
} from '../lib/supabase';
import {
  saveAdminInventory,
  markProductDeleted,
  restoreProduct,
  getIgFeedIds,
  saveIgFeedIds,
  refreshIgFeedFromDb,
  getComboDeals,
  saveComboDeals,
  refreshComboDealsFromDb
} from '../lib/catalog';
import {
  getItemCustomizationSummary,
  saveAdminDiscounts,
  refreshDiscountsFromDb,
  getComplimentaryGifts,
  saveComplimentaryGifts,
  refreshComplimentaryGiftsFromDb
} from '../lib/orderOptions';
import ProductImagePicker from './ProductImagePicker';
import ProductVideoPicker from './ProductVideoPicker';
import ProductVariantsEditor, { normalizeVariantGroups, getProductVariantGroups } from './ProductVariantsEditor';
import AdminSelect from './AdminSelect';
import '../styles/admin.css';

const INVENTORY_STORAGE_KEY = 'house_of_nina_admin_inventory_v3';
const ORDERS_STORAGE_KEY = 'house_of_nina_admin_orders_v3';
const DISCOUNTS_STORAGE_KEY = 'house_of_nina_admin_discounts_v3';
const SUBSCRIBERS_STORAGE_KEY = 'house_of_nina_admin_subscribers_v3';
const CATEGORIES_STORAGE_KEY = 'house_of_nina_admin_categories_v3';
const SETTINGS_STORAGE_KEY = 'house_of_nina_admin_settings_v3';
const REVIEWS_STORAGE_KEY = 'house_of_nina_admin_reviews_v3';
const SHIPPING_RATES_STORAGE_KEY = 'house_of_nina_admin_shipping_rates_v4';
const COURIERS_STORAGE_KEY = 'house_of_nina_admin_couriers_v3';

const INITIAL_COURIER_PARTNERS = [
  'Royal Mail Special Delivery',
  'Royal Mail 24 Tracked',
  'DHL Express Worldwide',
  'Addison Lee Direct Courier'
];

const parseList = (value, separator = '\n') => String(value || '')
  .split(separator)
  .map(item => item.trim())
  .filter(Boolean);

const DEFAULT_PRODUCT_IMAGE = '/images/products/product-victoria-bob.webp';

const emptyProductForm = (category = 'Wigs') => ({
  name: '',
  categoryName: category,
  price: '',
  stockCount: 10,
  images: [],
  image: '',
  video: '',
  description: '',
  details: '',
  tag: '',
  lengths: '',
  laceTypes: '',
  customizable: String(category || '').toLowerCase().includes('wig'),
  variantGroups: [],
  imagePositions: {}
});

// Initial Shipping Rates (Synchronized with Official Shipping & Delivery Policy)
const INITIAL_SHIPPING_RATES = [
  {
    id: 'ship-01',
    name: 'UK Standard Delivery',
    price: 4.95,
    estimatedDays: '2–5 working days',
    status: 'active'
  },
  {
    id: 'ship-02',
    name: 'UK Next Day Delivery',
    price: 8.50,
    estimatedDays: '1–2 working days',
    status: 'active'
  },
  {
    id: 'ship-03',
    name: 'International Delivery',
    price: 22.00,
    estimatedDays: '7–10 working days',
    status: 'active'
  }
];

// Legacy demo IDs stripped from localStorage so Admin only shows real live entries
const LEGACY_DEMO_ORDER_IDS = new Set([
  'HN-9842',
  'HN-9839',
  'HN-9836',
  'HN-9830',
  'HN-9828',
  'HN-9828-ABANDONED'
]);
const LEGACY_DEMO_REVIEW_IDS = new Set(['rev-1', 'rev-2', 'rev-3']);
const LEGACY_DEMO_SUBSCRIBER_IDS = new Set(['sub-1', 'sub-2', 'sub-3', 'sub-4', 'sub-5']);
const LEGACY_DEMO_DISCOUNT_IDS = new Set(['disc-1', 'disc-2', 'disc-3']);

// Initial Categories (Wigs, Scarves, Accessories)
const INITIAL_CATEGORIES = [
  'Wigs',
  'Scarves',
  'Accessories'
];

// ═════════════════════════════════════════════════════════════
// SCROLLABLE TABS COMPONENT WITH DYNAMIC CHEVRONS & FADE
// ═════════════════════════════════════════════════════════════
function ScrollableTabs({ children, className = '' }) {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const hasOverflow = el.scrollWidth > el.clientWidth + 2;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(hasOverflow && el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  };

  useEffect(() => {
    checkScroll();
    const timer = setTimeout(checkScroll, 100);
    window.addEventListener('resize', checkScroll);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', checkScroll);
    };
  }, [children]);

  const handleScrollBy = (distance) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: distance, behavior: 'smooth' });
      setTimeout(checkScroll, 250);
    }
  };

  return (
    <div className={`tabsScrollWrapper ${canScrollLeft ? 'hasLeftOverflow' : ''} ${canScrollRight ? 'hasRightOverflow' : ''}`}>
      {canScrollLeft && (
        <button
          type="button"
          className="tabChevronBtn tabChevronLeft"
          onClick={() => handleScrollBy(-130)}
          aria-label="Scroll tabs left"
        >
          <ChevronLeft size={13} strokeWidth={2.4} />
        </button>
      )}

      <div
        ref={scrollRef}
        className={`tabs ${className}`}
        onScroll={checkScroll}
      >
        {children}
      </div>

      {canScrollRight && (
        <button
          type="button"
          className="tabChevronBtn tabChevronRight"
          onClick={() => handleScrollBy(130)}
          aria-label="Scroll tabs right"
        >
          <ChevronRight size={13} strokeWidth={2.4} />
        </button>
      )}
    </div>
  );
}

export default function AdminDashboard({ isOpen, onClose, onSwitchToStorefront }) {
  // Navigation Tabs: dashboard | orders | products | categories | discounts | reviews | subscribers | settings | shipping
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const savedTab = sessionStorage.getItem('house_of_nina_admin_tab_v1');
      if (savedTab && typeof savedTab === 'string') return savedTab;
    } catch { }
    return 'dashboard';
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Persist active Admin tab & scroll position across page refreshes
  useEffect(() => {
    try {
      sessionStorage.setItem('house_of_nina_admin_tab_v1', activeTab);
    } catch { }
  }, [activeTab]);

  useEffect(() => {
    if (!isOpen) return;
    let timer = null;
    const container = document.querySelector('.adminMainContent');
    try {
      const savedScroll = Number(sessionStorage.getItem('house_of_nina_admin_scroll_v1') || 0);
      if (savedScroll > 0) {
        timer = setTimeout(() => {
          const el = document.querySelector('.adminMainContent');
          if (el) el.scrollTop = savedScroll;
          window.scrollTo({ top: savedScroll, behavior: 'instant' });
        }, 120);
      }
    } catch { }

    const saveScroll = () => {
      try {
        const el = document.querySelector('.adminMainContent');
        const y = Math.max(el?.scrollTop || 0, window.scrollY || 0);
        sessionStorage.setItem('house_of_nina_admin_scroll_v1', String(y));
      } catch { }
    };

    window.addEventListener('scroll', saveScroll, { passive: true });
    window.addEventListener('beforeunload', saveScroll);
    if (container) container.addEventListener('scroll', saveScroll, { passive: true });
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('scroll', saveScroll);
      window.removeEventListener('beforeunload', saveScroll);
      if (container) container.removeEventListener('scroll', saveScroll);
    };
  }, [isOpen]);

  // ══════════════════════════════════════════════════════════
  // PERSISTENT DATA STATES
  // ══════════════════════════════════════════════════════════
  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed
            .filter(o => o && !LEGACY_DEMO_ORDER_IDS.has(o.id) && !LEGACY_DEMO_ORDER_IDS.has(o.orderNumber))
            .map((o, idx) => {
              const rawRef = o.orderNumber || o.orderId || o.id || `HN-${8000 + idx}`;
              const cleanRef = rawRef.startsWith('HN') ? (rawRef.includes('-') ? rawRef : `HN-${rawRef.slice(2)}`) : `HN-${rawRef}`;
              const rawStatus = (o.status || o.fulfillmentStatus || 'confirmed').toLowerCase();
              return {
                ...o,
                id: cleanRef,
                orderNumber: cleanRef,
                status: rawStatus,
                paymentStatus: o.paymentStatus || 'Paid',
                createdAt: o.createdAt || o.date || new Date().toISOString()
              };
            });
        }
      }
    } catch {}
    return [];
  });

  const [categories, setCategories] = useState(() => {
    try {
      const saved = localStorage.getItem(CATEGORIES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && !parsed.includes('Ready-to-Wear Wigs') && !parsed.includes('Silk Styling Care') && !parsed.includes('HD Swiss Lace Frontals')) {
          return parsed;
        }
      }
    } catch {}
    return INITIAL_CATEGORIES;
  });

  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem(INVENTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map(p => {
            let cat = p.categoryName || 'Wigs';
            if (cat === 'Ready-to-Wear Wigs') cat = 'Wigs';
            if (cat === 'Silk Styling Care') cat = 'Scarves';
            if (cat === 'HD Swiss Lace Frontals' || cat === 'Lace Closures') cat = 'Accessories';
            return { ...p, categoryName: cat };
          });
        }
      }
    } catch {}
    return FEATURED_PRODUCTS.map(p => ({
      id: p.id,
      name: p.name,
      categoryName: p.category === 'Scarves' ? 'Scarves' : (p.category === 'Accessories' ? 'Accessories' : 'Wigs'),
      price: typeof p.price === 'number' ? p.price : 250,
      stockCount: p.stockCount !== undefined ? p.stockCount : (p.id === 'hn-01' ? 8 : p.id === 'hn-02' ? 5 : p.id === 'hn-03' ? 0 : 24),
      inStock: p.inStock !== undefined ? p.inStock : p.id !== 'hn-03',
      image: p.image,
      rating: p.rating || 5.0,
      reviewsCount: p.reviewsCount || 12
    }));
  });

  const [discounts, setDiscounts] = useState(() => {
    try {
      const saved = localStorage.getItem(DISCOUNTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const seen = new Set();
          return parsed
            .filter(d => d && d.code && !LEGACY_DEMO_DISCOUNT_IDS.has(d.id))
            .map((d, idx) => {
              const code = String(d.code).toUpperCase().trim();
              let id = d.id ? String(d.id) : `disc-${code}`;
              if (seen.has(id)) id = `disc-${code}-${idx}`;
              seen.add(id);
              return { ...d, id, code };
            });
        }
      }
    } catch {}
    return [];
  });

  const [subscribers, setSubscribers] = useState(() => {
    try {
      const saved = localStorage.getItem(SUBSCRIBERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(s => s && !LEGACY_DEMO_SUBSCRIBER_IDS.has(s.id));
        }
      }
    } catch {}
    return [];
  });

  const [reviews, setReviews] = useState(() => {
    try {
      const saved = localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(r => r && !LEGACY_DEMO_REVIEW_IDS.has(r.id));
        }
      }
    } catch {}
    return [];
  });

  const [reviewStatusFilter, setReviewStatusFilter] = useState('all');

  // Synchronize reviews when Admin Dashboard opens or when new review event fires
  useEffect(() => {
    const mergeReviews = (incoming) => {
      if (!Array.isArray(incoming) || incoming.length === 0) return;
      setReviews(prev => {
        const byId = new Map(prev.filter(r => r && !LEGACY_DEMO_REVIEW_IDS.has(r.id)).map(r => [r.id, r]));
        incoming.forEach(review => {
          if (!review || LEGACY_DEMO_REVIEW_IDS.has(review.id)) return;
          const existing = byId.get(review.id);
          byId.set(review.id, { ...(existing || {}), ...review });
        });
        return [...byId.values()];
      });
    };

    const syncReviews = () => {
      try {
        const saved = localStorage.getItem(REVIEWS_STORAGE_KEY);
        if (saved) mergeReviews(JSON.parse(saved));
      } catch (e) {
        console.warn('Failed to sync reviews from storage', e);
      }
    };

    const syncReviewsFromDb = async () => {
      const { data, error } = await fetchReviewsFromDb();
      if (error) console.warn('[House of Nina] Could not load reviews from cloud', error);
      else mergeReviews(data);
    };

    if (isOpen) {
      syncReviews();
      syncReviewsFromDb();
    }

    const handleNewReview = (e) => {
      if (e?.detail) {
        setReviews(prev => {
          const exists = prev.some(r => r.id === e.detail.id);
          if (exists) return prev;
          return [e.detail, ...prev];
        });
      } else {
        syncReviews();
      }
    };

    window.addEventListener('house_of_nina_new_review', handleNewReview);
    window.addEventListener('storage', syncReviews);
    return () => {
      window.removeEventListener('house_of_nina_new_review', handleNewReview);
      window.removeEventListener('storage', syncReviews);
    };
  }, [isOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
    } catch (e) {
      console.warn('Failed to save reviews', e);
    }
  }, [reviews]);

  const pendingReviewsCount = reviews.filter(r => r.status === 'pending' || r.status === 'awaiting_approval').length;
  const featuredReviewsCount = reviews.filter(r => r.status === 'featured').length;

  const persistReviewModeration = (updatedReviews, target, status) => {
    try {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(updatedReviews));
      if (target && target.productId) {
        const prodKey = `house_of_nina_reviews_${target.productId}`;
        const currentProd = JSON.parse(localStorage.getItem(prodKey) || '[]');
        const updatedProd = currentProd.map(pr => pr.id === target.id
          ? { ...pr, status, verified: status === 'featured' }
          : pr);
        if (!currentProd.some(pr => pr.id === target.id)) {
          updatedProd.unshift({ ...target, status, verified: status === 'featured' });
        }
        localStorage.setItem(prodKey, JSON.stringify(updatedProd));
      }
      window.dispatchEvent(new CustomEvent('house_of_nina_review_approved', { detail: { id: target?.id, status } }));
    } catch (e) {}
  };

  const handleFeatureReview = (id) => {
    const target = reviews.find(r => r.id === id);
    const updated = reviews.map(r => r.id === id ? { ...r, status: 'featured' } : r);
    setReviews(updated);
    persistReviewModeration(updated, target, 'featured');
    updateReviewStatusInDb(id, 'featured').then(({ error }) => {
      if (error) console.warn('[House of Nina] Could not approve review in cloud', error);
    });
    triggerToast('✓ Review approved and featured on site');
  };

  const handleRemoveReviewFromSite = (id) => {
    const target = reviews.find(r => r.id === id);
    const updated = reviews.map(r => r.id === id ? { ...r, status: 'pending' } : r);
    setReviews(updated);
    persistReviewModeration(updated, target, 'pending');
    updateReviewStatusInDb(id, 'pending').then(({ error }) => {
      if (error) console.warn('[House of Nina] Could not unfeature review in cloud', error);
    });
    triggerToast('Review removed from featured site display (Awaiting approval)');
  };

  const handleDeleteReview = (id) => {
    if (window.confirm('Delete this review permanently?')) {
      const target = reviews.find(r => r.id === id);
      const updated = reviews.filter(r => r.id !== id);
      setReviews(updated);
      try {
        localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(updated));
        if (target && target.productId) {
          const prodKey = `house_of_nina_reviews_${target.productId}`;
          const currentProd = JSON.parse(localStorage.getItem(prodKey) || '[]');
          localStorage.setItem(prodKey, JSON.stringify(currentProd.filter(pr => pr.id !== id)));
        }
      } catch (e) {}
      deleteReviewInDb(id).then(({ error }) => {
        if (error) console.warn('[House of Nina] Could not delete review in cloud', error);
      });
      try {
        window.dispatchEvent(new CustomEvent('house_of_nina_review_approved', { detail: { id, status: 'deleted' } }));
      } catch {}
      triggerToast('Review deleted');
    }
  };

  // Shipping Rates State
  const [shippingRates, setShippingRates] = useState(() => {
    try {
      const saved = localStorage.getItem(SHIPPING_RATES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_SHIPPING_RATES;
  });

  const [storeSettings, setStoreSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      storeName: 'House of Nina',
      headquarters: 'Mayfair Studio, London W1, United Kingdom',
      supportEmail: 'orders@houseofnina.co.uk',
      hotline: '+44 7776 759731',
      freeShippingThreshold: 150,
      rateStandard: 5.50,
      rateExpress: 8.50,
      rateSpecial: 14.00,
      rateDhl: 25.00
    };
  });

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [ordersStatusFilter, setOrdersStatusFilter] = useState('all');
  const [productsCategoryFilter, setProductsCategoryFilter] = useState('all');

  // Menus & Modals
  const [openKebabId, setOpenKebabId] = useState(null);
  const [kebabCoords, setKebabCoords] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // Modals for Products & Persistent Drafts
  const PRODUCT_DRAFTS_STORAGE_KEY = 'house_of_nina_product_drafts_v1';
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [isImagePickerBusy, setIsImagePickerBusy] = useState(false);
  const [isVideoPickerBusy, setIsVideoPickerBusy] = useState(false);
  const [productModalError, setProductModalError] = useState('');
  const [activeDraftId, setActiveDraftId] = useState(null);
  const [showCloseDraftPrompt, setShowCloseDraftPrompt] = useState(false);
  const [productDrafts, setProductDrafts] = useState(() => {
    try {
      const saved = localStorage.getItem(PRODUCT_DRAFTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch { }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(PRODUCT_DRAFTS_STORAGE_KEY, JSON.stringify(productDrafts));
    } catch { }
  }, [productDrafts]);

  const saveProductAsDraft = (formSnapshot, reason = 'Saved as draft', existingDraftId = null, originalProductId = null) => {
    const draftId = existingDraftId || `draft-${Date.now()}`;
    const entry = {
      draftId,
      originalProductId: originalProductId || null,
      savedAt: new Date().toISOString(),
      reason,
      form: formSnapshot
    };
    setProductDrafts((prev) => [entry, ...prev.filter((d) => d.draftId !== draftId)]);
    return draftId;
  };

  const removeProductDraft = (draftId) => {
    if (!draftId) return;
    setProductDrafts((prev) => prev.filter((d) => d.draftId !== draftId));
    if (activeDraftId === draftId) setActiveDraftId(null);
  };

  const handleResumeDraft = (draft) => {
    if (!draft?.form) return;
    setProductModalError('');
    setActiveDraftId(draft.draftId);
    if (draft.originalProductId) {
      setEditingProduct({ ...draft.form, id: draft.originalProductId });
    } else {
      setProductForm({ ...emptyProductForm(categories[0] || 'Wigs'), ...draft.form });
      setIsAddProductOpen(true);
    }
  };

  const handleSaveCurrentFormAsDraft = () => {
    const draftId = saveProductAsDraft(productForm, 'Saved manually as draft', activeDraftId);
    setActiveDraftId(draftId);
    setShowCloseDraftPrompt(false);
    setProductModalError('');
    setIsAddProductOpen(false);
    setProductForm(emptyProductForm(categories[0] || 'Wigs'));
    setActiveDraftId(null);
    triggerToast(`✓ "${String(productForm.name || 'Untitled Product').trim() || 'Untitled Product'}" saved as draft`);
  };

  const hasUnsavedAddProductData = () => {
    return Boolean(
      String(productForm.name || '').trim() ||
      (productForm.price !== '' && productForm.price !== null && productForm.price !== undefined) ||
      String(productForm.description || '').trim() ||
      String(productForm.tag || '').trim() ||
      String(productForm.video || '').trim() ||
      (Array.isArray(productForm.images) && productForm.images.length > 0) ||
      (Array.isArray(productForm.variantGroups) && productForm.variantGroups.length > 0)
    );
  };

  const handleRequestCloseAddProduct = () => {
    if (hasUnsavedAddProductData()) {
      setShowCloseDraftPrompt(true);
      return;
    }
    setShowCloseDraftPrompt(false);
    setProductModalError('');
    setActiveDraftId(null);
    setIsAddProductOpen(false);
  };

  const handleDiscardAddProduct = () => {
    setShowCloseDraftPrompt(false);
    setProductModalError('');
    setActiveDraftId(null);
    setProductForm(emptyProductForm(categories[0] || 'Wigs'));
    setIsAddProductOpen(false);
  };

  // Modals for Categories
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryInputName, setCategoryInputName] = useState('');

  // Modals for Discounts
  const [isAddDiscountOpen, setIsAddDiscountOpen] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState(null);

  // Modals for Reviews
  const [isAddReviewOpen, setIsAddReviewOpen] = useState(false);
  const [editingReview, setEditingReview] = useState(null);

  // Modals for Shipping Rates
  const [isAddShippingRateOpen, setIsAddShippingRateOpen] = useState(false);
  const [editingShippingRate, setEditingShippingRate] = useState(null);

  // Modals for Subscribers
  const [isAddSubscriberOpen, setIsAddSubscriberOpen] = useState(false);
  const [editingSubscriber, setEditingSubscriber] = useState(null);

  // Modals for Orders
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [dispatchOrderTarget, setDispatchOrderTarget] = useState(null);
  const [dispatchTrackingNum, setDispatchTrackingNum] = useState('');
  const [dispatchCourier, setDispatchCourier] = useState('Royal Mail Special Delivery');
  const [courierPartners, setCourierPartners] = useState(() => {
    try {
      const saved = localStorage.getItem(COURIERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_COURIER_PARTNERS;
  });
  const [newCourierName, setNewCourierName] = useState('');
  const [igFeedIds, setIgFeedIds] = useState(() => getIgFeedIds());
  const [comboDeals, setComboDeals] = useState(() => getComboDeals());
  const [complimentaryGifts, setComplimentaryGifts] = useState(() => getComplimentaryGifts());
  const [newGiftName, setNewGiftName] = useState('');
  const [comboForm, setComboForm] = useState({
    title: '',
    primaryProductId: '',
    secondaryProductId: '',
    discountPercent: 10,
    tagline: ''
  });
  const [viewOrderDetails, setViewOrderDetails] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);

  // Forms
  const [productForm, setProductForm] = useState(() => emptyProductForm(categories[0] || 'Wigs'));

  const [discountForm, setDiscountForm] = useState({
    code: '',
    type: 'percentage',
    value: 10,
    minSpend: 100,
    maxUses: 100,
    expiresAt: '2026-12-31'
  });

  const [reviewForm, setReviewForm] = useState({
    client: '',
    productName: 'The Victoria Glass Bob',
    rating: 5,
    date: new Date().toISOString().split('T')[0],
    text: '',
    status: 'featured'
  });

  const [shippingRateForm, setShippingRateForm] = useState({
    name: '',
    price: '',
    estimatedDays: '2 - 3 business days',
    status: 'active'
  });

  const [subscriberForm, setSubscriberForm] = useState({
    name: '',
    email: '',
    type: 'VIP Restock Drop',
    date: new Date().toISOString().split('T')[0]
  });

  // LocalStorage Sync
  useEffect(() => {
    try { localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders)); } catch {}
  }, [orders]);

  // Fetch live orders from Supabase PostgreSQL cloud table on mount & auto-heal any incomplete Stripe redirect orders
  useEffect(() => {
    const mapCloudOrder = (o) => ({
      id: o.reference || o.id,
      dbId: o.id,
      orderNumber: o.reference,
      createdAt: o.created_at,
      customer: {
        fullName: o.client_name || o.shipping_address?.fullName || '',
        email: o.email || o.shipping_address?.email || '',
        phone: o.phone || o.shipping_address?.phone || '',
        address: o.shipping_address?.address || o.shipping_address?.line1 || '',
        city: o.shipping_address?.city || '',
        state: o.shipping_address?.state || '',
        postalCode: o.shipping_address?.postalCode || o.shipping_address?.postal_code || '',
        country: o.shipping_address?.country || 'United Kingdom'
      },
      items: Array.isArray(o.cart_items) ? o.cart_items : [],
      subtotal: Number(o.subtotal || 0),
      shippingCost: Number(o.shipping_fee || 0),
      total: Number(o.total_amount || 0),
      status: (o.fulfillment_status || 'confirmed').toLowerCase(),
      paymentStatus: o.payment_status === 'paid' ? 'Paid' : (o.payment_status === 'awaiting_bank_transfer' ? 'Awaiting Bank Transfer' : (o.payment_status || 'Pending')),
      paymentMethod: o.payment_method || 'Card',
      stripePaymentIntentId: o.stripe_payment_intent_id || null,
      trackingNumber: o.tracking_number || '',
      notes: o.notes || ''
    });

    const loadOrders = async (allowStripeReconcile = true) => {
      const { data, error, source } = await fetchOrdersFromDb();
      if (error || source !== 'supabase' || !Array.isArray(data)) return;

      const cloudOrders = data.map(mapCloudOrder);
      setOrders(cloudOrders);

      if (!allowStripeReconcile) return;

      const needsStripeHeal = cloudOrders.some((ord) => {
        const nameLow = String(ord.customer?.fullName || '').trim().toLowerCase();
        const emailLow = String(ord.customer?.email || '').trim().toLowerCase();
        const addrEmpty = !String(ord.customer?.address || '').trim();
        const pmLow = String(ord.paymentMethod || '').toLowerCase();
        const isPlaceholder =
          !nameLow || nameLow === 'client' || nameLow === 'valued client' ||
          !emailLow || emailLow === 'client@houseofnina.co.uk' ||
          addrEmpty ||
          pmLow.includes('revolut');
        return isPlaceholder && (ord.stripePaymentIntentId || ord.paymentStatus === 'Paid');
      });

      if (needsStripeHeal) {
        try {
          const res = await fetch('/api/sync-stripe-order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reconcileAll: true })
          });
          if (res.ok) {
            const payload = await res.json();
            if (payload?.repairedCount > 0) {
              await loadOrders(false);
            }
          }
        } catch (syncErr) {
          console.info('[House of Nina] Stripe order reconciliation notice:', syncErr);
        }
      }
    };

    loadOrders(true).catch(err => console.info('[House of Nina] Supabase orders check:', err));
  }, []);

  useEffect(() => {
    saveAdminInventory(products);
  }, [products]);

  // Load subscribers (restock/newsletter) from Supabase cloud on mount
  useEffect(() => {
    fetchSubscribersFromDb().then(({ data }) => {
      if (!data || !Array.isArray(data)) return;
      setSubscribers(prev => {
        const byKey = new Map();
        [...data, ...(Array.isArray(prev) ? prev : [])].forEach(sub => {
          if (!sub) return;
          const key = sub.id ? ('id:' + sub.id) : (String(sub.email||'').toLowerCase() + '|' + String(sub.productName||'').toLowerCase() + '|' + String(sub.type||'').toLowerCase());
          if (!byKey.has(key)) byKey.set(key, sub);
        });
        return Array.from(byKey.values());
      });
    });
  }, []);


  useEffect(() => {
    if (!isOpen) return;
    refreshIgFeedFromDb().then(setIgFeedIds).catch(() => {});
    refreshComboDealsFromDb().then(setComboDeals).catch(() => {});
    refreshDiscountsFromDb().then(list => {
      if (Array.isArray(list) && list.length > 0) setDiscounts(list);
    }).catch(() => {});
    refreshComplimentaryGiftsFromDb().then(list => {
      if (Array.isArray(list) && list.length > 0) setComplimentaryGifts(list);
    }).catch(() => {});
    fetchStoreSettingFromDb('courier_partners').then(({ data, error }) => {
      if (!error && Array.isArray(data) && data.length > 0) setCourierPartners(data);
    }).catch(() => {});
    fetchProductsFromDb().then(({ data, error }) => {
      if (error || !Array.isArray(data) || data.length === 0) return;
      setProducts(prev => {
        const byId = new Map(prev.map(p => [p.id, p]));
        data.forEach(product => byId.set(product.id, { ...(byId.get(product.id) || {}), ...product }));
        return [...byId.values()];
      });
    }).catch(() => {});
  }, [isOpen]);

  useEffect(() => {
    try { localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories)); } catch {}
  }, [categories]);

  const didMountDiscountsRef = useRef(false);
  useEffect(() => {
    if (!didMountDiscountsRef.current) {
      didMountDiscountsRef.current = true;
      return;
    }
    saveAdminDiscounts(discounts);
  }, [discounts]);

  useEffect(() => {
    try { localStorage.setItem(SUBSCRIBERS_STORAGE_KEY, JSON.stringify(subscribers)); } catch {}
  }, [subscribers]);

  useEffect(() => {
    const handleNewSubscriber = (e) => {
      const incoming = e?.detail;
      if (!incoming?.email) return;
      setSubscribers(prev => {
        if (prev.some(s => String(s.email || '').toLowerCase() === String(incoming.email).toLowerCase())) return prev;
        return [incoming, ...prev];
      });
    };
    window.addEventListener('house_of_nina_subscribers_updated', handleNewSubscriber);
    return () => window.removeEventListener('house_of_nina_subscribers_updated', handleNewSubscriber);
  }, []);

  useEffect(() => {
    try { localStorage.setItem(SHIPPING_RATES_STORAGE_KEY, JSON.stringify(shippingRates)); } catch {}
  }, [shippingRates]);

  useEffect(() => {
    try { localStorage.setItem(COURIERS_STORAGE_KEY, JSON.stringify(courierPartners)); } catch {}
  }, [courierPartners]);

  useEffect(() => {
    try { localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(storeSettings)); } catch {}
  }, [storeSettings]);

  // Click outside / scroll / resize menu closer
  useEffect(() => {
    const handleCloseKebab = () => {
      setOpenKebabId(null);
      setKebabCoords(null);
    };
    window.addEventListener('click', handleCloseKebab);
    window.addEventListener('scroll', handleCloseKebab, true);
    window.addEventListener('resize', handleCloseKebab);
    return () => {
      window.removeEventListener('click', handleCloseKebab);
      window.removeEventListener('scroll', handleCloseKebab, true);
      window.removeEventListener('resize', handleCloseKebab);
    };
  }, []);

  const toggleKebab = (e, id, isNearBottom = false) => {
    e.stopPropagation();
    if (openKebabId === id) {
      setOpenKebabId(null);
      setKebabCoords(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    // Auto-detect vertical direction:
    let openUpward = false;
    if (isNearBottom || spaceBelow < 220) {
      if (spaceAbove >= 160) {
        openUpward = true;
      }
    }

    // Auto-detect horizontal position to avoid clipping off-screen:
    const isLeftSide = rect.left < window.innerWidth / 2;
    let rightVal = null;
    let leftVal = null;

    if (isLeftSide) {
      leftVal = Math.max(12, Math.min(Math.round(rect.left), window.innerWidth - 200));
    } else {
      rightVal = Math.max(12, Math.min(Math.round(window.innerWidth - rect.right), window.innerWidth - 200));
    }

    setKebabCoords({
      top: openUpward ? null : Math.round(rect.bottom + 6),
      bottom: openUpward ? Math.round(window.innerHeight - rect.top + 6) : null,
      right: rightVal,
      left: leftVal,
      openUpward
    });
    setOpenKebabId(id);
  };

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  const todayDate = new Date().toISOString().split('T')[0];

  // Stats Analytics
  const paidOrders = orders.filter(o => o.status !== 'abandoned');
  const totalRevenue = paidOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const ordersRequiringAction = orders.filter(o => o.status === 'confirmed' || o.status === 'processing').length;
  const activeDiscountsCount = discounts.filter(d => d.status === 'active').length;

  const stats = {
    totalRevenue,
    paidOrdersCount: paidOrders.length,
    ordersRequiringAction,
    totalProducts: products.length,
    activeDiscountsCount
  };

  // ══════════════════════════════════════════════════════════
  // PRODUCT PERFORMANCE ANALYTICS (Most Viewed, Most Purchased, Least Purchased)
  // ══════════════════════════════════════════════════════════
  const productSalesMap = {};
  orders.forEach(o => {
    if (o.status !== 'abandoned') {
      (o.items || []).forEach(it => {
        const key = it.name || it.productName;
        if (key) {
          productSalesMap[key] = (productSalesMap[key] || 0) + (it.quantity || 1);
        }
      });
    }
  });

  const sortedBySales = [...products].sort((a, b) => {
    const salesA = productSalesMap[a.name] || 0;
    const salesB = productSalesMap[b.name] || 0;
    return salesB - salesA;
  });

  // 1. Most Reviewed: Soft dusty rose #E8C5C3 (based on real submitted reviews)
  const productReviewCountMap = {};
  reviews.forEach(r => {
    const key = r.productName || r.product;
    if (key) {
      productReviewCountMap[key] = (productReviewCountMap[key] || 0) + 1;
    }
  });
  const sortedByReviews = [...products].sort(
    (a, b) => (productReviewCountMap[b.name] || 0) - (productReviewCountMap[a.name] || 0)
  );
  const mostReviewedProduct = sortedByReviews[0] || products[0] || null;
  const mostReviewedCount = mostReviewedProduct ? (productReviewCountMap[mostReviewedProduct.name] || 0) : 0;

  // 2. Most Purchased: Muted terracotta #D99A83 (based on real paid orders only)
  const mostPurchasedProduct = sortedBySales[0] || products[0] || null;
  const mostPurchasedUnits = mostPurchasedProduct ? (productSalesMap[mostPurchasedProduct.name] || 0) : 0;
  const mostPurchasedRevenue = mostPurchasedUnits * (mostPurchasedProduct?.price || 0);

  // 3. Least Purchased: Muted sage green #C7D5B5 (based on real paid orders only)
  const leastPurchasedProduct = sortedBySales[sortedBySales.length - 1] || products[products.length - 1] || null;
  const leastPurchasedUnits = leastPurchasedProduct ? (productSalesMap[leastPurchasedProduct.name] || 0) : 0;

  // ══════════════════════════════════════════════════════════
  // ---------------------------------------------------------------------------
  // ONE-TAP RESTOCK NOTIFICATION TRIGGER
  // ---------------------------------------------------------------------------
  const handleTriggerRestockDrop = async (product) => {
    const prodName = product?.name || 'Selected Unit';
    const targets = subscribers.filter(s => {
      const type = String(s.type || '').toLowerCase();
      const name = String(s.productName || '').toLowerCase();
      const prod = prodName.toLowerCase();
      return (name && (name === prod || prod.includes(name) || name.includes(prod)))
        || type.includes('vip restock drop')
        || type.includes('general')
        || (prod && type.includes(prod.substring(0, Math.min(10, prod.length))));
    });

    if (targets.length === 0) {
      triggerToast(`No restock subscribers found for "${prodName}".`);
      return;
    }

    let sent = 0;
    let failed = 0;
    for (const sub of targets) {
      try {
        const res = await fetch('/api/send-restock-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: sub.email,
            clientName: sub.name || 'Valued Client',
            productName: prodName,
            type: 'restock'
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data?.error) throw new Error(data?.error || 'Failed');
        if (data?.mode === 'simulated') failed++; else sent++;
      } catch {
        failed++;
      }
    }

    setSubscribers(prev => prev.map(s => (
      targets.some(t => (t.id && s.id === t.id) || (String(t.email||'').toLowerCase() === String(s.email||'').toLowerCase() && String(t.productName||'') === String(s.productName||'')))
        ? { ...s, status: 'notified', notifiedAt: todayDate }
        : s
    )));

    if (sent > 0 && failed === 0) {
      triggerToast(`Restock alert sent to ${sent} subscriber${sent === 1 ? '' : 's'} for "${prodName}".`);
    } else if (sent > 0) {
      triggerToast(`Sent ${sent}, ${failed} failed (check RESEND_API_KEY / RESEND_FROM_EMAIL).`);
    } else {
      triggerToast('Restock emails not delivered. Check RESEND_API_KEY / RESEND_FROM_EMAIL on server.');
    }
  };

  // ABANDONED BAG RECOVERY QUICK-ACTION
  // ══════════════════════════════════════════════════════════
  const [recoveryOrderTarget, setRecoveryOrderTarget] = useState(null);

  const handleOpenRecoveryModal = (order) => {
    setRecoveryOrderTarget(order);
  };

  const handleCopyRecoveryMessage = (order) => {
    const clientName = order.customer?.fullName || 'Valued Client';
    const itemName = order.items?.[0]?.name || 'House of Nina Bespoke Unit';
    const link = `https://houseofnina.co.uk/?recover=${order.orderNumber}`;
    const text = `Hi ${clientName}, House of Nina has reserved your ${itemName}. To assist you with completing checkout, we have waived standard shipping for your order: ${link}`;
    
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    triggerToast('✓ Recovery link & VIP message copied to clipboard!');
  };

  const handleMarkOrderRecovered = (orderId) => {
    handleAdvanceLifeline(orderId, 'confirmed');
    setRecoveryOrderTarget(null);
    triggerToast('Order moved to Confirmed lifeline.');
  };

  const handleMarkBankTransferPaid = (orderId) => {
    const confirmPaid = window.confirm('Confirm you have received this bank transfer? This will mark the order as paid.');
    if (!confirmPaid) return;
    setOrders(prev => prev.map(o => {
      if (o.id === orderId || o.orderNumber === orderId) {
        updateOrderInDb(o.orderNumber || o.id, { payment_status: 'paid', fulfillment_status: 'Confirmed' }).catch(err => console.warn('Supabase payment sync error:', err));
        return { ...o, paymentStatus: 'Paid', status: o.status === 'pending_payment' ? 'confirmed' : o.status, fulfillmentStatus: o.status === 'pending_payment' ? 'Confirmed' : (o.fulfillmentStatus || 'Confirmed') };
      }
      return o;
    }));
    triggerToast('Payment marked as received (bank transfer).');
  };

  const isAnyModalOpen = Boolean(
    isAddProductOpen || editingProduct || isDispatchModalOpen || viewOrderDetails ||
    editingOrder || isAddDiscountOpen || editingDiscount || isAddCategoryOpen ||
    editingCategory || isAddSubscriberOpen || editingSubscriber || isAddReviewOpen ||
    isAddShippingRateOpen || recoveryOrderTarget || isMobileMenuOpen
  );
  const portalRootRef = useRef(null);
  useScrollLock(isAnyModalOpen, portalRootRef);

  // ══════════════════════════════════════════════════════════
  // ORDER LIFELINE ADVANCEMENT (confirmed -> processing -> shipped -> delivered)
  // ══════════════════════════════════════════════════════════
  const handleAdvanceLifeline = (orderId, targetStatus = null, tracking = '', courierOverride = '') => {
    const existingOrder = orders.find(o => o.id === orderId || o.orderNumber === orderId);
    if (!existingOrder) return;

    let resolvedStatus = targetStatus;
    if (!resolvedStatus) {
      if (existingOrder.status === 'confirmed') resolvedStatus = 'processing';
      else if (existingOrder.status === 'processing') resolvedStatus = 'shipped';
      else if (existingOrder.status === 'shipped') resolvedStatus = 'delivered';
      else resolvedStatus = existingOrder.status;
    }

    const cleanTracking = String(tracking || existingOrder.trackingNumber || '').trim();
    const chosenCourier = String(courierOverride || dispatchCourier || existingOrder.courier || '').trim();

    if (resolvedStatus === 'shipped') {
      if (!chosenCourier) {
        triggerToast('Please select a delivery company before dispatching.');
        return;
      }
      if (!cleanTracking) {
        triggerToast('Please enter a tracking number before dispatching.');
        return;
      }
    }

    setOrders(prev => prev.map(o => {
      if (o.id === orderId || o.orderNumber === orderId) {
        // Sync lifeline advancement + courier + tracking to Supabase cloud table
        const capitalizedStatus = resolvedStatus.charAt(0).toUpperCase() + resolvedStatus.slice(1).toLowerCase();
        updateOrderInDb(o.orderNumber || o.id, {
          fulfillment_status: capitalizedStatus,
          tracking_number: cleanTracking || null,
          ...(chosenCourier ? { shipping_method: chosenCourier } : {})
        }).catch(err => console.warn('Supabase status sync error:', err));

        // Trigger customer dispatch confirmation email when order is marked as dispatched
        if (resolvedStatus === 'shipped' && o.customer?.email) {
          fetch('/api/send-shipping-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderNumber: o.orderNumber || o.id,
              clientName: o.customer.fullName || 'Valued Client',
              email: o.customer.email,
              trackingNumber: cleanTracking,
              courier: chosenCourier,
              items: o.items || []
            })
          })
            .then(res => res.json())
            .then(data => console.log('[House of Nina] Dispatch email status:', data))
            .catch(err => console.warn('[House of Nina] Dispatch email error:', err));
        }

        return {
          ...o,
          status: resolvedStatus,
          trackingNumber: cleanTracking || o.trackingNumber,
          courier: chosenCourier || o.courier
        };
      }
      return o;
    }));
    setOpenKebabId(null);
    setIsDispatchModalOpen(false);
    setDispatchTrackingNum('');
    triggerToast(resolvedStatus === 'shipped' ? `Order marked as dispatched & confirmation email sent!` : `Order updated to: ${resolvedStatus || 'advanced'}`);
  };

  const handleDeleteOrder = (orderId) => {
    if (confirm(`Delete order ${orderId}?`)) {
      const target = orders.find(o => o.id === orderId || o.orderNumber === orderId);
      setOrders(prev => prev.filter(o => o.id !== orderId && o.orderNumber !== orderId));
      deleteOrderInDb(target?.dbId || target?.orderNumber || orderId).then(({ error }) => {
        if (error) console.warn('[House of Nina] Could not delete order in cloud', error);
      });
      triggerToast(`Order ${orderId} deleted`);
    }
    setOpenKebabId(null);
  };

  const handleSaveOrderEdit = (e) => {
    e.preventDefault();
    if (!editingOrder) return;

    const prevOrder = orders.find(o => o.id === editingOrder.id);
    const cleanTracking = String(editingOrder.trackingNumber || '').trim();
    const chosenCourier = String(editingOrder.courier || '').trim();

    if (editingOrder.status === 'shipped') {
      if (!chosenCourier) {
        triggerToast('Please select a delivery company before marking as Dispatched.');
        return;
      }
      if (!cleanTracking) {
        triggerToast('Please enter a tracking number before marking as Dispatched.');
        return;
      }
    }

    const updatedOrder = {
      ...editingOrder,
      trackingNumber: cleanTracking,
      courier: chosenCourier || editingOrder.courier
    };

    setOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o));

    const capitalizedStatus = updatedOrder.status.charAt(0).toUpperCase() + updatedOrder.status.slice(1).toLowerCase();
    updateOrderInDb(updatedOrder.orderNumber || updatedOrder.id, {
      fulfillment_status: capitalizedStatus,
      tracking_number: cleanTracking || null,
      ...(chosenCourier ? { shipping_method: chosenCourier } : {})
    }).catch(err => console.warn('Supabase order edit sync error:', err));

    const justDispatched = updatedOrder.status === 'shipped' && prevOrder?.status !== 'shipped';
    if (justDispatched && updatedOrder.customer?.email) {
      fetch('/api/send-shipping-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: updatedOrder.orderNumber || updatedOrder.id,
          clientName: updatedOrder.customer.fullName || 'Valued Client',
          email: updatedOrder.customer.email,
          trackingNumber: cleanTracking,
          courier: chosenCourier,
          items: updatedOrder.items || []
        })
      })
        .then(res => res.json())
        .then(data => console.log('[House of Nina] Dispatch email status:', data))
        .catch(err => console.warn('[House of Nina] Dispatch email error:', err));
    }

    setEditingOrder(null);
    triggerToast(
      justDispatched
        ? `Order ${updatedOrder.orderNumber} marked as dispatched & confirmation email sent!`
        : `Order ${updatedOrder.orderNumber} updated`
    );
  };

  // ══════════════════════════════════════════════════════════
  // CATEGORIES CRUD
  // ══════════════════════════════════════════════════════════
  const handleCreateCategory = (e) => {
    e.preventDefault();
    const clean = categoryInputName.trim();
    if (!clean) return;
    if (categories.includes(clean)) {
      alert('Category already exists.');
      return;
    }
    setCategories([...categories, clean]);
    setCategoryInputName('');
    setIsAddCategoryOpen(false);
    triggerToast(`✓ Category "${clean}" added`);
  };

  const handleUpdateCategory = (e) => {
    e.preventDefault();
    const clean = categoryInputName.trim();
    if (!clean || !editingCategory) return;
    setCategories(categories.map(c => c === editingCategory ? clean : c));
    // Also update any products using this category
    setProducts(products.map(p => p.categoryName === editingCategory ? { ...p, categoryName: clean } : p));
    setEditingCategory(null);
    setCategoryInputName('');
    triggerToast(`✓ Category renamed to "${clean}"`);
  };

  const handleDeleteCategory = (catName) => {
    if (confirm(`Delete category "${catName}"?`)) {
      setCategories(categories.filter(c => c !== catName));
      triggerToast(`Category "${catName}" deleted`);
    }
  };

  // ══════════════════════════════════════════════════════════
  // PRODUCTS CRUD
  // ══════════════════════════════════════════════════════════
  const handleCreateProduct = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setProductModalError('');
    if (isSavingProduct) return;
    if (isImagePickerBusy || isVideoPickerBusy) {
      setProductModalError('Please wait while your image/video upload or black-stand cover finishes.');
      return;
    }

    try {
      const categoryName = productForm.categoryName || categories[0] || 'Wigs';
      const missing = [];
      if (!String(productForm.name || '').trim()) missing.push('Product Title');
      if (productForm.price === '' || productForm.price === null || Number.isNaN(Number(productForm.price))) missing.push('Price');
      if (missing.length > 0) {
        setProductModalError(`Please fill in: ${missing.join(', ')}.`);
        return;
      }

      const images = productForm.images?.length ? productForm.images : (productForm.image ? [productForm.image] : []);
      const parsedStock = parseInt(productForm.stockCount, 10);
      const stockCount = Number.isNaN(parsedStock) ? 10 : Math.max(0, parsedStock);
      const normalizedGroups = normalizeVariantGroups(productForm.variantGroups);
      const created = {
        id: `hn-${Date.now()}`,
        name: String(productForm.name || '').trim(),
        categoryName,
        category: categoryName,
        price: parseFloat(productForm.price) || 200,
        stockCount,
        inStock: stockCount > 0,
        isActive: true,
        images,
        image: images[0] || DEFAULT_PRODUCT_IMAGE,
        video: String(productForm.video || '').trim(),
        description: String(productForm.description || '').trim(),
        details: parseList(productForm.details),
        tag: String(productForm.tag || '').trim(),
        options: {
          lengths: parseList(productForm.lengths, ','),
          laceTypes: parseList(productForm.laceTypes, ','),
          customizable: productForm.customizable !== false,
          variantGroups: normalizedGroups,
          variantLabel: normalizedGroups[0]?.label || '',
          variants: normalizedGroups[0]?.options || [],
          imagePositions: productForm.imagePositions || {}
        },
        rating: 5.0,
        reviewsCount: 0
      };

      setIsSavingProduct(true);
      const { data: savedProduct, error } = await upsertProductInDb(created);
      if (error) {
        console.warn('[House of Nina] Could not save product in cloud', error);
        const draftId = saveProductAsDraft(
          productForm,
          `Auto-saved: ${error.message || 'Could not reach live site'}`,
          activeDraftId
        );
        setActiveDraftId(draftId);
        const errMsg = `Could not publish to live site (${error.message || 'network error'}). Saved automatically as a Draft so your work is safe.`;
        setProductModalError(errMsg);
        triggerToast('Saved as Draft. Retry publishing from Saved Drafts when ready.');
        return;
      }

      const persisted = savedProduct ? { ...created, ...savedProduct, video: created.video || savedProduct.video } : created;
      restoreProduct(persisted.id);
      if (activeDraftId) removeProductDraft(activeDraftId);
      const nextProducts = [persisted, ...products];
      saveAdminInventory(nextProducts);
      setProducts(nextProducts);
      setIsAddProductOpen(false);
      setProductForm(emptyProductForm(categoryName));
      setActiveDraftId(null);
      triggerToast(`✓ "${persisted.name}" created and live on site`);
    } catch (err) {
      const draftId = saveProductAsDraft(
        productForm,
        `Auto-saved: ${err?.message || 'Unexpected upload error'}`,
        activeDraftId
      );
      setActiveDraftId(draftId);
      const errMsg = `${err?.message || 'Unexpected error creating product.'} Saved automatically as a Draft.`;
      setProductModalError(errMsg);
      triggerToast('Saved as Draft. Retry publishing from Saved Drafts.');
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleUpdateProduct = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setProductModalError('');
    if (!editingProduct || isSavingProduct) return;
    if (isImagePickerBusy || isVideoPickerBusy) {
      setProductModalError('Please wait while your image/video upload or black-stand cover finishes.');
      return;
    }
    const missing = [];
    if (!String(editingProduct.name || '').trim()) missing.push('Product Title');
    if (editingProduct.price === '' || editingProduct.price === null || Number.isNaN(Number(editingProduct.price))) missing.push('Price');
    if (missing.length > 0) {
      setProductModalError(`Please fill in: ${missing.join(', ')}.`);
      return;
    }
    const images = editingProduct.images?.length
      ? editingProduct.images
      : (editingProduct.image ? [editingProduct.image] : []);
    const rawGroups = Array.isArray(editingProduct.options?.variantGroups)
      ? editingProduct.options.variantGroups
      : getProductVariantGroups(editingProduct.options);
    const normalizedGroups = normalizeVariantGroups(rawGroups);
    const updated = {
      ...editingProduct,
      category: editingProduct.category || editingProduct.categoryName,
      images,
      image: images[0] || DEFAULT_PRODUCT_IMAGE,
      video: (editingProduct.video || '').trim(),
      details: Array.isArray(editingProduct.details)
        ? editingProduct.details
        : parseList(editingProduct.details),
      options: {
        ...(editingProduct.options || {}),
        customizable: editingProduct.options?.customizable !== undefined
          ? Boolean(editingProduct.options.customizable)
          : String(editingProduct.category || editingProduct.categoryName || '').toLowerCase().includes('wig'),
        lengths: Array.isArray(editingProduct.options?.lengths)
          ? editingProduct.options.lengths
          : parseList(editingProduct.options?.lengths || '', ','),
        laceTypes: Array.isArray(editingProduct.options?.laceTypes)
          ? editingProduct.options.laceTypes
          : parseList(editingProduct.options?.laceTypes || '', ','),
        variantGroups: normalizedGroups,
        variantLabel: normalizedGroups[0]?.label || '',
        variants: normalizedGroups[0]?.options || []
      }
    };

    setIsSavingProduct(true);
    try {
      const { data: savedProduct, error } = await upsertProductInDb(updated);
      if (error) {
        console.warn('[House of Nina] Could not update product in cloud', error);
        const draftId = saveProductAsDraft(
          updated,
          `Auto-saved edit: ${error.message || 'Could not reach live site'}`,
          activeDraftId,
          updated.id
        );
        setActiveDraftId(draftId);
        const errMsg = `Could not update on live site (${error.message || 'network error'}). Unsaved changes saved automatically as a Draft.`;
        setProductModalError(errMsg);
        triggerToast('Edit saved as Draft. Retry publishing from Saved Drafts.');
        return;
      }

      const persisted = savedProduct ? { ...updated, ...savedProduct, video: updated.video || savedProduct.video } : updated;
      if (activeDraftId) removeProductDraft(activeDraftId);
      const nextProducts = products.map(p => p.id === persisted.id ? persisted : p);
      saveAdminInventory(nextProducts);
      setProducts(nextProducts);
      setEditingProduct(null);
      setActiveDraftId(null);
      triggerToast(`✓ "${persisted.name}" updated and live on site`);
    } catch (err) {
      const draftId = saveProductAsDraft(
        updated,
        `Auto-saved edit: ${err?.message || 'Unexpected error'}`,
        activeDraftId,
        updated.id
      );
      setActiveDraftId(draftId);
      const errMsg = `${err?.message || 'Unexpected error updating product.'} Saved automatically as a Draft.`;
      setProductModalError(errMsg);
      triggerToast('Edit saved as Draft. Retry publishing from Saved Drafts.');
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleDeleteProduct = (productId) => {
    if (confirm('Delete this product?')) {
      markProductDeleted(productId);
      const nextProducts = products.filter(p => p.id !== productId);
      saveAdminInventory(nextProducts);
      setProducts(nextProducts);
      deleteProductInDb(productId).then(({ error }) => {
        if (error) console.warn('[House of Nina] Could not delete product in cloud', error);
      });
      triggerToast('Product deleted');
    }
    setOpenKebabId(null);
  };

  const handleStockChange = (productId, delta) => {
    const updated = products.map(p => {
      if (p.id !== productId) return p;
      const next = Math.max(0, (p.stockCount || 0) + delta);
      return { ...p, stockCount: next, inStock: next > 0 };
    });
    saveAdminInventory(updated);
    setProducts(updated);
    const changed = updated.find(p => p.id === productId);
    if (changed) upsertProductInDb(changed).catch(() => {});
  };

  const handleToggleStockStatus = (productId) => {
    const updated = products.map(p => {
      if (p.id !== productId) return p;
      const next = !p.inStock;
      return { ...p, inStock: next, stockCount: next && p.stockCount === 0 ? 5 : p.stockCount };
    });
    saveAdminInventory(updated);
    setProducts(updated);
    const changed = updated.find(p => p.id === productId);
    if (changed) upsertProductInDb(changed).catch(() => {});
  };

  // ══════════════════════════════════════════════════════════
  // DISCOUNTS CRUD (Controls dynamic site cart promo field!)
  // ══════════════════════════════════════════════════════════
  const handleCreateDiscount = (e) => {
    e.preventDefault();
    if (!discountForm.code) {
      alert('Discount code required.');
      return;
    }
    const created = {
      id: `disc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: discountForm.code.toUpperCase().trim(),
      type: discountForm.type,
      value: parseFloat(discountForm.value) || 10,
      minSpend: parseFloat(discountForm.minSpend) || 0,
      usageCount: 0,
      maxUses: parseInt(discountForm.maxUses) || 100,
      status: 'active',
      expiresAt: discountForm.expiresAt
    };
    setDiscounts([created, ...discounts]);
    setIsAddDiscountOpen(false);
    setDiscountForm({ code: '', type: 'percentage', value: 10, minSpend: 100, maxUses: 100, expiresAt: '2026-12-31' });
    triggerToast(`✓ Code "${created.code}" created (now active on live site)`);
  };

  const handleUpdateDiscount = (e) => {
    e.preventDefault();
    if (!editingDiscount) return;
    const targetKey = editingDiscount.id || editingDiscount.code;
    setDiscounts(prev => prev.map(d => (d.id || d.code) === targetKey ? { ...editingDiscount, id: d.id || `disc-${editingDiscount.code}` } : d));
    setEditingDiscount(null);
    triggerToast(`✓ Code "${editingDiscount.code}" updated`);
  };

  const handleToggleDiscountStatus = (targetKey) => {
    setDiscounts(prev => prev.map(d => (d.id || d.code) === targetKey ? { ...d, status: d.status === 'active' ? 'paused' : 'active' } : d));
  };

  const handleDeleteDiscount = (targetKey) => {
    if (confirm('Delete this discount code?')) {
      setDiscounts(prev => prev.filter(d => (d.id || d.code) !== targetKey));
      triggerToast('Discount code deleted');
    }
  };

  // ══════════════════════════════════════════════════════════
  // REVIEWS CRUD
  // ══════════════════════════════════════════════════════════
  const handleCreateReview = (e) => {
    e.preventDefault();
    if (!reviewForm.client.trim() || !reviewForm.text.trim()) {
      triggerToast('Please provide a client name and feedback');
      return;
    }
    const productName = reviewForm.productName.trim() || 'Signature Unit';
    const matchedProduct = products.find(p => p.name === productName);
    const created = {
      id: `rev-${Date.now()}`,
      client: reviewForm.client.trim(),
      author: reviewForm.client.trim(),
      productId: matchedProduct?.id || null,
      productName,
      rating: Number(reviewForm.rating) || 5,
      date: reviewForm.date || todayDate,
      text: reviewForm.text.trim(),
      status: reviewForm.status || 'featured'
    };
    upsertReviewInDb(created).then(({ error }) => {
      if (error) console.warn('[House of Nina] Could not save review in cloud', error);
    });
    const nextReviews = [created, ...reviews];
    setReviews(nextReviews);
    if (created.status === 'featured') persistReviewModeration(nextReviews, created, 'featured');
    setIsAddReviewOpen(false);
    setReviewForm({
      client: '',
      productName: products[0]?.name || 'The Victoria Glass Bob',
      rating: 5,
      date: todayDate,
      text: '',
      status: 'featured'
    });
    triggerToast('✓ Client review created');
  };

  const handleUpdateReview = (e) => {
    e.preventDefault();
    if (!editingReview) return;
    const existing = reviews.find(r => r.id === editingReview.id) || editingReview;
    const nextStatus = editingReview.status || existing.status || 'pending';
    const normalizedReview = {
      ...existing,
      status: nextStatus
    };
    updateReviewStatusInDb(normalizedReview.id, nextStatus).then(({ error }) => {
      if (error) console.warn('[House of Nina] Could not update review status in cloud', error);
    });
    const nextReviews = reviews.map(r => r.id === normalizedReview.id ? normalizedReview : r);
    setReviews(nextReviews);
    persistReviewModeration(nextReviews, normalizedReview, nextStatus);
    setEditingReview(null);
    if (nextStatus === 'featured') {
      triggerToast('✓ Review approved and featured on site');
    } else if (nextStatus === 'declined') {
      triggerToast('Review declined and hidden from site');
    } else {
      triggerToast('✓ Review status updated');
    }
  };

  // ══════════════════════════════════════════════════════════
  // SHIPPING RATES CRUD
  // ══════════════════════════════════════════════════════════
  const handleCreateShippingRate = (e) => {
    e.preventDefault();
    if (!shippingRateForm.name.trim()) {
      triggerToast('Please provide a courier service name');
      return;
    }
    const created = {
      id: `ship-${Date.now()}`,
      name: shippingRateForm.name.trim(),
      price: parseFloat(shippingRateForm.price) || 0,
      estimatedDays: shippingRateForm.estimatedDays.trim() || '2 - 3 business days',
      status: shippingRateForm.status || 'active'
    };
    setShippingRates([...shippingRates, created]);
    setIsAddShippingRateOpen(false);
    setShippingRateForm({
      name: '',
      price: '',
      estimatedDays: '2 - 3 business days',
      status: 'active'
    });
    triggerToast(`✓ Shipping rate "${created.name}" created`);
  };

  const handleUpdateShippingRate = (e) => {
    e.preventDefault();
    if (!editingShippingRate) return;
    setShippingRates(shippingRates.map(s => s.id === editingShippingRate.id ? editingShippingRate : s));
    setEditingShippingRate(null);
    triggerToast(`✓ Shipping rate "${editingShippingRate.name}" updated`);
  };

  const handleDeleteShippingRate = (id) => {
    if (confirm('Delete this shipping rate option?')) {
      setShippingRates(shippingRates.filter(s => s.id !== id));
      triggerToast('Shipping rate deleted');
    }
  };

  const handleToggleShippingRateStatus = (id) => {
    setShippingRates(prev => prev.map(s => s.id === id ? { ...s, status: s.status === 'active' ? 'paused' : 'active' } : s));
  };

  const handleToggleIgFeedProduct = (productId) => {
    const baseIds = Array.isArray(igFeedIds) ? igFeedIds : products.slice(0, 6).map(p => p.id);
    const exists = baseIds.includes(productId);
    const next = exists ? baseIds.filter(id => id !== productId) : [...baseIds, productId];
    setIgFeedIds(next);
    saveIgFeedIds(next);
    triggerToast(exists ? 'Removed product from Homepage IG Feed' : '✓ Added product to Homepage IG Feed');
  };

  const handleCreateComboDeal = (e) => {
    e.preventDefault();
    const primaryId = comboForm.primaryProductId || products[0]?.id;
    const secondaryId = comboForm.secondaryProductId || products[1]?.id || products[0]?.id;
    if (!primaryId || !secondaryId) {
      triggerToast('Please select two products for the combo deal');
      return;
    }
    const p1 = products.find(p => p.id === primaryId);
    const p2 = products.find(p => p.id === secondaryId);
    const created = {
      id: `combo-${Date.now()}`,
      title: comboForm.title.trim() || `${p1?.name || 'Unit'} + ${p2?.name || 'Silk'}`,
      primaryProductId: primaryId,
      primaryProductName: p1?.name || '',
      secondaryProductId: secondaryId,
      secondaryProductName: p2?.name || '',
      discountPercent: Math.max(1, Math.min(90, Number(comboForm.discountPercent) || 10)),
      tagline: comboForm.tagline.trim(),
      isActive: true
    };
    const next = [...comboDeals, created];
    setComboDeals(next);
    saveComboDeals(next);
    setComboForm({ title: '', primaryProductId: '', secondaryProductId: '', discountPercent: 10, tagline: '' });
    triggerToast(`✓ Combo deal "${created.title}" added to site`);
  };

  const handleSetDefaultComboDeal = (id) => {
    const picked = comboDeals.find(c => c.id === id);
    if (!picked) return;
    const next = [picked, ...comboDeals.filter(c => c.id !== id)];
    setComboDeals(next);
    saveComboDeals(next);
    triggerToast(`✓ "${picked.title}" set as default combo deal`);
  };

  const handleToggleComboDeal = (id) => {
    const next = comboDeals.map(c => c.id === id ? { ...c, isActive: c.isActive === false } : c);
    setComboDeals(next);
    saveComboDeals(next);
  };

  const handleDeleteComboDeal = (id) => {
    const next = comboDeals.filter(c => c.id !== id);
    setComboDeals(next);
    saveComboDeals(next);
    triggerToast('Combo deal removed');
  };

  const handleAddCourierPartner = (rawName) => {
    const name = String(rawName || newCourierName || '').trim();
    if (!name) {
      triggerToast('Please enter a courier partner name');
      return;
    }
    if (courierPartners.some(c => c.toLowerCase() === name.toLowerCase())) {
      setDispatchCourier(courierPartners.find(c => c.toLowerCase() === name.toLowerCase()));
      setNewCourierName('');
      triggerToast(`"${name}" is already in your courier partners`);
      return;
    }
    const next = [...courierPartners, name];
    setCourierPartners(next);
    upsertStoreSettingInDb('courier_partners', next).catch(() => {});
    setDispatchCourier(name);
    setNewCourierName('');
    triggerToast(`✓ Courier partner "${name}" added`);
  };

  const handleDeleteCourierPartner = (name) => {
    if (courierPartners.length <= 1) {
      triggerToast('Keep at least one courier partner');
      return;
    }
    const next = courierPartners.filter(c => c !== name);
    setCourierPartners(next);
    upsertStoreSettingInDb('courier_partners', next).catch(() => {});
    if (dispatchCourier === name) {
      setDispatchCourier(next[0] || '');
    }
    triggerToast(`Removed courier partner "${name}"`);
  };

  // ══════════════════════════════════════════════════════════
  // RESTOCK SUBSCRIBERS CRUD
  // ══════════════════════════════════════════════════════════
  const handleCreateSubscriber = (e) => {
    e.preventDefault();
    if (!subscriberForm.name.trim() || !subscriberForm.email.trim()) {
      triggerToast('Subscriber name and email are required');
      return;
    }
    const created = {
      id: `sub-${Date.now()}`,
      name: subscriberForm.name.trim(),
      email: subscriberForm.email.trim(),
      productName: (subscriberForm.productName || '').trim(),
      type: subscriberForm.type || 'VIP Restock Drop',
      date: subscriberForm.date || todayDate,
      status: 'pending'
    };
    setSubscribers([created, ...subscribers]);
    upsertSubscriberInDb(created).catch(() => {});
    setIsAddSubscriberOpen(false);
    setSubscriberForm({
      name: '',
      email: '',
      productName: '',
      type: 'VIP Restock Drop',
      date: todayDate
    });
    triggerToast(`✓ Subscriber "${created.name}" added to waitlist`);
  };

  const handleSendSingleRestockAlert = async (sub) => {
    if (!sub?.email) return;
    const itemName = sub.productName || 'House of Nina Collection';
    try {
      const res = await fetch('/api/send-restock-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: sub.email,
          clientName: sub.name || 'Valued Client',
          productName: itemName,
          type: 'restock'
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.error) throw new Error(data?.error || 'Failed to send');
      if (data?.mode === 'simulated') {
        triggerToast('Email not delivered (RESEND_API_KEY missing on server).');
        return;
      }
      const updated = { ...sub, status: 'notified', notifiedAt: todayDate };
      setSubscribers(prev => prev.map(s => (s.id === sub.id ? updated : s)));
      upsertSubscriberInDb(updated).catch(() => {});
      triggerToast(`Restock alert sent to ${sub.name || sub.email} for "${itemName}".`);
    } catch (err) {
      triggerToast(`Restock email failed: ${err?.message || 'check email config'}`);
    }
  };

  const handleUpdateSubscriber = (e) => {
    e.preventDefault();
    if (!editingSubscriber) return;
    setSubscribers(subscribers.map(s => s.id === editingSubscriber.id ? editingSubscriber : s));
    setEditingSubscriber(null);
    triggerToast(`✓ Subscriber "${editingSubscriber.name}" updated`);
  };

  const handleDeleteSubscriber = (id) => {
    if (confirm('Remove this subscriber from waitlist?')) {
      setSubscribers(subscribers.filter(s => s.id !== id));
      deleteSubscriberInDb(id).catch(() => {});
      triggerToast('Subscriber removed from waitlist');
    }
  };

  // Filtered views
  const filteredOrders = orders.filter(o => {
    if (ordersStatusFilter !== 'all' && o.status !== ordersStatusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.email.toLowerCase().includes(q) ||
        o.customer.postalCode.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredProducts = products.filter(p => {
    if (productsCategoryFilter !== 'all' && p.categoryName !== productsCategoryFilter) return false;
    if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const filteredReviews = reviews.filter(r => {
    if (reviewStatusFilter === 'pending' && r.status !== 'pending' && r.status !== 'awaiting_approval') return false;
    if (reviewStatusFilter === 'featured' && r.status !== 'featured') return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        (r.client || '').toLowerCase().includes(q) ||
        (r.text || '').toLowerCase().includes(q) ||
        (r.productName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (!isOpen) return null;

  return (
    <div className="adminPortalRoot" ref={portalRootRef}>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="adminToast">
          <CheckCircle2 size={16} color="var(--color-accent)" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          TOP NAVIGATION (SAME AS LIVE SITE HEADER - MINUS CART & SAVED)
          ══════════════════════════════════════════════════════════ */}
      <div className="adminTopStickyWrapper">
        {/* Navbar */}
        <header className="adminNavbar">
          <div className="adminNavOuterContainer">
            <div className="adminNavPillWrapper">
              {/* Brand Wordmark (Authentic Alex Brush font matching live site header) */}
              <a
                href="#"
                className="adminBrandWordmark brand-wordmark"
                onClick={(e) => {
                  e.preventDefault();
                  if (onSwitchToStorefront) onSwitchToStorefront();
                  else onClose();
                }}
                title="House of Nina"
                aria-label="House of Nina"
                style={{ fontFamily: "'Alex Brush', 'Great Vibes', cursive" }}
              >
                House of Nina
              </a>

              {/* Desktop Center Links (Dashboard, Orders, Products, Categories, Discounts, Reviews, Restock, Settings) */}
              <nav className="adminDesktopNavLinks" aria-label="Admin Navigation">
                <button
                  type="button"
                  className={`adminNavLinkBtn ${activeTab === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setActiveTab('dashboard')}
                >
                  Dashboard
                </button>

                <button
                  type="button"
                  className={`adminNavLinkBtn ${activeTab === 'orders' ? 'active' : ''}`}
                  onClick={() => setActiveTab('orders')}
                >
                  Orders
                  {ordersRequiringAction > 0 && (
                    <span className="adminNavCountBadge">{ordersRequiringAction}</span>
                  )}
                </button>

                <button
                  type="button"
                  className={`adminNavLinkBtn ${activeTab === 'products' ? 'active' : ''}`}
                  onClick={() => setActiveTab('products')}
                >
                  Products
                </button>

                <button
                  type="button"
                  className={`adminNavLinkBtn ${activeTab === 'categories' ? 'active' : ''}`}
                  onClick={() => setActiveTab('categories')}
                >
                  Categories
                </button>

                <button
                  type="button"
                  className={`adminNavLinkBtn ${activeTab === 'discounts' ? 'active' : ''}`}
                  onClick={() => setActiveTab('discounts')}
                >
                  Discounts
                  {activeDiscountsCount > 0 && (
                    <span className="adminNavCountBadge" style={{ backgroundColor: '#2E7D32' }}>{activeDiscountsCount}</span>
                  )}
                </button>

                <button
                  type="button"
                  className={`adminNavLinkBtn ${activeTab === 'reviews' ? 'active' : ''}`}
                  onClick={() => setActiveTab('reviews')}
                >
                  Reviews
                  {pendingReviewsCount > 0 && (
                    <span className="adminNavCountBadge" style={{ backgroundColor: '#D97706' }}>
                      {pendingReviewsCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className={`adminNavLinkBtn ${activeTab === 'subscribers' ? 'active' : ''}`}
                  onClick={() => setActiveTab('subscribers')}
                >
                  Restock
                </button>

                <button
                  type="button"
                  className={`adminNavLinkBtn ${activeTab === 'settings' ? 'active' : ''}`}
                  onClick={() => setActiveTab('settings')}
                >
                  Settings
                </button>
              </nav>

              {/* Nav Actions: Mobile Hamburger on mobile */}
              <div className="adminNavActions">
                {/* Mobile Hamburger Button with Gold Background and White Icon */}
                <button
                  type="button"
                  className="adminMobileMenuBtn"
                  onClick={() => setIsMobileMenuOpen(true)}
                  aria-label="Open Navigation Menu"
                >
                  <Menu size={18} strokeWidth={2} />
                </button>
              </div>
            </div>
          </div>
        </header>
      </div>

      {/* ══════════════════════════════════════════════════════════
          MOBILE DRAWER NAVIGATION
          ══════════════════════════════════════════════════════════ */}
      {/* ══════════════════════════════════════════════════════════
          MOBILE DRAWER NAVIGATION (MIMICKING LIVE SITE FLOATING DRAWER)
          ══════════════════════════════════════════════════════════ */}
      <div 
        className={`adminMobileDrawerOverlay ${isMobileMenuOpen ? 'open' : ''}`} 
        onClick={() => setIsMobileMenuOpen(false)}
        aria-hidden="true"
      />

      <aside 
        className={`adminMobileDrawer ${isMobileMenuOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation Menu"
      >
        <div>
          <div className="adminMobileDrawerHeader">
            <span style={{ fontFamily: "'Alex Brush', 'Great Vibes', cursive", fontSize: '26px', color: 'var(--color-primary)' }}>
              House of Nina
            </span>
            <button 
              type="button" 
              className="adminDrawerCloseBtn"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={22} strokeWidth={1.75} />
            </button>
          </div>

          <div className="adminMobileDrawerLinks">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: ordersRequiringAction },
              { id: 'products', label: 'Products', icon: Package },
              { id: 'categories', label: 'Categories', icon: Layers },
              { id: 'discounts', label: 'Discounts', icon: Tag, badge: activeDiscountsCount },
              { id: 'reviews', label: 'Reviews', icon: Star, badge: pendingReviewsCount },
              { id: 'subscribers', label: 'Restock Alerts', icon: BellRing },
              { id: 'settings', label: 'Settings', icon: Settings }
            ].map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`adminMobileDrawerLink ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsMobileMenuOpen(false);
                  }}
                >
                  <Icon size={18} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="adminNavCountBadge">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="adminMobileDrawerFooter">
          <button
            type="button"
            className="adminReturnSiteBtn"
            onClick={() => {
              setIsMobileMenuOpen(false);
              if (onSwitchToStorefront) onSwitchToStorefront();
              else onClose();
            }}
          >
            <Store size={15} />
            <span>Return to Live Site</span>
          </button>

        </div>
      </aside>

      {/* ══════════════════════════════════════════════════════════
          MAIN CANVAS WORKSPACE
          ══════════════════════════════════════════════════════════ */}
      <div className="adminMainCanvas">
        <div className="adminContentCard">

          {/* ══════════════ TAB 1: DASHBOARD ══════════════ */}
          {activeTab === 'dashboard' && (
            <>
              <div className="pageHeader">
                <div className="pageHeaderLeft">
                  <h1 className="pageTitle">Hi, Nina,</h1>
                  <p className="pageSubtitle">Today's store activity.</p>
                </div>
                <div className="pageHeaderActions">
                  <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                    {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>

              {/* 4 Visibly Coloured Stats Cards (Terracotta, Dusty Rose, Sage Green, Warm Champagne) */}
              <div className="statsGrid">
                <div className="statCard statCardTerracotta">
                  <div className="statHeader">
                    <div className="statIconWrap">
                      <TrendingUp size={15} strokeWidth={2.2} />
                    </div>
                    <div className="statTitle">Total Revenue</div>
                  </div>
                  <div className="statValue" style={{ fontSize: '1.75rem' }}>
                    £{stats.totalRevenue.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="statTrend">
                    {stats.paidOrdersCount} {stats.paidOrdersCount === 1 ? 'paid order' : 'paid orders'}
                  </div>
                </div>

                <div className="statCard statCardRose">
                  <div className="statHeader">
                    <div className="statIconWrap">
                      <ShoppingBag size={15} strokeWidth={2.2} />
                    </div>
                    <div className="statTitle">Orders to Fulfill</div>
                  </div>
                  <div className="statValue">{stats.ordersRequiringAction}</div>
                  <button 
                    type="button" 
                    onClick={() => setActiveTab('orders')} 
                    className="statLink"
                  >
                    View orders →
                  </button>
                </div>

                <div className="statCard statCardSage">
                  <div className="statHeader">
                    <div className="statIconWrap">
                      <Package size={15} strokeWidth={2.2} />
                    </div>
                    <div className="statTitle">Catalog Products</div>
                  </div>
                  <div className="statValue">{stats.totalProducts}</div>
                  <button 
                    type="button" 
                    onClick={() => setActiveTab('products')} 
                    className="statLink"
                  >
                    Manage inventory →
                  </button>
                </div>

                <div className="statCard statCardBlue">
                  <div className="statHeader">
                    <div className="statIconWrap">
                      <Tag size={15} strokeWidth={2.2} />
                    </div>
                    <div className="statTitle">Active Discounts</div>
                  </div>
                  <div className="statValue">{stats.activeDiscountsCount}</div>
                  <button 
                    type="button" 
                    onClick={() => setActiveTab('discounts')} 
                    className="statLink"
                  >
                    Manage codes →
                  </button>
                </div>
              </div>

              {/* Recent Orders Overview */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', margin: 0 }}>Recent Orders</h2>
                <button 
                  type="button" 
                  onClick={() => setActiveTab('orders')} 
                  style={{ background: 'none', border: 'none', color: 'var(--color-accent)', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  View all ({orders.length}) →
                </button>
              </div>

              <div className="tableContainer adminDesktopTableView">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Status</th>
                      <th>Total</th>
                      <th style={{ textAlign: 'right' }}>Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--color-muted)', fontSize: '0.84rem' }}>
                          No orders yet. New client orders will appear here.
                        </td>
                      </tr>
                    ) : orders.slice(0, 4).map(o => (
                      <tr key={o.id}>
                        <td>
                          <strong>{o.orderNumber}</strong>
                        </td>
                        <td>{o.customer.fullName}</td>
                        <td>
                          <span className={`badge ${o.status}`}>
                            {o.status === 'delivered' ? 'Delivered' : o.status}
                          </span>
                        </td>
                        <td><strong>£{Number(o.total).toFixed(2)}</strong></td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                            {/* Secondary: View */}
                            <button
                              type="button"
                              className="btnSecondary"
                              onClick={() => setViewOrderDetails(o)}
                              aria-label={`View details for order ${o.orderNumber}`}
                              style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px', borderRadius: '6px', fontWeight: 600 }}
                            >
                              <Eye size={12} />
                              <span>View</span>
                            </button>

                            {/* Primary: Lifeline action for active orders */}
                            {o.status === 'confirmed' && (
                              <button
                                type="button"
                                className="btnPrimary"
                                onClick={() => handleAdvanceLifeline(o.id, 'processing')}
                                style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px', fontWeight: 600 }}
                                aria-label={`Advance order ${o.orderNumber} to processing`}
                              >
                                Process
                              </button>
                            )}
                            {o.status === 'processing' && (
                              <button
                                type="button"
                                className="btnPrimary"
                                onClick={() => {
                                  setDispatchOrderTarget(o);
                                  setDispatchTrackingNum('');
                                  setIsDispatchModalOpen(true);
                                }}
                                style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px', fontWeight: 600 }}
                                aria-label={`Ship order ${o.orderNumber}`}
                              >
                                Ship
                              </button>
                            )}
                            {o.status === 'shipped' && (
                              <button
                                type="button"
                                className="btnPrimary"
                                onClick={() => handleAdvanceLifeline(o.id, 'delivered')}
                                style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px', fontWeight: 600 }}
                                aria-label={`Mark order ${o.orderNumber} as delivered`}
                              >
                                Deliver
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Recent Orders Stacked Cards */}
              <div className="adminMobileCardView" role="region" aria-label="Recent orders">
                {orders.length === 0 && (
                  <div className="emptyStateContainer" style={{ padding: '28px 16px' }}>
                    <h3 className="emptyStateTitle">No orders yet</h3>
                    <p className="emptyStateDesc">New client orders will appear here.</p>
                  </div>
                )}
                {orders.slice(0, 4).map(o => (
                  <div key={`recent-m-${o.id}`} className="adminMobileCard">
                    <div className="adminMobileCardHeader">
                      <div>
                        <div className="adminCardOrderNumber">{o.orderNumber}</div>
                        <div className="adminCardDate">
                          {new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                      </div>
                      <span className={`badge ${o.status}`}>
                            {o.status === 'delivered' ? 'Delivered' : o.status}
                          </span>
                    </div>

                    <div className="adminMobileCardBody">
                      <div className="adminCardCustomerRow">
                        <span className="adminCardCustomerName">{o.customer.fullName}</span>
                      </div>
                    </div>

                    <div className="adminMobileCardFooter">
                      <div className="adminCardTotalSection">
                        <span className="adminCardTotalLabel">Total</span>
                        <span className="adminCardTotalValue">£{Number(o.total).toFixed(2)}</span>
                      </div>

                      <div className="adminCardActionGroup">
                        {/* Secondary: View */}
                        <button
                          type="button"
                          className="btnSecondary adminCardActionBtn"
                          title="View Order Details"
                          aria-label={`View details for order ${o.orderNumber}`}
                          onClick={() => setViewOrderDetails(o)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Eye size={13} />
                          <span>View</span>
                        </button>

                        {/* Primary: Lifeline action for active orders */}
                        {o.status === 'confirmed' && (
                          <button
                            type="button"
                            className="btnPrimary adminCardActionBtn"
                            onClick={() => handleAdvanceLifeline(o.id, 'processing')}
                            aria-label={`Process order ${o.orderNumber}`}
                          >
                            Process
                          </button>
                        )}
                        {o.status === 'processing' && (
                          <button
                            type="button"
                            className="btnPrimary adminCardActionBtn"
                            onClick={() => {
                              setDispatchOrderTarget(o);
                              setDispatchTrackingNum('');
                              setIsDispatchModalOpen(true);
                            }}
                            aria-label={`Ship order ${o.orderNumber}`}
                          >
                            Ship
                          </button>
                        )}
                        {o.status === 'shipped' && (
                          <button
                            type="button"
                            className="btnPrimary adminCardActionBtn"
                            onClick={() => handleAdvanceLifeline(o.id, 'delivered')}
                            aria-label={`Deliver order ${o.orderNumber}`}
                          >
                            Deliver
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* ══════════════ TAB 2: ORDERS              </div>
            </>
          )}

          {/* ══════════════ TAB 2: ORDERS (CONFIRMED -> PROCESSING -> SHIPPED -> DELIVERED) ══════════════ */}
          {activeTab === 'orders' && (
            <>
              <div className="pageHeader">
                <div className="pageHeaderLeft">
                  <h1 className="pageTitle">Orders</h1>
                  <p className="pageSubtitle">Lifeline: Confirmed → Processing → Shipped → Delivered.</p>
                </div>
              </div>

              {/* Order Lifeline Tabs */}
              <div className="toolbar">
                <ScrollableTabs>
                  {[
                    { id: 'all', label: 'All Orders', mobileLabel: `All (${orders.length})` },
                    { id: 'confirmed', label: 'Confirmed', mobileLabel: 'Confirmed' },
                    { id: 'processing', label: 'Processing', mobileLabel: 'Processing' },
                    { id: 'shipped', label: 'Shipped', mobileLabel: 'Shipped' },
                    { id: 'delivered', label: 'Delivered', mobileLabel: 'Delivered' },
                    { id: 'abandoned', label: `Abandoned (${orders.filter(o => o.status === 'abandoned').length})`, mobileLabel: `Abandoned (${orders.filter(o => o.status === 'abandoned').length})` }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`tabBtn ${ordersStatusFilter === tab.id ? 'active' : ''}`}
                      onClick={() => setOrdersStatusFilter(tab.id)}
                    >
                      <span className="desktopTabLabel">{tab.label}</span>
                      <span className="mobileTabLabel">{tab.mobileLabel}</span>
                    </button>
                  ))}
                </ScrollableTabs>

                <div className="searchBar">
                  <Search size={15} color="var(--color-text-secondary)" />
                  <input
                    type="text"
                    className="searchInput"
                    placeholder="Search by order, name, or email"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="emptyStateCard">
                  <ShoppingBag size={32} color="var(--color-text-tertiary)" />
                  <div className="emptyStateTitle">No orders found</div>
                  <p className="emptyStateSubtitle">Try another status or clear your search.</p>
                  <button 
                    type="button" 
                    className="btnPrimary" 
                    onClick={() => { setOrdersStatusFilter('all'); setSearchQuery(''); }}
                  >
                    Show All Orders
                  </button>
                </div>
              ) : (
                <>
                  <div className="tableContainer adminDesktopTableView">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Order</th>
                          <th>Customer</th>
                          <th>Items</th>
                          <th>Total</th>
                          <th>Lifeline Status</th>
                          <th>Tracking</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrders.map((order, idx) => (
                          <tr key={order.id}>
                            <td>
                              <strong>{order.orderNumber || order.id || 'HN-8492'}</strong>
                              <span style={{ display: 'block', fontSize: '0.74rem', color: 'var(--color-text-secondary)' }}>
                                {new Date(order.createdAt || Date.now()).toLocaleDateString('en-GB')}
                              </span>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{order.customer?.fullName || 'Valued Client'}</div>
                              <div style={{ fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>
                                {order.customer?.city || 'London'}, {order.customer?.postalCode || 'UK'}
                              </div>
                            </td>
                            <td>
                              <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '3px', lineHeight: 1.35 }}>
                                {(order.items || []).length > 0 ? (
                                  order.items.map((it, itemIdx) => (
                                    <span key={`${order.id}-item-${itemIdx}`}>
                                      {it.quantity || 1}x {it.name || 'Luxury Unit'}
                                    </span>
                                  ))
                                ) : (
                                  <span>Custom Unit</span>
                                )}
                              </div>
                            </td>
                            <td>
                              <strong style={{ fontSize: '0.92rem' }}>£{Number(order.total || 0).toFixed(2)}</strong>
                            </td>
                            <td>
                              <span className={`badge ${order.status || 'confirmed'}`}>
                                {order.status === 'delivered' ? 'Delivered' : (order.status || 'Confirmed')}
                              </span>
                            </td>
                            <td>
                              {order.trackingNumber ? (
                                <span style={{ fontSize: '0.68rem', fontFamily: 'monospace', fontWeight: 600 }}>
                                  {order.trackingNumber}
                                </span>
                              ) : (
                                <span style={{ fontSize: '0.76rem', color: 'var(--color-text-tertiary)' }}>
                                  -
                                </span>
                              )}
                            </td>
                            <td style={{ textAlign: 'right', position: 'relative' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                                {/* Secondary: View Order Details & Slip */}
                                <button
                                  type="button"
                                  className="btnSecondary"
                                  onClick={() => setViewOrderDetails(order)}
                                  aria-label={`View details and slip for order ${order.orderNumber}`}
                                  style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px', borderRadius: '6px', fontWeight: 600 }}
                                >
                                  <Eye size={12} />
                                  <span>View</span>
                                </button>

                                {/* Primary: 1-Click Lifeline Advance Action */}
                                {order.status === 'confirmed' && (
                                  <button
                                    type="button"
                                    className="btnPrimary"
                                    onClick={() => handleAdvanceLifeline(order.id, 'processing')}
                                    style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px', fontWeight: 600 }}
                                    aria-label={`Advance order ${order.orderNumber} to processing`}
                                  >
                                    Process
                                  </button>
                                )}
                                {order.status === 'processing' && (
                                  <button
                                    type="button"
                                    className="btnPrimary"
                                    onClick={() => {
                                      setDispatchOrderTarget(order);
                                      setDispatchTrackingNum('');
                                      setIsDispatchModalOpen(true);
                                    }}
                                    style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px', fontWeight: 600 }}
                                    aria-label={`Ship order ${order.orderNumber}`}
                                  >
                                    Ship
                                  </button>
                                )}
                                {order.status === 'shipped' && (
                                  <button
                                    type="button"
                                    className="btnPrimary"
                                    onClick={() => handleAdvanceLifeline(order.id, 'delivered')}
                                    style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px', fontWeight: 600 }}
                                    aria-label={`Mark order ${order.orderNumber} as delivered`}
                                  >
                                    Deliver
                                  </button>
                                )}
                                {order.status === 'abandoned' && (
                                  <button
                                    type="button"
                                    className="btnPrimary"
                                    onClick={() => handleOpenRecoveryModal(order)}
                                    style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', background: '#D99A83', borderColor: '#C4836B', color: '#16110F', display: 'inline-flex', alignItems: 'center', gap: '4px', borderRadius: '6px', fontWeight: 600 }}
                                    aria-label={`Recover abandoned bag for order ${order.orderNumber}`}
                                  >
                                    <RotateCcw size={12} strokeWidth={2.4} />
                                    <span>Recover</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  className="kebabTriggerBtn"
                                  title="Order Actions"
                                  aria-label={`Order actions for ${order.orderNumber}`}
                                  onClick={(e) => toggleKebab(e, order.id, idx >= Math.max(0, filteredOrders.length - 2))}
                                >
                                  <MoreVertical size={16} />
                                </button>
                              </div>

                              {openKebabId === order.id && kebabCoords && createPortal(
                                <div
                                  className={`kebabMenu ${kebabCoords.openUpward ? 'openUpward' : ''}`}
                                  style={{
                                    position: 'fixed',
                                    top: kebabCoords.top !== null ? `${kebabCoords.top}px` : 'auto',
                                    bottom: kebabCoords.bottom !== null ? `${kebabCoords.bottom}px` : 'auto',
                                    right: kebabCoords.right !== null ? `${kebabCoords.right}px` : 'auto',
                                    left: kebabCoords.left !== null ? `${kebabCoords.left}px` : 'auto',
                                    zIndex: 999999
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    className="kebabItem"
                                    onClick={() => {
                                      setViewOrderDetails(order);
                                      setOpenKebabId(null);
                                      setKebabCoords(null);
                                    }}
                                  >
                                    <Eye size={14} />
                                    <span>Lifeline &amp; Slip</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="kebabItem"
                                    onClick={() => {
                                      setEditingOrder({ ...order, customer: { ...order.customer } });
                                      setOpenKebabId(null);
                                      setKebabCoords(null);
                                    }}
                                  >
                                    <Edit2 size={14} />
                                    <span>Edit Order Details</span>
                                  </button>
                                  {(order.status === 'confirmed' && String(order.paymentStatus || '').toLowerCase().includes('awaiting')) && (
                                    <button
                                      type="button"
                                      className="kebabItem"
                                      onClick={() => {
                                        handleMarkBankTransferPaid(order.id);
                                        setOpenKebabId(null);
                                        setKebabCoords(null);
                                      }}
                                    >
                                      <CheckCircle size={14} />
                                      <span>Mark Bank Transfer as Paid</span>
                                    </button>
                                  )}
                                  {order.status === 'confirmed' && !String(order.paymentStatus || '').toLowerCase().includes('awaiting') && (
                                    <button
                                      type="button"
                                      className="kebabItem"
                                      onClick={() => {
                                        handleAdvanceLifeline(order.id, 'processing');
                                        setOpenKebabId(null);
                                        setKebabCoords(null);
                                      }}
                                    >
                                      <Clock size={14} />
                                      <span>Advance to Processing</span>
                                    </button>
                                  )}
                                  {order.status === 'processing' && (
                                    <button
                                      type="button"
                                      className="kebabItem"
                                      onClick={() => {
                                        setDispatchOrderTarget(order);
                                        setDispatchTrackingNum('');
                                        setIsDispatchModalOpen(true);
                                        setOpenKebabId(null);
                                        setKebabCoords(null);
                                      }}
                                    >
                                      <Truck size={14} />
                                      <span>Ship Order (Tracking)</span>
                                    </button>
                                  )}
                                  {order.status === 'shipped' && (
                                    <button
                                      type="button"
                                      className="kebabItem"
                                      onClick={() => {
                                        handleAdvanceLifeline(order.id, 'delivered');
                                        setOpenKebabId(null);
                                        setKebabCoords(null);
                                      }}
                                    >
                                      <CheckCircle2 size={14} />
                                      <span>Mark as Delivered</span>
                                    </button>
                                  )}
                                  {order.status === 'abandoned' && (
                                    <button
                                      type="button"
                                      className="kebabItem"
                                      onClick={() => {
                                        setOpenKebabId(null);
                                        setKebabCoords(null);
                                        handleOpenRecoveryModal(order);
                                      }}
                                    >
                                      <RotateCcw size={14} />
                                      <span>Recover Abandoned Bag</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="kebabItem kebabDelete"
                                    onClick={() => {
                                      handleDeleteOrder(order.id);
                                      setOpenKebabId(null);
                                      setKebabCoords(null);
                                    }}
                                  >
                                    <Trash2 size={14} />
                                    <span>Delete Order</span>
                                  </button>
                                </div>,
                                document.body
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Stacked Card View (<= 768px) */}
                  <div className="adminMobileCardView" role="region" aria-label="Orders list">
                    {filteredOrders.map((order, idx) => (
                      <div key={`m-${order.id}`} className="adminMobileCard">
                        {/* Header: Order Number, Date, Status */}
                        <div className="adminMobileCardHeader">
                          <div>
                            <div className="adminCardOrderNumber">{order.orderNumber || order.id || 'HN-8492'}</div>
                            <div className="adminCardDate">
                              {new Date(order.createdAt || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </div>
                          </div>
                          <span className={`badge ${order.status || 'confirmed'}`}>
                                {order.status === 'delivered' ? 'Delivered' : (order.status || 'Confirmed')}
                              </span>
                        </div>

                        {/* Customer & Items */}
                        <div className="adminMobileCardBody">
                          <div className="adminCardCustomerRow">
                            <span className="adminCardCustomerName">{order.customer.fullName}</span>
                            <span className="adminCardCustomerLocation">{order.customer.city}, {order.customer.postalCode}</span>
                          </div>
                          <div className="adminCardItems" style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            {(order.items || []).length > 0 ? (
                              order.items.map((it, itemIdx) => (
                                <span key={`${order.id}-m-item-${itemIdx}`}>
                                  {it.quantity || 1}x {it.name || 'Luxury Unit'}
                                </span>
                              ))
                            ) : (
                              <span>Custom Unit</span>
                            )}
                          </div>
                          {order.trackingNumber && (
                            <div className="adminCardTracking">
                              <span>Tracking:</span>
                              <code>{order.trackingNumber}</code>
                            </div>
                          )}
                        </div>

                        {/* Footer: Total & Prioritised Next Action */}
                        <div className="adminMobileCardFooter">
                          <div className="adminCardTotalSection">
                            <span className="adminCardTotalLabel">Total</span>
                            <span className="adminCardTotalValue">£{Number(order.total).toFixed(2)}</span>
                          </div>

                          <div className="adminCardActionGroup">
                            {/* Secondary: View details and slip */}
                            <button
                              type="button"
                              className="btnSecondary adminCardActionBtn"
                              title="Lifeline & Slip"
                              aria-label={`View details and slip for order ${order.orderNumber}`}
                              onClick={() => setViewOrderDetails(order)}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <Eye size={13} />
                              <span>View</span>
                            </button>

                            {/* Primary: Next lifeline step (when applicable) */}
                            {order.status === 'confirmed' && (
                              <button
                                type="button"
                                className="btnPrimary adminCardActionBtn"
                                onClick={() => handleAdvanceLifeline(order.id, 'processing')}
                                aria-label={`Advance order ${order.orderNumber} to processing`}
                              >
                                Process
                              </button>
                            )}
                            {order.status === 'processing' && (
                              <button
                                type="button"
                                className="btnPrimary adminCardActionBtn"
                                onClick={() => {
                                  setDispatchOrderTarget(order);
                                  setDispatchTrackingNum('');
                                  setIsDispatchModalOpen(true);
                                }}
                                aria-label={`Ship order ${order.orderNumber}`}
                              >
                                Ship
                              </button>
                            )}
                            {order.status === 'shipped' && (
                              <button
                                type="button"
                                className="btnPrimary adminCardActionBtn"
                                onClick={() => handleAdvanceLifeline(order.id, 'delivered')}
                                aria-label={`Mark order ${order.orderNumber} as delivered`}
                              >
                                Deliver
                              </button>
                            )}
                            {order.status === 'abandoned' && (
                              <button
                                type="button"
                                className="btnPrimary adminCardActionBtn"
                                onClick={() => handleOpenRecoveryModal(order)}
                                style={{ background: '#D99A83', borderColor: '#C4836B', color: '#16110F', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                aria-label={`Recover abandoned bag for order ${order.orderNumber}`}
                              >
                                <RotateCcw size={12} strokeWidth={2.4} />
                                <span>Recover</span>
                              </button>
                            )}

                            {/* More Actions Menu */}
                            <button
                              type="button"
                              className="kebabTriggerBtn adminCardKebabBtn"
                              title="More Actions"
                              aria-label={`More actions for order ${order.orderNumber}`}
                              onClick={(e) => toggleKebab(e, order.id, idx >= Math.max(0, filteredOrders.length - 2))}
                            >
                              <MoreVertical size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {/* ══════════════ TAB 3: PRODUCTS (FULL CRUD) ══════════════ */}
          {activeTab === 'products' && (
            <>
              <div className="pageHeader">
                <div className="pageHeaderLeft">
                  <h1 className="pageTitle">Products</h1>
                  <p className="pageSubtitle">Create, edit, restock, or remove catalog hair units.</p>
                </div>
                <div className="pageHeaderActions">
                  <button
                    type="button"
                    className="btnPrimary"
                    onClick={() => {
                      setActiveDraftId(null);
                      setProductForm(emptyProductForm(categories[0] || 'Wigs'));
                      setProductModalError('');
                      setIsAddProductOpen(true);
                    }}
                  >
                    <Plus size={16} />
                    <span>Add Product</span>
                  </button>
                </div>
              </div>

              {/* Saved Product Drafts (auto-saved on failed live upload or saved manually) */}
              {productDrafts.length > 0 && (
                <div style={{ marginBottom: '18px', padding: '14px 16px', borderRadius: '12px', border: '1px solid #E9D5A1', background: '#FFFDF7' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <div>
                      <strong style={{ fontSize: '0.84rem', color: 'var(--color-primary)' }}>
                        Saved Drafts ({productDrafts.length})
                      </strong>
                      <p style={{ margin: '2px 0 0', fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>
                        Products that didn&apos;t publish to the live site or were saved for later. Resume anytime without losing your photos or variants.
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {productDrafts.map((draft) => {
                      const thumb = draft.form?.images?.[0] || draft.form?.image || '';
                      const title = String(draft.form?.name || '').trim() || 'Untitled Product';
                      const priceText = draft.form?.price !== '' && draft.form?.price !== undefined ? `£${draft.form.price}` : 'No price yet';
                      return (
                        <div
                          key={draft.draftId}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            padding: '8px 10px',
                            borderRadius: '9px',
                            border: '1px solid var(--color-border)',
                            background: '#FFFFFF',
                            flexWrap: 'wrap'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: '1 1 200px' }}>
                            {thumb ? (
                              <img
                                src={thumb}
                                alt=""
                                style={{ width: '40px', height: '40px', borderRadius: '7px', objectFit: 'cover', flexShrink: 0, border: '1px solid var(--color-border)' }}
                              />
                            ) : (
                              <div style={{ width: '40px', height: '40px', borderRadius: '7px', background: '#FAF7F2', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <Package size={16} color="#8C8074" />
                              </div>
                            )}
                            <div style={{ minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <strong style={{ fontSize: '0.78rem', color: 'var(--color-primary)' }}>{title}</strong>
                                <span style={{ fontSize: '0.64rem', fontWeight: 700, padding: '1px 6px', borderRadius: '999px', background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A' }}>
                                  {draft.originalProductId ? 'Edit Draft' : 'Draft'}
                                </span>
                                <span style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>{priceText}</span>
                              </div>
                              <div style={{ fontSize: '0.68rem', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                                {draft.reason || 'Saved as draft'} • {new Date(draft.savedAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                            <button
                              type="button"
                              className="btnPrimary"
                              style={{ fontSize: '0.70rem', padding: '5px 10px', minHeight: '30px' }}
                              onClick={() => handleResumeDraft(draft)}
                            >
                              Resume
                            </button>
                            <button
                              type="button"
                              className="btnSecondary"
                              style={{ fontSize: '0.70rem', padding: '5px 8px', minHeight: '30px', color: '#B42318' }}
                              onClick={() => {
                                removeProductDraft(draft.draftId);
                                triggerToast('Draft discarded');
                              }}
                              aria-label={`Delete draft ${title}`}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Homepage IG Feed Product Selector */}
              <div style={{ marginBottom: '18px', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--color-border)', background: '#FFFFFF' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                  <div>
                    <strong style={{ fontSize: '0.88rem', color: 'var(--color-primary)' }}>Homepage IG Feed Products</strong>
                    <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>
                      Click products to choose which ones appear in &ldquo;Find your next look&rdquo; on the homepage.
                    </p>
                  </div>
                  {Array.isArray(igFeedIds) && (
                    <button
                      type="button"
                      className="btnSecondary"
                      style={{ fontSize: '0.72rem', padding: '5px 10px' }}
                      onClick={() => {
                        setIgFeedIds(null);
                        saveIgFeedIds(null);
                        triggerToast('Reset Homepage IG Feed to default');
                      }}
                    >
                      Reset Default
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {products.map(prod => {
                    const activeList = Array.isArray(igFeedIds) ? igFeedIds : products.slice(0, 6).map(p => p.id);
                    const isSelected = activeList.includes(prod.id);
                    return (
                      <button
                        key={`ig-pick-${prod.id}`}
                        type="button"
                        onClick={() => handleToggleIgFeedProduct(prod.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '5px 11px',
                          borderRadius: '999px',
                          border: isSelected ? '1.5px solid var(--color-primary)' : '1px solid var(--color-border)',
                          background: isSelected ? 'var(--color-primary)' : '#FAF7F2',
                          color: isSelected ? '#FFFFFF' : 'var(--color-text)',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <span>{isSelected ? '✓' : '+'}</span>
                        <span>{prod.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Complimentary Order Gifts Manager */}
              <div style={{ marginBottom: '18px', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--color-border)', background: '#FFFFFF' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                  <div>
                    <strong style={{ fontSize: '0.88rem', color: 'var(--color-primary)' }}>Complimentary Order Gifts</strong>
                    <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>
                      Every order lets customers choose 1 free gift in the Cart. Click a gift to toggle active/hidden.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <input
                      type="text"
                      value={newGiftName}
                      onChange={(e) => setNewGiftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const trimmed = newGiftName.trim();
                          if (!trimmed) return;
                          const next = [...complimentaryGifts, { id: `gift-${Date.now()}`, name: trimmed, isActive: true }];
                          setComplimentaryGifts(next);
                          saveComplimentaryGifts(next);
                          setNewGiftName('');
                          triggerToast(`✓ Added gift "${trimmed}"`);
                        }
                      }}
                      placeholder="New gift (e.g. Satin Pouch)"
                      style={{
                        padding: '6px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--color-border)',
                        fontSize: '0.74rem',
                        minWidth: '150px'
                      }}
                    />
                    <button
                      type="button"
                      className="btnPrimary"
                      style={{ padding: '6px 12px', minHeight: '30px', fontSize: '0.72rem' }}
                      onClick={() => {
                        const trimmed = newGiftName.trim();
                        if (!trimmed) return;
                        const next = [...complimentaryGifts, { id: `gift-${Date.now()}`, name: trimmed, isActive: true }];
                        setComplimentaryGifts(next);
                        saveComplimentaryGifts(next);
                        setNewGiftName('');
                        triggerToast(`✓ Added gift "${trimmed}"`);
                      }}
                    >
                      <Plus size={12} /> Add
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {complimentaryGifts.map(gift => {
                    const isActive = gift.isActive !== false;
                    return (
                      <div
                        key={gift.id}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '5px 10px',
                          borderRadius: '999px',
                          border: isActive ? '1.5px solid var(--color-primary)' : '1px dashed var(--color-border)',
                          background: isActive ? 'var(--color-primary)' : '#F8F7F4',
                          color: isActive ? '#FFFFFF' : 'var(--color-text-secondary)',
                          fontSize: '0.74rem',
                          fontWeight: 600
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            const next = complimentaryGifts.map(g => g.id === gift.id ? { ...g, isActive: !isActive } : g);
                            setComplimentaryGifts(next);
                            saveComplimentaryGifts(next);
                            triggerToast(isActive ? `Paused gift "${gift.name}"` : `Activated gift "${gift.name}"`);
                          }}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: 'inherit',
                            font: 'inherit',
                            cursor: 'pointer',
                            padding: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px'
                          }}
                        >
                          <span>{isActive ? '✓' : '○'}</span>
                          <span>{gift.name}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove gift ${gift.name}`}
                          onClick={() => {
                            const next = complimentaryGifts.filter(g => g.id !== gift.id);
                            setComplimentaryGifts(next);
                            saveComplimentaryGifts(next);
                            triggerToast(`Removed gift "${gift.name}"`);
                          }}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: 'inherit',
                            opacity: 0.75,
                            cursor: 'pointer',
                            padding: '0 2px',
                            display: 'inline-flex',
                            alignItems: 'center'
                          }}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Product Performance Analytics Cards (live data only) */}
              {products.length > 0 && mostReviewedProduct && mostPurchasedProduct && leastPurchasedProduct && (
              <div className="productPerformanceGrid" role="region" aria-label="Product performance overview">
                {/* 1. Most Reviewed: Soft dusty rose #E8C5C3 */}
                <div className="perfCard perfCardRose">
                  <div className="perfCardTop">
                    <div className="perfIconContainer" aria-hidden="true">
                      <Star size={14} strokeWidth={2.4} />
                    </div>
                    <span className="perfCardBadge">Most Reviewed</span>
                  </div>
                  <div className="perfCardContent">
                    <img 
                      src={mostReviewedProduct.image} 
                      alt={mostReviewedProduct.name} 
                      className="perfThumbnail" 
                      loading="lazy"
                    />
                    <div className="perfInfo">
                      <div className="perfProductName" title={mostReviewedProduct.name}>
                        {mostReviewedProduct.name}
                      </div>
                      <div className="perfMetric">
                        <strong>{mostReviewedCount}</strong> <span>{mostReviewedCount === 1 ? 'review' : 'reviews'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Most Purchased: Muted terracotta #D99A83 */}
                <div className="perfCard perfCardTerracotta">
                  <div className="perfCardTop">
                    <div className="perfIconContainer" aria-hidden="true">
                      <TrendingUp size={14} strokeWidth={2.4} />
                    </div>
                    <span className="perfCardBadge">Most Purchased</span>
                  </div>
                  <div className="perfCardContent">
                    <img 
                      src={mostPurchasedProduct.image} 
                      alt={mostPurchasedProduct.name} 
                      className="perfThumbnail" 
                      loading="lazy"
                    />
                    <div className="perfInfo">
                      <div className="perfProductName" title={mostPurchasedProduct.name}>
                        {mostPurchasedProduct.name}
                      </div>
                      <div className="perfMetric">
                        <strong>{mostPurchasedUnits} sold</strong> • <span>£{mostPurchasedRevenue.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Least Purchased: Muted sage green #C7D5B5 */}
                <div className="perfCard perfCardSage">
                  <div className="perfCardTop">
                    <div className="perfIconContainer" aria-hidden="true">
                      <Package size={14} strokeWidth={2.4} />
                    </div>
                    <span className="perfCardBadge">Least Purchased</span>
                  </div>
                  <div className="perfCardContent">
                    <img 
                      src={leastPurchasedProduct.image} 
                      alt={leastPurchasedProduct.name} 
                      className="perfThumbnail" 
                      loading="lazy"
                    />
                    <div className="perfInfo">
                      <div className="perfProductName" title={leastPurchasedProduct.name}>
                        {leastPurchasedProduct.name}
                      </div>
                      <div className="perfMetric">
                        <strong>{leastPurchasedUnits} sold</strong> • <span>{leastPurchasedUnits === 0 ? 'No sales yet' : 'Needs Promo'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              )}

              <div className="toolbar">
                <div className="tabs productCategoryTabs">
                  <button
                    type="button"
                    className={`tabBtn ${productsCategoryFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setProductsCategoryFilter('all')}
                  >
                    All
                  </button>
                  {categories.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      className={`tabBtn ${productsCategoryFilter === cat ? 'active' : ''}`}
                      onClick={() => setProductsCategoryFilter(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="searchBar">
                  <Search size={15} color="var(--color-text-secondary)" />
                  <input
                    type="text"
                    className="searchInput"
                    placeholder="Search products"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="emptyStateCard">
                  <Package size={32} color="var(--color-text-tertiary)" />
                  <div className="emptyStateTitle">No products found</div>
                  <p className="emptyStateSubtitle">Try another category or clear your search.</p>
                  <button 
                    type="button" 
                    className="btnPrimary" 
                    onClick={() => { setProductsCategoryFilter('all'); setSearchQuery(''); }}
                  >
                    Reset Filter
                  </button>
                </div>
              ) : (
                <>
                  <div className="tableContainer adminDesktopTableView">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Category</th>
                          <th>Price</th>
                          <th>Stock</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProducts.map((prod, idx) => (
                          <tr key={prod.id}>
                            <td>
                              <div className="productCell">
                                <img src={prod.image} alt={prod.name} className="productImg" />
                                <div>
                                  <div className="productName">{prod.name}</div>
                                  <div style={{ fontSize: '0.74rem', color: 'var(--color-text-secondary)' }}>ID: {prod.id}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{ color: 'var(--color-text-secondary)', fontSize: '0.82rem' }}>
                              {prod.categoryName}
                            </td>
                            <td>
                              <strong style={{ fontSize: '0.92rem' }}>£{Number(prod.price).toFixed(2)}</strong>
                            </td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <button 
                                  type="button" 
                                  className="actionBtn" 
                                  onClick={() => handleStockChange(prod.id, -1)}
                                  style={{ width: '26px', height: '26px' }}
                                  aria-label={`Decrease stock for ${prod.name}`}
                                >
                                  -
                                </button>
                                <span style={{ fontWeight: 700, minWidth: '22px', textAlign: 'center' }}>
                                  {prod.stockCount}
                                </span>
                                <button 
                                  type="button" 
                                  className="actionBtn" 
                                  onClick={() => handleStockChange(prod.id, 1)}
                                  style={{ width: '26px', height: '26px' }}
                                  aria-label={`Increase stock for ${prod.name}`}
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            <td>
                              <span 
                                className={`badge ${prod.inStock && prod.stockCount > 0 ? 'inStock' : 'outOfStock'}`}
                                onClick={() => handleToggleStockStatus(prod.id)}
                                style={{ cursor: 'pointer' }}
                                title="Click to toggle status"
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleToggleStockStatus(prod.id); } }}
                                aria-label={`Product is ${prod.inStock && prod.stockCount > 0 ? 'in stock' : 'out of stock'}. Click to toggle.`}
                              >
                                {prod.inStock && prod.stockCount > 0 ? 'In Stock' : 'Out of Stock'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', position: 'relative' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                                {/* Secondary: Edit Product */}
                                <button
                                  type="button"
                                  className="btnSecondary"
                                  onClick={() => setEditingProduct({ ...prod })}
                                  aria-label={`Edit ${prod.name}`}
                                  style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px', borderRadius: '6px', fontWeight: 600 }}
                                >
                                  <Edit2 size={12} />
                                  <span>Edit</span>
                                </button>
                                {/* Primary: Notify Drop */}
                                <button
                                  type="button"
                                  className="btnPrimary"
                                  onClick={() => handleTriggerRestockDrop(prod)}
                                  title={`Notify VIP waitlist of restock drop for ${prod.name}`}
                                  style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px', borderRadius: '6px', fontWeight: 600 }}
                                  aria-label={`Dispatch restock notification for ${prod.name}`}
                                >
                                  <BellRing size={12} />
                                  <span>Notify Drop</span>
                                </button>
                                <button
                                  type="button"
                                  className="kebabTriggerBtn"
                                  title="Product Actions"
                                  aria-label={`Product actions for ${prod.name}`}
                                  onClick={(e) => toggleKebab(e, `prod-${prod.id}`, idx >= Math.max(0, filteredProducts.length - 2))}
                                >
                                  <MoreVertical size={16} />
                                </button>
                              </div>

                              {openKebabId === `prod-${prod.id}` && kebabCoords && createPortal(
                                <div
                                  className={`kebabMenu ${kebabCoords.openUpward ? 'openUpward' : ''}`}
                                  style={{
                                    position: 'fixed',
                                    top: kebabCoords.top !== null ? `${kebabCoords.top}px` : 'auto',
                                    bottom: kebabCoords.bottom !== null ? `${kebabCoords.bottom}px` : 'auto',
                                    right: kebabCoords.right !== null ? `${kebabCoords.right}px` : 'auto',
                                    left: kebabCoords.left !== null ? `${kebabCoords.left}px` : 'auto',
                                    zIndex: 999999
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    className="kebabItem"
                                    onClick={() => {
                                      setEditingProduct({ ...prod });
                                      setOpenKebabId(null);
                                      setKebabCoords(null);
                                    }}
                                  >
                                    <Edit2 size={14} />
                                    <span>Edit Product</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="kebabItem"
                                    onClick={() => {
                                      handleToggleStockStatus(prod.id);
                                      setOpenKebabId(null);
                                      setKebabCoords(null);
                                    }}
                                  >
                                    <Package size={14} />
                                    <span>{prod.inStock ? 'Mark Out of Stock' : 'Mark In Stock'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="kebabItem"
                                    onClick={() => {
                                      setOpenKebabId(null);
                                      setKebabCoords(null);
                                      handleTriggerRestockDrop(prod);
                                    }}
                                  >
                                    <BellRing size={14} />
                                    <span>Dispatch VIP Restock Alert</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="kebabItem kebabDelete"
                                    onClick={() => {
                                      handleDeleteProduct(prod.id);
                                      setOpenKebabId(null);
                                      setKebabCoords(null);
                                    }}
                                  >
                                    <Trash2 size={14} />
                                    <span>Delete Product</span>
                                  </button>
                                </div>,
                                document.body
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Stacked Card View (<= 768px) */}
                  <div className="adminMobileCardView" role="region" aria-label="Products list">
                    {filteredProducts.map((prod, idx) => (
                      <div key={`m-prod-${prod.id}`} className="adminMobileCard">
                        {/* Top: Image, Name, SKU/ID, Category, Price */}
                        <div className="adminProductCardTop">
                          <img src={prod.image} alt={prod.name} className="adminProductCardImg" />
                          <div className="adminProductCardMainInfo">
                            <div className="adminProductCardName">{prod.name}</div>
                            <div className="adminProductCardMeta">
                              <span className="adminProductCardId">ID: {prod.id}</span>
                              <span className="adminProductCardCategory">• {prod.categoryName}</span>
                            </div>
                            <div className="adminProductCardPrice">
                              £{Number(prod.price).toFixed(2)}
                            </div>
                          </div>
                        </div>

                        {/* Middle: Stock Controls & Availability */}
                        <div className="adminProductCardControlsRow">
                          <div className="adminStockControlGroup">
                            <span className="adminStockLabel">Stock:</span>
                            <div className="adminStockStepper">
                              <button
                                type="button"
                                className="actionBtn adminStockStepBtn"
                                onClick={() => handleStockChange(prod.id, -1)}
                                aria-label={`Decrease stock for ${prod.name}`}
                              >
                                -
                              </button>
                              <span className="adminStockNumber" aria-live="polite">
                                {prod.stockCount}
                              </span>
                              <button
                                type="button"
                                className="actionBtn adminStockStepBtn"
                                onClick={() => handleStockChange(prod.id, 1)}
                                aria-label={`Increase stock for ${prod.name}`}
                              >
                                +
                              </button>
                            </div>
                          </div>

                          <span 
                            className={`badge ${prod.inStock && prod.stockCount > 0 ? 'inStock' : 'outOfStock'}`}
                            onClick={() => handleToggleStockStatus(prod.id)}
                            style={{ cursor: 'pointer' }}
                            title="Click to toggle status"
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleToggleStockStatus(prod.id); } }}
                            aria-label={`Product is ${prod.inStock && prod.stockCount > 0 ? 'in stock' : 'out of stock'}. Click to toggle.`}
                          >
                            {prod.inStock && prod.stockCount > 0 ? 'In Stock' : 'Out of Stock'}
                          </span>
                        </div>

                        {/* Bottom: Edit action (Prioritised) & More Menu */}
                        <div className="adminMobileCardFooter adminDiscountCardFooter">
                          <button
                            type="button"
                            className="btnSecondary adminDiscountBtn"
                            onClick={() => setEditingProduct({ ...prod })}
                            aria-label={`Edit ${prod.name}`}
                          >
                            <Edit2 size={13} />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            className="btnPrimary adminDiscountBtn"
                            onClick={() => handleTriggerRestockDrop(prod)}
                            title="Dispatch VIP restock drop notification"
                            aria-label={`Dispatch VIP restock drop alert for ${prod.name}`}
                          >
                            <BellRing size={13} />
                            <span>Notify Drop</span>
                          </button>

                          <button
                            type="button"
                            className="kebabTriggerBtn adminCardKebabBtn"
                            title="More Actions"
                            aria-label={`More actions for ${prod.name}`}
                            onClick={(e) => toggleKebab(e, `prod-${prod.id}`, idx >= Math.max(0, filteredProducts.length - 2))}
                          >
                            <MoreVertical size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {/* ══════════════ TAB 4: CATEGORIES (FULL CRUD) ══════════════ */}
          {activeTab === 'categories' && (
            <>
              <div className="pageHeader">
                <div className="pageHeaderLeft">
                  <h1 className="pageTitle">Categories</h1>
                  <p className="pageSubtitle">Add, edit, or delete store categories.</p>
                </div>
                <div className="pageHeaderActions">
                  <button
                    type="button"
                    className="btnPrimary"
                    onClick={() => {
                      setCategoryInputName('');
                      setIsAddCategoryOpen(true);
                    }}
                  >
                    <Plus size={16} />
                    <span>Add Category</span>
                  </button>
                </div>
              </div>

              <div className="tableContainer adminDesktopTableView">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Category Name</th>
                      <th>Linked Products</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((cat, idx) => {
                      const count = products.filter(p => p.categoryName === cat).length;
                      return (
                        <tr key={idx}>
                          <td>
                            <strong style={{ fontSize: '0.92rem' }}>{cat}</strong>
                          </td>
                          <td>
                            <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                              {count} {count === 1 ? 'Product' : 'Products'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right', position: 'relative' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }}>
                              <button
                                type="button"
                                className="kebabTriggerBtn"
                                title="Category Actions"
                                aria-label={`Category actions for ${cat}`}
                                onClick={(e) => toggleKebab(e, `cat-${idx}`, idx >= Math.max(0, categories.length - 2))}
                              >
                                <MoreVertical size={16} />
                              </button>
                            </div>

                            {openKebabId === `cat-${idx}` && kebabCoords && createPortal(
                              <div
                                className={`kebabMenu ${kebabCoords.openUpward ? 'openUpward' : ''}`}
                                style={{
                                  position: 'fixed',
                                  top: kebabCoords.top !== null ? `${kebabCoords.top}px` : 'auto',
                                  bottom: kebabCoords.bottom !== null ? `${kebabCoords.bottom}px` : 'auto',
                                  right: kebabCoords.right !== null ? `${kebabCoords.right}px` : 'auto',
                                  left: kebabCoords.left !== null ? `${kebabCoords.left}px` : 'auto',
                                  zIndex: 999999
                                }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  className="kebabItem"
                                  onClick={() => {
                                    setEditingCategory(cat);
                                    setCategoryInputName(cat);
                                    setOpenKebabId(null);
                                    setKebabCoords(null);
                                  }}
                                >
                                  <Edit2 size={14} />
                                  <span>Edit Category</span>
                                </button>
                                <button
                                  type="button"
                                  className="kebabItem kebabDelete"
                                  onClick={() => {
                                    handleDeleteCategory(cat);
                                    setOpenKebabId(null);
                                    setKebabCoords(null);
                                  }}
                                >
                                  <Trash2 size={14} />
                                  <span>Delete Category</span>
                                </button>
                              </div>,
                              document.body
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Categories Stacked Cards View */}
              <div className="adminMobileCardView" role="region" aria-label="Categories list">
                {categories.map((cat, idx) => {
                  const count = products.filter(p => p.categoryName === cat).length;
                  return (
                    <div key={`m-cat-${idx}`} className="adminMobileCard">
                      <div className="adminMobileCardHeader">
                        <div>
                          <div className="adminCardOrderNumber">{cat}</div>
                          <div className="adminCardDate">
                            {count} {count === 1 ? 'Product linked' : 'Products linked'}
                          </div>
                        </div>
                      </div>

                      <div className="adminMobileCardFooter" style={{ paddingTop: '8px' }}>
                        <button
                          type="button"
                          className="btnSecondary adminProductEditBtn"
                          onClick={() => {
                            setEditingCategory(cat);
                            setCategoryInputName(cat);
                          }}
                          aria-label={`Edit category ${cat}`}
                        >
                          <Edit2 size={14} />
                          <span>Edit Category</span>
                        </button>

                        <button
                          type="button"
                          className="kebabTriggerBtn adminCardKebabBtn"
                          title="Category Actions"
                          aria-label={`More actions for category ${cat}`}
                          onClick={(e) => toggleKebab(e, `cat-${idx}`, idx >= Math.max(0, categories.length - 2))}
                        >
                          <MoreVertical size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* ══════════════ TAB 5: DISCOUNTS (FULL CRUD - CONTROLS SITE CART FIELD) ══════════════ */}
          {activeTab === 'discounts' && (
            <>
              <div className="pageHeader">
                <div className="pageHeaderLeft">
                  <h1 className="pageTitle">Discounts</h1>
                  <p className="pageSubtitle">
                    Active discount codes will automatically show the promo code input in client shopping bags.
                  </p>
                </div>
                <div className="pageHeaderActions">
                  <button
                    type="button"
                    className="btnPrimary"
                    onClick={() => {
                      setDiscountForm({ code: '', type: 'percentage', value: 10, minSpend: 100, maxUses: 100, expiresAt: '2026-12-31' });
                      setIsAddDiscountOpen(true);
                    }}
                  >
                    <Plus size={16} />
                    <span>New Code</span>
                  </button>
                </div>
              </div>

              {discounts.length === 0 ? (
                <div className="emptyStateCard">
                  <Tag size={32} color="var(--color-text-tertiary)" />
                  <div className="emptyStateTitle">No discount codes</div>
                  <p className="emptyStateSubtitle">
                    When you create a code here, the privilege code box will automatically appear in customer shopping bags.
                  </p>
                  <button 
                    type="button" 
                    className="btnPrimary" 
                    onClick={() => setIsAddDiscountOpen(true)}
                  >
                    + Create First Code
                  </button>
                </div>
              ) : (
                <>
                  <div className="tableContainer adminDesktopTableView">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Type &amp; Value</th>
                          <th>Min Spend</th>
                          <th>Usage</th>
                          <th>Expires</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {discounts.map((disc, idx) => (
                          <tr key={disc.id}>
                            <td>
                              <strong style={{ fontFamily: 'monospace', fontSize: '0.95rem', color: 'var(--color-primary)' }}>
                                {disc.code}
                              </strong>
                            </td>
                            <td>
                              <span style={{ fontWeight: 600 }}>
                                {disc.type === 'percentage' ? `${disc.value}% OFF` : `£${disc.value} OFF`}
                              </span>
                            </td>
                            <td>£{disc.minSpend.toFixed(2)}</td>
                            <td>
                              <span style={{ fontSize: '0.82rem' }}>{disc.usageCount} / {disc.maxUses}</span>
                            </td>
                            <td style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>{disc.expiresAt}</td>
                            <td>
                              <span 
                                className={`badge ${disc.status}`}
                                onClick={() => handleToggleDiscountStatus(disc.id)}
                                style={{ cursor: 'pointer' }}
                                title="Click to toggle Active/Paused"
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleToggleDiscountStatus(disc.id); } }}
                                aria-label={`Status is ${disc.status}. Click to toggle.`}
                              >
                                {disc.status === 'active' ? 'Active' : 'Paused'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', position: 'relative' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                                <button
                                  type="button"
                                  className="btnSecondary"
                                  onClick={() => setEditingDiscount({ ...disc })}
                                  aria-label={`Edit discount code ${disc.code}`}
                                  style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px', borderRadius: '6px', fontWeight: 600 }}
                                >
                                  <Edit2 size={12} />
                                  <span>Edit Code</span>
                                </button>
                                <button
                                  type="button"
                                  className="btnPrimary"
                                  onClick={() => handleToggleDiscountStatus(disc.id)}
                                  aria-label={`${disc.status === 'active' ? 'Pause' : 'Activate'} discount code ${disc.code}`}
                                  style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px', fontWeight: 600 }}
                                >
                                  <span>{disc.status === 'active' ? 'Pause' : 'Activate'}</span>
                                </button>
                                <button
                                  type="button"
                                  className="kebabTriggerBtn"
                                  title="Discount Actions"
                                  aria-label={`Discount actions for ${disc.code}`}
                                  onClick={(e) => toggleKebab(e, `disc-${disc.id}`, idx >= Math.max(0, discounts.length - 2))}
                                >
                                  <MoreVertical size={16} />
                                </button>
                              </div>

                              {openKebabId === `disc-${disc.id}` && kebabCoords && createPortal(
                                <div
                                  className={`kebabMenu ${kebabCoords.openUpward ? 'openUpward' : ''}`}
                                  style={{
                                    position: 'fixed',
                                    top: kebabCoords.top !== null ? `${kebabCoords.top}px` : 'auto',
                                    bottom: kebabCoords.bottom !== null ? `${kebabCoords.bottom}px` : 'auto',
                                    right: kebabCoords.right !== null ? `${kebabCoords.right}px` : 'auto',
                                    left: kebabCoords.left !== null ? `${kebabCoords.left}px` : 'auto',
                                    zIndex: 999999
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    className="kebabItem"
                                    onClick={() => {
                                      setEditingDiscount({ ...disc });
                                      setOpenKebabId(null);
                                      setKebabCoords(null);
                                    }}
                                  >
                                    <Edit2 size={14} />
                                    <span>Edit Discount</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="kebabItem"
                                    onClick={() => {
                                      handleToggleDiscountStatus(disc.id);
                                      setOpenKebabId(null);
                                      setKebabCoords(null);
                                    }}
                                  >
                                    <Tag size={14} />
                                    <span>{disc.status === 'active' ? 'Pause Discount' : 'Activate Discount'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="kebabItem kebabDelete"
                                    onClick={() => {
                                      handleDeleteDiscount(disc.id);
                                      setOpenKebabId(null);
                                      setKebabCoords(null);
                                    }}
                                  >
                                    <Trash2 size={14} />
                                    <span>Delete Code</span>
                                  </button>
                                </div>,
                                document.body
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Discounts Stacked Cards View */}
                  <div className="adminMobileCardView" role="region" aria-label="Discounts list">
                    {discounts.map((disc, idx) => (
                      <div key={`m-disc-${disc.id}`} className="adminMobileCard">
                        <div className="adminMobileCardHeader">
                          <div>
                            <div className="adminCardOrderNumber" style={{ fontFamily: 'monospace', color: 'var(--color-primary)' }}>
                              {disc.code}
                            </div>
                            <div className="adminCardDate">
                              Expires: {disc.expiresAt}
                            </div>
                          </div>
                          <span 
                            className={`badge ${disc.status}`}
                            onClick={() => handleToggleDiscountStatus(disc.id)}
                            style={{ cursor: 'pointer' }}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleToggleDiscountStatus(disc.id); } }}
                            aria-label={`Status is ${disc.status}. Click to toggle.`}
                          >
                            {disc.status === 'active' ? 'Active' : 'Paused'}
                          </span>
                        </div>

                        <div className="adminMobileCardBody">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>Discount Value:</span>
                            <strong style={{ fontSize: '0.92rem', color: 'var(--color-primary)' }}>
                              {disc.type === 'percentage' ? `${disc.value}% OFF` : `£${disc.value} OFF`}
                            </strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>Minimum Spend:</span>
                            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>£{disc.minSpend.toFixed(2)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>Redemptions:</span>
                            <span style={{ fontSize: '0.85rem' }}>{disc.usageCount} / {disc.maxUses} uses</span>
                          </div>
                        </div>

                        <div className="adminMobileCardFooter adminDiscountCardFooter">
                          <button
                            type="button"
                            className="btnSecondary adminDiscountBtn"
                            onClick={() => setEditingDiscount({ ...disc })}
                            aria-label={`Edit discount code ${disc.code}`}
                          >
                            <Edit2 size={13} />
                            <span>Edit Code</span>
                          </button>

                          <button
                            type="button"
                            className="btnPrimary adminDiscountBtn"
                            onClick={() => handleToggleDiscountStatus(disc.id)}
                            aria-label={`${disc.status === 'active' ? 'Pause' : 'Activate'} discount code ${disc.code}`}
                          >
                            <span>{disc.status === 'active' ? 'Pause' : 'Activate'}</span>
                          </button>

                          <button
                            type="button"
                            className="kebabTriggerBtn adminCardKebabBtn"
                            title="Discount Actions"
                            aria-label={`More actions for discount ${disc.code}`}
                            onClick={(e) => toggleKebab(e, `disc-${disc.id}`, idx >= Math.max(0, discounts.length - 2))}
                          >
                            <MoreVertical size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Combo Deals (Pair Your Unit / Bundle Deals on Homepage) */}
              <div style={{ marginTop: '24px', padding: '18px', borderRadius: '14px', border: '1px solid var(--color-border)', background: '#FFFFFF' }}>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.05rem', color: 'var(--color-primary)' }}>Combo Deals (Homepage Pairing Studio)</h2>
                <p style={{ margin: '0 0 14px', fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                  Create custom 2-piece combo deals that appear in the &ldquo;Pair Your Unit&rdquo; section on the homepage.
                </p>

                <form onSubmit={handleCreateComboDeal} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', marginBottom: '16px', alignItems: 'end' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, marginBottom: '4px' }}>Combo Title</label>
                    <input
                      type="text"
                      className="adminSettingsInput"
                      value={comboForm.title}
                      onChange={(e) => setComboForm(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="e.g. Signature Silk Pair"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, marginBottom: '4px' }}>Primary Product</label>
                    <AdminSelect
                      value={comboForm.primaryProductId || products[0]?.id || ''}
                      onChange={(val) => setComboForm(prev => ({ ...prev, primaryProductId: val }))}
                      options={products.map(p => ({ value: p.id, label: p.name }))}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, marginBottom: '4px' }}>Paired Product</label>
                    <AdminSelect
                      value={comboForm.secondaryProductId || products[1]?.id || products[0]?.id || ''}
                      onChange={(val) => setComboForm(prev => ({ ...prev, secondaryProductId: val }))}
                      options={products.map(p => ({ value: p.id, label: p.name }))}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, marginBottom: '4px' }}>Discount (%)</label>
                    <input
                      type="number"
                      min="1"
                      max="90"
                      className="adminSettingsInput"
                      value={comboForm.discountPercent}
                      onChange={(e) => setComboForm(prev => ({ ...prev, discountPercent: e.target.value }))}
                    />
                  </div>
                  <button type="submit" className="btnPrimary" style={{ height: '38px', justifyContent: 'center' }}>
                    <Plus size={14} />
                    <span>Add Combo Deal</span>
                  </button>
                </form>

                {comboDeals.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {comboDeals.map(deal => {
                      const p1 = products.find(p => p.id === deal.primaryProductId);
                      const p2 = products.find(p => p.id === deal.secondaryProductId);
                      return (
                        <div key={deal.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', padding: '10px 12px', borderRadius: '10px', background: '#FAF7F2', border: '1px solid var(--color-border)' }}>
                          <div>
                            <strong style={{ fontSize: '0.86rem', color: 'var(--color-primary)' }}>{deal.title}</strong>
                            <span style={{ marginLeft: '8px', fontSize: '0.74rem', fontWeight: 700, color: '#2E7D32' }}>{deal.discountPercent}% OFF</span>
                            <div style={{ fontSize: '0.76rem', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                              {(p1?.name || deal.primaryProductId)} + {(p2?.name || deal.secondaryProductId)}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {comboDeals[0]?.id !== deal.id && (
                              <button
                                type="button"
                                className="btnSecondary"
                                style={{ fontSize: '0.72rem', padding: '5px 10px' }}
                                onClick={() => handleSetDefaultComboDeal(deal.id)}
                              >
                                Set Default
                              </button>
                            )}
                            <button
                              type="button"
                              className="btnSecondary"
                              style={{ fontSize: '0.72rem', padding: '5px 10px' }}
                              onClick={() => handleToggleComboDeal(deal.id)}
                            >
                              {deal.isActive !== false ? 'Active' : 'Paused'}
                            </button>
                            <button
                              type="button"
                              className="btnSecondary"
                              style={{ fontSize: '0.72rem', padding: '5px 10px', color: '#C53030' }}
                              onClick={() => handleDeleteComboDeal(deal.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ══════════════ TAB 6: REVIEWS ══════════════ */}
          {activeTab === 'reviews' && (
            <>
              <div className="pageHeader">
                <div className="pageHeaderLeft">
                  <h1 className="pageTitle">Reviews</h1>
                  <p className="pageSubtitle">Moderate client ratings, approve submissions, and manage featured site testimonials.</p>
                </div>
                <div className="pageHeaderActions">
                  <button
                    type="button"
                    className="btnPrimary"
                    onClick={() => {
                      setReviewForm({
                        client: '',
                        productName: products[0]?.name || 'The Victoria Glass Bob',
                        rating: 5,
                        date: todayDate,
                        text: '',
                        status: 'featured'
                      });
                      setIsAddReviewOpen(true);
                    }}
                  >
                    <Plus size={16} />
                    <span>Add Review</span>
                  </button>
                </div>
              </div>

              {/* Sub-filter tabs */}
              <div className="toolbar" style={{ marginBottom: '14px' }}>
                <ScrollableTabs>
                  <button
                    type="button"
                    className={`tabBtn ${reviewStatusFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setReviewStatusFilter('all')}
                  >
                    All ({reviews.length})
                  </button>
                  <button
                    type="button"
                    className={`tabBtn ${reviewStatusFilter === 'pending' ? 'active' : ''}`}
                    onClick={() => setReviewStatusFilter('pending')}
                  >
                    <span className="desktopTabLabel">Awaiting Approval ({pendingReviewsCount})</span>
                    <span className="mobileTabLabel">Pending ({pendingReviewsCount})</span>
                  </button>
                  <button
                    type="button"
                    className={`tabBtn ${reviewStatusFilter === 'featured' ? 'active' : ''}`}
                    onClick={() => setReviewStatusFilter('featured')}
                  >
                    <span className="desktopTabLabel">Featured on Site ({featuredReviewsCount})</span>
                    <span className="mobileTabLabel">Featured ({featuredReviewsCount})</span>
                  </button>
                </ScrollableTabs>
              </div>

              {/* Desktop Wide Table View */}
              <div className="adminDesktopTableView">
                <div className="tableContainer">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Rating</th>
                        <th>Client</th>
                        <th>Product</th>
                        <th>Feedback</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReviews.map((rev, idx) => {
                        const isFeatured = rev.status === 'featured';
                        return (
                          <tr key={rev.id}>
                            <td>
                              <div style={{ display: 'flex', gap: '2px', color: 'var(--color-accent)' }}>
                                {[...Array(rev.rating || 5)].map((_, i) => (
                                  <Star key={i} size={14} fill="currentColor" />
                                ))}
                              </div>
                            </td>
                            <td><strong>{rev.client}</strong></td>
                            <td>
                              <span style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
                                {rev.productName || 'Signature Unit'}
                              </span>
                            </td>
                            <td style={{ fontSize: '0.86rem', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={rev.text}>
                              "{rev.text.length > 55 ? rev.text.substring(0, 52) + '...' : rev.text}"
                            </td>
                            <td style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>{rev.date}</td>
                            <td>
                              {isFeatured ? (
                                <span className="badge inStock" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                  <Check size={11} /> Featured
                                </span>
                              ) : rev.status === 'declined' ? (
                                <span className="badge" style={{ backgroundColor: '#FEE2E2', color: '#991B1B', border: '1px solid #FECACA', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                  <X size={11} /> Declined
                                </span>
                              ) : (
                                <span className="badge" style={{ backgroundColor: '#FEF3C7', color: '#B45309', border: '1px solid #FDE68A', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                  <Clock size={11} /> Awaiting Approval
                                </span>
                              )}
                            </td>
                            <td style={{ textAlign: 'right', position: 'relative' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }}>
                                <button
                                  type="button"
                                  className="kebabTriggerBtn"
                                  title="Review Actions"
                                  onClick={(e) => toggleKebab(e, `rev-${rev.id}`, idx >= Math.max(0, filteredReviews.length - 2))}
                                >
                                  <MoreVertical size={16} />
                                </button>
                              </div>

                              {openKebabId === `rev-${rev.id}` && kebabCoords && createPortal(
                                <div
                                  className={`kebabMenu ${kebabCoords.openUpward ? 'openUpward' : ''}`}
                                  style={{
                                    position: 'fixed',
                                    top: kebabCoords.top !== null ? `${kebabCoords.top}px` : 'auto',
                                    bottom: kebabCoords.bottom !== null ? `${kebabCoords.bottom}px` : 'auto',
                                    right: kebabCoords.right !== null ? `${kebabCoords.right}px` : 'auto',
                                    left: kebabCoords.left !== null ? `${kebabCoords.left}px` : 'auto',
                                    zIndex: 999999
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {isFeatured ? (
                                    <button
                                      type="button"
                                      className="kebabItem"
                                      onClick={() => {
                                        handleRemoveReviewFromSite(rev.id);
                                        setOpenKebabId(null);
                                        setKebabCoords(null);
                                      }}
                                    >
                                      <X size={14} color="#DC2626" />
                                      <span>Remove from Site</span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className="kebabItem"
                                      onClick={() => {
                                        handleFeatureReview(rev.id);
                                        setOpenKebabId(null);
                                        setKebabCoords(null);
                                      }}
                                    >
                                      <Check size={14} color="#15803D" />
                                      <span>Feature on Site</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="kebabItem"
                                    onClick={() => {
                                      setEditingReview({ ...rev });
                                      setOpenKebabId(null);
                                      setKebabCoords(null);
                                    }}
                                  >
                                    <Eye size={14} />
                                    <span>View Review</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="kebabItem kebabDelete"
                                    onClick={() => {
                                      handleDeleteReview(rev.id);
                                      setOpenKebabId(null);
                                      setKebabCoords(null);
                                    }}
                                  >
                                    <Trash2 size={14} />
                                    <span>Delete Review</span>
                                  </button>
                                </div>,
                                document.body
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {filteredReviews.length === 0 && (
                    <div className="emptyStateCard">
                      <Star size={32} color="var(--color-accent)" strokeWidth={1.5} />
                      <h3 className="emptyStateTitle">No reviews here</h3>
                      <p className="emptyStateSubtitle">
                        {reviewStatusFilter === 'pending'
                          ? 'All caught up. No pending reviews.'
                          : 'New client reviews will appear here.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Mobile Reviews Stacked Cards View */}
              <div className="adminMobileCardView" role="region" aria-label="Customer reviews list">
                {filteredReviews.map((rev, idx) => {
                  const isFeatured = rev.status === 'featured';
                  return (
                    <div key={`m-rev-${rev.id}`} className="adminMobileCard">
                      <div className="adminMobileCardHeader">
                        <div>
                          <div style={{ display: 'flex', gap: '3px', color: 'var(--color-accent)', marginBottom: '4px' }}>
                            {[...Array(rev.rating || 5)].map((_, i) => (
                              <Star key={i} size={15} fill="currentColor" />
                            ))}
                          </div>
                          <div className="adminCardOrderNumber">{rev.client}</div>
                          <div className="adminCardDate">
                            {rev.productName || 'Signature Unit'} • {rev.date}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                          {isFeatured ? (
                            <span className="badge inStock" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <Check size={11} /> Featured
                            </span>
                          ) : rev.status === 'declined' ? (
                            <span className="badge" style={{ backgroundColor: '#FEE2E2', color: '#991B1B', border: '1px solid #FECACA', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <X size={11} /> Declined
                            </span>
                          ) : (
                            <span className="badge" style={{ backgroundColor: '#FEF3C7', color: '#B45309', border: '1px solid #FDE68A', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <Clock size={11} /> Pending
                            </span>
                          )}
                          <button
                            type="button"
                            className="kebabTriggerBtn adminCardKebabBtn"
                            title="Review Actions"
                            aria-label={`More actions for review by ${rev.client}`}
                            onClick={(e) => toggleKebab(e, `rev-${rev.id}`, idx >= Math.max(0, filteredReviews.length - 2))}
                          >
                            <MoreVertical size={16} />
                          </button>
                        </div>
                      </div>

                      <div className="adminMobileCardBody">
                        <p style={{ margin: 0, fontSize: '0.86rem', fontStyle: 'italic', color: 'var(--color-text)', lineHeight: 1.5 }}>
                          "{rev.text}"
                        </p>
                      </div>

                      <div className="adminMobileCardFooter adminDiscountCardFooter" style={{ paddingTop: '8px' }}>
                        <button
                          type="button"
                          className="btnSecondary adminDiscountBtn"
                          onClick={() => setEditingReview({ ...rev })}
                          aria-label={`View review from ${rev.client}`}
                        >
                          <Eye size={13} />
                          <span>View</span>
                        </button>

                        {isFeatured ? (
                          <button
                            type="button"
                            className="btnPrimary adminDiscountBtn"
                            onClick={() => handleRemoveReviewFromSite(rev.id)}
                            aria-label={`Remove review by ${rev.client} from site`}
                            style={{ background: '#7F1D1D', borderColor: '#7F1D1D' }}
                          >
                            <X size={13} color="#FFFFFF" />
                            <span>Remove</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btnPrimary adminDiscountBtn"
                            onClick={() => handleFeatureReview(rev.id)}
                            aria-label={`Feature review by ${rev.client} on site`}
                          >
                            <Check size={13} />
                            <span>Feature</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {filteredReviews.length === 0 && (
                  <div className="emptyStateCard">
                    <Star size={32} color="var(--color-accent)" strokeWidth={1.5} />
                    <h3 className="emptyStateTitle">No reviews here</h3>
                    <p className="emptyStateSubtitle">
                      {reviewStatusFilter === 'pending'
                        ? 'All caught up. No pending reviews.'
                        : 'New client reviews will appear here.'}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ══════════════ TAB 7: RESTOCK ALERTS ══════════════ */}
          {activeTab === 'subscribers' && (
            <>
              <div className="pageHeader">
                <div className="pageHeaderLeft">
                  <h1 className="pageTitle">Restock Alerts</h1>
                  <p className="pageSubtitle">VIP restock drop notifications &amp; subscribers.</p>
                </div>
                <div className="pageHeaderActions">
                  <button
                    type="button"
                    className="btnPrimary"
                    onClick={() => {
                      setSubscriberForm({
                        name: '',
                        email: '',
                        type: 'VIP Restock Drop',
                        date: todayDate
                      });
                      setIsAddSubscriberOpen(true);
                    }}
                  >
                    <Plus size={16} />
                    <span>Add Subscriber</span>
                  </button>
                  
                  <button
                    type="button"
                    className="btnSecondary"
                    onClick={() => {
                      const csvContent = "data:text/csv;charset=utf-8," + 
                        ["Name,Email,Type,Date", ...subscribers.map(s => `"${s.name}","${s.email}","${s.type}","${s.date}"`)].join("\n");
                      const encodedUri = encodeURI(csvContent);
                      const link = document.createElement("a");
                      link.setAttribute("href", encodedUri);
                      link.setAttribute("download", `house_of_nina_subscribers_${todayDate}.csv`);
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      triggerToast('CSV downloaded');
                    }}
                  >
                    <Download size={14} />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Desktop Wide Table View */}
              <div className="adminDesktopTableView">
                <div className="tableContainer">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Subscriber</th>
                        <th>Email Address</th>
                        <th>Item Requested</th>
                        <th>List Type</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subscribers.map((sub, idx) => (
                        <tr key={sub.id}>
                          <td><strong>{sub.name}</strong></td>
                          <td>{sub.email}</td>
                          <td>
                            {sub.productName ? (
                              <strong style={{ fontSize: '0.82rem', color: 'var(--color-primary)' }}>{sub.productName}</strong>
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: 'var(--color-text-tertiary)' }}>General / All Drops</span>
                            )}
                          </td>
                          <td><span className="badge processing">{sub.type}</span></td>
                          <td>
                            {sub.status === 'notified' ? (
                              <span className="badge delivered">Alerted {sub.notifiedAt || ''}</span>
                            ) : (
                              <span className="badge pending">Pending</span>
                            )}
                          </td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>{sub.date}</td>
                          <td style={{ textAlign: 'right', position: 'relative' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }}>
                              <button
                                type="button"
                                className="kebabTriggerBtn"
                                title="Subscriber Actions"
                                onClick={(e) => toggleKebab(e, `sub-${sub.id}`, idx >= Math.max(0, subscribers.length - 2))}
                              >
                                <MoreVertical size={16} />
                              </button>
                            </div>

                            {openKebabId === `sub-${sub.id}` && kebabCoords && createPortal(
                              <div
                                className={`kebabMenu ${kebabCoords.openUpward ? 'openUpward' : ''}`}
                                style={{
                                  position: 'fixed',
                                  top: kebabCoords.top !== null ? `${kebabCoords.top}px` : 'auto',
                                  bottom: kebabCoords.bottom !== null ? `${kebabCoords.bottom}px` : 'auto',
                                  right: kebabCoords.right !== null ? `${kebabCoords.right}px` : 'auto',
                                  left: kebabCoords.left !== null ? `${kebabCoords.left}px` : 'auto',
                                  zIndex: 999999
                                }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  className="kebabItem"
                                  onClick={() => {
                                    handleSendSingleRestockAlert(sub);
                                    setOpenKebabId(null);
                                    setKebabCoords(null);
                                  }}
                                >
                                  <BellRing size={14} />
                                  <span>{sub.status === 'notified' ? 'Resend Restock Alert' : 'Send Restock Alert'}</span>
                                </button>
                                <button
                                  type="button"
                                  className="kebabItem"
                                  onClick={() => {
                                    setEditingSubscriber({ ...sub });
                                    setOpenKebabId(null);
                                    setKebabCoords(null);
                                  }}
                                >
                                  <Edit2 size={14} />
                                  <span>Edit Subscriber</span>
                                </button>
                                <button
                                  type="button"
                                  className="kebabItem kebabDelete"
                                  onClick={() => {
                                    handleDeleteSubscriber(sub.id);
                                    setOpenKebabId(null);
                                    setKebabCoords(null);
                                  }}
                                >
                                  <Trash2 size={14} />
                                  <span>Delete Subscriber</span>
                                </button>
                              </div>,
                              document.body
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {subscribers.length === 0 && (
                    <div className="emptyStateCard">
                      <BellRing size={28} color="var(--color-text-tertiary)" style={{ marginBottom: '12px' }} />
                      <h3 className="emptyStateTitle">No subscribers yet</h3>
                      <p className="emptyStateSubtitle">Restock alert and newsletter sign-ups will appear here.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Mobile Subscribers Stacked Cards View */}
              <div className="adminMobileCardView" role="region" aria-label="VIP subscribers list">
                {subscribers.map((sub, idx) => (
                  <div key={`m-sub-${sub.id}`} className="adminMobileCard">
                    <div className="adminMobileCardHeader">
                      <div>
                        <div className="adminCardOrderNumber">{sub.name}</div>
                        <div className="adminCardDate">Joined: {sub.date}</div>
                      </div>
                      <span className="badge processing">{sub.type}</span>
                    </div>

                    <div className="adminMobileCardBody">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>Item:</span>
                        <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                          {sub.productName || 'General / All Drops'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>Email:</span>
                        <a href={`mailto:${sub.email}`} style={{ fontSize: '0.88rem', color: 'var(--color-primary)', fontWeight: 600, wordBreak: 'break-all', textDecoration: 'none' }}>
                          {sub.email}
                        </a>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>Alert Status:</span>
                        {sub.status === 'notified' ? (
                          <span className="badge delivered">Alerted {sub.notifiedAt || ''}</span>
                        ) : (
                          <span className="badge pending">Pending</span>
                        )}
                      </div>
                    </div>

                    <div className="adminMobileCardFooter">
                      <button
                        type="button"
                        className="btnSecondary adminProductEditBtn"
                        onClick={() => setEditingSubscriber({ ...sub })}
                        aria-label={`Edit subscriber ${sub.name}`}
                      >
                        <Edit2 size={14} />
                        <span>Edit Subscriber</span>
                      </button>

                      <button
                        type="button"
                        className="kebabTriggerBtn adminCardKebabBtn"
                        title="Subscriber Actions"
                        aria-label={`More actions for subscriber ${sub.name}`}
                        onClick={(e) => toggleKebab(e, `sub-${sub.id}`, idx >= Math.max(0, subscribers.length - 2))}
                      >
                        <MoreVertical size={16} />
                      </button>
                    </div>
                  </div>
                ))}
                {subscribers.length === 0 && (
                  <div className="emptyStateCard">
                    <BellRing size={28} color="var(--color-text-tertiary)" style={{ marginBottom: '12px' }} />
                    <h3 className="emptyStateTitle">No subscribers yet</h3>
                    <p className="emptyStateSubtitle">Restock alert and newsletter sign-ups will appear here.</p>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ══════════════ TAB 8: SETTINGS (FULL CRUD) ══════════════ */}
          {activeTab === 'settings' && (
            <>
              <div className="pageHeader">
                <div className="pageHeaderLeft">
                  <h1 className="pageTitle">Settings</h1>
                  <p className="pageSubtitle">Store profile, contact &amp; shipping.</p>
                </div>
                <div className="pageHeaderActions">
                  <button
                    type="button"
                    className="btnPrimary"
                    onClick={() => {
                      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(storeSettings));
                      triggerToast('✓ Settings saved successfully');
                    }}
                  >
                    <Check size={16} />
                    <span>Save Settings</span>
                  </button>
                </div>
              </div>

              <div className="adminSettingsContainer">
                {/* Store Profile Card */}
                <div className="adminSettingsCard">
                  <h3 className="adminSettingsTitle">Store Profile</h3>
                  
                  <div className="adminSettingsGrid">
                    <div className="adminSettingsField">
                      <label className="adminSettingsHeading">Store Name</label>
                      <input 
                        type="text" 
                        value={storeSettings.storeName}
                        onChange={(e) => setStoreSettings({ ...storeSettings, storeName: e.target.value })}
                        className="adminSettingsInput"
                      />
                    </div>

                    <div className="adminSettingsField">
                      <label className="adminSettingsHeading">Headquarters Address</label>
                      <input 
                        type="text" 
                        value={storeSettings.headquarters}
                        onChange={(e) => setStoreSettings({ ...storeSettings, headquarters: e.target.value })}
                        className="adminSettingsInput"
                      />
                    </div>

                    <div className="adminSettingsField">
                      <label className="adminSettingsHeading">Support Email</label>
                      <input 
                        type="email" 
                        value={storeSettings.supportEmail}
                        onChange={(e) => setStoreSettings({ ...storeSettings, supportEmail: e.target.value })}
                        className="adminSettingsInput"
                      />
                    </div>

                    <div className="adminSettingsField">
                      <label className="adminSettingsHeading">WhatsApp Concierge Hotline</label>
                      <input 
                        type="text" 
                        value={storeSettings.hotline}
                        onChange={(e) => setStoreSettings({ ...storeSettings, hotline: e.target.value })}
                        className="adminSettingsInput"
                      />
                    </div>
                  </div>
                </div>

                {/* Shipping Rates Configuration Card with Full Dynamic CRUD */}
                <div className="adminSettingsCard">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                    <div>
                      <h3 className="adminSettingsTitle" style={{ margin: '0 0 3px 0' }}>Shipping Rates Configuration</h3>
                      <p className="adminSectionSubtitle" style={{ margin: 0, fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
                        Manage delivery services, estimated transit windows, and checkout courier rates.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btnPrimary"
                      onClick={() => {
                        setShippingRateForm({
                          name: '',
                          price: '',
                          estimatedDays: '2 - 3 business days',
                          status: 'active'
                        });
                        setIsAddShippingRateOpen(true);
                      }}
                    >
                      <Plus size={15} />
                      <span>Add Shipping Rate</span>
                    </button>
                  </div>

                  <div style={{ marginBottom: '14px' }}>
                    <label className="adminSettingsHeading">Free Shipping Threshold (£ GBP)</label>
                    <input 
                      type="number" 
                      value={storeSettings.freeShippingThreshold}
                      onChange={(e) => setStoreSettings({ ...storeSettings, freeShippingThreshold: parseFloat(e.target.value) || 0 })}
                      className="adminSettingsInput"
                      style={{ maxWidth: '320px' }}
                    />
                  </div>

                  {/* Courier Partners Management */}
                  <div style={{ marginBottom: '20px', padding: '14px', borderRadius: '12px', border: '1px solid var(--color-border)', background: '#FAF7F2' }}>
                    <label className="adminSettingsHeading" style={{ display: 'block', marginBottom: '4px' }}>Courier Partners (for Order Dispatch)</label>
                    <p style={{ margin: '0 0 10px 0', fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
                      Add the courier partners you use when marking orders as shipped.
                    </p>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                      <input
                        type="text"
                        value={newCourierName}
                        onChange={(e) => setNewCourierName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCourierPartner();
                          }
                        }}
                        placeholder="Courier name (e.g. DHL Express)"
                        className="adminSettingsInput"
                        style={{ flex: '1 1 220px', maxWidth: '340px' }}
                      />
                      <button
                        type="button"
                        className="btnPrimary"
                        onClick={() => handleAddCourierPartner()}
                      >
                        <Plus size={14} />
                        <span>Add Courier Partner</span>
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {courierPartners.map((partner) => (
                        <span
                          key={partner}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '5px 10px',
                            borderRadius: '999px',
                            background: '#FFFFFF',
                            border: '1px solid var(--color-border)',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                            color: 'var(--color-text)'
                          }}
                        >
                          <span>{partner}</span>
                          {courierPartners.length > 1 && (
                            <button
                              type="button"
                              aria-label={`Remove ${partner}`}
                              onClick={() => handleDeleteCourierPartner(partner)}
                              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: '#8A827A', display: 'inline-flex', alignItems: 'center' }}
                            >
                              <X size={13} />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Desktop Wide Table View */}
                  <div className="adminDesktopTableView">
                    <div className="tableContainer">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Delivery Method</th>
                            <th>Estimated Delivery Window</th>
                            <th>Rate (£ GBP)</th>
                            <th>Status</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {shippingRates.map((rate, idx) => (
                            <tr key={rate.id}>
                              <td>
                                <strong style={{ fontSize: '0.9rem' }}>{rate.name}</strong>
                                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>ID: {rate.id}</div>
                              </td>
                              <td>
                                <span style={{ fontSize: '0.84rem' }}>{rate.estimatedDays}</span>
                              </td>
                              <td>
                                <strong style={{ fontSize: '0.92rem' }}>£{Number(rate.price).toFixed(2)}</strong>
                              </td>
                              <td>
                                <span 
                                  className={`badge ${rate.status === 'active' ? 'inStock' : 'outOfStock'}`}
                                  onClick={() => handleToggleShippingRateStatus(rate.id)}
                                  style={{ cursor: 'pointer' }}
                                  title="Click to toggle Active / Paused"
                                >
                                  {rate.status === 'active' ? 'Active' : 'Paused'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right', position: 'relative' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                                  <button
                                    type="button"
                                    className="btnSecondary"
                                    onClick={() => setEditingShippingRate({ ...rate })}
                                    aria-label={`Edit shipping rate ${rate.name}`}
                                    style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px', borderRadius: '6px', fontWeight: 600 }}
                                  >
                                    <Edit2 size={12} />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="btnPrimary"
                                    onClick={() => handleToggleShippingRateStatus(rate.id)}
                                    aria-label={`${rate.status === 'active' ? 'Pause' : 'Activate'} ${rate.name}`}
                                    style={{ fontSize: '0.74rem', padding: '4px 10px', minHeight: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px', fontWeight: 600 }}
                                  >
                                    <span>{rate.status === 'active' ? 'Pause' : 'Activate'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="kebabTriggerBtn"
                                    title="Shipping Rate Actions"
                                    aria-label={`Shipping rate actions for ${rate.name}`}
                                    onClick={(e) => toggleKebab(e, `ship-${rate.id}`, idx >= Math.max(0, shippingRates.length - 2))}
                                  >
                                    <MoreVertical size={16} />
                                  </button>
                                </div>

                                {openKebabId === `ship-${rate.id}` && kebabCoords && createPortal(
                                  <div
                                    className={`kebabMenu ${kebabCoords.openUpward ? 'openUpward' : ''}`}
                                    style={{
                                      position: 'fixed',
                                      top: kebabCoords.top !== null ? `${kebabCoords.top}px` : 'auto',
                                      bottom: kebabCoords.bottom !== null ? `${kebabCoords.bottom}px` : 'auto',
                                      right: kebabCoords.right !== null ? `${kebabCoords.right}px` : 'auto',
                                      left: kebabCoords.left !== null ? `${kebabCoords.left}px` : 'auto',
                                      zIndex: 999999
                                    }}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      type="button"
                                      className="kebabItem"
                                      onClick={() => {
                                        setEditingShippingRate({ ...rate });
                                        setOpenKebabId(null);
                                        setKebabCoords(null);
                                      }}
                                    >
                                      <Edit2 size={14} />
                                      <span>Edit Rate</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="kebabItem"
                                      onClick={() => {
                                        handleToggleShippingRateStatus(rate.id);
                                        setOpenKebabId(null);
                                        setKebabCoords(null);
                                      }}
                                    >
                                      <Truck size={14} />
                                      <span>{rate.status === 'active' ? 'Pause Service' : 'Activate Service'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="kebabItem kebabDelete"
                                      onClick={() => {
                                        handleDeleteShippingRate(rate.id);
                                        setOpenKebabId(null);
                                        setKebabCoords(null);
                                      }}
                                    >
                                      <Trash2 size={14} />
                                      <span>Delete Rate</span>
                                    </button>
                                  </div>,
                                  document.body
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {shippingRates.length === 0 && (
                        <div className="emptyStateCard">
                          <Truck size={32} color="var(--color-text-tertiary)" />
                          <h3 className="emptyStateTitle">No shipping rates configured</h3>
                          <p className="emptyStateSubtitle">Add your courier services to enable client delivery options.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Mobile Shipping Rates Stacked Cards View */}
                  <div className="adminMobileCardView" role="region" aria-label="Shipping rates list">
                    {shippingRates.map((rate, idx) => (
                      <div key={`m-ship-${rate.id}`} className="adminMobileCard">
                        <div className="adminMobileCardHeader">
                          <div>
                            <div className="adminCardOrderNumber">{rate.name}</div>
                            <div className="adminCardDate">Transit: {rate.estimatedDays}</div>
                          </div>
                          <span 
                            className={`badge ${rate.status === 'active' ? 'inStock' : 'outOfStock'}`}
                            onClick={() => handleToggleShippingRateStatus(rate.id)}
                            style={{ cursor: 'pointer' }}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleToggleShippingRateStatus(rate.id); } }}
                            aria-label={`Status is ${rate.status}. Click to toggle.`}
                          >
                            {rate.status === 'active' ? 'Active' : 'Paused'}
                          </span>
                        </div>

                        <div className="adminMobileCardBody">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>Shipping Fee:</span>
                            <strong style={{ fontSize: '1.05rem', color: 'var(--color-primary)' }}>
                              £{Number(rate.price).toFixed(2)}
                            </strong>
                          </div>
                        </div>

                        <div className="adminMobileCardFooter adminDiscountCardFooter">
                          <button
                            type="button"
                            className="btnSecondary adminDiscountBtn"
                            onClick={() => setEditingShippingRate({ ...rate })}
                            aria-label={`Edit shipping rate ${rate.name}`}
                          >
                            <Edit2 size={13} />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            className="btnPrimary adminDiscountBtn"
                            onClick={() => handleToggleShippingRateStatus(rate.id)}
                            aria-label={`${rate.status === 'active' ? 'Pause' : 'Activate'} ${rate.name}`}
                          >
                            <span>{rate.status === 'active' ? 'Pause' : 'Activate'}</span>
                          </button>

                          <button
                            type="button"
                            className="kebabTriggerBtn adminCardKebabBtn"
                            title="Shipping Rate Actions"
                            aria-label={`More actions for ${rate.name}`}
                            onClick={(e) => toggleKebab(e, `ship-${rate.id}`, idx >= Math.max(0, shippingRates.length - 2))}
                          >
                            <MoreVertical size={16} />
                          </button>
                        </div>
                      </div>
                    ))}

                    {shippingRates.length === 0 && (
                      <div className="emptyStateCard">
                        <Truck size={32} color="var(--color-text-tertiary)" />
                        <h3 className="emptyStateTitle">No shipping rates configured</h3>
                        <p className="emptyStateSubtitle">Add your courier services to enable client delivery options.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          MODALS FOR FULL CRUD OPERATIONS
          ══════════════════════════════════════════════════════════ */}

      {/* MODAL: ADD PRODUCT */}
      {isAddProductOpen && (
        <div className="modalOverlay">
          <div className="editModalContent" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleCreateProduct} noValidate className="modalFormFlex">
              <div className="modalScrollBody">
                <h2 className="modalTitle">Add Product</h2>
                <p className="modalText">Create a new hair unit or silk styling care product.</p>

                <div className="product-admin-form">
                  <div className="product-admin-field">
                    <label>Product Title *</label>
                    <input
                      type="text"
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      placeholder="Product name (e.g. The Chelsea Bob)"
                      required
                    />
                  </div>

                  <div className="adminFormRowGrid">
                    <div className="product-admin-field">
                      <label>Category *</label>
                      <AdminSelect
                        value={productForm.categoryName}
                        options={categories}
                        onChange={(val) => setProductForm({
                          ...productForm,
                          categoryName: val,
                          customizable: String(val || '').toLowerCase().includes('wig')
                        })}
                      />
                    </div>
                    <div className="product-admin-field">
                      <label>Price (£ GBP) *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={productForm.price}
                        onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                        placeholder="Price (e.g. 280)"
                        required
                      />
                    </div>
                  </div>

                  <div className="adminFormRowGrid">
                    <div className="product-admin-field">
                      <label>Stock Quantity <span>(optional)</span></label>
                      <input
                        type="number"
                        min="0"
                        value={productForm.stockCount}
                        onChange={(e) => setProductForm({ ...productForm, stockCount: e.target.value })}
                      />
                    </div>
                    <div className="product-admin-field">
                      <label>Badge / Tag <span>(optional)</span></label>
                      <input
                        type="text"
                        value={productForm.tag}
                        onChange={(e) => setProductForm({ ...productForm, tag: e.target.value })}
                        placeholder="Badge (e.g. Bestseller)"
                      />
                    </div>
                  </div>

                  <div
                    className="product-admin-field"
                    style={{
                      padding: '9px 11px',
                      borderRadius: '9px',
                      background: '#FAF8F5',
                      border: '1px solid var(--color-border)'
                    }}
                  >
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        margin: 0,
                        cursor: 'pointer',
                        fontSize: '0.73rem',
                        fontWeight: 600,
                        color: 'var(--color-primary)'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={productForm.customizable !== false}
                        onChange={(e) => setProductForm({ ...productForm, customizable: e.target.checked })}
                        style={{ width: '15px', height: '15px', accentColor: '#1C1614', cursor: 'pointer', flexShrink: 0 }}
                      />
                      <span>Customisable hair (Cap Size, Parting, Lagos Hairline &amp; Lace Trim)</span>
                    </label>
                    <div style={{ fontSize: '0.65rem', color: 'var(--color-text-secondary)', marginTop: '3px', paddingLeft: '23px' }}>
                      Uncheck for headband/band wigs or ready-to-wear pieces that aren&apos;t customisable.
                    </div>
                  </div>

                  <ProductVariantsEditor
                    variantGroups={productForm.variantGroups || []}
                    onChangeGroups={(variantGroups) => setProductForm(prev => ({ ...prev, variantGroups }))}
                  />

                  <div className="product-admin-field">
                    <label>Product Description <span>(optional)</span></label>
                    <textarea
                      rows={3}
                      value={productForm.description}
                      onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                      placeholder="Short product description"
                    />
                  </div>

                  <ProductImagePicker
                    images={productForm.images}
                    imagePositions={productForm.imagePositions || {}}
                    onChangePositions={(imagePositions) => setProductForm(prev => ({ ...prev, imagePositions }))}
                    category={productForm.categoryName}
                    productName={productForm.name}
                    laceTypes={(productForm.variantGroups || []).find(g => /lace/i.test(g.label || ''))?.options?.map(o => o.name).filter(Boolean).join(', ') || ''}
                    lengths={(productForm.variantGroups || []).find(g => /length/i.test(g.label || ''))?.options?.map(o => o.name).filter(Boolean).join(', ') || ''}
                    onBusyChange={setIsImagePickerBusy}
                    onChange={(images) => setProductForm(prev => ({ ...prev, images, image: images[0] || '' }))}
                  />

                  <ProductVideoPicker
                    video={productForm.video || ''}
                    onBusyChange={setIsVideoPickerBusy}
                    onChange={(video) => setProductForm(prev => ({ ...prev, video }))}
                  />
                </div>
              </div>

              {productModalError && (
                <div style={{ flexShrink: 0, margin: '8px 16px 0', padding: '10px 12px', borderRadius: '8px', background: '#FDF2F2', border: '1px solid #F5C2C2', color: '#B42318', fontSize: '0.75rem', fontWeight: 600 }}>
                  {productModalError}
                </div>
              )}

              <div className="modalActions">
                <button
                  type="button"
                  onClick={handleCreateProduct}
                  className="modalBtnSubmit"
                  disabled={isSavingProduct}
                >
                  {isImagePickerBusy || isVideoPickerBusy ? (
                    <>
                      <LoaderCircle size={14} className="spin-icon" />
                      Uploading Media...
                    </>
                  ) : isSavingProduct ? (
                    <>
                      <LoaderCircle size={14} className="spin-icon" />
                      Creating...
                    </>
                  ) : (
                    'Create Product'
                  )}
                </button>
                <button
                  type="button"
                  className="modalBtnCancel adminDesktopOnlyBtn"
                  disabled={isSavingProduct || isImagePickerBusy || isVideoPickerBusy}
                  onClick={handleSaveCurrentFormAsDraft}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  Save Draft
                </button>
                <button type="button" className="modalBtnCancel" disabled={isSavingProduct} onClick={handleRequestCloseAddProduct}>Close</button>
              </div>
            </form>
          </div>

          {showCloseDraftPrompt && (
            <div
              className="modalOverlay"
              style={{ zIndex: 10020 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="modalContent"
                style={{ maxWidth: '360px', textAlign: 'center', padding: '20px' }}
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="modalTitle" style={{ fontSize: '1rem', marginBottom: '6px' }}>Save as draft?</h3>
                <p className="modalText" style={{ fontSize: '0.76rem', marginBottom: '16px', textWrap: 'balance' }}>
                  You have unsaved product details. Save them as a draft so you can finish later?
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button
                    type="button"
                    className="modalBtnSubmit"
                    disabled={isImagePickerBusy || isVideoPickerBusy}
                    onClick={handleSaveCurrentFormAsDraft}
                    style={{ width: '100%' }}
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    className="modalBtnCancel"
                    onClick={handleDiscardAddProduct}
                    style={{ width: '100%', color: '#B42318' }}
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    className="modalBtnCancel"
                    onClick={() => setShowCloseDraftPrompt(false)}
                    style={{ width: '100%' }}
                  >
                    Keep Editing
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: EDIT PRODUCT */}
      {editingProduct && (
        <div className="modalOverlay">
          <div className="editModalContent" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleUpdateProduct} noValidate className="modalFormFlex">
              <div className="modalScrollBody">
                <h2 className="modalTitle">Edit Product</h2>
                <p className="modalText">Update images, description, details, price and stock.</p>

                <div className="product-admin-form">
                  <div className="product-admin-field">
                    <label>Product Title *</label>
                    <input
                      type="text"
                      value={editingProduct.name}
                      onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="adminFormRowGrid">
                    <div className="product-admin-field">
                      <label>Category *</label>
                      <AdminSelect
                        value={editingProduct.categoryName || editingProduct.category || 'Wigs'}
                        options={categories}
                        onChange={(val) => setEditingProduct({
                          ...editingProduct,
                          categoryName: val,
                          category: val
                        })}
                      />
                    </div>
                    <div className="product-admin-field">
                      <label>Price (£ GBP) *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={editingProduct.price}
                        onChange={(e) => setEditingProduct({ ...editingProduct, price: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="adminFormRowGrid">
                    <div className="product-admin-field">
                      <label>Stock Quantity <span>(optional)</span></label>
                      <input
                        type="number"
                        min="0"
                        value={editingProduct.stockCount ?? 0}
                        onChange={(e) => setEditingProduct({ ...editingProduct, stockCount: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="product-admin-field">
                      <label>Badge / Tag <span>(optional)</span></label>
                      <input
                        type="text"
                        value={editingProduct.tag || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, tag: e.target.value })}
                        placeholder="Badge (e.g. Bestseller)"
                      />
                    </div>
                  </div>

                  <div
                    className="product-admin-field"
                    style={{
                      padding: '9px 11px',
                      borderRadius: '9px',
                      background: '#FAF8F5',
                      border: '1px solid var(--color-border)'
                    }}
                  >
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        margin: 0,
                        cursor: 'pointer',
                        fontSize: '0.73rem',
                        fontWeight: 600,
                        color: 'var(--color-primary)'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={
                          editingProduct.options?.customizable !== undefined
                            ? Boolean(editingProduct.options.customizable)
                            : String(editingProduct.category || editingProduct.categoryName || '').toLowerCase().includes('wig')
                        }
                        onChange={(e) => setEditingProduct(prev => ({
                          ...prev,
                          options: { ...(prev.options || {}), customizable: e.target.checked }
                        }))}
                        style={{ width: '15px', height: '15px', accentColor: '#1C1614', cursor: 'pointer', flexShrink: 0 }}
                      />
                      <span>Customisable hair (Cap Size, Parting, Lagos Hairline &amp; Lace Trim)</span>
                    </label>
                    <div style={{ fontSize: '0.65rem', color: 'var(--color-text-secondary)', marginTop: '3px', paddingLeft: '23px' }}>
                      Uncheck for headband/band wigs or ready-to-wear pieces that aren&apos;t customisable.
                    </div>
                  </div>

                  <ProductVariantsEditor
                    variantGroups={
                      Array.isArray(editingProduct.options?.variantGroups)
                        ? editingProduct.options.variantGroups
                        : getProductVariantGroups(editingProduct.options)
                    }
                    onChangeGroups={(variantGroups) => setEditingProduct(prev => ({
                      ...prev,
                      options: { ...(prev.options || {}), variantGroups }
                    }))}
                  />

                  <div className="product-admin-field">
                    <label>Product Description <span>(optional)</span></label>
                    <textarea
                      rows={3}
                      value={editingProduct.description || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                    />
                  </div>

                  <ProductImagePicker
                    images={editingProduct.images?.length ? editingProduct.images : (editingProduct.image ? [editingProduct.image] : [])}
                    imagePositions={editingProduct.options?.imagePositions || {}}
                    onChangePositions={(imagePositions) => setEditingProduct(prev => ({
                      ...prev,
                      options: { ...(prev.options || {}), imagePositions }
                    }))}
                    category={editingProduct.categoryName || editingProduct.category || 'Wigs'}
                    productName={editingProduct.name}
                    laceTypes={(editingProduct.options?.variantGroups || []).find(g => /lace/i.test(g.label || ''))?.options?.map(o => o.name).filter(Boolean).join(', ') || editingProduct.options?.laceTypes || ''}
                    lengths={(editingProduct.options?.variantGroups || []).find(g => /length/i.test(g.label || ''))?.options?.map(o => o.name).filter(Boolean).join(', ') || editingProduct.options?.lengths || ''}
                    onBusyChange={setIsImagePickerBusy}
                    onChange={(images) => setEditingProduct(prev => ({ ...prev, images, image: images[0] || '' }))}
                  />

                  <ProductVideoPicker
                    video={editingProduct.video || ''}
                    onBusyChange={setIsVideoPickerBusy}
                    onChange={(video) => setEditingProduct(prev => ({ ...prev, video }))}
                  />
                </div>
              </div>

              {productModalError && (
                <div style={{ flexShrink: 0, margin: '8px 16px 0', padding: '10px 12px', borderRadius: '8px', background: '#FDF2F2', border: '1px solid #F5C2C2', color: '#B42318', fontSize: '0.75rem', fontWeight: 600 }}>
                  {productModalError}
                </div>
              )}

              <div className="modalActions">
                <button
                  type="button"
                  onClick={handleUpdateProduct}
                  className="modalBtnSubmit"
                  disabled={isSavingProduct}
                >
                  {isImagePickerBusy || isVideoPickerBusy ? (
                    <>
                      <LoaderCircle size={14} className="spin-icon" />
                      Uploading Media...
                    </>
                  ) : isSavingProduct ? (
                    <>
                      <LoaderCircle size={14} className="spin-icon" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </button>
                <button type="button" className="modalBtnCancel" disabled={isSavingProduct} onClick={() => { setProductModalError(''); setEditingProduct(null); }}>Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT CATEGORY */}
      {(isAddCategoryOpen || editingCategory) && (
        <div className="modalOverlay">
          <div className="modalContent" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={editingCategory ? handleUpdateCategory : handleCreateCategory} className="modalFormFlex">
              <div className="modalScrollBody" style={{ textAlign: 'left' }}>
                <h2 className="modalTitle">{editingCategory ? 'Rename Category' : 'New Category'}</h2>
                <p className="modalText">{editingCategory ? `Update name for "${editingCategory}".` : 'Add a new product category.'}</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Category Name</label>
                <input 
                  type="text" 
                  value={categoryInputName}
                  onChange={(e) => setCategoryInputName(e.target.value)}
                  placeholder="Category name"
                  required
                  autoFocus
                  style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                />
              </div>

              </div>
              </div>

              <div className="modalActions">
                <button type="submit" className="modalBtnSubmit">{editingCategory ? 'Save' : 'Create'}</button>
                <button type="button" className="modalBtnCancel" onClick={() => { setIsAddCategoryOpen(false); setEditingCategory(null); }}>Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD DISCOUNT */}
      {isAddDiscountOpen && (
        <div className="modalOverlay">
          <div className="editModalContent" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleCreateDiscount} className="modalFormFlex">
              <div className="modalScrollBody">
                <h2 className="modalTitle">New Discount Code</h2>
                <p className="modalText">Active discount codes will automatically show the privilege code box in the client cart.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Discount Code</label>
                <input 
                  type="text" 
                  value={discountForm.code}
                  onChange={(e) => setDiscountForm({ ...discountForm, code: e.target.value.toUpperCase() })}
                  placeholder="Discount code (e.g. WELCOME10)"
                  required
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: '8px', fontSize: '0.9rem', fontFamily: 'monospace' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Type</label>
                  <AdminSelect
                    value={discountForm.type}
                    onChange={(val) => setDiscountForm({ ...discountForm, type: val })}
                    options={[
                      { value: 'percentage', label: '% Percentage Off' },
                      { value: 'fixed', label: '£ Fixed Amount Off' }
                    ]}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Value ({discountForm.type === 'percentage' ? '%' : '£'})</label>
                  <input 
                    type="number" 
                    value={discountForm.value}
                    onChange={(e) => setDiscountForm({ ...discountForm, value: e.target.value })}
                    placeholder="Value (e.g. 10)"
                    required
                    style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Min Spend (£)</label>
                  <input 
                    type="number" 
                    value={discountForm.minSpend}
                    onChange={(e) => setDiscountForm({ ...discountForm, minSpend: e.target.value })}
                    placeholder="100"
                    style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Max Uses</label>
                  <input 
                    type="number" 
                    value={discountForm.maxUses}
                    onChange={(e) => setDiscountForm({ ...discountForm, maxUses: e.target.value })}
                    placeholder="100"
                    style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                  />
                </div>
              </div>

              </div>
              </div>

              <div className="modalActions">
                <button type="submit" className="modalBtnSubmit">Activate Code</button>
                <button type="button" className="modalBtnCancel" onClick={() => setIsAddDiscountOpen(false)}>Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT DISCOUNT */}
      {editingDiscount && (
        <div className="modalOverlay">
          <div className="editModalContent" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleUpdateDiscount} className="modalFormFlex">
              <div className="modalScrollBody">
                <h2 className="modalTitle">Edit Discount Code</h2>
                <p className="modalText">Update code terms, value, or usage limits.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Code</label>
                <input 
                  type="text" 
                  value={editingDiscount.code}
                  onChange={(e) => setEditingDiscount({ ...editingDiscount, code: e.target.value.toUpperCase() })}
                  required
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: '8px', fontSize: '0.9rem', fontFamily: 'monospace' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Value ({editingDiscount.type === 'percentage' ? '%' : '£'})</label>
                  <input 
                    type="number" 
                    value={editingDiscount.value}
                    onChange={(e) => setEditingDiscount({ ...editingDiscount, value: parseFloat(e.target.value) || 0 })}
                    required
                    style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Min Spend (£)</label>
                  <input 
                    type="number" 
                    value={editingDiscount.minSpend}
                    onChange={(e) => setEditingDiscount({ ...editingDiscount, minSpend: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Max Uses</label>
                  <input 
                    type="number" 
                    value={editingDiscount.maxUses}
                    onChange={(e) => setEditingDiscount({ ...editingDiscount, maxUses: parseInt(e.target.value) || 100 })}
                    style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Status</label>
                  <AdminSelect
                    value={editingDiscount.status}
                    onChange={(val) => setEditingDiscount({ ...editingDiscount, status: val })}
                    options={[
                      { value: 'active', label: 'Active (Visible in Cart)' },
                      { value: 'paused', label: 'Paused' }
                    ]}
                  />
                </div>
              </div>

              </div>
              </div>

              <div className="modalActions">
                <button type="submit" className="modalBtnSubmit">Save Changes</button>
                <button type="button" className="modalBtnCancel" onClick={() => setEditingDiscount(null)}>Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SHIPPING DISPATCH (Advances Lifeline to Shipped) */}
      {isDispatchModalOpen && dispatchOrderTarget && (
        <div className="modalOverlay">
          <div className="modalContent" onClick={(e) => e.stopPropagation()}>
            <div className="modalFormFlex">
              <div className="modalScrollBody">
                <h2 className="modalTitle">Ship Order {dispatchOrderTarget.orderNumber}</h2>
                <p className="modalText">Assign courier partner and tracking code to advance lifeline to Shipped.</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', textAlign: 'left', marginBottom: '18px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Delivery Company *</label>
                <AdminSelect
                  value={dispatchCourier}
                  onChange={(val) => setDispatchCourier(val)}
                  options={courierPartners}
                  placeholder="Select delivery company"
                />
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                  <input
                    type="text"
                    value={newCourierName}
                    onChange={(e) => setNewCourierName(e.target.value)}
                    placeholder="Add delivery company"
                    style={{ flex: 1, padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleAddCourierPartner()}
                    style={{ padding: '5px 10px', border: '1px solid var(--color-border)', borderRadius: '7px', background: '#FAF7F2', fontSize: '0.68rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    + Add
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Tracking Number *</label>
                <input 
                  type="text" 
                  value={dispatchTrackingNum}
                  onChange={(e) => setDispatchTrackingNum(e.target.value)}
                  placeholder="Enter tracking number"
                  required
                  style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem', fontFamily: 'monospace' }}
                />
                <div style={{ fontSize: '0.62rem', color: 'var(--color-espresso-muted)', marginTop: '4px' }}>
                  ✉️ Both the delivery company and tracking number are required and will be sent in the dispatch confirmation email to <strong>{dispatchOrderTarget.customer?.email || 'the customer'}</strong>.
                </div>
              </div>
              </div>
            </div>

            <div className="modalActions">
              <button 
                type="button" 
                className="modalBtnSubmit"
                disabled={!String(dispatchCourier || '').trim() || !String(dispatchTrackingNum || '').trim()}
                style={{
                  opacity: (!String(dispatchCourier || '').trim() || !String(dispatchTrackingNum || '').trim()) ? 0.55 : 1,
                  cursor: (!String(dispatchCourier || '').trim() || !String(dispatchTrackingNum || '').trim()) ? 'not-allowed' : 'pointer'
                }}
                onClick={() => handleAdvanceLifeline(dispatchOrderTarget.id, 'shipped', dispatchTrackingNum, dispatchCourier)}
              >
                Confirm Dispatch
              </button>
              <button 
                type="button" 
                className="modalBtnCancel" 
                onClick={() => setIsDispatchModalOpen(false)}
              >Close</button>
            </div>
          </div>
        </div>
        </div>
      )}

      {/* MODAL: EDIT ORDER DETAILS */}
      {editingOrder && (
        <div className="modalOverlay">
          <div className="editModalContent" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSaveOrderEdit} className="modalFormFlex">
              <div className="modalScrollBody">
                <h2 className="modalTitle">Edit Order {editingOrder.orderNumber}</h2>
                <p className="modalText">Update recipient information, status, or fulfillment notes.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="adminFormRowGrid">
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Recipient Name</label>
                  <input 
                    type="text" 
                    value={editingOrder.customer.fullName}
                    onChange={(e) => setEditingOrder({ ...editingOrder, customer: { ...editingOrder.customer, fullName: e.target.value } })}
                    required
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--color-border)', borderRadius: '8px', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Phone Number</label>
                  <input 
                    type="text" 
                    value={editingOrder.customer.phone}
                    onChange={(e) => setEditingOrder({ ...editingOrder, customer: { ...editingOrder.customer, phone: e.target.value } })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--color-border)', borderRadius: '8px', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Email Address</label>
                <input 
                  type="email" 
                  value={editingOrder.customer.email}
                  onChange={(e) => setEditingOrder({ ...editingOrder, customer: { ...editingOrder.customer, email: e.target.value } })}
                  required
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--color-border)', borderRadius: '8px', fontSize: '0.88rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Street Address</label>
                <input 
                  type="text" 
                  value={editingOrder.customer.address}
                  onChange={(e) => setEditingOrder({ ...editingOrder, customer: { ...editingOrder.customer, address: e.target.value } })}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--color-border)', borderRadius: '8px', fontSize: '0.88rem' }}
                />
              </div>

              <div className="adminFormRowGrid">
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>City</label>
                  <input 
                    type="text" 
                    value={editingOrder.customer.city}
                    onChange={(e) => setEditingOrder({ ...editingOrder, customer: { ...editingOrder.customer, city: e.target.value } })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--color-border)', borderRadius: '8px', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Postal Code</label>
                  <input 
                    type="text" 
                    value={editingOrder.customer.postalCode}
                    onChange={(e) => setEditingOrder({ ...editingOrder, customer: { ...editingOrder.customer, postalCode: e.target.value } })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--color-border)', borderRadius: '8px', fontSize: '0.88rem' }}
                  />
                </div>
              </div>

              <div className="adminFormRowGrid">
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Lifeline Status</label>
                  <AdminSelect
                    value={editingOrder.status}
                    onChange={(val) => setEditingOrder({ ...editingOrder, status: val })}
                    options={[
                      { value: 'confirmed', label: 'Confirmed' },
                      { value: 'processing', label: 'Processing' },
                      { value: 'shipped', label: 'Dispatched' },
                      { value: 'delivered', label: 'Delivered' },
                      { value: 'abandoned', label: 'Abandoned' }
                    ]}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>
                    Delivery Company {editingOrder.status === 'shipped' ? '*' : ''}
                  </label>
                  <AdminSelect
                    value={editingOrder.courier || ''}
                    onChange={(val) => setEditingOrder({ ...editingOrder, courier: val })}
                    placeholder="Select delivery company"
                    options={
                      editingOrder.courier && !courierPartners.includes(editingOrder.courier)
                        ? [editingOrder.courier, ...courierPartners]
                        : courierPartners
                    }
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>
                  Tracking Number {editingOrder.status === 'shipped' ? '*' : ''}
                </label>
                <input 
                  type="text" 
                  value={editingOrder.trackingNumber || ''}
                  onChange={(e) => setEditingOrder({ ...editingOrder, trackingNumber: e.target.value })}
                  placeholder="Enter tracking number"
                  required={editingOrder.status === 'shipped'}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--color-border)', borderRadius: '8px', fontSize: '0.88rem', fontFamily: 'monospace' }}
                />
                {editingOrder.status === 'shipped' && (
                  <div style={{ fontSize: '0.64rem', color: 'var(--color-espresso-muted)', marginTop: '4px' }}>
                    ✉️ Delivery company and tracking number are required and will be emailed to the customer on dispatch.
                  </div>
                )}
              </div>

              </div>
              </div>

              <div className="modalActions">
                <button type="submit" className="modalBtnSubmit">Save Order</button>
                <button type="button" className="modalBtnCancel" onClick={() => setEditingOrder(null)}>Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ORDER DETAILS & LIFELINE TRACKER & PACKING SLIP */}
      {viewOrderDetails && (
        <div className="modalOverlay" onClick={() => setViewOrderDetails(null)}>
          <div className="editModalContent" style={{ maxWidth: '620px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modalFormFlex">
              <div className="modalScrollBody">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '10px', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h2 style={{ margin: 0, fontFamily: 'var(--font-heading)', fontSize: '1.1rem' }}>{viewOrderDetails.orderNumber}</h2>
                <span style={{ fontSize: '0.66rem', color: 'var(--color-text-secondary)' }}>
                  Placed on {new Date(viewOrderDetails.createdAt).toLocaleString('en-GB')}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btnSecondary"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    downloadOrderPdf(
                      {
                        documentTitle: 'Studio Packing Slip',
                        subtitle: 'House of Nina Studio  |  orders@houseofnina.co.uk',
                        orderNumber: viewOrderDetails.orderNumber,
                        date: new Date(viewOrderDetails.createdAt).toLocaleString('en-GB'),
                        customer: viewOrderDetails.customer || {},
                        items: (viewOrderDetails.items || []).map((it) => ({
                          ...it,
                          customizationSummary: getItemCustomizationSummary(it)
                        })),
                        subtotal: Number(viewOrderDetails.subtotal || viewOrderDetails.total || 0).toFixed(2),
                        shippingCost: Number(viewOrderDetails.shippingCost || 0) > 0
                          ? `£${Number(viewOrderDetails.shippingCost).toFixed(2)}`
                          : 'Free',
                        discount: Number(viewOrderDetails.discount || 0) > 0
                          ? `- £${Number(viewOrderDetails.discount).toFixed(2)}`
                          : null,
                        total: Number(viewOrderDetails.total || 0).toFixed(2),
                        currencySymbol: '£',
                        paymentMethod: viewOrderDetails.paymentMethod || '',
                        paymentStatus: viewOrderDetails.paymentStatus || 'Paid',
                        deliveryMethod: viewOrderDetails.courier || viewOrderDetails.deliveryMethod || 'Standard Delivery',
                        trackingNumber: viewOrderDetails.trackingNumber || '',
                        notes: viewOrderDetails.orderNote || viewOrderDetails.notes || ''
                      },
                      `House-of-Nina-Packing-Slip-${viewOrderDetails.orderNumber}.pdf`
                    );
                  }}
                  style={{ fontSize: '0.68rem', padding: '6px 11px', minHeight: '34px' }}
                  aria-label={`Save packing slip PDF for order ${viewOrderDetails.orderNumber}`}
                >
                  <Download size={13} />
                  <span>Save PDF</span>
                </button>
                <button
                  type="button"
                  className="btnPrimary"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    printPortalDocument('hn-printing-packing-slip');
                  }}
                  style={{ fontSize: '0.68rem', padding: '6px 12px', minHeight: '34px' }}
                  aria-label={`Print packing slip for order ${viewOrderDetails.orderNumber}`}
                >
                  <Printer size={13} />
                  <span>Print Slip</span>
                </button>
              </div>
            </div>

            {/* Visual Lifeline Tracker (Confirmed -> Processing -> Shipped -> Delivered) */}
            <div className="lifelineContainer">
              <div className="lifelineBar" />
              {[
                { key: 'confirmed', label: 'Confirmed', stepNum: 1 },
                { key: 'processing', label: 'Processing', stepNum: 2 },
                { key: 'shipped', label: 'Shipped', stepNum: 3 },
                { key: 'delivered', label: 'Delivered', stepNum: 4 }
              ].map((step, idx) => {
                const stepOrder = ['confirmed', 'processing', 'shipped', 'delivered'];
                const currentIdx = stepOrder.indexOf(viewOrderDetails.status);
                const isCompleted = currentIdx > idx;
                const isActive = currentIdx === idx;

                return (
                  <div key={step.key} className={`lifelineStep ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}>
                    <div className="lifelineNode">
                      {isCompleted ? '✓' : step.stepNum}
                    </div>
                    <span className="lifelineLabel">{step.label}</span>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '14px', fontSize: '0.73rem', lineHeight: 1.5 }}>
              <div>
                <strong style={{ display: 'block', color: 'var(--color-text-secondary)', fontSize: '0.64rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '3px' }}>Recipient Shipping</strong>
                <div>{viewOrderDetails.customer.fullName}</div>
                <div>{viewOrderDetails.customer.address}</div>
                <div>{[viewOrderDetails.customer.city, viewOrderDetails.customer.postalCode].filter(Boolean).join(', ')}</div>
                <div>{viewOrderDetails.customer.country}</div>
                {viewOrderDetails.customer.email && (
                  <div style={{ color: 'var(--color-text-secondary)', marginTop: '2px' }}>{viewOrderDetails.customer.email}</div>
                )}
                {viewOrderDetails.customer.phone && (
                  <div style={{ color: 'var(--color-text-secondary)', marginTop: '2px' }}>{viewOrderDetails.customer.phone}</div>
                )}
              </div>

              <div>
                <strong style={{ display: 'block', color: 'var(--color-text-secondary)', fontSize: '0.64rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '3px' }}>Fulfillment &amp; Method</strong>
                <div>Status: <span className={`badge ${viewOrderDetails.status}`}>{viewOrderDetails.status}</span></div>
                <div style={{ marginTop: '3px' }}>Courier: {viewOrderDetails.courier || viewOrderDetails.deliveryMethod}</div>
                <div>Payment: {viewOrderDetails.paymentMethod}</div>
                {viewOrderDetails.trackingNumber && (
                  <div style={{ marginTop: '3px', fontWeight: 600 }}>Tracking: {viewOrderDetails.trackingNumber}</div>
                )}
              </div>
            </div>

            {(viewOrderDetails.orderNote || viewOrderDetails.notes) && (
              <div style={{ marginBottom: '12px', padding: '9px 11px', borderRadius: '8px', backgroundColor: '#FAF7F2', fontSize: '0.72rem', color: 'var(--color-text-secondary)', lineHeight: 1.45 }}>
                <strong style={{ display: 'block', color: 'var(--color-primary)', marginBottom: '2px', fontSize: '0.68rem' }}>Client Instructions</strong>
                {viewOrderDetails.orderNote || viewOrderDetails.notes}
              </div>
            )}

            <div className="tableContainer" style={{ marginBottom: '12px' }}>
              <table className="table" style={{ whiteSpace: 'normal', fontSize: '0.73rem' }}>
                <thead>
                  <tr>
                    <th style={{ fontSize: '0.66rem' }}>Item Description</th>
                    <th style={{ width: '48px', textAlign: 'center', fontSize: '0.66rem' }}>Qty</th>
                    <th style={{ textAlign: 'right', width: '70px', fontSize: '0.66rem' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {viewOrderDetails.items.map((it, idx) => (
                    <tr key={idx}>
                      <td style={{ fontSize: '0.73rem' }}>
                        <strong>{it.name}</strong>
                        <div style={{ fontSize: '0.67rem', color: 'var(--color-text-secondary)' }}>
                          {it.selectedLength} • {it.selectedLace}
                        </div>
                        {getItemCustomizationSummary(it) && (
                          <div style={{ fontSize: '0.67rem', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                            {getItemCustomizationSummary(it)}
                          </div>
                        )}
                        {it.customization?.note && (
                          <div style={{ fontSize: '0.67rem', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                            Note: {it.customization.note}
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'center', fontSize: '0.73rem' }}>{it.quantity}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600, fontSize: '0.73rem' }}>£{(it.price * it.quantity).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--color-border-light)', paddingTop: '10px' }}>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>Total: </span>
                <strong style={{ fontSize: '0.96rem', color: 'var(--color-primary)' }}>£{Number(viewOrderDetails.total).toFixed(2)}</strong>
              </div>
            </div>

            </div>

            <div className="modalActions">
              {viewOrderDetails.status === 'confirmed' && (
                <button
                  type="button"
                  className="modalBtnSubmit"
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={() => {
                    handleAdvanceLifeline(viewOrderDetails.id, 'processing');
                    setViewOrderDetails({ ...viewOrderDetails, status: 'processing' });
                  }}
                >
                  Process
                </button>
              )}
              {viewOrderDetails.status === 'processing' && (
                <button
                  type="button"
                  className="modalBtnSubmit"
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={() => {
                    setDispatchOrderTarget(viewOrderDetails);
                    setDispatchTrackingNum('');
                    setIsDispatchModalOpen(true);
                    setViewOrderDetails(null);
                  }}
                >
                  Ship
                </button>
              )}
              {viewOrderDetails.status === 'shipped' && (
                <button
                  type="button"
                  className="modalBtnSubmit"
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={() => {
                    handleAdvanceLifeline(viewOrderDetails.id, 'delivered');
                    setViewOrderDetails({ ...viewOrderDetails, status: 'delivered' });
                  }}
                >
                  Deliver
                </button>
              )}
              <button type="button" className="modalBtnCancel" style={{ whiteSpace: 'nowrap' }} onClick={() => setViewOrderDetails(null)}>Close</button>
            </div>
          </div>
        </div>

        {/* Dedicated Print / PDF Packing Slip Portal */}
        {typeof document !== 'undefined' && createPortal(
          <div id="hn-printable-packing-slip" aria-hidden="true">
            <div style={{ borderBottom: '2px solid #16110F', paddingBottom: '14px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div style={{ fontSize: '22px', fontWeight: 700, fontFamily: 'Georgia, serif', color: '#16110F' }}>
                  House of Nina
                </div>
                <div style={{ fontSize: '11px', color: '#685C50', marginTop: '3px' }}>
                  Studio Packing Slip &amp; Order Summary &bull; orders@houseofnina.co.uk
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8A7667', fontWeight: 700 }}>
                  Order Reference
                </div>
                <div style={{ fontSize: '16px', fontWeight: 700, color: '#16110F' }}>{viewOrderDetails.orderNumber}</div>
                <div style={{ fontSize: '11px', color: '#685C50' }}>
                  {new Date(viewOrderDetails.createdAt).toLocaleString('en-GB')}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px', fontSize: '12px', color: '#16110F' }}>
              <div>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8A7667', fontWeight: 700, marginBottom: '4px' }}>
                  Ship To
                </div>
                <div style={{ fontWeight: 700 }}>{viewOrderDetails.customer?.fullName}</div>
                {viewOrderDetails.customer?.address && <div style={{ marginTop: '2px' }}>{viewOrderDetails.customer.address}</div>}
                {(viewOrderDetails.customer?.city || viewOrderDetails.customer?.postalCode) && (
                  <div>{[viewOrderDetails.customer?.city, viewOrderDetails.customer?.state, viewOrderDetails.customer?.postalCode].filter(Boolean).join(', ')}</div>
                )}
                {viewOrderDetails.customer?.country && <div>{viewOrderDetails.customer.country}</div>}
                {viewOrderDetails.customer?.email && <div style={{ marginTop: '3px', color: '#5A483C' }}>{viewOrderDetails.customer.email}</div>}
                {viewOrderDetails.customer?.phone && <div style={{ color: '#5A483C' }}>{viewOrderDetails.customer.phone}</div>}
              </div>
              <div>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8A7667', fontWeight: 700, marginBottom: '4px' }}>
                  Fulfillment &amp; Payment
                </div>
                <div><strong>Status:</strong> {viewOrderDetails.status}</div>
                <div style={{ marginTop: '3px' }}><strong>Payment:</strong> {viewOrderDetails.paymentMethod} ({viewOrderDetails.paymentStatus || 'Paid'})</div>
                <div style={{ marginTop: '3px' }}><strong>Courier:</strong> {viewOrderDetails.courier || viewOrderDetails.deliveryMethod || 'Standard Delivery'}</div>
                {viewOrderDetails.trackingNumber && (
                  <div style={{ marginTop: '3px' }}><strong>Tracking:</strong> {viewOrderDetails.trackingNumber}</div>
                )}
              </div>
            </div>

            {(viewOrderDetails.orderNote || viewOrderDetails.notes) && (
              <div style={{ marginBottom: '16px', padding: '10px 12px', background: '#FAF7F2', borderRadius: '6px', fontSize: '11.5px', color: '#24170F' }}>
                <strong>Client Instructions &amp; Notes:</strong> {viewOrderDetails.orderNote || viewOrderDetails.notes}
              </div>
            )}

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '18px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #D8CFC4', textAlign: 'left', color: '#685C50', fontSize: '11px', textTransform: 'uppercase' }}>
                  <th style={{ padding: '8px 4px' }}>Item &amp; Specifications</th>
                  <th style={{ padding: '8px 4px', textAlign: 'center', width: '60px' }}>Qty</th>
                  <th style={{ padding: '8px 4px', textAlign: 'right', width: '90px' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {(viewOrderDetails.items || []).map((it, idx) => (
                  <tr key={`slip-item-${idx}`} style={{ borderBottom: '1px solid #EFE8DC' }}>
                    <td style={{ padding: '10px 4px' }}>
                      <div style={{ fontWeight: 600 }}>{it.name}</div>
                      {(it.selectedVariant || it.selectedLength || it.selectedLace) && (
                        <div style={{ fontSize: '11px', color: '#685C50', marginTop: '2px' }}>
                          {[it.selectedVariant, it.selectedLength, it.selectedLace].filter(Boolean).join(' • ')}
                        </div>
                      )}
                      {getItemCustomizationSummary(it) && (
                        <div style={{ fontSize: '11px', color: '#5A483C', marginTop: '2px' }}>
                          {getItemCustomizationSummary(it)}
                        </div>
                      )}
                      {it.customization?.note && (
                        <div style={{ fontSize: '11px', color: '#5A483C', marginTop: '2px' }}>
                          Note: {it.customization.note}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '10px 4px', textAlign: 'center' }}>{it.quantity || 1}</td>
                    <td style={{ padding: '10px 4px', textAlign: 'right', fontWeight: 600 }}>
                      £{(Number(it.price || 0) * (it.quantity || 1)).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ marginLeft: 'auto', width: '240px', fontSize: '12.5px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                <span>Subtotal</span>
                <span>£{Number(viewOrderDetails.subtotal || viewOrderDetails.total || 0).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                <span>Shipping</span>
                <span>{Number(viewOrderDetails.shippingCost || 0) > 0 ? `£${Number(viewOrderDetails.shippingCost).toFixed(2)}` : 'Free'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 4px', marginTop: '6px', borderTop: '1.5px solid #16110F', fontWeight: 700, fontSize: '14px' }}>
                <span>Total</span>
                <span>£{Number(viewOrderDetails.total || 0).toFixed(2)}</span>
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>
    )}

      {/* ══════════════════════════════════════════════════════════
          MODAL: ADD CLIENT REVIEW
          ══════════════════════════════════════════════════════════ */}
      {isAddReviewOpen && (
        <div className="modalOverlay">
          <div className="editModalContent" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleCreateReview} className="modalFormFlex">
              <div className="modalScrollBody">
                <h2 className="modalTitle">Add Client Review</h2>
                <p className="modalText">Record a client testimonial, rating, and website display status.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Client Name</label>
                <input 
                  type="text" 
                  value={reviewForm.client}
                  onChange={(e) => setReviewForm({ ...reviewForm, client: e.target.value })}
                  placeholder="Customer name"
                  required
                  style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Product Reviewed</label>
                  <AdminSelect
                    value={reviewForm.productName}
                    onChange={(val) => setReviewForm({ ...reviewForm, productName: val })}
                    options={[
                      ...products.map(p => ({ value: p.name, label: p.name })),
                      { value: 'Signature Unit', label: 'Signature Unit (General)' }
                    ]}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Star Rating</label>
                  <AdminSelect
                    value={reviewForm.rating}
                    onChange={(val) => setReviewForm({ ...reviewForm, rating: Number(val) })}
                    options={[
                      { value: 5, label: '★★★★★ (5 Stars)' },
                      { value: 4, label: '★★★★☆ (4 Stars)' },
                      { value: 3, label: '★★★☆☆ (3 Stars)' },
                      { value: 2, label: '★★☆☆☆ (2 Stars)' },
                      { value: 1, label: '★☆☆☆☆ (1 Star)' }
                    ]}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Date</label>
                  <input 
                    type="date" 
                    value={reviewForm.date}
                    onChange={(e) => setReviewForm({ ...reviewForm, date: e.target.value })}
                    style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Display Status</label>
                  <AdminSelect
                    value={reviewForm.status}
                    onChange={(val) => setReviewForm({ ...reviewForm, status: val })}
                    options={[
                      { value: 'featured', label: 'Featured on Site' },
                      { value: 'pending', label: 'Awaiting Approval' }
                    ]}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Review Feedback</label>
                <textarea 
                  rows={3}
                  value={reviewForm.text}
                  onChange={(e) => setReviewForm({ ...reviewForm, text: e.target.value })}
                  placeholder="Review text"
                  required
                  style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                />
              </div>

              </div>
              </div>

              <div className="modalActions">
                <button type="submit" className="modalBtnSubmit">Create Review</button>
                <button type="button" className="modalBtnCancel" onClick={() => setIsAddReviewOpen(false)}>Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL: VIEW & MODERATE CLIENT REVIEW
          ══════════════════════════════════════════════════════════ */}
      {editingReview && (
        <div className="modalOverlay" onClick={() => setEditingReview(null)}>
          <div className="editModalContent" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleUpdateReview} className="modalFormFlex">
              <div className="modalScrollBody">
                <h2 className="modalTitle">Client Feedback Review</h2>
                <p className="modalText">Review submitted client feedback and approve or decline publication.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px', color: 'var(--color-text-secondary)' }}>Client Name</label>
                    <div style={{ width: '100%', padding: '7px 10px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.72rem', background: '#FAF8F5', color: 'var(--color-deep-espresso)', fontWeight: 500, boxSizing: 'border-box' }}>
                      {editingReview.client || 'Verified Client'}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px', color: 'var(--color-text-secondary)' }}>Product Reviewed</label>
                      <div style={{ width: '100%', padding: '7px 10px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.72rem', background: '#FAF8F5', color: 'var(--color-deep-espresso)', boxSizing: 'border-box' }}>
                        {editingReview.productName || 'Signature Unit'}
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px', color: 'var(--color-text-secondary)' }}>Star Rating</label>
                      <div style={{ width: '100%', padding: '7px 10px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.72rem', background: '#FAF8F5', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', gap: '6px', boxSizing: 'border-box' }}>
                        <span>{'★'.repeat(editingReview.rating || 5)}{'☆'.repeat(Math.max(0, 5 - (editingReview.rating || 5)))}</span>
                        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.68rem' }}>({editingReview.rating || 5} / 5)</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px', color: 'var(--color-text-secondary)' }}>Date</label>
                      <div style={{ width: '100%', padding: '7px 10px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.72rem', background: '#FAF8F5', color: 'var(--color-deep-espresso)', boxSizing: 'border-box' }}>
                        {editingReview.date || '-'}
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Approval Status</label>
                      <AdminSelect
                        value={editingReview.status || 'pending'}
                        onChange={(val) => setEditingReview({ ...editingReview, status: val })}
                        options={[
                          { value: 'featured', label: 'Approved (Feature on Site)' },
                          { value: 'pending', label: 'Awaiting Approval' },
                          { value: 'declined', label: 'Declined (Hide from Site)' }
                        ]}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px', color: 'var(--color-text-secondary)' }}>Review Feedback</label>
                    <div style={{ width: '100%', padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.72rem', lineHeight: 1.55, background: '#FAF8F5', color: 'var(--color-deep-espresso)', whiteSpace: 'pre-wrap', minHeight: '64px', boxSizing: 'border-box' }}>
                      {editingReview.text || 'No feedback text provided.'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="modalActions">
                <button type="submit" className="modalBtnSubmit">Update Status</button>
                <button type="button" className="modalBtnCancel" onClick={() => setEditingReview(null)}>Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL: ADD SHIPPING RATE
          ══════════════════════════════════════════════════════════ */}
      {isAddShippingRateOpen && (
        <div className="modalOverlay">
          <div className="editModalContent" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleCreateShippingRate} className="modalFormFlex">
              <div className="modalScrollBody">
                <h2 className="modalTitle">Add Shipping Rate</h2>
                <p className="modalText">Configure a new courier delivery service and fee.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Delivery Method Name</label>
                <input 
                  type="text" 
                  value={shippingRateForm.name}
                  onChange={(e) => setShippingRateForm({ ...shippingRateForm, name: e.target.value })}
                  placeholder="Shipping option name"
                  required
                  style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Rate (£ GBP)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    value={shippingRateForm.price}
                    onChange={(e) => setShippingRateForm({ ...shippingRateForm, price: e.target.value })}
                    placeholder="Price (e.g. 7.50)"
                    required
                    style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Status</label>
                  <AdminSelect
                    value={shippingRateForm.status}
                    onChange={(val) => setShippingRateForm({ ...shippingRateForm, status: val })}
                    options={[
                      { value: 'active', label: 'Active' },
                      { value: 'paused', label: 'Paused' }
                    ]}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Estimated Delivery Timeframe</label>
                <input 
                  type="text" 
                  value={shippingRateForm.estimatedDays}
                  onChange={(e) => setShippingRateForm({ ...shippingRateForm, estimatedDays: e.target.value })}
                  placeholder="Estimated delivery (e.g. 2-5 working days)"
                  required
                  style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                />
              </div>

              </div>
              </div>

              <div className="modalActions">
                <button type="submit" className="modalBtnSubmit">Add Shipping Rate</button>
                <button type="button" className="modalBtnCancel" onClick={() => setIsAddShippingRateOpen(false)}>Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL: EDIT SHIPPING RATE
          ══════════════════════════════════════════════════════════ */}
      {editingShippingRate && (
        <div className="modalOverlay">
          <div className="editModalContent" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleUpdateShippingRate} className="modalFormFlex">
              <div className="modalScrollBody">
                <h2 className="modalTitle">Edit Shipping Rate</h2>
                <p className="modalText">Update courier service title, delivery window, and fee.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Delivery Method Name</label>
                <input 
                  type="text" 
                  value={editingShippingRate.name}
                  onChange={(e) => setEditingShippingRate({ ...editingShippingRate, name: e.target.value })}
                  required
                  style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Rate (£ GBP)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    value={editingShippingRate.price}
                    onChange={(e) => setEditingShippingRate({ ...editingShippingRate, price: parseFloat(e.target.value) || 0 })}
                    required
                    style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Status</label>
                  <AdminSelect
                    value={editingShippingRate.status}
                    onChange={(val) => setEditingShippingRate({ ...editingShippingRate, status: val })}
                    options={[
                      { value: 'active', label: 'Active' },
                      { value: 'paused', label: 'Paused' }
                    ]}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Estimated Delivery Timeframe</label>
                <input 
                  type="text" 
                  value={editingShippingRate.estimatedDays}
                  onChange={(e) => setEditingShippingRate({ ...editingShippingRate, estimatedDays: e.target.value })}
                  required
                  style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                />
              </div>

              </div>
              </div>

              <div className="modalActions">
                <button type="submit" className="modalBtnSubmit">Save Changes</button>
                <button type="button" className="modalBtnCancel" onClick={() => setEditingShippingRate(null)}>Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL: ADD SUBSCRIBER
          ══════════════════════════════════════════════════════════ */}
      {isAddSubscriberOpen && (
        <div className="modalOverlay">
          <div className="editModalContent" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleCreateSubscriber} className="modalFormFlex">
              <div className="modalScrollBody">
                <h2 className="modalTitle">Add VIP Subscriber</h2>
                <p className="modalText">Manually enroll a client into restock alerts or notification drops.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Full Name</label>
                <input 
                  type="text" 
                  value={subscriberForm.name}
                  onChange={(e) => setSubscriberForm({ ...subscriberForm, name: e.target.value })}
                  placeholder="Customer name"
                  required
                  style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Email Address</label>
                <input 
                  type="email" 
                  value={subscriberForm.email}
                  onChange={(e) => setSubscriberForm({ ...subscriberForm, email: e.target.value })}
                  placeholder="Email address"
                  required
                  style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>List / Drop Type</label>
                  <AdminSelect
                    value={subscriberForm.type}
                    onChange={(val) => setSubscriberForm({ ...subscriberForm, type: val })}
                    options={[
                      'VIP Restock Drop',
                      'The Silk Bone Straight 26" Waitlist',
                      'The Victoria Glass Bob Waitlist',
                      'Private Salon Client',
                      'General VIP Newsletter'
                    ]}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Date Enrolled</label>
                  <input 
                    type="date" 
                    value={subscriberForm.date}
                    onChange={(e) => setSubscriberForm({ ...subscriberForm, date: e.target.value })}
                    style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                  />
                </div>
              </div>

              </div>
              </div>

              <div className="modalActions">
                <button type="submit" className="modalBtnSubmit">Enroll Subscriber</button>
                <button type="button" className="modalBtnCancel" onClick={() => setIsAddSubscriberOpen(false)}>Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL: EDIT SUBSCRIBER
          ══════════════════════════════════════════════════════════ */}
      {editingSubscriber && (
        <div className="modalOverlay">
          <div className="editModalContent" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleUpdateSubscriber} className="modalFormFlex">
              <div className="modalScrollBody">
                <h2 className="modalTitle">Edit Subscriber Details</h2>
                <p className="modalText">Update contact information or assigned waitlist drop.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Full Name</label>
                <input 
                  type="text" 
                  value={editingSubscriber.name}
                  onChange={(e) => setEditingSubscriber({ ...editingSubscriber, name: e.target.value })}
                  required
                  style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Email Address</label>
                <input 
                  type="email" 
                  value={editingSubscriber.email}
                  onChange={(e) => setEditingSubscriber({ ...editingSubscriber, email: e.target.value })}
                  required
                  style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>List / Drop Type</label>
                  <AdminSelect
                    value={editingSubscriber.type}
                    onChange={(val) => setEditingSubscriber({ ...editingSubscriber, type: val })}
                    options={[
                      'VIP Restock Drop',
                      'The Silk Bone Straight 26" Waitlist',
                      'The Victoria Glass Bob Waitlist',
                      'Private Salon Client',
                      'General VIP Newsletter'
                    ]}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 600, marginBottom: '2px' }}>Date Enrolled</label>
                  <input 
                    type="date" 
                    value={editingSubscriber.date}
                    onChange={(e) => setEditingSubscriber({ ...editingSubscriber, date: e.target.value })}
                    style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--color-border)', borderRadius: '7px', fontSize: '0.68rem' }}
                  />
                </div>
              </div>

              </div>
              </div>

              <div className="modalActions">
                <button type="submit" className="modalBtnSubmit">Save Changes</button>
                <button type="button" className="modalBtnCancel" onClick={() => setEditingSubscriber(null)}>Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ABANDONED BAG RECOVERY QUICK-ACTION */}
      {recoveryOrderTarget && (
        <div className="modalOverlay" onClick={() => setRecoveryOrderTarget(null)}>
          <div className="modalContent" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <div className="modalFormFlex">
              <div className="modalScrollBody">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#D99A83', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16110F' }}>
                <RotateCcw size={16} strokeWidth={2.2} />
              </div>
              <h2 className="modalTitle" style={{ margin: 0 }}>Abandoned Bag Recovery</h2>
            </div>
            <p className="modalText">
              Direct concierge recovery lifeline for order <strong>#{recoveryOrderTarget.orderNumber}</strong>.
            </p>

            {/* Client & Reserved Items Card */}
            <div style={{ background: '#FAF7F2', border: '1px solid var(--color-border)', borderRadius: '10px', padding: '14px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#16110F' }}>
                    {recoveryOrderTarget.customer.fullName}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                    {recoveryOrderTarget.customer.email} • {recoveryOrderTarget.customer.phone}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--color-text-tertiary)' }}>
                    {recoveryOrderTarget.customer.city}, {recoveryOrderTarget.customer.country}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)', fontWeight: 600 }}>Bag Value</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-primary-800)' }}>
                    £{Number(recoveryOrderTarget.total).toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Items in Bag */}
              <div style={{ borderTop: '1px dashed var(--color-border)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {recoveryOrderTarget.items.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img 
                      src={item.image} 
                      alt={item.name} 
                      style={{ width: '38px', height: '38px', borderRadius: '6px', objectFit: 'cover', border: '1px solid rgba(0,0,0,0.08)' }} 
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.84rem', color: '#16110F', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--color-text-secondary)' }}>
                        {item.quantity}x • {item.selectedLength || 'Standard'} • {item.selectedLace || 'HD Lace'}
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                      £{(item.price * item.quantity).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions Stack */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', marginBottom: '16px' }}>
              {/* Action 1: One-tap Copy VIP Recovery Message & Link */}
              <button
                type="button"
                className="btnPrimary"
                onClick={() => handleCopyRecoveryMessage(recoveryOrderTarget)}
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '11px', background: '#D99A83', borderColor: '#C4836B', color: '#16110F', fontWeight: 700 }}
              >
                <Copy size={15} />
                <span>Copy VIP Recovery Message &amp; Direct Checkout Link</span>
              </button>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {/* Action 2: Direct WhatsApp Concierge Link */}
                <a
                  href={`https://wa.me/${recoveryOrderTarget.customer.phone?.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi ${recoveryOrderTarget.customer.fullName}, House of Nina has reserved your ${recoveryOrderTarget.items?.[0]?.name || 'hair unit'}. To assist you with completing checkout, we have waived standard shipping: https://houseofnina.co.uk/?recover=${recoveryOrderTarget.orderNumber}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btnSecondary"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '9px', textDecoration: 'none', fontSize: '0.82rem', fontWeight: 600, color: '#16110F' }}
                >
                  <MessageCircle size={15} color="#25D366" />
                  <span>WhatsApp VIP</span>
                </a>

                {/* Action 3: VIP Email Dispatch */}
                <a
                  href={`mailto:${recoveryOrderTarget.customer.email}?subject=${encodeURIComponent(`House of Nina | Your Reserved Luxury Unit (${recoveryOrderTarget.items?.[0]?.name || ''})`)}&body=${encodeURIComponent(`Dear ${recoveryOrderTarget.customer.fullName},\n\nWe noticed you left your bespoke unit in your bag. Complete your private checkout with complimentary insured shipping here:\nhttps://houseofnina.co.uk/?recover=${recoveryOrderTarget.orderNumber}\n\nWarmest regards,\nHouse of Nina`)}`}
                  className="btnSecondary"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '9px', textDecoration: 'none', fontSize: '0.82rem', fontWeight: 600, color: '#16110F' }}
                >
                  <Mail size={15} />
                  <span>Email Client</span>
                </a>
              </div>

              {/* Action 4: Advance Lifeline to Confirmed */}
              <button
                type="button"
                className="btnPrimary"
                onClick={() => handleMarkOrderRecovered(recoveryOrderTarget.id)}
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '11px', background: '#C7D5B5', borderColor: '#B1C29C', color: '#16110F', fontWeight: 700, marginTop: '4px' }}
              >
                <CheckCircle2 size={16} />
                <span>Mark as Recovered (Advance to Confirmed Lifeline)</span>
              </button>
            </div>
              </div>

              <div className="modalActions">
                <button 
                  type="button" 
                  className="modalBtnCancel" 
                  onClick={() => setRecoveryOrderTarget(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
