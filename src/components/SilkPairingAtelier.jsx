import React, { useState, useEffect } from 'react';
import { Eye, Plus, Check, Heart } from 'lucide-react';
import { FEATURED_PRODUCTS } from '../data/wigData';
import { useCatalog, hasQuickViewVideo, getComboDeals, subscribeToComboDeals, refreshComboDealsFromDb } from '../lib/catalog';
import GoldStroke from './GoldStroke';

function classifyPairingProduct(product) {
  const combined = `${product?.category || ''} ${product?.categoryName || ''} ${product?.name || ''}`.toLowerCase();
  if (/\b(tote|bag|pouch)\b/.test(combined)) return 'bag';
  if (/\b(scarf|scarves|headscarf|silk)\b/.test(combined) && !/\b(bonnet|wig)\b/.test(combined)) return 'scarf';
  if (/\b(bonnet|band|brush|care|melt|wax|spray|serum|comb|accessor)\b/.test(combined)) return 'care';
  if (/\b(wig|bob|straight|wave|curl|frontal|closure|unit)\b/.test(combined)) return 'wig';
  return 'item';
}

function buildPairingHeaderCopy(primary, secondary, matchedCombo, discountPct) {
  const pType = classifyPairingProduct(primary);
  const sType = classifyPairingProduct(secondary);
  const customTagline = String(matchedCombo?.tagline || '').trim();

  if (pType === 'wig' && sType === 'scarf') {
    return {
      lead: 'Protect Your Crown in ',
      highlight: 'Pure Silk',
      tail: '',
      subheading:
        customTagline ||
        `Zero frizz, melted edges, and lasting softness from day to night. Enjoy ${discountPct}% off this pairing.`
    };
  }

  if (pType === 'wig' && sType === 'bag') {
    return {
      lead: 'Your Complete ',
      highlight: 'Go-To Set',
      tail: '',
      subheading:
        customTagline ||
        `Step out polished with a signature unit and matching carry essential. Enjoy ${discountPct}% off this pairing.`
    };
  }

  if (pType === 'wig' && sType === 'care') {
    return {
      lead: 'Made to Last ',
      highlight: 'Longer',
      tail: '',
      subheading:
        customTagline ||
        `Everything you need to keep your lace seamless and hair hydrated. Enjoy ${discountPct}% off this pairing.`
    };
  }

  if (pType === 'wig' && sType === 'wig') {
    return {
      lead: 'Twice the Style, ',
      highlight: 'Better Value',
      tail: '',
      subheading:
        customTagline ||
        `Build your rotation with two ready-to-wear units in one order. Enjoy ${discountPct}% off this pairing.`
    };
  }

  if (pType === 'bag' && (sType === 'scarf' || sType === 'care' || sType === 'item')) {
    return {
      lead: 'Elevate Your Everyday ',
      highlight: 'Carryall',
      tail: '',
      subheading:
        customTagline ||
        `Pair your signature tote with matching silk and hair essentials. Enjoy ${discountPct}% off this pairing.`
    };
  }

  return {
    lead: 'Complete Your ',
    highlight: 'Routine',
    tail: '',
    subheading:
      customTagline ||
      `Thoughtful finishing touches designed to work better together. Enjoy ${discountPct}% off this pairing.`
  };
}

