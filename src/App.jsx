import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import MobileMenu from './components/MobileMenu';
import WigverseHero from './components/WigverseHero';
import StyleCategories from './components/StyleCategories';
import FeaturedProducts from './components/FeaturedProducts';
import MoodCollections from './components/MoodCollections';
import BrandDetails from './components/BrandDetails';
import CareFeature from './components/CareFeature';
import StoryFeature from './components/StoryFeature';
import CustomerReviews from './components/CustomerReviews';
import SilkPairingAtelier from './components/SilkPairingAtelier';
import CinematicVideoBanner from './components/CinematicVideoBanner';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import { NAV_LINKS, HOUSE_COLLECTIONS_CONFIG } from './data/wigData';
import { detectVisitorLocation, subscribeToLocation, getStoredLocation, SUPPORTED_LOCATIONS } from './lib/location';
import { initFlyToNavTracker, launchFlyToNav } from './lib/flyToNav';
import CookieConsentBanner from './components/CookieConsentBanner';
import { useCatalog } from './lib/catalog';

// Dynamic lazy imports for on-demand views, modals, and administrative workflows
const CollectionsCatalogView = React.lazy(() => import('./components/CollectionsCatalogView'));
const SearchModal = React.lazy(() => import('./components/SearchModal'));
const ProductQuickViewModal = React.lazy(() => import('./components/ProductQuickViewModal'));
const ProductDetailsModal = React.lazy(() => import('./components/ProductDetailsModal'));
import CareGuideModal from './components/CareGuideModal';
const WishlistDrawer = React.lazy(() => import('./components/WishlistDrawer'));
const AddedToBagModal = React.lazy(() => import('./components/AddedToBagModal'));
const LookReviewsModal = React.lazy(() => import('./components/LookReviewsModal'));
const LegalModal = React.lazy(() => import('./components/LegalModal'));
const TrackOrderModal = React.lazy(() => import('./components/TrackOrderModal'));
const FaqModal = React.lazy(() => import('./components/FaqModal'));
const CheckoutModal = React.lazy(() => import('./components/CheckoutModal'));
const OrderSuccessReceipt = React.lazy(() => import('./components/OrderSuccessReceipt'));
const AdminDashboard = React.lazy(() => import('./components/AdminDashboard'));

const CART_STORAGE_KEY = 'house_of_nina_cart_v1';
const WISHLIST_STORAGE_KEY = 'house_of_nina_wishlist_v1';
const SEEN_HERO_STORAGE_KEY = 'house_of_nina_seen_welcome_v1';
const NAV_STATE_STORAGE_KEY = 'house_of_nina_nav_state_v1';
const SCROLL_STATE_STORAGE_KEY = 'house_of_nina_scroll_y_v1';


