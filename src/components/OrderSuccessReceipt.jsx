import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  FileText, 
  Check, 
  Copy, 
  Printer, 
  Download,
  Package, 
  MapPin, 
  CreditCard, 
  Calendar,
  ArrowRight,
  Mail
} from 'lucide-react';
import { useScrollLock } from '../lib/scrollLock';
import { downloadOrderPdf, printPortalDocument } from '../lib/receiptPdf';

/**
 * ============================================================================
 * HOUSE OF NINA: BESPOKE RIBBON ORDER SUCCESS FLOATING MODAL
 * ============================================================================
 * - Celebratory shower of 3D tumbling metallic gold confetti & foil ribbons.
 * - Single cohesive satin ribbon band wrapping the cascading glossy dark hair.
 * - Restrained typography: "Order Confirmed", "ORDER NO.", and "EST. ARRIVAL"
 *   sitting directly on the ribbon seam with organic -2.8deg tilt.
 * - Authentic luxury floating modal dialog with backdrop blur on desktop & mobile.
 * - Actions: "Continue Shopping" and "View Order Details".
 * - Order Details breakdown: No sparkles, no atelier references. Clean editorial.
 */
export default function OrderSuccessReceipt({ 
  order, 
  isOpen = true, 
  initialShowDetails = false,
  onClose, 
  onContinueShopping 
}) {
  const canvasRef = useRef(null);
  const [showDetails, setShowDetails] = useState(Boolean(initialShowDetails));
  const [copiedOrderId, setCopiedOrderId] = useState(false);
  const [showEmailToast, setShowEmailToast] = useState(false);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  useScrollLock(isOpen);

  useEffect(() => {
    setShowDetails(Boolean(initialShowDetails));
  }, [initialShowDetails, isOpen, order]);

  useEffect(() => {
    const img = new Image();
    img.src = '/images/house-of-nina-ribbon-mobile.webp';
    if (img.complete) {
      setIsImageLoaded(true);
    } else {
      img.onload = () => setIsImageLoaded(true);
      img.onerror = () => setIsImageLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setShowEmailToast(true);
      const timer = setTimeout(() => {
        setShowEmailToast(false);
      }, 3500);
      return () => clearTimeout(timer);
    } else {
      setShowEmailToast(false);
    }
  }, [isOpen]);

  // ── LUXURY METALLIC GOLD CONFETTI CANVAS EFFECT (TIMED CELEBRATION BURST) ──
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const goldPalette = [
      '#FFDF78',
      '#D4AF37',
      '#C5A059',
      '#ECCB8F',
      '#AA7A28',
      '#FFF3C4',
      '#F0D082'
    ];

    const particleCount = 220;
    const particles = Array.from({ length: particleCount }).map(() => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height * 1.5 - canvas.height * 0.5,
      w: Math.random() * 8 + 6,
      h: Math.random() * 16 + 8,
      vx: (Math.random() - 0.5) * 2.6,
      vy: Math.random() * 2.8 + 1.8,
      rotation: Math.random() * 360,
      vRotation: (Math.random() - 0.5) * 8,
      tilt: Math.random() * 360,
      vTilt: Math.random() * 6 + 3,
      color: goldPalette[Math.floor(Math.random() * goldPalette.length)],
      baseOpacity: Math.random() * 0.45 + 0.55,
      opacity: Math.random() * 0.45 + 0.55,
      shape: Math.random() > 0.35 ? 'foil' : 'disc'
    }));

    const startTime = performance.now();
    const SPAWN_DURATION = 3500;
    const TOTAL_DURATION = 5200;

    const render = (currentTime) => {
      const elapsed = currentTime - startTime;
      if (elapsed >= TOTAL_DURATION) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const fadeFactor = elapsed > SPAWN_DURATION 
        ? Math.max(0, 1 - (elapsed - SPAWN_DURATION) / (TOTAL_DURATION - SPAWN_DURATION))
        : 1;

      let activeParticles = 0;
      particles.forEach((p) => {
        p.x += p.vx + Math.sin(p.y * 0.015) * 0.9;
        p.y += p.vy;
        p.rotation += p.vRotation;
        p.tilt += p.vTilt;
        p.opacity = p.baseOpacity * fadeFactor;

        if (p.y > canvas.height + 40) {
          if (elapsed < SPAWN_DURATION) {
            p.y = -35;
            p.x = Math.random() * canvas.width;
          } else {
            return;
          }
        }

        if (p.y <= canvas.height + 40 && p.opacity > 0.01) {
          activeParticles++;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.globalAlpha = p.opacity;
          ctx.fillStyle = p.color;

          const tiltFactor = Math.sin((p.tilt * Math.PI) / 180);
          if (p.shape === 'foil') {
            ctx.beginPath();
            ctx.rect(-p.w / 2, (-p.h * tiltFactor) / 2, p.w, p.h * Math.abs(tiltFactor));
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, (p.w / 2) * Math.abs(tiltFactor), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      });

      if (activeParticles > 0 || elapsed < SPAWN_DURATION) {
        animationFrameId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    animationFrameId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Authoritative Order Reconciliation: retrieve from prop or persistent confirmed storage
  const activeOrder = order || (() => {
    try {
      const stored = sessionStorage.getItem('hn_confirmed_order') || localStorage.getItem('hn_last_confirmed_order');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && (parsed.orderNumber || parsed.orderId || parsed.id)) return parsed;
      }
    } catch (e) {
      console.warn('Could not read confirmed order from storage', e);
    }
    return null;
  })();

  // ══════════════════════════════════════════════════════════
  // RECOVERY STATE: VISITING OR REFRESHING WITHOUT CONFIRMED ORDER
  // ══════════════════════════════════════════════════════════
  if (!activeOrder) {
    return (
      <div 
        className="ribbon-success-backdrop open" 
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Order Awaiting Confirmation"
      >
        <div 
          className="ribbon-modal-window"
          onClick={(e) => e.stopPropagation()}
          style={{
            maxWidth: '460px',
            height: 'auto',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px 24px',
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
            border: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            position: 'relative'
          }}
        >
          <button
            type="button"
            className="ribbon-modal-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} strokeWidth={2} />
          </button>

          <div style={{
            width: '50px',
            height: '50px',
            borderRadius: '50%',
            backgroundColor: '#FAF8F5',
            border: '1.5px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '14px',
            color: 'var(--color-gold-dark)'
          }}>
            <FileText size={24} />
          </div>

          <span style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-gold-dark)', fontWeight: 700, marginBottom: '4px' }}>
            Authoritative Status Check
          </span>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', color: 'var(--color-deep-espresso)', margin: '0 0 10px' }}>
            No Confirmed Order Found
          </h2>

          <p style={{ fontSize: '12.5px', color: '#685C50', lineHeight: 1.5, margin: '0 0 18px', maxWidth: '380px' }}>
            We could not locate a verified transaction for this session. To prevent duplicate charges and maintain client security, House of Nina only displays receipts once confirmed by Stripe.
          </p>

          <div style={{
            backgroundColor: '#FAF8F5',
            borderRadius: '10px',
            border: '1px solid var(--color-border)',
            padding: '14px 16px',
            width: '100%',
            boxSizing: 'border-box',
            textAlign: 'left',
            marginBottom: '20px',
            fontSize: '11.5px',
            color: '#685C50',
            lineHeight: 1.55
          }}>
            <strong style={{ color: 'var(--color-deep-espresso)', display: 'block', marginBottom: '4px' }}>
              Next Steps:
            </strong>
            <ul style={{ margin: 0, paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <li>If you were checking out, your cart items and shipping details remain intact.</li>
              <li>If you authorized via banking push or SMS, please allow 60 seconds or check your confirmation email.</li>
            </ul>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
            <button
              type="button"
              onClick={onClose}
              className="btn-primary-editorial"
              style={{ width: '100%', height: '46px', justifyContent: 'center', fontSize: '13px' }}
            >
              Return to Checkout &amp; Bag
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                if (window.openTrackOrderModal) window.openTrackOrderModal();
              }}
              style={{
                width: '100%',
                height: '40px',
                backgroundColor: '#FAF8F5',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                color: 'var(--color-deep-espresso)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Track an Existing Order
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Real order identifier with clean formatting
  const rawId = activeOrder?.orderNumber || activeOrder?.orderId || activeOrder?.id || "HN-48291";
  const formattedOrderId = rawId.startsWith('HN') && !rawId.includes('-')
    ? rawId.replace('HN', 'HN-')
    : rawId;

  // Dynamic Estimated Arrival date calculation
  const getEstimatedArrival = () => {
    if (activeOrder?.estimatedArrival) return activeOrder.estimatedArrival;
    try {
      const baseDate = activeOrder?.date ? new Date(activeOrder.date) : new Date();
      if (isNaN(baseDate.getTime())) {
        return "2–3 Working Days";
      }
      const est = new Date(baseDate);
      est.setDate(est.getDate() + 3);
      return est.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return "2–3 Working Days";
    }
  };
  const estimatedArrival = getEstimatedArrival();

  // Order date string
  const orderDate = activeOrder?.date || new Date().toLocaleDateString('en-GB', { 
    day: 'numeric', 
    month: 'short', 
    year: 'numeric' 
  });

  // Real items list (never substitute a fake placeholder wig)
  const items = Array.isArray(activeOrder?.items) ? activeOrder.items : [];

  const currencySymbol = activeOrder?.currencySymbol || '£';
  const subtotal = typeof activeOrder?.subtotal === 'number' 
    ? activeOrder.subtotal.toFixed(2) 
    : (activeOrder?.subtotal || '0.00');
  const shippingCost = typeof activeOrder?.shippingCost === 'number' && activeOrder.shippingCost > 0
    ? `${currencySymbol}${activeOrder.shippingCost.toFixed(2)}`
    : 'Free';
  const discount = activeOrder?.discount && Number(activeOrder.discount) > 0
    ? `- ${currencySymbol}${typeof activeOrder.discount === 'number' ? activeOrder.discount.toFixed(2) : activeOrder.discount}` 
    : null;
  const total = typeof activeOrder?.total === 'number'
    ? activeOrder.total.toFixed(2)
    : (activeOrder?.total || subtotal);

  const deliveryMethod = activeOrder?.deliveryMethod || 'Standard Tracked Delivery';
  const paymentMethod = activeOrder?.paymentMethod || 'Confirmed Payment';
  const paymentStatus = String(activeOrder?.paymentStatus || '').toLowerCase();
  const isAwaitingBankTransfer = paymentStatus.includes('awaiting');
  const customerName = activeOrder?.customer?.fullName || activeOrder?.client_name || 'Valued Client';
  const rawEmail = activeOrder?.customer?.email || activeOrder?.email || '';
  const customerEmail = rawEmail && rawEmail.toLowerCase() !== 'client@houseofnina.co.uk' ? rawEmail : '';
  const customerPhone = activeOrder?.customer?.phone || activeOrder?.phone || '';
  const addressParts = [
    activeOrder?.customer?.address || activeOrder?.customer?.line1,
    activeOrder?.customer?.city,
    activeOrder?.customer?.state,
    activeOrder?.customer?.postalCode || activeOrder?.customer?.postal_code,
    activeOrder?.customer?.country
  ].filter(Boolean);
  const customerAddress = addressParts.length > 0
    ? addressParts.join(', ')
    : 'Delivery address confirmed at checkout';

  const handleContinue = () => {
    if (onContinueShopping) onContinueShopping();
    else if (onClose) onClose();
  };

  const handleCopyOrderId = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(formattedOrderId);
      setCopiedOrderId(true);
      setTimeout(() => setCopiedOrderId(false), 2200);
    }
  };

  const handlePrint = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    printPortalDocument('hn-printing-receipt');
  };

  const handleSavePdf = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    downloadOrderPdf(
      {
        documentTitle: 'Official Order Receipt',
        orderNumber: formattedOrderId,
        date: orderDate,
        customer: {
          fullName: customerName,
          email: customerEmail,
          phone: customerPhone,
          address: activeOrder?.customer?.address || activeOrder?.customer?.line1 || '',
          city: activeOrder?.customer?.city || '',
          state: activeOrder?.customer?.state || '',
          postalCode: activeOrder?.customer?.postalCode || activeOrder?.customer?.postal_code || '',
          country: activeOrder?.customer?.country || ''
        },
        items,
        subtotal,
        shippingCost,
        discount,
        total,
        currencySymbol,
        paymentMethod,
        paymentStatus: isAwaitingBankTransfer ? 'Awaiting Bank Transfer' : 'Paid',
        deliveryMethod,
        estimatedArrival
      },
      `House-of-Nina-Receipt-${formattedOrderId}.pdf`
    );
  };

  const printableReceiptPortal = typeof document !== 'undefined'
    ? createPortal(
        <div id="hn-printable-receipt" aria-hidden="true">
          <div style={{ borderBottom: '2px solid #1A1412', paddingBottom: '14px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <div style={{ fontSize: '22px', fontWeight: 700, fontFamily: 'Georgia, serif', letterSpacing: '0.02em', color: '#1A1412' }}>
                House of Nina
              </div>
              <div style={{ fontSize: '11px', color: '#685C50', marginTop: '3px' }}>
                Official Order Receipt &bull; www.houseofnina.co.uk &bull; orders@houseofnina.co.uk
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8A7667', fontWeight: 700 }}>
                Order Reference
              </div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: '#1A1412' }}>{formattedOrderId}</div>
              <div style={{ fontSize: '11px', color: '#685C50' }}>{orderDate}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '22px', fontSize: '12px', color: '#24170F' }}>
            <div>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8A7667', fontWeight: 700, marginBottom: '4px' }}>
                Recipient &amp; Delivery Address
              </div>
              <div style={{ fontWeight: 700 }}>{customerName}</div>
              <div style={{ marginTop: '2px', lineHeight: 1.45 }}>{customerAddress}</div>
              {customerEmail && <div style={{ marginTop: '2px', color: '#5A483C' }}>{customerEmail}</div>}
              {customerPhone && <div style={{ marginTop: '2px', color: '#5A483C' }}>{customerPhone}</div>}
            </div>
            <div>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8A7667', fontWeight: 700, marginBottom: '4px' }}>
                Payment &amp; Dispatch
              </div>
              <div><strong>Payment Method:</strong> {paymentMethod}</div>
              <div style={{ marginTop: '3px' }}><strong>Status:</strong> {isAwaitingBankTransfer ? 'Awaiting Bank Transfer' : 'Paid'}</div>
              <div style={{ marginTop: '3px' }}><strong>Delivery:</strong> {deliveryMethod}</div>
              <div style={{ marginTop: '3px' }}><strong>Est. Arrival:</strong> {estimatedArrival}</div>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '18px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #D8CFC4', textAlign: 'left', color: '#685C50', fontSize: '11px', textTransform: 'uppercase' }}>
                <th style={{ padding: '8px 4px' }}>Item</th>
                <th style={{ padding: '8px 4px', textAlign: 'center' }}>Qty</th>
                <th style={{ padding: '8px 4px', textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={`print-item-${idx}`} style={{ borderBottom: '1px solid #EFE8DC' }}>
                  <td style={{ padding: '10px 4px' }}>
                    <div style={{ fontWeight: 600, color: '#1A1412' }}>{item.name}</div>
                    {(item.selectedVariant || item.selectedLength || item.selectedLace) && (
                      <div style={{ fontSize: '11px', color: '#685C50', marginTop: '2px' }}>
                        {[item.selectedVariant, item.selectedLength, item.selectedLace].filter(Boolean).join(' • ')}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '10px 4px', textAlign: 'center' }}>{item.quantity || 1}</td>
                  <td style={{ padding: '10px 4px', textAlign: 'right', fontWeight: 600 }}>
                    {currencySymbol}{(Number(item.price || 0) * (item.quantity || 1)).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ marginLeft: 'auto', width: '260px', fontSize: '12.5px', color: '#24170F' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span>Subtotal</span>
              <span>{currencySymbol}{subtotal}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span>Shipping</span>
              <span>{shippingCost}</span>
            </div>
            {discount && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: '#9E7A32' }}>
                <span>Discount</span>
                <span>{discount}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 4px', marginTop: '6px', borderTop: '1.5px solid #1A1412', fontWeight: 700, fontSize: '14px' }}>
              <span>{isAwaitingBankTransfer ? 'Total Due' : 'Total Paid'}</span>
              <span>{currencySymbol}{total}</span>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <div 
      className={`ribbon-success-backdrop ${isOpen ? 'open' : ''}`} 
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Order Confirmed: ${formattedOrderId}`}
    >
      {/* ── FULL-SCREEN GOLD CONFETTI CANVAS ── */}
      <canvas 
        ref={canvasRef} 
        className="ribbon-gold-confetti-canvas"
        aria-hidden="true"
      />

      {/* ── FLOATING LUXURY MODAL DIALOG (9:16 PROPORTION) ── */}
      {isOpen && (
        <div 
          className="ribbon-modal-window"
          onClick={(e) => e.stopPropagation()}
          role="document"
        >
        {/* Modal Close Button */}
        <button
          type="button"
          className="ribbon-modal-close-btn"
          onClick={onClose}
          aria-label="Close order confirmation modal"
        >
          <X size={18} strokeWidth={2} />
        </button>

        {/* Floating Auto-dismissing Confirmation Toast */}
        <div 
          className={`ribbon-email-toast ${showEmailToast ? 'visible' : 'hidden'}`}
          role="status"
          aria-live="polite"
        >
          <Mail size={13} strokeWidth={2} className="ribbon-toast-icon" />
          <span>Thank you! We'll email you the details.</span>
        </div>

        {/* 9:16 Visual Background */}
        <picture>
          <source srcSet="/images/house-of-nina-ribbon-mobile.webp" type="image/webp" />
          <img 
            src="/images/house-of-nina-ribbon-mobile.jpg" 
            alt="House of Nina satin ribbon wrapped around glossy dark hair" 
            className="ribbon-hero-img"
            onLoad={() => setIsImageLoaded(true)}
            loading="eager"
            fetchPriority="high"
            style={{
              opacity: isImageLoaded ? 1 : 0,
              transition: 'opacity 0.4s ease'
            }}
          />
        </picture>

        {/* Elegant Placeholder while image loads */}
        {!isImageLoaded && (
          <div style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#1C1614',
            zIndex: 4,
            gap: '12px'
          }}>
            <div style={{
              width: '28px',
              height: '28px',
              border: '2px solid rgba(197, 160, 89, 0.25)',
              borderTopColor: '#C5A059',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite'
            }} />
            <span style={{ fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#D4AF37', fontWeight: 600 }}>
              Preparing Order Confirmation...
            </span>
          </div>
        )}

        {/* Unified Ribbon Surface: Order Confirmed + Order No & Est. Arrival - Appears only after image is ready */}
        {isImageLoaded && (
          <>
            <div className="ribbon-unified-text-surface animate-ribbon-text">
              <h1 className="ribbon-serif-heading">
                Order Confirmed
              </h1>

              {/* 2 Columns with fine vertical divider */}
              <div className="ribbon-columns-container">
                <div className="ribbon-col-entry">
                  <span className="ribbon-val-text">{formattedOrderId}</span>
                  <span className="ribbon-lbl-text">ORDER NO.</span>
                </div>

                <div className="ribbon-divider-line" aria-hidden="true" />

                <div className="ribbon-col-entry">
                  <span className="ribbon-val-text">{estimatedArrival}</span>
                  <span className="ribbon-lbl-text">EST. ARRIVAL</span>
                </div>
              </div>
            </div>

            {/* Modal Action Footer directly within modal: View Order Details first, Continue Shopping second */}
            <div className="ribbon-modal-footer">
              <button
                type="button"
                className="ribbon-details-btn"
                onClick={() => setShowDetails(true)}
              >
                <FileText size={14} strokeWidth={1.8} />
                <span>View Order Details</span>
              </button>

              <button
                type="button"
                className="ribbon-continue-btn"
                onClick={handleContinue}
              >
                Continue Shopping
              </button>
            </div>
          </>
        )}
      </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          LUXURY ORDER DETAILS OVERLAY & MODAL SHEET (NO SPARKLES, NO ATELIER)
          ══════════════════════════════════════════════════════════════════════ */}
      {showDetails && (
        <div 
          className="order-details-overlay open"
          onClick={() => setShowDetails(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Order Details for ${formattedOrderId}`}
        >
          <div 
            className="order-details-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            {/* STICKY LUXURY HEADER */}
            <div className="order-details-header">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span className="order-details-status-pill">
                    <Check size={11} strokeWidth={2.5} />
                    <span>{isAwaitingBankTransfer ? 'Awaiting Bank Transfer ? Order Reserved' : 'Payment Confirmed ? Processing'}</span>
                  </span>
                </div>
                <h2 style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: '22px',
                  margin: '4px 0 2px',
                  color: '#24170F',
                  fontWeight: 600
                }}>
                  Order Details
                </h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '13px', color: '#5A4335', fontWeight: 600 }}>
                    {formattedOrderId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyOrderId}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: copiedOrderId ? '#2E7D32' : '#8A7667',
                      cursor: 'pointer',
                      fontSize: '11px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: 0
                    }}
                    title="Copy Order Reference"
                  >
                    {copiedOrderId ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedOrderId ? 'Copied' : 'Copy'}</span>
                  </button>
                  <span style={{ fontSize: '12px', color: '#8A7667' }}>•</span>
                  <span style={{ fontSize: '12px', color: '#8A7667' }}>{orderDate}</span>
                </div>
              </div>

              <button
                type="button"
                className="order-details-close-btn"
                onClick={() => setShowDetails(false)}
                aria-label="Close Order Details"
              >
                <X size={18} strokeWidth={2} />
              </button>
            </div>

            {/* SCROLLABLE CONTENT BODY */}
            <div className="order-details-body">
              {/* BLOCK 1: ITEMS IN PARCEL */}
              <div className="order-details-card-block">
                <div className="order-details-block-title">
                  <Package size={13} />
                  <span>Items in Your Parcel ({items.length})</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {items.map((item, idx) => {
                    const itemName = item.name || item.productName || 'Signature Unit';
                    const specs = [
                      item.selectedLength,
                      item.selectedLace,
                      item.selectedVariant,
                      item.selectedDensity
                    ].filter(Boolean).join(' • ');

                    const priceFormatted = typeof item.price === 'number'
                      ? `${currencySymbol}${item.price}`
                      : (item.price || `${currencySymbol}495`);

                    return (
                      <div key={item.id || idx} className="order-details-item-row">
                        <img 
                          src={item.image || '/images/house-of-nina-ribbon-mobile.webp'} 
                          alt={itemName}
                          className="order-details-item-img" 
                        />
                        <div className="order-details-item-info">
                          <h3 className="order-details-item-name">{itemName}</h3>
                          {specs && (
                            <p className="order-details-item-meta">{specs}</p>
                          )}
                          <div className="order-details-item-price-row">
                            <span style={{ color: '#8A7667' }}>Qty: {item.quantity || 1}</span>
                            <span style={{ fontWeight: 700, color: '#24170F' }}>{priceFormatted}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* BLOCK 2: DELIVERY & ARRIVAL */}
              <div className="order-details-card-block">
                <div className="order-details-block-title">
                  <MapPin size={13} />
                  <span>Delivery & Arrival</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                  <div>
                    <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8A7667', fontWeight: 600 }}>
                      Recipient & Destination
                    </span>
                    <p style={{ margin: '3px 0 0', fontSize: '13px', fontWeight: 600, color: '#24170F' }}>
                      {customerName}
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#5A483C', lineHeight: 1.4 }}>
                      {customerAddress}
                    </p>
                    {customerEmail && (
                      <p style={{ margin: '3px 0 0', fontSize: '11.5px', color: '#8A7667' }}>
                        {customerEmail}
                      </p>
                    )}
                  </div>

                  <div>
                    <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8A7667', fontWeight: 600 }}>
                      Dispatch Method & ETA
                    </span>
                    <p style={{ margin: '3px 0 0', fontSize: '13px', fontWeight: 600, color: '#24170F' }}>
                      {deliveryMethod}
                    </p>
                    <div style={{ 
                      marginTop: '6px', 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '5px',
                      background: 'rgba(212, 175, 55, 0.12)',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: '1px solid rgba(212, 175, 55, 0.28)'
                    }}>
                      <Calendar size={12} color="#947120" />
                      <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#684E13' }}>
                        Est. Arrival: {estimatedArrival}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* BLOCK 3: PAYMENT & PRICE BREAKDOWN */}
              <div className="order-details-card-block">
                <div className="order-details-block-title">
                  <CreditCard size={13} />
                  <span>Payment & Financial Summary</span>
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8A7667', fontWeight: 600 }}>
                    Payment Method
                  </span>
                  <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#24170F', fontWeight: 600 }}>
                    {paymentMethod}
                  </p>
                  {paymentMethod.toLowerCase().includes('bank') && (
                    <div style={{ marginTop: '8px', padding: '10px 12px', background: '#FAF7F2', borderRadius: '8px', border: '1px solid #E8DBD0', fontSize: '11px', color: 'var(--color-deep-espresso)' }}>
                      <strong style={{ display: 'block', marginBottom: '4px', fontSize: '11.5px' }}>House of Nina Bank Transfer Details:</strong>
                      <div>Beneficiary: <strong>HOUSEOFNINA LTD</strong></div>
                      <div>Bank: <strong>Monzo Bank</strong> • Sort Code: <strong>04-00-05</strong> • Account: <strong>71990144</strong></div>
                      <div style={{ marginTop: '2px' }}>IBAN: <strong>GB23 MONZ 0400 0571 9901 44</strong></div>
                    </div>
                  )}
                </div>

                <div className="order-details-summary-row">
                  <span>Subtotal</span>
                  <span>{currencySymbol}{subtotal}</span>
                </div>

                <div className="order-details-summary-row">
                  <span>Shipping & Handling</span>
                  <span style={{ color: '#2E7D32', fontWeight: 600 }}>{shippingCost}</span>
                </div>

                {discount && (
                  <div className="order-details-summary-row">
                    <span>Privilege Promo Discount</span>
                    <span style={{ color: '#C2410C', fontWeight: 600 }}>{discount}</span>
                  </div>
                )}

                <div className="order-details-summary-row order-details-summary-total">
                  <span>{isAwaitingBankTransfer ? 'Total Due (Bank Transfer)' : 'Total Paid'}</span>
                  <span>{currencySymbol}{total}</span>
                </div>
              </div>
            </div>

            {/* STICKY FOOTER ACTIONS */}
            <div className="order-details-footer">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="order-details-print-btn"
                  onClick={handleSavePdf}
                >
                  <Download size={14} />
                  <span>Save PDF</span>
                </button>
                <button
                  type="button"
                  className="order-details-print-btn"
                  onClick={handlePrint}
                >
                  <Printer size={14} />
                  <span>Print</span>
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  className="order-details-secondary-btn"
                  onClick={() => setShowDetails(false)}
                >
                  Back to Confirmation
                </button>

                <button
                  type="button"
                  className="order-details-primary-btn"
                  onClick={handleContinue}
                >
                  <span>Continue Shopping</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {printableReceiptPortal}
    </div>
  );
}
