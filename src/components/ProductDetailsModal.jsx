import React, { useState, useEffect, useRef } from 'react';
import { X, Check, ShoppingBag, Heart, Star, MessageCircle, Share2, BellRing, ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import { CAP_SIZES, PARTING_OPTIONS } from '../lib/orderOptions';
import { useScrollLock } from '../lib/scrollLock';
import { useSwipeToClose, ModalDragHandle } from '../lib/useSwipeToClose';
import { isProductAvailable, saveRestockAlert } from '../lib/catalog';
import { getProductVariantGroups, hasHairCustomizationOptions } from './ProductVariantsEditor';

/**
 * ============================================================================
 * HOUSE OF NINA: PRODUCT DETAILS MODAL
 * ============================================================================
 * Displays full product details, specifications, length/lace/density options,
 * quantity counter, and Add to Bag functionality.
 */
export default function ProductDetailsModal({ 
  product, 
  isOpen, 
  onClose, 
  onAddToCart, 
  onOpenVideo,
  onToggleWishlist,
  onOpenReviews,
  wishlist = []
}) {
  const [selectedLength, setSelectedLength] = useState('');
  const [selectedLace, setSelectedLace] = useState('');
  const [selectedVariants, setSelectedVariants] = useState({});
  const [lastPricedGroup, setLastPricedGroup] = useState('');
  const [capSize, setCapSize] = useState(CAP_SIZES[1]);
  const [customCapSize, setCustomCapSize] = useState('');
  const [parting, setParting] = useState(PARTING_OPTIONS[0]);
  const [lagosHairline, setLagosHairline] = useState(false);
  const [trimLace, setTrimLace] = useState(false);
  const [customizationNote, setCustomizationNote] = useState('');
  const [isAdded, setIsAdded] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [restockName, setRestockName] = useState('');
  const [restockEmail, setRestockEmail] = useState('');
  const [restockStatus, setRestockStatus] = useState('idle');
  const [restockMessage, setRestockMessage] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const touchStartXRef = useRef(null);
  useScrollLock(isOpen);
  const { dragHandleProps, sheetStyle, backdropStyle, isDragging } = useSwipeToClose({ isOpen, onClose });

  useEffect(() => {
    if (!isOpen) setIsLightboxOpen(false);
  }, [isOpen, product?.id]);

  const handleCopyProductLink = () => {
    const productId = product?.id || 'product';
    const shareUrl = `${window.location.origin}${window.location.pathname}?product=${encodeURIComponent(productId)}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2400);
      }).catch(() => {
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2400);
      });
    } else {
      try {
        const input = document.createElement('input');
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      } catch (e) {}
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2400);
    }
  };

  // Setup options and reset on product change / modal open
  useEffect(() => {
    if (product) {
      const initialGroups = getProductVariantGroups(product.options);
      setSelectedLength(initialGroups.length > 0 ? '' : (product.options?.lengths?.[0] || ''));
      setSelectedLace(product.options?.laceTypes?.[0] || '');
      const initialMap = {};
      initialGroups.forEach((group) => {
        if (group.options?.[0]) initialMap[group.label] = group.options[0];
      });
      setSelectedVariants(initialMap);
      setLastPricedGroup('');
      setCapSize(CAP_SIZES[1]);
      setCustomCapSize('');
      setParting(PARTING_OPTIONS[0]);
      setLagosHairline(false);
      setTrimLace(false);
      setCustomizationNote('');
      setIsAdded(false);
      setIsCopied(false);
      setActiveImageIndex(0);
    }
  }, [product, isOpen]);

  if (!isOpen || !product) return null;

  const galleryImages = (Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : [product.image]
  ).filter(Boolean);
  const currentImage = galleryImages[activeImageIndex] || galleryImages[0] || product.image;
  const savedImagePosition = product.options?.imagePositions?.[currentImage];
  const resolvedImagePosition = savedImagePosition
    || (activeImageIndex > 0 && !String(currentImage || '').startsWith('/images/') ? 'center 70%' : undefined);

  const isWigProduct = hasHairCustomizationOptions(product);
  const variantGroups = getProductVariantGroups(product.options);
  const showLegacyLengths = variantGroups.length === 0 && (product.options?.lengths?.length > 0);
  const pricedFromLast = lastPricedGroup && selectedVariants[lastPricedGroup]?.price > 0
    ? Number(selectedVariants[lastPricedGroup].price)
    : null;
  const pricedFromAny = variantGroups.reduce((acc, group) => {
    const chosen = selectedVariants[group.label] || group.options[0];
    return chosen?.price && Number(chosen.price) > 0 ? Number(chosen.price) : acc;
  }, null);
  const activePrice = pricedFromLast || pricedFromAny || product.price;

  const handleAdd = () => {
    const defaultDensity = product.options?.densities?.[0] || '180%';
    const resolvedCapSize =
      capSize === 'Custom' && customCapSize.trim()
        ? `Custom (${customCapSize.trim()})`
        : capSize;
    const customization = isWigProduct ? {
      capSize: resolvedCapSize,
      ...(capSize === 'Custom' && customCapSize.trim() ? { customCapSize: customCapSize.trim() } : {}),
      parting,
      lagosHairline: lagosHairline ? 'Yes' : 'No',
      trimLace: trimLace ? 'Yes' : 'No',
      note: customizationNote.trim()
    } : null;
    const customizationKey = customization
      ? [resolvedCapSize.slice(0, 28).replace(/\s+/g, '_'), parting, lagosHairline ? 'lagos-yes' : 'lagos-no', trimLace ? 'trim-yes' : 'trim-no', customizationNote.trim().slice(0, 24).replace(/\s+/g, '_') || 'no-note'].join('-')
      : 'standard';
    const variantName = variantGroups
      .map((group) => (selectedVariants[group.label] || group.options[0])?.name)
      .filter(Boolean)
      .join(' • ');

    onAddToCart({
      ...product,
      price: activePrice,
      selectedLength,
      selectedLace,
      selectedVariant: variantName,
      selectedDensity: defaultDensity,
      ...(customization ? { customization } : {}),
      cartId: `${product.id}-${selectedLength}-${selectedLace}-${variantName || 'base'}-${customizationKey}`
    });
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
      onClose();
    }, 1000);
  };

  const isWishlisted = wishlist.some(item => item.id === product.id);
  const totalVariantRows =
    variantGroups.length +
    (showLegacyLengths ? 1 : 0) +
    (product.options?.laceTypes?.length > 1 ? 1 : 0);
  const prodCategoryLower = String(product.category || product.categoryName || '').toLowerCase();
  const isScarfOrAccessory =
    prodCategoryLower.includes('scarf') ||
    prodCategoryLower.includes('scarv') ||
    prodCategoryLower.includes('access');
  const isCompactDetails = isScarfOrAccessory || (!isWigProduct && totalVariantRows <= 2);

  return (
    <div className={`modal-backdrop ${isOpen ? 'open' : ''}`} style={backdropStyle} onClick={onClose}>
      <div 
        className={`modal-dialog product-details-dialog hn-modal-enter${isCompactDetails ? ' product-details-dialog--tall-media' : ''}`} 
        style={sheetStyle}
        onClick={(e) => e.stopPropagation()}
        role="dialog" 
        aria-modal="true" 
        aria-label={`${product.name} details`}
      >
        <ModalDragHandle dragHandleProps={dragHandleProps} isDragging={isDragging} overlay />
        <button 
          type="button" 
          className="modal-close-btn" 
          onClick={onClose}
          aria-label="Close product details"
        >
          <X size={20} strokeWidth={2} />
        </button>

        <div className="quickview-layout">
          {/* â”€â”€ Left Column: Media Showcase (Clean Crisp Image) â”€â”€ */}
          <div className="quickview-media-wrap">
            {/* Physical Embossed Wax Seal directly on image */}
            <div className="media-wax-seal-stamp" aria-hidden="true">
              <img 
                src="/images/wax-seal-stamp.webp" 
                onError={(e) => {
                  if (!e.currentTarget.dataset.retried) {
                    e.currentTarget.dataset.retried = 'true';
                    e.currentTarget.src = '/images/wax_seal.webp';
                  }
                }}
                alt="" 
                className="media-wax-seal-img"
                fetchPriority="high"
                loading="eager"
                decoding="async"
              />
            </div>

            {/* Floating Lookbook / Wishlist Button */}
            <button 
              type="button" 
              className={`product-wishlist-btn ${isWishlisted ? 'active' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleWishlist) onToggleWishlist(product);
              }}
              aria-label={isWishlisted ? `Remove ${product.name} from lookbook` : `Save ${product.name} to lookbook`}
              title={isWishlisted ? "Saved to lookbook" : "Save to lookbook"}
            >
              <Heart 
                size={16} 
                fill={isWishlisted ? "var(--color-gold)" : "none"} 
                color={isWishlisted ? "var(--color-gold)" : "var(--color-deep-espresso)"} 
                strokeWidth={isWishlisted ? 2.2 : 1.8}
              />
            </button>

            {/* Swipeable Multi-Image Product Gallery */}
            <div
              className="quickview-img-container"
              onTouchStart={(e) => {
                if (galleryImages.length <= 1) return;
                touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (galleryImages.length <= 1 || touchStartXRef.current === null) return;
                const endX = e.changedTouches?.[0]?.clientX ?? touchStartXRef.current;
                const dx = endX - touchStartXRef.current;
                touchStartXRef.current = null;
                if (Math.abs(dx) >= 36) {
                  setActiveImageIndex(prev =>
                    dx < 0
                      ? (prev + 1) % galleryImages.length
                      : (prev - 1 + galleryImages.length) % galleryImages.length
                  );
                }
              }}
            >
              {galleryImages.map((imgSrc, idx) => {
                const isActive = idx === activeImageIndex;
                const slidePos = Array.isArray(product?.options?.imagePositions)
                  ? (product.options.imagePositions[idx] || '')
                  : (idx === 0 ? (product?.options?.imagePosition || '') : '');
                return (
                  <img
                    key={`${product.id}-slide-${idx}`}
                    src={imgSrc}
                    alt={`${product.name} (${idx + 1} of ${galleryImages.length})`}
                    className="quickview-img"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onDragStart={(e) => e.preventDefault()}
                    onClick={() => setIsLightboxOpen(true)}
                    style={{
                      position: idx === 0 ? 'relative' : 'absolute',
                      inset: idx === 0 ? undefined : 0,
                      width: '100%',
                      height: '100%',
                      objectPosition: slidePos || undefined,
                      opacity: isActive ? 1 : 0,
                      transition: 'opacity 140ms ease',
                      pointerEvents: isActive ? 'auto' : 'none',
                      cursor: 'zoom-in',
                      userSelect: 'none',
                      WebkitUserSelect: 'none',
                      WebkitTouchCallout: 'none',
                      zIndex: isActive ? 2 : 1
                    }}
                    fetchPriority={idx === 0 ? 'high' : 'auto'}
                    loading="eager"
                    decoding="async"
                  />
                );
              })}
              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous product image"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImageIndex(prev => (prev - 1 + galleryImages.length) % galleryImages.length);
                    }}
                    style={{
                      position: 'absolute',
                      left: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '30px',
                      height: '30px',
                      borderRadius: '50%',
                      border: '1px solid rgba(255,255,255,0.4)',
                      background: 'rgba(28, 22, 20, 0.55)',
                      color: '#FFFFFF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      zIndex: 6
                    }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next product image"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImageIndex(prev => (prev + 1) % galleryImages.length);
                    }}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '30px',
                      height: '30px',
                      borderRadius: '50%',
                      border: '1px solid rgba(255,255,255,0.4)',
                      background: 'rgba(28, 22, 20, 0.55)',
                      color: '#FFFFFF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      zIndex: 6
                    }}
                  >
                    <ChevronRight size={16} />
                  </button>
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '12px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      display: 'flex',
                      gap: '6px',
                      padding: '4px 8px',
                      borderRadius: '999px',
                      background: 'rgba(28, 22, 20, 0.45)',
                      zIndex: 6
                    }}
                  >
                    {galleryImages.map((_, idx) => (
                      <button
                        key={`dot-${idx}`}
                        type="button"
                        aria-label={`View image ${idx + 1}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveImageIndex(idx);
                        }}
                        style={{
                          width: idx === activeImageIndex ? '16px' : '6px',
                          height: '6px',
                          borderRadius: '999px',
                          border: 'none',
                          padding: 0,
                          background: idx === activeImageIndex ? '#C5A059' : 'rgba(255,255,255,0.6)',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                      />
                    ))}
                  </div>
                </>
              )}
              <button
                type="button"
                aria-label="Zoom product image"
                title="Tap to inspect full size"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsLightboxOpen(true);
                }}
                style={{
                  position: 'absolute',
                  right: '10px',
                  bottom: '10px',
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  border: '1px solid rgba(255,255,255,0.45)',
                  background: 'rgba(28, 22, 20, 0.58)',
                  color: '#FFFFFF',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'zoom-in',
                  zIndex: 6
                }}
              >
                <ZoomIn size={14} />
              </button>
            </div>

            {galleryImages.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  gap: '7px',
                  padding: '8px 10px',
                  overflowX: 'auto',
                  background: '#FAF8F5',
                  borderTop: '1px solid rgba(28, 22, 20, 0.06)',
                  justifyContent: 'center'
                }}
              >
                {galleryImages.map((thumbSrc, idx) => {
                  const isActive = idx === activeImageIndex;
                  return (
                    <button
                      key={`${product.id}-thumb-${idx}`}
                      type="button"
                      aria-label={`View photo ${idx + 1}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveImageIndex(idx);
                      }}
                      style={{
                        width: '44px',
                        height: '44px',
                        padding: 0,
                        borderRadius: '7px',
                        overflow: 'hidden',
                        border: isActive ? '2px solid #C5A059' : '1px solid rgba(28, 22, 20, 0.14)',
                        background: '#F2ECE4',
                        cursor: 'pointer',
                        flexShrink: 0,
                        opacity: isActive ? 1 : 0.72,
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <img
                        src={thumbSrc}
                        alt=""
                        loading="eager"
                        decoding="async"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* â”€â”€ Right Column: Product Details & Options â”€â”€ */}
          <div className="quickview-body">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <span className="product-cat-pill">{product.category}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button 
                  type="button" 
                  onClick={() => onOpenReviews && onOpenReviews(product)}
                  style={{ 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    gap: '4px', 
                    background: 'none', 
                    border: 'none', 
                    cursor: 'pointer',
                    padding: '2px 4px'
                  }}
                  title="Read client reviews & write feedback"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '2px', color: 'var(--color-gold)' }}>
                    <Star size={13} fill="var(--color-gold)" color="var(--color-gold)" />
                    <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--color-deep-espresso)' }}>
                      {product.rating || '5.0'}
                    </span>
                  </div>
                  <span style={{ fontSize: '11px', color: '#8C8074', textDecoration: 'underline', textUnderlineOffset: '2px' }}>
                    ({product.reviewsCount || 14})
                  </span>
                </button>

                {/* Top Quick Share / Copy Product Link Button */}
                <button
                  type="button"
                  onClick={handleCopyProductLink}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: isCopied ? '#F1F8F3' : 'rgba(36, 28, 25, 0.05)',
                    border: '1px solid',
                    borderColor: isCopied ? '#2E7D32' : 'rgba(36, 28, 25, 0.1)',
                    borderRadius: '100px',
                    padding: '3px 9px',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: isCopied ? '#2E7D32' : 'var(--color-deep-espresso)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  title={isCopied ? "Product link copied to clipboard!" : "Share product link"}
                  aria-label="Share product link"
                >
                  {isCopied ? <Check size={12} color="#2E7D32" strokeWidth={2.4} /> : <Share2 size={12} />}
                  <span>{isCopied ? 'Link Copied' : 'Share'}</span>
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '14px', marginTop: '6px', marginBottom: '10px', flexWrap: 'wrap' }}>
              <h2 className="product-title" style={{ fontSize: '18px', margin: 0, fontWeight: 600, color: 'var(--color-deep-espresso)', letterSpacing: '-0.01em', lineHeight: 1.3 }}>
                {product.name}
              </h2>
              <span className="product-price" style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-deep-espresso)', flexShrink: 0 }}>
                {typeof activePrice === 'number' ? `£${activePrice}` : activePrice}
              </span>
            </div>

            <p className="product-desc" style={{ fontSize: '12.5px', lineHeight: 1.5, color: '#685C50', marginBottom: '18px' }}>
              {product.description}
            </p>

            {isProductAvailable(product) && (
              <>
                {/* Legacy Length Selector (hidden whenever priced Variants are configured) */}
            {showLegacyLengths && (
              <div className="quickview-selector-group" style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '5px', color: '#685C50' }}>
                  Length: <span style={{ color: 'var(--color-deep-espresso)' }}>{selectedLength}</span>
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {product.options.lengths.map(len => (
                    <button
                      key={len}
                      type="button"
                      className={`option-chip ${selectedLength === len ? 'selected' : ''}`}
                      onClick={() => setSelectedLength(len)}
                      aria-pressed={selectedLength === len}
                    >
                      {len}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Lace Selector */}
            {product.options?.laceTypes?.length > 0 && (
              <div className="quickview-selector-group" style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '5px', color: '#685C50' }}>
                  Lace Type: <span style={{ color: 'var(--color-deep-espresso)' }}>{selectedLace}</span>
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {product.options.laceTypes.map(lace => (
                    <button
                      key={lace}
                      type="button"
                      className={`option-chip ${selectedLace === lace ? 'selected' : ''}`}
                      onClick={() => setSelectedLace(lace)}
                      aria-pressed={selectedLace === lace}
                    >
                      {lace}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Variant Groups Selector */}
            {variantGroups.map((group) => {
              const activeOption = selectedVariants[group.label] || group.options[0];
              return (
                <div key={group.label} className="quickview-selector-group" style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '5px', color: '#685C50' }}>
                    {group.label}: <span style={{ color: 'var(--color-deep-espresso)' }}>{activeOption?.name}</span>
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {group.options.map((variant) => {
                      const isSelected = activeOption?.name === variant.name;
                      return (
                        <button
                          key={variant.name}
                          type="button"
                          className={`option-chip ${isSelected ? 'selected' : ''}`}
                          onClick={() => {
                            setSelectedVariants((prev) => ({ ...prev, [group.label]: variant }));
                            if (variant.price && Number(variant.price) > 0) {
                              setLastPricedGroup(group.label);
                            } else if (lastPricedGroup === group.label) {
                              setLastPricedGroup('');
                            }
                          }}
                          aria-pressed={isSelected}
                        >
                          {variant.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {isWigProduct && (
              <div className="customization-section" style={{ marginBottom: '12px', paddingTop: '10px', borderTop: '1px dashed var(--color-border-light)' }}>
                <span style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-gold-dark)', marginBottom: '10px' }}>
                  Bespoke Fit &amp; Finish
                </span>

                <div className="quickview-selector-group" style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '5px', color: '#685C50' }}>
                    Cap Size: <span style={{ color: 'var(--color-deep-espresso)' }}>{capSize}</span>
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {CAP_SIZES.map(size => (
                      <button
                        key={size}
                        type="button"
                        className={`option-chip ${capSize === size ? 'selected' : ''}`}
                        onClick={() => {
                          setCapSize(size);
                          if (size !== 'Custom') setCustomCapSize('');
                        }}
                        aria-pressed={capSize === size}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                  {capSize === 'Custom' && (
                    <input
                      type="text"
                      className="custom-cap-size-input"
                      value={customCapSize}
                      onChange={(e) => setCustomCapSize(e.target.value)}
                      placeholder='Enter custom cap size / measurements (e.g. 21.5" head, 12.5" ear-to-ear)'
                      style={{
                        width: '100%',
                        marginTop: '8px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--color-border-light)',
                        background: '#FAF8F5',
                        color: 'var(--color-deep-espresso)',
                        fontSize: '12px',
                        boxSizing: 'border-box',
                        outline: 'none'
                      }}
                    />
                  )}
                </div>

                <div className="quickview-selector-group" style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '5px', color: '#685C50' }}>
                    Parting: <span style={{ color: 'var(--color-deep-espresso)' }}>{parting}</span>
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {PARTING_OPTIONS.map(option => (
                      <button
                        key={option}
                        type="button"
                        className={`option-chip ${parting === option ? 'selected' : ''}`}
                        onClick={() => setParting(option)}
                        aria-pressed={parting === option}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="quickview-selector-group" style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '5px', color: '#685C50' }}>
                    Lagos Hairline Customization
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {[true, false].map(value => (
                      <button
                        key={String(value)}
                        type="button"
                        className={`option-chip ${lagosHairline === value ? 'selected' : ''}`}
                        onClick={() => setLagosHairline(value)}
                        aria-pressed={lagosHairline === value}
                      >
                        {value ? 'Yes' : 'No'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="quickview-selector-group" style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '5px', color: '#685C50' }}>
                    Trim Lace
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {[true, false].map(value => (
                      <button
                        key={String(value)}
                        type="button"
                        className={`option-chip ${trimLace === value ? 'selected' : ''}`}
                        onClick={() => setTrimLace(value)}
                        aria-pressed={trimLace === value}
                      >
                        {value ? 'Yes' : 'No'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="quickview-selector-group">
                  <label htmlFor="product-customization-note" style={{ display: 'block', fontSize: '11px', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '5px', color: '#685C50' }}>
                    Add a Note (Optional)
                  </label>
                  <textarea
                    id="product-customization-note"
                    rows={2}
                    value={customizationNote}
                    onChange={(e) => setCustomizationNote(e.target.value)}
                    placeholder="Add a note for this order (optional)"
                    className="customization-note-textarea"
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-border)',
                      fontSize: '11px',
                      fontFamily: 'var(--font-sans)',
                      boxSizing: 'border-box',
                      outline: 'none',
                      resize: 'none',
                      lineHeight: 1.4
                    }}
                  />
                </div>
              </div>
            )}
              </>
            )}

            {/* Add to Bag OR Restock Alert Signup when Out of Stock */}
            <div style={{ marginTop: 'auto', paddingTop: '10px' }}>
              {isProductAvailable(product) ? (
                <button 
                  type="button" 
                  className="btn-primary-editorial" 
                  style={{ width: '100%', padding: '14px 16px', fontSize: '13px', justifyContent: 'center' }}
                  onClick={handleAdd}
                >
                  {isAdded ? (
                    <>
                      <Check size={17} /> Added to Bag
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={17} /> Add to Bag
                    </>
                  )}
                </button>
              ) : restockStatus === 'saved' ? (
                <div style={{ padding: '14px', borderRadius: '12px', background: '#F6F1E8', border: '1px solid rgba(197, 160, 89, 0.4)', textAlign: 'center' }}>
                  <p style={{ margin: 0, fontSize: '12.5px', fontWeight: 700, color: '#1C1614' }}>
                    <Check size={14} style={{ verticalAlign: '-2px', marginRight: '4px', color: '#2E7D32' }} />
                    You&apos;re on the restock list for {product.name}!
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#6E6256' }}>
                    We&apos;ll notify you as soon as this piece is back in stock.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!restockName.trim()) {
                      setRestockStatus('error');
                      setRestockMessage('Please enter your name.');
                      return;
                    }
                    const result = saveRestockAlert({ email: restockEmail, name: restockName.trim(), product });
                    if (result.ok) {
                      setRestockStatus('saved');
                      setRestockMessage('');
                      setRestockEmail('');
                      setRestockName('');
                    } else {
                      setRestockStatus('error');
                      setRestockMessage(result.message || 'Please enter a valid email.');
                    }
                  }}
                  style={{ padding: '12px', borderRadius: '12px', background: '#FAF7F2', border: '1px solid #E5D9C8', display: 'flex', flexDirection: 'column', gap: '8px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', fontWeight: 700, color: '#9E3D3D' }}>
                    <span>Currently Out of Stock</span>
                    <span style={{ color: '#7A6E62', fontWeight: 600 }}>Get Restock Alert</span>
                  </div>
                  <input
                    type="text"
                    required
                    className="restock-alert-input"
                    value={restockName}
                    onChange={(e) => setRestockName(e.target.value)}
                    placeholder="Your name"
                  />
                  <input
                    type="email"
                    required
                    className="restock-alert-input"
                    value={restockEmail}
                    onChange={(e) => setRestockEmail(e.target.value)}
                    placeholder="Email for restock alert"
                  />
                  {restockStatus === 'error' && restockMessage && (
                    <span style={{ fontSize: '11px', color: '#C53030' }}>{restockMessage}</span>
                  )}
                  <button
                    type="submit"
                    className="btn-primary-editorial"
                    style={{ width: '100%', padding: '12px 16px', fontSize: '12.5px', justifyContent: 'center' }}
                  >
                    <BellRing size={15} /> Notify Me When Back in Stock
                  </button>
                </form>
              )}
            </div>

            {/* Client Reviews Banner Link (Sticky CTA) */}
            <div className="quickview-sticky-reviews-cta">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#685C50' }}>
                <MessageCircle size={14} color="#8C8074" />
                <span>Verified Client Reviews ({product.reviewsCount || 14})</span>
              </div>
              <button
                type="button"
                onClick={() => onOpenReviews && onOpenReviews(product)}
                style={{
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: 'var(--color-gold-dark)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  textUnderlineOffset: '2px',
                  padding: '2px 0'
                }}
              >
                Read &amp; Write Review &rarr;
              </button>
            </div>
          </div>
        </div>
      </div>
      {/* Fullscreen Zoom Lightbox */}
      {isLightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fullscreen view of ${product.name}`}
          onClick={(e) => {
            e.stopPropagation();
            setIsLightboxOpen(false);
          }}
          onTouchStart={(e) => {
            if (galleryImages.length <= 1) return;
            touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (galleryImages.length <= 1 || touchStartXRef.current === null) return;
            const endX = e.changedTouches?.[0]?.clientX ?? touchStartXRef.current;
            const dx = endX - touchStartXRef.current;
            touchStartXRef.current = null;
            if (Math.abs(dx) >= 36) {
              setActiveImageIndex(prev =>
                dx < 0
                  ? (prev + 1) % galleryImages.length
                  : (prev - 1 + galleryImages.length) % galleryImages.length
              );
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10050,
            background: 'rgba(18, 14, 12, 0.94)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px'
          }}
        >
          <button
            type="button"
            aria-label="Close zoom view"
            onClick={(e) => {
              e.stopPropagation();
              setIsLightboxOpen(false);
            }}
            style={{
              position: 'fixed',
              top: '18px',
              right: '18px',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.28)',
              background: 'rgba(28, 22, 20, 0.72)',
              color: '#FAF7F2',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 10052
            }}
          >
            <X size={20} />
          </button>

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIndex(prev => (prev - 1 + galleryImages.length) % galleryImages.length);
                }}
                style={{
                  position: 'fixed',
                  left: '16px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  border: '1px solid rgba(255,255,255,0.28)',
                  background: 'rgba(28, 22, 20, 0.72)',
                  color: '#FAF7F2',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  zIndex: 10052
                }}
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIndex(prev => (prev + 1) % galleryImages.length);
                }}
                style={{
                  position: 'fixed',
                  right: '16px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  border: '1px solid rgba(255,255,255,0.28)',
                  background: 'rgba(28, 22, 20, 0.72)',
                  color: '#FAF7F2',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  zIndex: 10052
                }}
              >
                <ChevronRight size={20} />
              </button>
              <div
                style={{
                  position: 'fixed',
                  bottom: '20px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  padding: '5px 12px',
                  borderRadius: '999px',
                  background: 'rgba(28, 22, 20, 0.72)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  color: '#FAF7F2',
                  fontSize: '12px',
                  fontWeight: 600,
                  zIndex: 10052
                }}
              >
                {activeImageIndex + 1} / {galleryImages.length}
              </div>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            style={{
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              maxWidth: '92vw',
              maxHeight: '86vh',
              borderRadius: '10px',
              overflow: 'hidden',
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              WebkitTouchCallout: 'none'
            }}
          >
            <img
              src={currentImage}
              alt={product.name}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              style={{
                display: 'block',
                maxWidth: '92vw',
                maxHeight: '86vh',
                objectFit: 'contain',
                pointerEvents: 'none',
                userSelect: 'none',
                WebkitUserSelect: 'none',
                WebkitTouchCallout: 'none'
              }}
            />

            {/* Transparent download/long-press shield */}
            <div
              aria-hidden="true"
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 3,
                background: 'transparent',
                userSelect: 'none',
                WebkitUserSelect: 'none',
                WebkitTouchCallout: 'none'
              }}
            />

            {/* House of Nina Wax Seal Stamp */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: '14px',
                left: '14px',
                width: '54px',
                height: '54px',
                zIndex: 4,
                pointerEvents: 'none',
                filter: 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.45))'
              }}
            >
              <img
                src="/images/wax-seal-stamp.webp"
                onError={(e) => {
                  if (!e.currentTarget.dataset.retried) {
                    e.currentTarget.dataset.retried = 'true';
                    e.currentTarget.src = '/images/wax_seal.webp';
                  }
                }}
                alt=""
                draggable={false}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', pointerEvents: 'none' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