function usePullToRefresh(enabled = true) {
  const [pullState, setPullState] = useState({ distance: 0, ready: false, refreshing: false });

  useEffect(() => {
    if (!enabled) return;
    let startY = 0;
    let lastDy = 0;
    let pulling = false;
    const threshold = 72;
    const getScrollTop = () => {
      const adminScroll = document.querySelector('.adminMainContent')?.scrollTop || 0;
      return Math.max(window.scrollY || 0, document.documentElement?.scrollTop || 0, document.body?.scrollTop || 0, adminScroll);
    };
    const hasOpenOverlay = () => Boolean(
      document.body.style.overflow === 'hidden' ||
      document.querySelector('.checkout-modal-backdrop.open, .modal-backdrop.open, .modalOverlay, .cart-drawer-overlay.open, .mobile-drawer.open')
    );
    const onStart = (e) => {
      if (getScrollTop() > 2 || hasOpenOverlay()) { pulling = false; return; }
      const t = e.touches && e.touches[0];
      if (!t) { pulling = false; return; }
      startY = t.clientY;
      lastDy = 0;
      pulling = true;
    };
    const onMove = (e) => {
      if (!pulling) return;
      if (hasOpenOverlay() || getScrollTop() > 2) {
        pulling = false;
        setPullState({ distance: 0, ready: false, refreshing: false });
        return;
      }
      const t = e.touches && e.touches[0];
      if (!t) return;
      lastDy = Math.max(0, t.clientY - startY);
      if (lastDy > 8) {
        setPullState({
          distance: Math.min(110, lastDy * 0.5),
          ready: lastDy >= threshold,
          refreshing: false
        });
      }
    };
    const onEnd = () => {
      if (pulling && lastDy >= threshold && getScrollTop() <= 2 && !hasOpenOverlay()) {
        pulling = false;
        setPullState({ distance: 56, ready: true, refreshing: true });
        setTimeout(() => window.location.reload(), 240);
        return;
      }
      pulling = false;
      lastDy = 0;
      setPullState({ distance: 0, ready: false, refreshing: false });
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [enabled]);

  return pullState;
}

function PullToRefreshPill({ state }) {
  if (!state || (!state.refreshing && state.distance <= 8)) return null;
  const progress = Math.min(1, state.distance / 45);
  return (
    <div
      aria-live="polite"
      style={{
        position: 'fixed',
        top: '14px',
        left: '50%',
        transform: `translate(-50%, ${Math.round(Math.min(44, state.distance * 0.55) - 6)}px)`,
        zIndex: 99999,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '9px',
        padding: '8px 16px',
        borderRadius: '999px',
        background: 'rgba(28, 22, 20, 0.94)',
        color: '#F8F5F0',
        border: state.ready || state.refreshing ? '1px solid #C5A059' : '1px solid rgba(197, 160, 89, 0.35)',
        boxShadow: '0 10px 30px rgba(28, 22, 20, 0.28)',
        fontSize: '11.5px',
        fontWeight: 600,
        letterSpacing: '0.04em',
        pointerEvents: 'none',
        opacity: Math.max(0.4, progress),
        transition: state.refreshing ? 'all 0.2s ease' : 'border-color 0.15s ease'
      }}
    >
      <span
        style={{
          width: '14px',
          height: '14px',
          borderRadius: '50%',
          border: '2px solid rgba(197, 160, 89, 0.28)',
          borderTopColor: '#C5A059',
          display: 'inline-block',
          transform: state.refreshing ? undefined : `rotate(${Math.round(state.distance * 5)}deg)`,
          animation: state.refreshing ? 'spin 0.7s linear infinite' : undefined
        }}
      />
      <span>
        {state.refreshing
          ? 'Refreshing House of Nina...'
          : state.ready
            ? 'Release to refresh'
            : 'Pull to refresh'}
      </span>
    </div>
  );
}

export default function App() {
  const pullState = usePullToRefresh(true);
  const publicProducts = useCatalog();

  // Mobile drawer state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Restore previous session view state on refresh (same tab)
  const savedNavRef = useRef(null);
  if (savedNavRef.current === null) {
    try {
      const raw = sessionStorage.getItem(NAV_STATE_STORAGE_KEY);
      savedNavRef.current = raw ? JSON.parse(raw) : {};
    } catch {
      savedNavRef.current = {};
    }
  }
  const savedNav = savedNavRef.current;

  // Dedicated Collection Page State (#collections or ?page=collections or restored session)
  const checkIsCollectionsPath = () => {
    try {
      const hash = window.location.hash.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      return hash === '#collections' || hash === '#all-collections' || params.get('page') === 'collections';
    } catch {
      return false;
    }
  };

  const [isCollectionsPageOpen, setIsCollectionsPageOpen] = useState(
    () => checkIsCollectionsPath() || Boolean(savedNav.isCollectionsPageOpen)
  );
  const [collectionsActiveCategory, setCollectionsActiveCategory] = useState(
    () => savedNav.collectionsActiveCategory || 'All'
  );

  // Cart & Wishlist states - loaded from localStorage per browser
  const [isCartOpen, setIsCartOpen] = useState(() => Boolean(savedNav.isCartOpen));
  const [isWishlistOpen, setIsWishlistOpen] = useState(() => Boolean(savedNav.isWishlistOpen));
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return Boolean(params.get('payment_intent_client_secret') || ['stripe_return', 'klarna_return'].includes(params.get('payment')));
    } catch {
      return false;
    }
  });
  const [checkoutData, setCheckoutData] = useState({});

  // Direct Order Success modal support (via ?preview=success, Track Order -> Receipt, or window.openOrderSuccessModal())
  const [isPreviewSuccessOpen, setIsPreviewSuccessOpen] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('preview') === 'success' || params.get('preview') === 'order-success';
    } catch {
      return false;
    }
  });
  const [receiptOrderToView, setReceiptOrderToView] = useState(null);

  // Dedicated Admin Route (/admin, #admin, #/admin, or ?admin=true)
  const checkIsAdminPath = () => {
    try {
      const path = window.location.pathname.toLowerCase().replace(/\/$/, '');
      const hash = window.location.hash.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      return path === '/admin' || hash === '#admin' || hash === '#/admin' || params.get('admin') === 'true';
    } catch {
      return false;
    }
  };

  const [isAdminOpen, setIsAdminOpen] = useState(checkIsAdminPath);

  // Visitor location: detected on first visit, then kept in sync with header selector
  const [visitorLocation, setVisitorLocation] = useState(() => getStoredLocation() || SUPPORTED_LOCATIONS[0]);

  useEffect(() => {
    const controller = new AbortController();
    detectVisitorLocation({ signal: controller.signal })
      .then(setVisitorLocation)
      .catch(() => { });
    const unsubscribe = subscribeToLocation(() => setVisitorLocation(getStoredLocation() || SUPPORTED_LOCATIONS[0]));
    return () => {
      controller.abort();
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    window.openOrderSuccessModal = () => setIsPreviewSuccessOpen(true);
    window.closeOrderSuccessModal = () => setIsPreviewSuccessOpen(false);

    window.openAdminPortal = () => {
      window.history.pushState(null, '', '/admin');
      setIsAdminOpen(true);
    };
    window.closeAdminPortal = () => {
      window.history.pushState(null, '', '/');
      setIsAdminOpen(false);
    };

    const checkProductParam = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const prodId = params.get('product');
        if (prodId) {
          const match = publicProducts.find(p => p.id === prodId || (p.slug && p.slug === prodId));
          if (match) {
            setDetailsProduct(match);
          }
        }
      } catch (e) { }
    };

    const handleUrlChange = () => {
      setIsAdminOpen(checkIsAdminPath());
      setIsCollectionsPageOpen(checkIsCollectionsPath());
      checkProductParam();
    };
    checkProductParam();
    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);

    const handleKeyDown = (e) => {
      // Alt + A to toggle Admin
      if (e.altKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        setIsAdminOpen(prev => {
          const next = !prev;
          if (next) window.history.pushState(null, '', '/admin');
          else window.history.pushState(null, '', '/');
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [publicProducts]);

  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((item, idx) => ({
            ...item,
            cartId: item.cartId || (item.id ? `${item.id}-${idx}` : `cart-item-${idx}-${Date.now()}`)
          }));
        }
      }
    } catch (e) {
      console.warn('Failed to load cart from localStorage', e);
    }
    return [];
  });

  // Added To Bag Upsell Modal State
  const [isAddedModalOpen, setIsAddedModalOpen] = useState(false);
  const [addedProductForModal, setAddedProductForModal] = useState(null);

  // Look Reviews / Comments Modal State
  const [isReviewsModalOpen, setIsReviewsModalOpen] = useState(false);
  const [activeReviewPost, setActiveReviewPost] = useState(null);

  // Quick View (Pure Video) Modal state
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Product Details (Options & Specs) Modal state
  const [detailsProduct, setDetailsProduct] = useState(null);

  // Care Guide Modal state
  const [isCareGuideOpen, setIsCareGuideOpen] = useState(() => Boolean(savedNav.isCareGuideOpen));

  // Search Modal state
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Legal Modal state ('terms' | 'privacy' | 'shipping' | null)
  const [legalModalTab, setLegalModalTab] = useState(() => savedNav.legalModalTab || null);

  // Track Order & FAQs Modal states (also supports ?track=HN-... deep link from confirmation emails)
  const [initialTrackOrderRef, setInitialTrackOrderRef] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('track') || '').trim();
    } catch {
      return '';
    }
  });
  const [isTrackOrderOpen, setIsTrackOrderOpen] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if ((params.get('track') || '').trim()) return true;
    } catch { }
    return Boolean(savedNav.isTrackOrderOpen);
  });
  const [trackOrderMode, setTrackOrderMode] = useState('track'); // 'track' | 'orders'
  const [isFaqOpen, setIsFaqOpen] = useState(() => Boolean(savedNav.isFaqOpen));

  // Restore open product details drawer once catalog is ready (one-time per page load)
  const hasRestoredProductRef = useRef(false);
  useEffect(() => {
    if (hasRestoredProductRef.current) return;
    const savedProductId = savedNav.detailsProductId;
    if (!savedProductId) {
      hasRestoredProductRef.current = true;
      return;
    }
    if (!publicProducts.length) return;
    hasRestoredProductRef.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('product')) return;
    const match = publicProducts.find((p) => p.id === savedProductId);
    if (match) setDetailsProduct(match);
  }, [publicProducts]);

  // Persist current view & modal state so browser refresh returns to the exact same place
  useEffect(() => {
    try {
      sessionStorage.setItem(NAV_STATE_STORAGE_KEY, JSON.stringify({
        isCollectionsPageOpen,
        collectionsActiveCategory,
        detailsProductId: detailsProduct?.id || null,
        isCartOpen,
        isWishlistOpen,
        isCareGuideOpen,
        legalModalTab,
        isTrackOrderOpen,
        isFaqOpen
      }));
    } catch { }
  }, [
    isCollectionsPageOpen,
    collectionsActiveCategory,
    detailsProduct,
    isCartOpen,
    isWishlistOpen,
    isCareGuideOpen,
    legalModalTab,
    isTrackOrderOpen,
    isFaqOpen
  ]);

  // Wishlist state (saved looks) - loaded from localStorage per browser
  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load wishlist from localStorage', e);
    }
    return [];
  });

  // Sync cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch (e) {
      console.warn('Failed to save cart to localStorage', e);
    }
  }, [cartItems]);

  // Sync wishlist to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch (e) {
      console.warn('Failed to save wishlist to localStorage', e);
    }
  }, [wishlist]);

  // Toggle product in wishlist
  useEffect(() => {
    initFlyToNavTracker();
  }, []);

  const handleToggleSave = (post) => {
    const alreadySaved = wishlist.some(item => item.id === post.id);
    if (!alreadySaved) {
      launchFlyToNav('wishlist');
    }
    setWishlist(prev => {
      const exists = prev.find(item => item.id === post.id);
      if (exists) {
        return prev.filter(item => item.id !== post.id);
      }
      const priceNum = typeof post.price === 'number'
        ? post.price
        : parseInt(String(post.price).replace(/[^\d]/g, ''), 10) || 10;

      const normalizedItem = {
        ...post,
        name: post.productName || post.name || 'House of Nina Unit',
        price: priceNum,
        category: post.category || 'Wigs'
      };
      return [...prev, normalizedItem];
    });
  };

  // Active Category Filter for Featured Products
  const [activeFilter, setActiveFilter] = useState('All');

  // Hero display and transition states (shows once per browser, then loads landing page directly)
  const [showHero, setShowHero] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if ((params.get('track') || '').trim()) return false;
      const hasSeen = localStorage.getItem(SEEN_HERO_STORAGE_KEY);
      return hasSeen !== 'true';
    } catch (e) {
      return true;
    }
  });
  const [isHeroFadingOut, setIsHeroFadingOut] = useState(false);

  // Save and restore storefront scroll position across page refreshes
  const hasRestoredScrollRef = useRef(false);
  useEffect(() => {
    if (isAdminOpen) return;
    if (!hasRestoredScrollRef.current && !showHero) {
      hasRestoredScrollRef.current = true;
      try {
        const savedY = Number(sessionStorage.getItem(SCROLL_STATE_STORAGE_KEY) || 0);
        if (savedY > 0) {
          requestAnimationFrame(() => {
            setTimeout(() => window.scrollTo({ top: savedY, behavior: 'instant' }), 80);
          });
        }
      } catch { }
    }

    const saveScroll = () => {
      try {
        sessionStorage.setItem(SCROLL_STATE_STORAGE_KEY, String(window.scrollY || 0));
      } catch { }
    };
    window.addEventListener('scroll', saveScroll, { passive: true });
    window.addEventListener('beforeunload', saveScroll);
    window.addEventListener('pagehide', saveScroll);
    return () => {
      window.removeEventListener('scroll', saveScroll);
      window.removeEventListener('beforeunload', saveScroll);
      window.removeEventListener('pagehide', saveScroll);
    };
  }, [isAdminOpen, showHero]);

  // Progressive luxury scroll-reveal for below-the-fold sections & cards (respects reduced motion)
  useEffect(() => {
    if (isAdminOpen || showHero || typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const selector = [
      '.section-header',
      '.pairing-stage-card',
      '.pairing-checkout-bar',
      '.insta-post-card',
      '.review-card',
      '.collection-reel-card',
      '.story-grid',
      '.care-feature-grid'
    ].join(', ');

    const nodes = Array.from(document.querySelectorAll(selector));
    const belowFold = nodes.filter((el) => {
      if (el.classList.contains('hn-reveal-visible')) return false;
      const rect = el.getBoundingClientRect();
      return rect.top > window.innerHeight * 0.92;
    });

    if (belowFold.length === 0) return;

    belowFold.forEach((el, idx) => {
      el.classList.add('hn-scroll-reveal');
      el.style.setProperty('--hn-reveal-delay', `${Math.min((idx % 3) * 65, 130)}ms`);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('hn-reveal-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -48px 0px', threshold: 0.08 }
    );

    belowFold.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isAdminOpen, showHero, isCollectionsPageOpen]);

  // Deep-linked product URL handling (e.g. from shared Instagram cards)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const prodQuery = params.get('product');
      if (prodQuery) {
        setShowHero(false);
        const match = publicProducts.find(p =>
          p.id.toLowerCase() === prodQuery.toLowerCase() ||
          p.name.toLowerCase().includes(prodQuery.toLowerCase())
        );
        if (match) {
          setTimeout(() => {
            setDetailsProduct(match);
            const el = document.getElementById('featured-products');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }, 350);
        }
      }
    } catch (e) {
      console.warn('URL product param handling error', e);
    }
  }, [publicProducts]);

  const handleEnterStore = () => {
    if (!showHero || isHeroFadingOut) return;
    setIsHeroFadingOut(true);
    try {
      localStorage.setItem(SEEN_HERO_STORAGE_KEY, 'true');
    } catch (e) {
      console.warn('Failed to save seen welcome state to localStorage', e);
    }
    // Cinematic portal dive into image before revealing store (680ms)
    setTimeout(() => {
      setShowHero(false);
      setIsHeroFadingOut(false);
    }, 680);
  };

  const handleReturnToHero = () => {
    // When the brand name in topnav is clicked, navigate smoothly to the site landing page (never the door screen)
    setShowHero(false);
    if (isCollectionsPageOpen) {
      setIsCollectionsPageOpen(false);
      try {
        window.history.pushState(null, '', window.location.pathname);
      } catch (e) { }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (product, { isSilent = false } = {}) => {
    launchFlyToNav('cart');
    const safeCartId = product.cartId || (product.id ? `${product.id}-${Date.now()}` : `cart-item-${Date.now()}`);
    const productWithCartId = { ...product, cartId: safeCartId };
    setCartItems(prev => {
      const existing = prev.find(item => item.cartId === safeCartId);
      if (existing) {
        return prev.map(item =>
          item.cartId === safeCartId
            ? { ...item, quantity: (item.quantity || 1) + 1 }
            : item
        );
      }
      return [...prev, { ...productWithCartId, quantity: 1 }];
    });

    if (!isSilent) {
      setQuickViewProduct(null);
      setAddedProductForModal(productWithCartId);
      setIsAddedModalOpen(true);
    }
  };

  const handleRemoveCartItem = (identifier, itemIndex) => {
    setCartItems(prev => prev.filter((item, idx) => {
      if (typeof itemIndex === 'number' && idx === itemIndex) return false;
      if (typeof identifier === 'number' && idx === identifier) return false;
      if (identifier && item.cartId === identifier) return false;
      if (identifier && item.id === identifier) return false;
      if (identifier && `${item.id}-${idx}` === identifier) return false;
      return true;
    }));
  };

  const handleUpdateQuantity = (identifier, newQuantity, itemIndex) => {
    if (newQuantity <= 0) {
      handleRemoveCartItem(identifier, itemIndex);
      return;
    }
    setCartItems(prev => prev.map((item, idx) => {
      const isTarget = (typeof itemIndex === 'number' && idx === itemIndex) ||
        (typeof identifier === 'number' && idx === identifier) ||
        (identifier && item.cartId === identifier) ||
        (identifier && item.id === identifier);
      return isTarget ? { ...item, quantity: newQuantity } : item;
    }));
  };

  const handleMoveToWishlist = (item, removeFromBag = false) => {
    // Ensure item is saved to lookbook/wishlist
    const targetId = item.productId || item.id;
    setWishlist(prev => {
      const exists = prev.some(saved => (saved.id === targetId || saved.id === item.id || saved.id === item.cartId));
      if (exists) return prev;
      const priceNum = typeof item.price === 'number'
        ? item.price
        : parseInt(String(item.price).replace(/[^\d]/g, ''), 10) || 10;
      return [...prev, {
        ...item,
        id: targetId,
        name: item.name || item.productName || 'House of Nina Unit',
        price: priceNum,
        category: item.category || 'Wigs'
      }];
    });

    if (removeFromBag) {
      handleRemoveCartItem(item.cartId || item.id);
    }
  };

  const handleProceedToCheckout = (data = {}) => {
    setCheckoutData(data);
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  const handleMoveAllToBag = () => {
    setWishlist([]);
    setIsWishlistOpen(false);
    setIsCartOpen(true);
  };

  const handleSelectCategory = (catName) => {
    setActiveFilter(catName);
    const elem = document.getElementById('featured-products');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleInstagramQuickView = (instaPost) => {
    const matchedProduct =
      (instaPost?.productId && publicProducts.find(p => p.id === instaPost.productId)) ||
      (instaPost?.productName &&
        publicProducts.find(
          p => p.name?.toLowerCase() === String(instaPost.productName).toLowerCase()
        )) ||
      publicProducts.find(p => p.category === instaPost?.category) ||
      publicProducts[0];
    if (!matchedProduct) return;
    setIsReviewsModalOpen(false);
    setQuickViewProduct(null);
    setDetailsProduct(matchedProduct);
  };

  const handleOpenCollectionsPage = (category = 'All') => {
    setCollectionsActiveCategory(category);
    setIsCollectionsPageOpen(true);
    try {
      window.history.pushState({ page: 'collections' }, '', '#collections');
    } catch (e) { }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleBackFromCollectionsPage = () => {
    setIsCollectionsPageOpen(false);
    try {
      window.history.pushState(null, '', window.location.pathname);
    } catch (e) { }
    const elem = document.getElementById('featured-products');
    if (elem) {
      setTimeout(() => elem.scrollIntoView({ behavior: 'smooth' }), 50);
    }
  };

  const handleSelectNavLink = (hash) => {
    setIsMobileMenuOpen(false);
    let targetId = (hash || '').replace('#', '');
    if (targetId === 'my-orders') {
      setTrackOrderMode('orders');
      setIsTrackOrderOpen(true);
      return;
    }
    if (targetId === 'track-order') {
      setTrackOrderMode('track');
      setIsTrackOrderOpen(true);
      return;
    }
    if (targetId === 'contact' && window.innerWidth <= 768) {
      targetId = 'contact-mobile';
    }

    // If user clicks Collections link from top nav or mobile menu, navigate to full collections catalog page
    if (targetId === 'featured-products' || targetId === 'collections' || targetId === 'wigs-scarves') {
      handleOpenCollectionsPage('All');
      return;
    }

    const scrollToTarget = (attempt = 0) => {
      const elem = document.getElementById(targetId) || (targetId === 'contact-mobile' ? document.getElementById('contact') : null);
      if (elem) {
        elem.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (attempt < 15) {
        setTimeout(() => scrollToTarget(attempt + 1), 60);
      }
    };

    if (isCollectionsPageOpen) {
      setIsCollectionsPageOpen(false);
      try {
        window.history.pushState(null, '', window.location.pathname);
      } catch (e) { }
      requestAnimationFrame(() => setTimeout(() => scrollToTarget(0), 120));
      return;
    }

    if (showHero) {
      setShowHero(false);
      requestAnimationFrame(() => setTimeout(() => scrollToTarget(0), 180));
    } else {
      requestAnimationFrame(() => scrollToTarget(0));
    }
  };

  const leaveAdmin = () => {
    setIsAdminOpen(false);
    try { window.history.pushState(null, '', '/'); } catch (e) { }
  };

  // Standalone Admin Workspace: Never render or flash the live storefront when Admin is open or loading!
  if (isAdminOpen) {
    return (
      <div className="adminStandaloneRoot" style={{ minHeight: '100vh', background: '#FAF7F2' }}>
        <PullToRefreshPill state={pullState} />
        <React.Suspense
          fallback={
            <div className="admin-loading-root">
              <style>{`
                .admin-loading-root {
                  min-height: 100vh;
                  background: radial-gradient(circle at 50% 40%, #FFFDF9 0%, #F8F3ED 60%, #EFE8DF 100%);
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  position: relative;
                  overflow: hidden;
                  padding: 24px;
                  font-family: 'Manrope', -apple-system, sans-serif;
                }
                .admin-loading-aura {
                  position: absolute;
                  width: 440px;
                  height: 440px;
                  background: radial-gradient(circle, rgba(212, 175, 122, 0.22) 0%, transparent 70%);
                  filter: blur(60px);
                  pointer-events: none;
                  animation: adminGlowPulse 4s ease-in-out infinite;
                }
                .admin-loading-card {
                  background: rgba(255, 255, 255, 0.94);
                  backdrop-filter: blur(28px);
                  -webkit-backdrop-filter: blur(28px);
                  border: 1px solid rgba(212, 175, 122, 0.35);
                  border-radius: 28px;
                  padding: 44px 34px 40px 34px;
                  text-align: center;
                  max-width: 420px;
                  width: 92%;
                  box-shadow: 0 25px 60px rgba(26, 20, 18, 0.08), 0 6px 20px rgba(212, 175, 122, 0.12);
                  position: relative;
                  z-index: 1;
                  animation: adminFadeIn 0.4s ease-out;
                }
                .admin-loading-logo {
                  max-height: 86px;
                  width: auto;
                  max-width: 210px;
                  object-fit: contain;
                  display: block;
                  margin: 0 auto 24px auto;
                  animation: adminLogoFloat 3.2s ease-in-out infinite;
                }
                .admin-loading-track {
                  width: 130px;
                  height: 3px;
                  background: rgba(212, 175, 122, 0.24);
                  border-radius: 99px;
                  margin: 0 auto 16px auto;
                  overflow: hidden;
                  position: relative;
                }
                .admin-loading-bar {
                  position: absolute;
                  top: 0;
                  bottom: 0;
                  width: 45%;
                  background: linear-gradient(90deg, #D4AF7A, #C5A059, #1A1412, #C5A059, #D4AF7A);
                  border-radius: 99px;
                  animation: adminProgressBar 1.6s cubic-bezier(0.4, 0, 0.2, 1) infinite;
                }
                .admin-loading-status {
                  font-size: 0.7rem;
                  color: #8C7D70;
                  letter-spacing: 0.16em;
                  font-weight: 600;
                  text-transform: uppercase;
                  display: block;
                }
                @keyframes adminLogoFloat {
                  0%, 100% { transform: translateY(0); filter: drop-shadow(0 8px 18px rgba(197, 160, 89, 0.2)); }
                  50% { transform: translateY(-4px); filter: drop-shadow(0 14px 26px rgba(197, 160, 89, 0.32)); }
                }
                @keyframes adminGlowPulse {
                  0%, 100% { transform: scale(1); opacity: 0.28; }
                  50% { transform: scale(1.1); opacity: 0.45; }
                }
                @keyframes adminProgressBar {
                  0% { transform: translateX(-100%); }
                  50% { transform: translateX(25%); }
                  100% { transform: translateX(200%); }
                }
                @keyframes adminFadeIn {
                  from { opacity: 0; transform: translateY(12px) scale(0.98); }
                  to { opacity: 1; transform: translateY(0) scale(1); }
                }

                /* EXPANSIVE LUXURY PRESENTATION ON DESKTOP (WEB) */
                @media (min-width: 769px) {
                  .admin-loading-card {
                    max-width: 620px;
                    width: 90%;
                    border-radius: 36px;
                    padding: 76px 68px 68px 68px;
                    box-shadow: 0 35px 80px rgba(26, 20, 18, 0.09), 0 10px 30px rgba(212, 175, 122, 0.16);
                  }
                  .admin-loading-logo {
                    max-height: 145px;
                    max-width: 350px;
                    margin-bottom: 38px;
                  }
                  .admin-loading-track {
                    width: 210px;
                    height: 3.5px;
                    margin-bottom: 22px;
                  }
                  .admin-loading-status {
                    font-size: 0.82rem;
                    letter-spacing: 0.22em;
                  }
                  .admin-loading-aura {
                    width: 720px;
                    height: 720px;
                    filter: blur(90px);
                  }
                }
              `}</style>

              {/* Ambient Warm Golden Aura */}
              <div className="admin-loading-aura" />

              {/* Frosted Executive Portal Card */}
              <div className="admin-loading-card">
                {/* Actual House of Nina Crest Logo (Transparent Background Format) */}
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                  <img
                    src="/images/logo.png"
                    alt="House of Nina"
                    className="admin-loading-logo"
                  />
                </div>

                {/* Shimmering Gold Progress Track */}
                <div className="admin-loading-track">
                  <div className="admin-loading-bar" />
                </div>

                <span className="admin-loading-status">
                  Loading...
                </span>
              </div>
            </div>
          }
        >
          <AdminDashboard
            isOpen={true}
            onClose={leaveAdmin}
            onSwitchToStorefront={leaveAdmin}
          />
        </React.Suspense>
      </div>
    );
  }

  return (
    <div className={`wigverse-app ${showHero ? 'is-hero-active' : ''} ${isCollectionsPageOpen ? 'is-collections-active' : ''}`}>
      <PullToRefreshPill state={pullState} />
      {/* SECTION 1: NAVIGATION */}
      <Header
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        cartCount={cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0)}
        wishlistCount={wishlist.length}
        onOpenSearch={() => setIsSearchOpen(true)}
        onReturnToHero={handleReturnToHero}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onSelectNavLink={handleSelectNavLink}
        navLinks={NAV_LINKS}
        isCollectionsActive={isCollectionsPageOpen}
      />

      <main id="main-content">
        {isCollectionsPageOpen ? (
          <React.Suspense fallback={
            <div style={{ minHeight: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#F8F5F0', color: '#1C1614', gap: '16px' }}>
              <div style={{ width: '38px', height: '38px', border: '2px solid rgba(197,160,89,0.2)', borderTopColor: '#C5A059', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <span style={{ fontSize: '0.75rem', letterSpacing: '0.22em', textTransform: 'uppercase', color: '#8A827A' }}>Loading collections...</span>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          }>
            <CollectionsCatalogView
              products={publicProducts}
              initialCategory={collectionsActiveCategory}
              onCategoryChange={setCollectionsActiveCategory}
              onBackToHome={handleBackFromCollectionsPage}
              onOpenDetails={(prod) => setDetailsProduct(prod)}
              onQuickView={(prod) => setQuickViewProduct(prod)}
              onAddToCart={handleAddToCart}
              onToggleWishlist={handleToggleSave}
              wishlist={wishlist}
              onOpenReviews={(prod) => {
                setActiveReviewPost(prod);
                setIsReviewsModalOpen(true);
              }}
              onOpenCart={() => setIsCartOpen(true)}
              cartCount={cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0)}
              onOpenSearch={() => setIsSearchOpen(true)}
            />
          </React.Suspense>
        ) : showHero ? (
          <div className={`hero-transition-wrap ${isHeroFadingOut ? 'fade-out' : ''}`}>
            <WigverseHero onEnterStore={handleEnterStore} />
          </div>
        ) : (
          <div className="store-content-wrap fade-in-from-top">
            {/* SECTION 4: FIND YOUR NEXT LOOK (INSTAGRAM-STYLE EDITORIAL FEED) */}
            <StyleCategories
              onSelectCategory={handleSelectCategory}
              onQuickView={handleInstagramQuickView}
              onToggleWishlist={handleToggleSave}
              wishlist={wishlist}
              onOpenReviews={(post) => {
                setActiveReviewPost(post);
                setIsReviewsModalOpen(true);
              }}
            />

            {/* CINEMATIC AUTOPLAY VIDEO BANNER (Movement Without Weight) */}
            <CinematicVideoBanner />

            {/* SECTION 5: THE HOUSE COLLECTIONS SLIDESHOW SHOWCASE */}
            <FeaturedProducts
              onOpenCollection={handleOpenCollectionsPage}
            />

            {/* SECTION 6: THE SILK & LACE PAIRING STUDIO */}
            <SilkPairingAtelier
              onQuickView={(prod) => setQuickViewProduct(prod)}
              onAddToCart={handleAddToCart}
              onToggleWishlist={handleToggleSave}
              wishlist={wishlist}
            />

            {/* SECTION 7: OUR STORY — SCROLL-STACKING SPECIMEN CARDS */}
            <StoryFeature onOpenCollections={handleOpenCollectionsPage} />

            {/* SECTION 8: THE WIG CARE GUIDE */}
            <CareFeature onOpenCareGuide={() => setIsCareGuideOpen(true)} />

            {/* EDITORIAL OVERSIZED WORDMARK FOOTER (LAYER A, B, C) */}
            <Footer
              onOpenCareGuide={() => setIsCareGuideOpen(true)}
              onOpenLegal={(tab) => setLegalModalTab(tab)}
              onOpenTrackOrder={() => setIsTrackOrderOpen(true)}
              onOpenFaq={() => setIsFaqOpen(true)}
              onOpenSearch={() => setIsSearchOpen(true)}
              onOpenCart={() => setIsCartOpen(true)}
              onOpenWishlist={() => setIsWishlistOpen(true)}
              onFilterCategory={(cat) => {
                handleOpenCollectionsPage(cat);
              }}
              onOpenCookieSettings={() => window.dispatchEvent(new CustomEvent('house_of_nina_open_cookie_settings'))}
            />
          </div>
        )}
      </main>

      {/* OVERLAY COMPONENTS */}
      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        onOpenCart={() => { setIsMobileMenuOpen(false); setIsCartOpen(true); }}
        cartCount={cartItems.length}
        onOpenSearch={() => { setIsMobileMenuOpen(false); setIsSearchOpen(true); }}
        onOpenTrackOrder={() => { setIsMobileMenuOpen(false); setIsTrackOrderOpen(true); }}
        onSelectNavLink={handleSelectNavLink}
        onOpenLegal={(tab) => setLegalModalTab(tab)}
        navLinks={NAV_LINKS}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onRemoveItem={handleRemoveCartItem}
        onUpdateQuantity={handleUpdateQuantity}
        onMoveToWishlist={handleMoveToWishlist}
        onClearCart={() => setCartItems([])}
        onProceedToCheckout={handleProceedToCheckout}
        onOpenLegal={(tab) => setLegalModalTab(tab)}
      />

      {/* ON-DEMAND MODALS & DRAWERS (LAZY LOADED & CODE-SPLIT) */}
      <React.Suspense fallback={null}>
        {isWishlistOpen && (
          <WishlistDrawer
            isOpen={isWishlistOpen}
            onClose={() => setIsWishlistOpen(false)}
            wishlist={wishlist}
            onRemoveItem={(id) => setWishlist(prev => prev.filter(item => item.id !== id))}
            onAddToCart={handleAddToCart}
            onMoveAllToBag={handleMoveAllToBag}
          />
        )}

        {isCheckoutOpen && (
          <CheckoutModal
            isOpen={isCheckoutOpen}
            onClose={() => setIsCheckoutOpen(false)}
            cartItems={cartItems}
            checkoutData={checkoutData}
            onClearCart={() => setCartItems([])}
            onOpenCart={() => {
              setIsCheckoutOpen(false);
              setIsCartOpen(true);
            }}
            onOpenTrackOrder={() => {
              setIsCheckoutOpen(false);
              setIsTrackOrderOpen(true);
            }}
            onOpenLegal={(tab) => setLegalModalTab(tab)}
            initialCountryCode={visitorLocation.code}
          />
        )}

        {/* LUXURY BESPOKE RIBBON ORDER SUCCESS / RECEIPT MODAL */}
        {(isPreviewSuccessOpen || Boolean(receiptOrderToView)) && (
          <OrderSuccessReceipt
            order={receiptOrderToView || undefined}
            isOpen={isPreviewSuccessOpen || Boolean(receiptOrderToView)}
            initialShowDetails={Boolean(receiptOrderToView)}
            onClose={() => {
              setIsPreviewSuccessOpen(false);
              setReceiptOrderToView(null);
            }}
            onContinueShopping={() => {
              setIsPreviewSuccessOpen(false);
              setReceiptOrderToView(null);
            }}
          />
        )}

        {/* PURE VIDEO QUICK VIEW MODAL (VIDEO ONLY) */}
        {Boolean(quickViewProduct) && (
          <ProductQuickViewModal
            product={quickViewProduct}
            isOpen={!!quickViewProduct}
            onClose={() => setQuickViewProduct(null)}
            onOpenDetails={(prod) => {
              setQuickViewProduct(null);
              setDetailsProduct(prod);
            }}
            onToggleWishlist={handleToggleSave}
            wishlist={wishlist}
            onAddToCart={handleAddToCart}
          />
        )}

        {/* FULL PRODUCT DETAILS & CUSTOMIZATION MODAL */}
        {Boolean(detailsProduct) && (
          <ProductDetailsModal
            product={detailsProduct}
            isOpen={!!detailsProduct}
            onClose={() => setDetailsProduct(null)}
            onAddToCart={handleAddToCart}
            onOpenVideo={(prod) => {
              setDetailsProduct(null);
              setQuickViewProduct(prod);
            }}
            onToggleWishlist={handleToggleSave}
            onOpenReviews={(prod) => {
              setActiveReviewPost(prod);
              setIsReviewsModalOpen(true);
            }}
            wishlist={wishlist}
          />
        )}

        {isCareGuideOpen && (
          <CareGuideModal
            isOpen={isCareGuideOpen}
            onClose={() => setIsCareGuideOpen(false)}
            onShopCollections={() => {
              setIsCareGuideOpen(false);
              handleOpenCollectionsPage('All');
            }}
          />
        )}

        {isSearchOpen && (
          <SearchModal
            isOpen={isSearchOpen}
            onClose={() => setIsSearchOpen(false)}
            onSelectProduct={(prod) => setDetailsProduct(prod)}
            onSelectCategory={handleSelectCategory}
            onToggleWishlist={handleToggleSave}
            wishlist={wishlist}
          />
        )}

        {/* ADDED TO BAG UPSELL & CROSS-SELL MODAL */}
        {isAddedModalOpen && (
          <AddedToBagModal
            isOpen={isAddedModalOpen}
            onClose={() => setIsAddedModalOpen(false)}
            addedProduct={addedProductForModal}
            cartItems={cartItems}
            onAddToCart={handleAddToCart}
            onOpenCart={() => {
              setIsAddedModalOpen(false);
              setIsCartOpen(true);
            }}
          />
        )}

        {/* INSTAGRAM-STYLE LOOK COMMENTS & REVIEWS MODAL */}
        {isReviewsModalOpen && (
          <LookReviewsModal
            isOpen={isReviewsModalOpen}
            onClose={() => setIsReviewsModalOpen(false)}
            post={activeReviewPost}
            onQuickView={handleInstagramQuickView}
            onAddToCart={handleAddToCart}
          />
        )}

        {/* COMPREHENSIVE LEGAL & POLICIES MODAL (TERMS, PRIVACY NOTICE, RETURNS) */}
        {Boolean(legalModalTab) && (
          <LegalModal
            isOpen={Boolean(legalModalTab)}
            initialTab={legalModalTab || 'terms'}
            onClose={() => setLegalModalTab(null)}
          />
        )}

        {/* TRACK ORDER / MY ORDERS REALTIME CONCIERGE MODAL */}
        {isTrackOrderOpen && (
          <TrackOrderModal
            isOpen={isTrackOrderOpen}
            initialMode={trackOrderMode}
            initialReference={initialTrackOrderRef}
            onViewReceipt={(ord) => {
              setIsTrackOrderOpen(false);
              setReceiptOrderToView(ord);
            }}
            onClose={() => {
              setIsTrackOrderOpen(false);
              setTrackOrderMode('track');
              if (initialTrackOrderRef) {
                setInitialTrackOrderRef('');
                try {
                  const url = new URL(window.location.href);
                  url.searchParams.delete('track');
                  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
                } catch { }
              }
            }}
          />
        )}

        {/* CLIENT FAQS ACCORDION MODAL */}
        {isFaqOpen && (
          <FaqModal
            isOpen={isFaqOpen}
            onClose={() => setIsFaqOpen(false)}
          />
        )}

      </React.Suspense>

      <CookieConsentBanner onOpenLegal={(tab) => setLegalModalTab(tab)} />
    </div>
  );
}
