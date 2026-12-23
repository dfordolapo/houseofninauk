import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Pause, Volume2, VolumeX, ArrowRight, Eye, Heart, ShoppingBag, Check, LoaderCircle } from 'lucide-react';
import { useScrollLock } from '../lib/scrollLock';
import { useSwipeToClose, ModalDragHandle } from '../lib/useSwipeToClose';
import { isWebpMedia } from '../lib/webpMedia';
import { getProductVariantGroups, isProductCustomizable } from './ProductVariantsEditor';

/**
 * ============================================================================
 * HOUSE OF NINA: PURE VIDEO QUICK VIEW MODAL
 * ============================================================================
 * Focuses exclusively on the video showcase. Shows NO details forms or 
 * configuration options. Displays the live strand movement of the wig with 
 * playback controls, sound toggle, and an optional quick link to View Details.
 */
export default function ProductQuickViewModal({ 
  product, 
  isOpen, 
  onClose, 
  onOpenDetails,
  onToggleWishlist,
  wishlist = [],
  onAddToCart
}) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isBuffering, setIsBuffering] = useState(true);
  const [added, setAdded] = useState(false);
  const videoRef = useRef(null);
  useScrollLock(isOpen);
  const { dragHandleProps, sheetStyle, backdropStyle, isDragging } = useSwipeToClose({ isOpen, onClose });

  const handleQuickAdd = (e) => {
    e.stopPropagation();
    if (isProductCustomizable(product) && onOpenDetails) {
      onOpenDetails(product);
      return;
    }
    if (onAddToCart && product) {
      const defaultLength = product.options?.lengths?.[0] || '';
      const defaultLace = product.options?.laceTypes?.[0] || '';
      const groups = getProductVariantGroups(product.options);
      const defaultOptions = groups.map((g) => g.options?.[0]).filter(Boolean);
      const defaultVariantName = defaultOptions.map((o) => o.name).join(' • ');
      const defaultVariantPrice = defaultOptions.reduce((acc, o) => (o?.price > 0 ? Number(o.price) : acc), null);
      const defaultDensity = product.options?.densities?.[0] || '';
      const activePrice = defaultVariantPrice || product.price;
      onAddToCart({
        ...product,
        price: activePrice,
        selectedLength: defaultLength,
        selectedLace: defaultLace,
        selectedVariant: defaultVariantName,
        selectedDensity: defaultDensity,
        cartId: `${product.id}-${defaultLength}-${defaultLace}-${defaultVariantName || 'base'}-${defaultDensity}`
      });
      setAdded(true);
      setTimeout(() => setAdded(false), 1400);
    }
  };

  // Reset playback and mute state on modal open
  useEffect(() => {
    if (isOpen && product) {
      setIsPlaying(true);
      setIsMuted(true);
      setIsBuffering(!isWebpMedia(product.video));
    }
  }, [isOpen, product]);

  // Autoplay lifecycle
  useEffect(() => {
    const vid = videoRef.current;
    if (!isOpen || !vid) return;

    vid.muted = isMuted;
    vid.defaultMuted = isMuted;
    vid.playsInline = true;

    const playPromise = vid.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
        });
    }

    return () => {
      if (vid && !vid.paused) {
        vid.pause();
      }
    };
  }, [isOpen, product, isMuted]);

  if (!isOpen || !product) return null;

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;

    if (vid.paused) {
      vid.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    if (vid) {
      vid.muted = newMuted;
    }
  };

  const hasCustomVideo = !!product.video;
  const webmSource = hasCustomVideo
    ? (/\.webm(\?|#|$)/i.test(product.video) ? product.video : null)
    : '/videos/15558864.webm';
  const mp4Source = hasCustomVideo
    ? (/\.webm(\?|#|$)/i.test(product.video) ? null : product.video)
    : '/videos/15558864_1080_1920_30fps.mp4';
  const customVideoMime =
    mp4Source && /\.mov(\?|#|$)/i.test(mp4Source) ? 'video/quicktime' : 'video/mp4';
  const posterSource = product.image || '/videos/15558864_poster.webp';

  const isWishlisted = wishlist.some(item => item.id === product.id);

  return (
    <div className={`modal-backdrop pure-video-backdrop ${isOpen ? 'open' : ''}`} style={backdropStyle} onClick={onClose}>
      <div 
        className="pure-video-modal-dialog hn-modal-enter" 
        style={sheetStyle}
        onClick={(e) => e.stopPropagation()}
        role="dialog" 
        aria-modal="true" 
        aria-label={`${product.name} Video Quick View`}
      >
        <ModalDragHandle dragHandleProps={dragHandleProps} isDragging={isDragging} overlay variant="dark" />
        {/* Floating Close Button */}
        <button 
          type="button" 
          className="pure-video-close-btn" 
          onClick={onClose}
          aria-label="Close video preview"
        >
          <X size={20} strokeWidth={2} />
        </button>

        {/* ── THE PURE VIDEO SHOWCASE (VIDEO ONLY) ── */}
        <div 
          className="pure-video-viewport"
          onClick={isWebpMedia(product.video) ? undefined : togglePlay}
          role={isWebpMedia(product.video) ? undefined : 'button'}
          tabIndex={isWebpMedia(product.video) ? undefined : 0}
          aria-label={isWebpMedia(product.video) ? `${product.name} preview` : (isPlaying ? 'Pause video' : 'Play video')}
          onKeyDown={(e) => {
            if (!isWebpMedia(product.video) && (e.key === ' ' || e.key === 'Enter')) {
              e.preventDefault();
              togglePlay();
            }
          }}
        >
          {isWebpMedia(product.video) ? (
            <img
              src={product.video}
              alt={`${product.name} preview`}
              className="pure-video-player-element"
            />
          ) : (
            <video
              ref={videoRef}
              className="pure-video-player-element"
              autoPlay
              muted={isMuted}
              loop
              playsInline
              webkit-playsinline="true"
              x5-playsinline="true"
              preload="auto"
              poster={posterSource}
              onPlaying={() => setIsBuffering(false)}
              onCanPlay={() => setIsBuffering(false)}
              onWaiting={() => setIsBuffering(true)}
              onError={() => setIsBuffering(false)}
              key={`${product.id || 'pure'}-video`}
            >
              {webmSource && <source src={webmSource} type="video/webm" />}
              {mp4Source && <source src={mp4Source} type={customVideoMime} />}
            </video>
          )}

          {/* Subtle loading indicator over poster while first frames buffer */}
          {!isWebpMedia(product.video) && isBuffering && (
            <div
              className="pure-video-center-indicator"
              style={{ pointerEvents: 'none' }}
              aria-hidden="true"
            >
              <div className="center-play-circle" style={{ width: '44px', height: '44px' }}>
                <LoaderCircle size={20} className="spin-icon" />
              </div>
            </div>
          )}

          {/* Center Play Indicator when paused */}
          {!isWebpMedia(product.video) && !isPlaying && !isBuffering && (
            <div className="pure-video-center-indicator">
              <div className="center-play-circle">
                <Play size={28} fill="currentColor" />
              </div>
            </div>
          )}

          {/* Floating Action Controls Rail: Heart, Cart, Play/Pause, Mute */}
          <div className="pure-video-floating-controls" onClick={(e) => e.stopPropagation()}>
            {/* Heart / Lookbook */}
            <button
              type="button"
              className={`pure-ctrl-btn ${isWishlisted ? 'active' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleWishlist) onToggleWishlist(product);
              }}
              aria-label={isWishlisted ? `Remove ${product.name} from lookbook` : `Save ${product.name} to lookbook`}
              title={isWishlisted ? "Saved to lookbook" : "Save to lookbook"}
              style={{
                color: isWishlisted ? 'var(--color-gold)' : undefined,
                borderColor: isWishlisted ? 'var(--color-gold)' : undefined
              }}
            >
              <Heart 
                size={16} 
                fill={isWishlisted ? "var(--color-gold)" : "none"} 
                color={isWishlisted ? "var(--color-gold)" : "currentColor"} 
              />
            </button>

            {/* Quick Add to Bag Cart Button */}
            <button
              type="button"
              className={`pure-ctrl-btn ${added ? 'added' : ''}`}
              onClick={handleQuickAdd}
              aria-label={`Quick add ${product.name} to bag`}
              title="Quick Add to Bag"
              style={{
                color: added ? '#2E7D32' : undefined,
                borderColor: added ? '#2E7D32' : undefined,
                backgroundColor: added ? 'rgba(46, 125, 50, 0.3)' : undefined
              }}
            >
              {added ? (
                <Check size={16} strokeWidth={2.4} color="#2E7D32" />
              ) : (
                <ShoppingBag size={15} strokeWidth={1.8} />
              )}
            </button>

            {/* Play / Pause */}
            <button
              type="button"
              className="pure-ctrl-btn"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
            </button>

            {/* Mute / Unmute */}
            <button
              type="button"
              className="pure-ctrl-btn"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute video audio' : 'Mute video audio'}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </div>

          {/* Bottom Bar: Pure transition CTA to details if needed, no product metadata */}
          {onOpenDetails && (
            <div className="pure-video-bottom-bar pure-video-bottom-minimal" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="pure-video-details-cta"
                onClick={() => {
                  onClose();
                  onOpenDetails(product);
                }}
              >
                <span>View Details</span>
                <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