function shuffleOnce(items, seed) {
  const arr = [...items];
  let s = seed;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = Math.floor((s / 4294967296) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function SilkPairingAtelier({ 
  onQuickView, 
  onAddToCart,
  onToggleWishlist,
  wishlist = []
}) {
  const [selectedWigIndex, setSelectedWigIndex] = useState(0);
  const [selectedScarfIndex, setSelectedScarfIndex] = useState(0);
  const [activeComboId, setActiveComboId] = useState(null);
  const [userInteracted, setUserInteracted] = useState(false);
  const [comboDeals, setComboDeals] = useState(() => getComboDeals().filter(c => c.isActive !== false));
  const [isAdded, setIsAdded] = useState(false);
  const [loadSeed] = useState(() => Math.floor(Math.random() * 1000000) + 1);
  const [preferTotePairing] = useState(() => Math.random() < 0.35);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(max-width: 900px)').matches
      : false
  );
  const catalogProducts = useCatalog();

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 900px)');
    const handleViewportChange = (e) => setIsMobileViewport(e.matches);
    setIsMobileViewport(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handleViewportChange);
      return () => mq.removeEventListener('change', handleViewportChange);
    }
    mq.addListener(handleViewportChange);
    return () => mq.removeListener(handleViewportChange);
  }, []);

  useEffect(() => {
    refreshComboDealsFromDb()
      .then(list => setComboDeals((Array.isArray(list) ? list : []).filter(c => c.isActive !== false)))
      .catch(() => {});
    const sync = () => setComboDeals(getComboDeals().filter(c => c.isActive !== false));
    return subscribeToComboDeals(sync);
  }, []);

  useEffect(() => {
    if (activeComboId === 'custom') return;
    if (comboDeals.length > 0 && (!activeComboId || !comboDeals.some(c => c.id === activeComboId))) {
      const randomIdx = Math.floor(Math.random() * comboDeals.length);
      setActiveComboId(comboDeals[randomIdx].id);
    } else if (comboDeals.length === 0 && activeComboId) {
      setActiveComboId(null);
    }
  }, [comboDeals, activeComboId]);

  // Auto-shuffle combo deals every 6s until the user picks one manually
  useEffect(() => {
    if (userInteracted || comboDeals.length <= 1 || activeComboId === 'custom') return;
    const timer = setInterval(() => {
      setActiveComboId(prev => {
        const idx = comboDeals.findIndex(c => c.id === prev);
        const nextIdx = (idx + 1) % comboDeals.length;
        return comboDeals[nextIdx]?.id || prev;
      });
    }, 6000);
    return () => clearInterval(timer);
  }, [comboDeals, userInteracted, activeComboId]);

  const resolveProduct = (id, name) =>
    catalogProducts.find(p => p.id === id || (name && p.name?.toLowerCase() === name.toLowerCase()));

  const wigs = shuffleOnce(
    catalogProducts.filter(p => classifyPairingProduct(p) === 'wig'),
    loadSeed
  );
  const totes = shuffleOnce(
    catalogProducts.filter(p => classifyPairingProduct(p) === 'bag'),
    loadSeed + 17
  );
  const accessoriesAndScarves = shuffleOnce(
    catalogProducts.filter(p => {
      const t = classifyPairingProduct(p);
      return t === 'scarf' || t === 'care' || t === 'item';
    }),
    loadSeed + 31
  );

  // Sometimes lead with Totes + Accessories when tote bags exist; otherwise Hair + Accessories/Scarves
  const thumbLimit = isMobileViewport ? 3 : 6;
  const shuffledCatalog = shuffleOnce(catalogProducts, loadSeed + 53);
  const useToteMode = preferTotePairing && totes.length > 0 && accessoriesAndScarves.length > 0;
  const leftPool = [...(useToteMode ? totes : wigs)];
  const rightPool = [...(accessoriesAndScarves.length > 0 ? accessoriesAndScarves : [...totes, ...wigs])];

  // Also include any Admin-curated combo products
  comboDeals.forEach(deal => {
    const p1 = resolveProduct(deal.primaryProductId, deal.primaryProductName);
    const p2 = resolveProduct(deal.secondaryProductId, deal.secondaryProductName);
    if (p1 && !leftPool.some(item => item.id === p1.id)) leftPool.push(p1);
    if (p2 && !rightPool.some(item => item.id === p2.id)) rightPool.push(p2);
  });

  // Top up each side to reach the target thumbnail count (6 on web, 3 on mobile)
  shuffledCatalog.forEach(item => {
    if (leftPool.length < thumbLimit && !leftPool.some(existing => existing.id === item.id)) {
      leftPool.push(item);
    }
  });
  const leftInitialIds = new Set(leftPool.slice(0, thumbLimit).map(item => item.id));
  shuffledCatalog.forEach(item => {
    if (
      rightPool.length < thumbLimit &&
      !rightPool.some(existing => existing.id === item.id) &&
      !leftInitialIds.has(item.id)
    ) {
      rightPool.push(item);
    }
  });
  shuffledCatalog.forEach(item => {
    if (rightPool.length < thumbLimit && !rightPool.some(existing => existing.id === item.id)) {
      rightPool.push(item);
    }
  });

  if (leftPool.length === 0) leftPool.push(...catalogProducts.slice(0, thumbLimit));
  if (rightPool.length === 0) rightPool.push(...catalogProducts.slice(0, thumbLimit));

  const activeCombo = activeComboId && activeComboId !== 'custom'
    ? (comboDeals.find(c => c.id === activeComboId) || null)
    : null;
  const comboPrimary = activeCombo
    ? resolveProduct(activeCombo.primaryProductId, activeCombo.primaryProductName)
    : null;
  const comboSecondary = activeCombo
    ? resolveProduct(activeCombo.secondaryProductId, activeCombo.secondaryProductName)
    : null;

  const pickVisibleOptions = (pool, priorityItem, limit) => {
    const sliced = pool.slice(0, limit);
    if (priorityItem && !sliced.some(item => item.id === priorityItem.id)) {
      return [priorityItem, ...sliced.slice(0, Math.max(0, limit - 1))];
    }
    return sliced;
  };

  const leftOptions = pickVisibleOptions(leftPool, comboPrimary, thumbLimit);
  const rightOptions = pickVisibleOptions(rightPool, comboSecondary, thumbLimit);

  const safeLeftIdx = selectedWigIndex < leftOptions.length ? selectedWigIndex : 0;
  const safeRightIdx = selectedScarfIndex < rightOptions.length ? selectedScarfIndex : 0;
  const activeWig = comboPrimary || leftOptions[safeLeftIdx] || leftOptions[0] || FEATURED_PRODUCTS[0];
  const activeScarf = comboSecondary || rightOptions[safeRightIdx] || rightOptions[0] || FEATURED_PRODUCTS.find(p => p.category === 'Scarves') || FEATURED_PRODUCTS[0];

  const isWigWishlisted = wishlist.some(item => item.id === activeWig.id);
  const isScarfWishlisted = wishlist.some(item => item.id === activeScarf.id);

  const matchedCombo = activeCombo || comboDeals.find(c => {
    const p1 = resolveProduct(c.primaryProductId, c.primaryProductName);
    const p2 = resolveProduct(c.secondaryProductId, c.secondaryProductName);
    return p1?.id === activeWig.id && p2?.id === activeScarf.id;
  }) || null;

  const discountPct = matchedCombo ? Math.max(0, Math.min(90, Number(matchedCombo.discountPercent) || 10)) : 10;
  const bundleTotal = activeWig.price + activeScarf.price;
  const bundleDiscounted = Math.round(bundleTotal * (1 - discountPct / 100));
  const pairingCopy = buildPairingHeaderCopy(activeWig, activeScarf, matchedCombo, discountPct);

  const handleBundleAdd = () => {
    if (onAddToCart) {
      onAddToCart({
        ...activeWig,
        id: `${activeWig.id}-${activeScarf.id}-paired`,
        name: matchedCombo?.title
          ? `${matchedCombo.title}: ${activeWig.name} + ${activeScarf.name}`
          : `${activeWig.name} + ${activeScarf.name} (Custom Set)`,
        price: bundleDiscounted
      });
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 2200);
    }
  };

  return (
    <section id="silk-pairing-studio" className="section-wrapper pairing-atelier-section" aria-label="Silk &amp; Lace Pairing Studio">
      <div className="container">
        
        {/* Header */}
        <header className="section-header text-center">
          <h2 className="section-heading">
            {pairingCopy.lead}
            <GoldStroke>{pairingCopy.highlight}</GoldStroke>
            {pairingCopy.tail}
          </h2>
          <p className="section-subheading" style={{ maxWidth: '580px', margin: '0 auto' }}>
            {pairingCopy.subheading}
          </p>
          {comboDeals.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px', marginTop: '14px' }}>
              {comboDeals.map(deal => (
                <button
                  key={deal.id}
                  type="button"
                  onClick={() => { setUserInteracted(true); setActiveComboId(deal.id); }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '999px',
                    border: activeComboId === deal.id ? '1.5px solid var(--color-deep-espresso)' : '1px solid var(--color-border-light)',
                    background: activeComboId === deal.id ? 'var(--color-deep-espresso)' : '#FFFFFF',
                    color: activeComboId === deal.id ? '#F8F5F0' : 'var(--color-deep-espresso)',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {deal.title} ({deal.discountPercent || 10}% Off)
                </button>
              ))}
            </div>
          )}
        </header>

        {/* Studio Interactive Stage */}
        <div className="pairing-stage-card">
          
          {/* Left: Selected Wig Preview & Switcher */}
          <div className="pairing-item-pane">
            <div className="pairing-image-box" style={{ position: 'relative' }}>
              <img 
                src={activeWig.image} 
                alt={activeWig.name} 
                className="pairing-hero-img" 
              />
              {/* House of Nina Luxury Wax Seal Stamp */}
              <div className="product-wax-seal-stamp" title="House of Nina Atelier Certified">
                <img 
                  src="/images/wax-seal-stamp.webp" 
                  alt="House of Nina Atelier Seal" 
                  className="wax-seal-stamp-img"
                  width="36"
                  height="36"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <button 
                type="button" 
                className={`product-wishlist-btn ${isWigWishlisted ? 'active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (onToggleWishlist) onToggleWishlist(activeWig);
                }}
                aria-label={isWigWishlisted ? "Remove wig from lookbook" : "Save wig to lookbook"}
                title={isWigWishlisted ? "Saved to lookbook" : "Save to lookbook"}
              >
                <Heart 
                  size={16} 
                  fill={isWigWishlisted ? "var(--color-gold)" : "none"} 
                  color={isWigWishlisted ? "var(--color-gold)" : "var(--color-deep-espresso)"} 
                  strokeWidth={isWigWishlisted ? 2.2 : 1.8}
                />
              </button>
              {hasQuickViewVideo(activeWig) && (
                <button 
                  type="button" 
                  className="pairing-quick-look-btn"
                  onClick={() => onQuickView && onQuickView(activeWig)}
                  aria-label="Quick view wig"
                >
                  <Eye size={14} /> Quick View
                </button>
              )}
            </div>

            <h3 className="pairing-title">{activeWig.name}</h3>
            <p className="pairing-desc">{activeWig.description}</p>

            {/* Wig / Primary Selector Thumbnails */}
            <div className="pairing-thumb-row">
              {leftOptions.map((wig, idx) => (
                <button
                  key={wig.id}
                  type="button"
                  className={`pairing-thumb-btn ${activeWig.id === wig.id ? 'active' : ''}`}
                  onClick={() => { setUserInteracted(true); setActiveComboId('custom'); setSelectedWigIndex(idx); }}
                  aria-label={`Select ${wig.name}`}
                >
                  <img src={wig.image} alt="" />
                  <span>{wig.name.split(' ')[1] || wig.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Center Plus Divider */}
          <div className="pairing-plus-divider" aria-hidden="true">
            <span className="pairing-plus-circle">+</span>
          </div>

          {/* Right: Selected Scarf Preview & Switcher */}
          <div className="pairing-item-pane">
            <div className="pairing-image-box" style={{ position: 'relative' }}>
              <img 
                src={activeScarf.image} 
                alt={activeScarf.name} 
                className="pairing-hero-img" 
              />
              {/* House of Nina Luxury Wax Seal Stamp */}
              <div className="product-wax-seal-stamp" title="House of Nina Atelier Certified">
                <img 
                  src="/images/wax-seal-stamp.webp" 
                  alt="House of Nina Atelier Seal" 
                  className="wax-seal-stamp-img"
                  width="36"
                  height="36"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <button 
                type="button" 
                className={`product-wishlist-btn ${isScarfWishlisted ? 'active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (onToggleWishlist) onToggleWishlist(activeScarf);
                }}
                aria-label={isScarfWishlisted ? "Remove scarf from lookbook" : "Save scarf to lookbook"}
                title={isScarfWishlisted ? "Saved to lookbook" : "Save to lookbook"}
              >
                <Heart 
                  size={16} 
                  fill={isScarfWishlisted ? "var(--color-gold)" : "none"} 
                  color={isScarfWishlisted ? "var(--color-gold)" : "var(--color-deep-espresso)"} 
                  strokeWidth={isScarfWishlisted ? 2.2 : 1.8}
                />
              </button>
              {hasQuickViewVideo(activeScarf) && (
                <button 
                  type="button" 
                  className="pairing-quick-look-btn"
                  onClick={() => onQuickView && onQuickView(activeScarf)}
                  aria-label="Quick view scarf"
                >
                  <Eye size={14} /> Quick View
                </button>
              )}
            </div>

            <h3 className="pairing-title">{activeScarf.name}</h3>
            <p className="pairing-desc">{activeScarf.description}</p>

            {/* Scarf / Paired Selector Thumbnails */}
            <div className="pairing-thumb-row">
              {rightOptions.map((scarf, idx) => (
                <button
                  key={scarf.id}
                  type="button"
                  className={`pairing-thumb-btn ${activeScarf.id === scarf.id ? 'active' : ''}`}
                  onClick={() => { setUserInteracted(true); setActiveComboId('custom'); setSelectedScarfIndex(idx); }}
                  aria-label={`Select ${scarf.name}`}
                >
                  <img src={scarf.image} alt="" />
                  <span>{scarf.name.includes('Edge') ? 'Edge Scarf' : scarf.name.includes('Monogram') ? 'Monogram' : (scarf.name.split(' ')[1] || scarf.name)}</span>
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Pairing Summary & Add Bundle Bar */}
        <div className="pairing-checkout-bar">
          <div className="pairing-checkout-info">
            <div className="pairing-benefit-tag">Complete Hairline Protection Ritual</div>
            <div className="pairing-total-row">
              <span className="pairing-total-label">Pair Total:</span>
              <span className="pairing-was-price">£{bundleTotal}</span>
              <span className="pairing-now-price">£{bundleDiscounted}</span>
              <span className="pairing-save-chip">Save {discountPct}%</span>
            </div>
          </div>

          <button 
            type="button" 
            className={`pairing-bundle-btn ${isAdded ? 'added' : ''}`}
            onClick={handleBundleAdd}
          >
            {isAdded ? (
              <>
                <Check size={18} strokeWidth={2.5} /> Added to Bag
              </>
            ) : (
              <>
                <Plus size={18} /> Complete Pair to Bag
              </>
            )}
          </button>
        </div>

      </div>
    </section>
  );
}
