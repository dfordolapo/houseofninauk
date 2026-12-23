import React, { useState, useEffect } from 'react';
import { X, Search, CheckCircle2, Clock, Truck, MapPin, ExternalLink, AlertCircle, Package, Copy, Check, FileText } from 'lucide-react';
import { lookupOrderByReference, lookupOrdersByEmail } from '../lib/supabase';
import { useScrollLock } from '../lib/scrollLock';
import { useSwipeToClose, ModalDragHandle } from '../lib/useSwipeToClose';

function normalizeStatus(rawStatus) {
  const s = String(rawStatus || 'confirmed').trim().toLowerCase();
  if (s.includes('deliver')) return 'delivered';
  if (s.includes('ship') || s.includes('dispatch') || s.includes('transit')) return 'shipped';
  if (s.includes('process') || s.includes('prepar') || s.includes('pack') || s.includes('craft')) return 'processing';
  if (s.includes('cancel') || s.includes('refund')) return 'cancelled';
  if (s.includes('pend') || s.includes('await')) return 'pending';
  return 'confirmed';
}

function getStatusMeta(status) {
  switch (status) {
    case 'delivered':
      return { label: 'Delivered', color: '#2E7D32', stepIndex: 4 };
    case 'shipped':
      return { label: 'Dispatched', color: '#B08D57', stepIndex: 3 };
    case 'processing':
      return { label: 'Preparing Order', color: '#B08D57', stepIndex: 2 };
    case 'cancelled':
      return { label: 'Cancelled', color: '#B42318', stepIndex: 0 };
    case 'pending':
      return { label: 'Awaiting Confirmation', color: '#8C8074', stepIndex: 1 };
    default:
      return { label: 'Confirmed', color: '#2E7D32', stepIndex: 1 };
  }
}

function formatItemSummary(items) {
  if (!Array.isArray(items) || items.length === 0) return 'House of Nina Order';
  const first = items[0];
  const base = first?.name || first?.productName || 'House of Nina Item';
  return items.length > 1 ? `${base} (+${items.length - 1} more)` : base;
}

function getCourierTrackingUrl(courier, trackingNumber) {
  const code = encodeURIComponent(String(trackingNumber || '').trim());
  const c = String(courier || '').toLowerCase();
  if (!code) return '';
  if (c.includes('dhl')) return `https://www.dhl.com/gb-en/home/tracking/tracking-express.html?submit=1&tracking-id=${code}`;
  if (c.includes('dpd')) return `https://track.dpd.co.uk/parcels/${code}`;
  if (c.includes('evri') || c.includes('hermes')) return `https://www.evri.com/track/parcel/${code}`;
  if (c.includes('ups')) return `https://www.ups.com/track?tracknum=${code}`;
  if (c.includes('fedex')) return `https://www.fedex.com/fedextrack/?trknbr=${code}`;
  if (c.includes('parcelforce')) return `https://www.parcelforce.com/track-trace?trackNumber=${code}`;
  if (c.includes('yodel')) return `https://www.yodel.co.uk/tracking/${code}`;
  if (c.includes('royal mail')) return `https://www.royalmail.com/track-your-item#/tracking-results/${code}`;
  return `https://www.17track.net/en/track?nums=${code}`;
}

export default function TrackOrderModal({ isOpen, onClose, initialReference = '', initialMode = 'track', onViewReceipt }) {
  const [orderQuery, setOrderQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeOrder, setActiveOrder] = useState(null);
  const [copiedField, setCopiedField] = useState('');
  const [recentOrders, setRecentOrders] = useState([]);
  const [emailLookupNotice, setEmailLookupNotice] = useState('');
  useScrollLock(isOpen);
  const { dragHandleProps, sheetStyle, backdropStyle, isDragging } = useSwipeToClose({ isOpen, onClose });

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const loadDeviceOrders = () => {
      try {
        const stored = JSON.parse(localStorage.getItem('house_of_nina_client_orders') || '[]');
        const lastRaw = localStorage.getItem('hn_last_confirmed_order');
        const last = lastRaw ? JSON.parse(lastRaw) : null;
        const list = Array.isArray(stored) ? [...stored] : [];
        if (last && (last.orderNumber || last.id)) {
          const lastRef = String(last.orderNumber || last.id).toUpperCase();
          if (!list.some(o => String(o?.orderNumber || o?.id || '').toUpperCase() === lastRef)) {
            list.unshift(last);
          }
        }
        const cleaned = list.filter(o => o && (o.orderNumber || o.id));
        if (!cancelled) setRecentOrders(cleaned);

        // Live-refresh saved device orders from Supabase so healed details & dispatch statuses stay current
        cleaned.slice(0, 6).forEach((ord) => {
          const ref = String(ord.orderNumber || ord.id || '').trim();
          if (!ref) return;
          lookupOrderByReference(ref).then(({ data, error }) => {
            if (cancelled || error || !data) return;
            const addrObj = data.shipping_address && typeof data.shipping_address === 'object' ? data.shipping_address : {};
            const refreshed = {
              ...ord,
              orderNumber: data.reference || ref,
              status: normalizeStatus(data.fulfillment_status),
              paymentMethod: data.payment_method || ord.paymentMethod,
              paymentStatus: data.payment_status || ord.paymentStatus,
              trackingNumber: data.tracking_number || ord.trackingNumber || '',
              courier: data.courier || data.shipping_method || ord.courier || '',
              customer: {
                ...(ord.customer || {}),
                fullName: data.client_name || addrObj.fullName || ord.customer?.fullName || '',
                email: data.email || addrObj.email || ord.customer?.email || '',
                phone: data.phone || addrObj.phone || ord.customer?.phone || '',
                address: addrObj.address || addrObj.line1 || ord.customer?.address || '',
                city: addrObj.city || ord.customer?.city || '',
                state: addrObj.state || ord.customer?.state || '',
                postalCode: addrObj.postalCode || addrObj.postal_code || ord.customer?.postalCode || '',
                country: addrObj.country || ord.customer?.country || 'United Kingdom'
              },
              items: Array.isArray(data.cart_items) && data.cart_items.length > 0 ? data.cart_items : (ord.items || []),
              subtotal: data.subtotal !== undefined && data.subtotal !== null ? Number(data.subtotal) : ord.subtotal,
              shippingCost: data.shipping_fee !== undefined && data.shipping_fee !== null ? Number(data.shipping_fee) : ord.shippingCost,
              total: data.total_amount !== undefined && data.total_amount !== null ? Number(data.total_amount) : ord.total
            };
            setRecentOrders(prev => {
              const next = prev.map(item =>
                String(item?.orderNumber || item?.id || '').toUpperCase() === ref.toUpperCase() ? refreshed : item
              );
              try { localStorage.setItem('house_of_nina_client_orders', JSON.stringify(next)); } catch {}
              return next;
            });
          }).catch(() => {});
        });
      } catch {
        if (!cancelled) setRecentOrders([]);
      }
    };

    loadDeviceOrders();
    window.addEventListener('house_of_nina_client_orders_updated', loadDeviceOrders);
    return () => {
      cancelled = true;
      window.removeEventListener('house_of_nina_client_orders_updated', loadDeviceOrders);
    };
  }, [isOpen]);

  const runLookup = async (rawInput) => {
    const raw = String(rawInput || '').trim();
    if (!raw) {
      setErrorMessage("You'll find your HN code in your confirmation email.");
      setActiveOrder(null);
      setHasSearched(false);
      return;
    }

    setIsSearching(true);
    setHasSearched(true);
    setErrorMessage('');
    setEmailLookupNotice('');
    setActiveOrder(null);

    // Email lookup: recover all orders placed under this email across any device/browser
    if (raw.includes('@')) {
      try {
        const { data: emailOrders, error: emailErr } = await lookupOrdersByEmail(raw);
        if (!emailErr && Array.isArray(emailOrders) && emailOrders.length > 0) {
          const mapped = emailOrders.map((data) => {
            const addrObj = data.shipping_address && typeof data.shipping_address === 'object' ? data.shipping_address : {};
            return {
              id: data.reference,
              orderNumber: data.reference,
              date: data.created_at
                ? new Date(data.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                : '',
              createdAt: data.created_at || '',
              status: normalizeStatus(data.fulfillment_status),
              paymentMethod: data.payment_method || 'Confirmed Payment',
              paymentStatus: data.payment_status || 'Paid',
              trackingNumber: data.tracking_number || '',
              courier: data.courier || data.shipping_method || '',
              deliveryMethod: data.shipping_method || data.courier || 'Standard Tracked Delivery',
              customer: {
                fullName: data.client_name || addrObj.fullName || '',
                email: data.email || addrObj.email || '',
                phone: data.phone || addrObj.phone || '',
                address: addrObj.address || addrObj.line1 || '',
                city: addrObj.city || '',
                state: addrObj.state || '',
                postalCode: addrObj.postalCode || addrObj.postal_code || '',
                country: addrObj.country || 'United Kingdom'
              },
              items: Array.isArray(data.cart_items) ? data.cart_items : [],
              subtotal: Number(data.subtotal || 0),
              shippingCost: Number(data.shipping_fee || 0),
              total: Number(data.total_amount || 0),
              currencySymbol: '£'
            };
          });

          setRecentOrders((prev) => {
            const byRef = new Map(mapped.map((m) => [String(m.orderNumber).toUpperCase(), m]));
            (prev || []).forEach((p) => {
              const k = String(p?.orderNumber || p?.id || '').toUpperCase();
              if (k && !byRef.has(k)) byRef.set(k, p);
            });
            const merged = [...byRef.values()];
            try {
              localStorage.setItem('house_of_nina_client_orders', JSON.stringify(merged));
            } catch {}
            return merged;
          });
          setHasSearched(false);
          setEmailLookupNotice(`Found ${mapped.length} ${mapped.length === 1 ? 'order' : 'orders'} for ${raw.trim().toLowerCase()}.`);
          return;
        }
        setErrorMessage('No orders found for that email address yet. Check your spelling or enter your HN reference.');
      } catch {
        setErrorMessage('Could not check orders right now. Please try again.');
      } finally {
        setIsSearching(false);
      }
      return;
    }

    const normalizedQuery = raw.replace(/^#/, '').trim().toUpperCase();

    try {
      // 1. Check authoritative Supabase cloud orders table
      try {
        const { data, error } = await lookupOrderByReference(normalizedQuery);
        if (data && !error) {
          const addrObj = data.shipping_address && typeof data.shipping_address === 'object' ? data.shipping_address : {};
          setActiveOrder({
            orderNumber: data.reference,
            status: normalizeStatus(data.fulfillment_status),
            itemTitle: formatItemSummary(data.cart_items),
            trackingNumber: data.tracking_number || '',
            courierName: data.courier || data.shipping_method || '',
            paymentStatus: data.payment_status || '',
            createdAt: data.created_at || '',
            receiptData: {
              id: data.reference,
              orderNumber: data.reference,
              date: data.created_at
                ? new Date(data.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                : '',
              customer: {
                fullName: data.client_name || addrObj.fullName || '',
                email: data.email || addrObj.email || '',
                phone: data.phone || addrObj.phone || '',
                address: addrObj.address || addrObj.line1 || '',
                city: addrObj.city || '',
                state: addrObj.state || '',
                postalCode: addrObj.postalCode || addrObj.postal_code || '',
                country: addrObj.country || 'United Kingdom'
              },
              items: Array.isArray(data.cart_items) ? data.cart_items : [],
              subtotal: Number(data.subtotal || 0),
              shippingCost: Number(data.shipping_fee || 0),
              total: Number(data.total_amount || 0),
              paymentMethod: data.payment_method || 'Confirmed Payment',
              paymentStatus: data.payment_status || 'Paid',
              deliveryMethod: data.shipping_method || data.courier || 'Standard Tracked Delivery',
              currencySymbol: '£'
            }
          });
          return;
        }
      } catch (err) {
        console.warn('[House of Nina] Order lookup notice:', err);
      }

      // 2. Check Admin & Client local storage (strict exact reference match only)
      try {
        const adminOrders = JSON.parse(localStorage.getItem('house_of_nina_admin_orders_v3') || '[]');
        const clientOrders = JSON.parse(localStorage.getItem('house_of_nina_client_orders') || '[]');
        const combined = [
          ...(Array.isArray(adminOrders) ? adminOrders : []),
          ...(Array.isArray(clientOrders) ? clientOrders : [])
        ];
        const match = combined.find((o) => {
          const ref = String(o?.orderNumber || o?.reference || o?.id || '').replace(/^#/, '').trim().toUpperCase();
          return ref && ref === normalizedQuery;
        });
        if (match) {
          setActiveOrder({
            orderNumber: match.orderNumber || match.reference || match.id,
            status: normalizeStatus(match.status || match.fulfillment_status),
            itemTitle: formatItemSummary(match.items || match.cart_items),
            trackingNumber: match.trackingNumber || match.tracking_number || '',
            courierName: match.courier || match.shippingMethod || match.deliveryMethod || '',
            paymentStatus: match.paymentStatus || match.payment_status || '',
            createdAt: match.date || match.createdAt || '',
            receiptData: match
          });
          return;
        }
      } catch {}

      // 3. No matching real order found
      setErrorMessage('Double-check the HN reference in your confirmation email and try again.');
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage('');
    if (initialReference && String(initialReference).trim()) {
      const cleanRef = String(initialReference).trim();
      setOrderQuery(cleanRef);
      runLookup(cleanRef);
    } else {
      setHasSearched(false);
      setActiveOrder(null);
      setOrderQuery('');
    }
  }, [isOpen, initialReference, initialMode]);

  if (!isOpen) return null;

  const handleSearch = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    await runLookup(orderQuery);
  };

  const handleCopyText = (text, fieldKey) => {
    if (!text) return;
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(String(text));
      } else {
        const el = document.createElement('textarea');
        el.value = String(text);
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedField(fieldKey);
      setTimeout(() => setCopiedField(''), 1800);
    } catch { }
  };

  const statusMeta = activeOrder ? getStatusMeta(activeOrder.status) : null;
  const stepIndex = statusMeta?.stepIndex ?? 0;

  return (
    <div
      className={`modal-backdrop ${isOpen ? 'open' : ''}`}
      onClick={onClose}
      style={{ zIndex: 9999, ...backdropStyle }}
    >
      <div
        className="modal-dialog track-dialog hn-modal-enter"
        style={sheetStyle}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Track Your Order"
      >
        <ModalDragHandle dragHandleProps={dragHandleProps} isDragging={isDragging} />

        {/* HEADER */}
        <div className="track-header" {...dragHandleProps}>
          <div>
            <h2 className="track-title">{initialMode === 'orders' ? 'My Orders' : 'Track Your Order'}</h2>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close Tracking Modal"
            style={{ position: 'static', margin: 0, width: '36px', height: '36px' }}
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* SEARCH FORM */}
        <div className="track-search-bar">
          <form onSubmit={handleSearch} className="track-search-form">
            <div className="track-search-input-wrap">
              <Search
                size={15}
                color="#8C8074"
                style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                value={orderQuery}
                onChange={(e) => {
                  setOrderQuery(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="Order ref (HN-1234) or email"
                className="track-search-input"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="btn-primary-editorial track-search-btn"
            >
              {isSearching ? 'Checking...' : (orderQuery.includes('@') ? 'Find Orders' : 'Track Order')}
            </button>
          </form>
          {emailLookupNotice && (
            <div style={{ marginTop: '8px', fontSize: '11.5px', color: '#2E7D32', fontWeight: 600 }}>
              {emailLookupNotice}
            </div>
          )}
        </div>

        {/* TRACKING PROGRESS CONTENT */}
        <div className="track-body">
          {/* INITIAL STATE BEFORE SEARCH */}
          {!hasSearched && !errorMessage && !activeOrder && (
            recentOrders.length > 0 ? (
              <div style={{ padding: '14px 4px 8px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#8C8074', marginBottom: '10px' }}>
                  Your Previous Orders ({recentOrders.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {recentOrders.slice(0, 8).map((ord) => {
                    const ref = ord.orderNumber || ord.id;
                    const sym = ord.currencySymbol || '£';
                    const totalVal = typeof ord.total === 'number' ? ord.total.toFixed(2) : (ord.total || '0.00');
                    return (
                      <div
                        key={ref}
                        style={{
                          padding: '12px 14px',
                          borderRadius: '12px',
                          backgroundColor: '#FAF8F5',
                          border: '1px solid var(--color-border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          flexWrap: 'wrap'
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '13px', color: 'var(--color-deep-espresso)' }}>{ref}</strong>
                            <span style={{ fontSize: '11px', color: '#7A6E62' }}>{ord.date || ''}</span>
                          </div>
                          <div style={{ fontSize: '12px', color: '#5A483C', marginTop: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {formatItemSummary(ord.items || ord.cart_items)} &bull; <strong>{sym}{totalVal}</strong>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={() => {
                              setOrderQuery(ref);
                              runLookup(ref);
                            }}
                            style={{
                              padding: '6px 11px',
                              borderRadius: '8px',
                              border: 'none',
                              backgroundColor: 'var(--color-deep-espresso)',
                              color: '#FFFFFF',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            Track
                          </button>
                          {onViewReceipt && (
                            <button
                              type="button"
                              onClick={() => onViewReceipt(ord)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: '1px solid var(--color-border)',
                                backgroundColor: '#FFFFFF',
                                color: 'var(--color-deep-espresso)',
                                fontSize: '11.5px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <FileText size={12} />
                              <span>Receipt</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--color-espresso-muted)' }}>
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(235, 219, 197, 0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 14px auto',
                  color: '#8C8074'
                }}>
                  <Package size={24} strokeWidth={1.6} />
                </div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', color: 'var(--color-deep-espresso)', marginBottom: '6px' }}>
                  {initialMode === 'orders' ? 'No Orders Placed Yet' : 'Live Order Status'}
                </h3>
                <p style={{ fontSize: '12.5px', color: '#7A6E62', maxWidth: '460px', margin: '0 auto', lineHeight: 1.5, textWrap: 'balance' }}>
                  {initialMode === 'orders'
                    ? 'Orders you place will appear here automatically. You can also enter an HN reference above to track an order from another device.'
                    : 'Enter the order reference from your confirmation email to see live progress and dispatch details.'}
                </p>
              </div>
            )
          )}

          {/* INVALID / NOT FOUND ERROR STATE */}
          {errorMessage && !isSearching && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--color-espresso-muted)' }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#FDF2F2',
                border: '1px solid #F5C2C2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 14px auto',
                color: '#B42318'
              }}>
                <AlertCircle size={24} strokeWidth={1.7} />
              </div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', color: 'var(--color-deep-espresso)', marginBottom: '8px' }}>
                {hasSearched ? 'Order not found' : 'Enter an order reference'}
              </h3>
              <p style={{ fontSize: '12.5px', color: '#B42318', maxWidth: '460px', margin: '0 auto', lineHeight: 1.5, textWrap: 'balance' }}>
                {errorMessage}
              </p>
            </div>
          )}

          {/* LIVE ORDER RESULT */}
          {activeOrder && !isSearching && (
            <div>
              {/* Order Meta Box */}
              <div className="track-order-card">
                <div className="track-order-card-header">
                  <div>
                    <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8C8074', fontWeight: 600, display: 'block' }}>
                      Order Reference
                    </span>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <h3 className="track-order-card-id">#{activeOrder.orderNumber}</h3>
                      <button
                        type="button"
                        aria-label="Copy order reference"
                        title="Copy order reference"
                        onClick={() => handleCopyText(activeOrder.orderNumber, 'order')}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          padding: '3px 6px',
                          borderRadius: '6px',
                          border: '1px solid rgba(28, 22, 20, 0.14)',
                          background: '#FAF8F5',
                          color: copiedField === 'order' ? '#2E7D32' : '#7A6E62',
                          fontSize: '10.5px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {copiedField === 'order' ? <Check size={11} /> : <Copy size={11} />}
                        <span>{copiedField === 'order' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  <span className="track-order-status-badge">
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: statusMeta.color }} />
                    {statusMeta.label}
                  </span>
                </div>

                <div className="track-order-card-desc">{activeOrder.itemTitle}</div>

                {activeOrder.courierName && (
                  <div className="track-order-card-est">
                    <Clock size={12} color="#8C8074" />
                    <span>Delivery: {activeOrder.courierName}</span>
                  </div>
                )}
              </div>

              {activeOrder.status === 'cancelled' ? (
                <div style={{ padding: '14px', borderRadius: '10px', background: '#FDF2F2', border: '1px solid #F5C2C2', color: '#B42318', fontSize: '12.5px', lineHeight: 1.5 }}>
                  This order has been marked as <strong>Cancelled</strong>. Please contact us if you need assistance.
                </div>
              ) : (
                <div className="track-timeline">
                  <div className="track-timeline-line" />

                  {/* Step 1: Order Placed / Confirmed */}
                  <div className="track-timeline-step" style={{ opacity: stepIndex >= 1 ? 1 : 0.45 }}>
                    <div className="track-step-dot" style={{ backgroundColor: stepIndex >= 1 ? '#2E7D32' : '#E0D6C8', color: stepIndex >= 1 ? '#FFFFFF' : '#8C8074' }}>
                      <CheckCircle2 size={13} />
                    </div>
                    <div>
                      <strong className="track-step-title">
                        {activeOrder.status === 'pending' ? 'Order Received (Pending Confirmation)' : 'Order Confirmed'}
                      </strong>
                      <span className="track-step-desc">
                        Your order has been logged in our system.
                      </span>
                    </div>
                  </div>

                  {/* Step 2: Preparing / Processing */}
                  <div className="track-timeline-step" style={{ opacity: stepIndex >= 2 ? 1 : 0.45 }}>
                    <div
                      className="track-step-dot"
                      style={{
                        backgroundColor: stepIndex > 2 ? '#2E7D32' : stepIndex === 2 ? '#C7A46A' : '#E0D6C8',
                        color: stepIndex >= 2 ? '#FFFFFF' : '#8C8074',
                        boxShadow: stepIndex === 2 ? '0 0 0 3px rgba(199, 164, 106, 0.25)' : 'none'
                      }}
                    >
                      <CheckCircle2 size={13} />
                    </div>
                    <div>
                      <strong className="track-step-title">Preparing &amp; Quality Check</strong>
                      <span className="track-step-desc">
                        {stepIndex >= 2 ? 'Your unit is being prepared and inspected for dispatch.' : 'Pending preparation in studio.'}
                      </span>
                    </div>
                  </div>

                  {/* Step 3: Dispatched */}
                  <div className="track-timeline-step" style={{ opacity: stepIndex >= 3 ? 1 : 0.45 }}>
                    <div
                      className="track-step-dot"
                      style={{
                        backgroundColor: stepIndex > 3 ? '#2E7D32' : stepIndex === 3 ? '#C7A46A' : '#E0D6C8',
                        color: stepIndex >= 3 ? '#FFFFFF' : '#8C8074',
                        boxShadow: stepIndex === 3 ? '0 0 0 3px rgba(199, 164, 106, 0.25)' : 'none'
                      }}
                    >
                      <Truck size={12} />
                    </div>
                    <div>
                      <strong className="track-step-title">Dispatched</strong>
                      <span className="track-step-desc">
                        {activeOrder.trackingNumber
                          ? <>
                              {activeOrder.courierName ? <>{activeOrder.courierName} • </> : null}
                              Tracking: <strong>{activeOrder.trackingNumber}</strong>
                            </>
                          : stepIndex >= 3
                            ? (activeOrder.courierName ? `Handed over to ${activeOrder.courierName}.` : 'Handed over to courier.')
                            : 'Delivery company and tracking number will appear once dispatched.'}
                      </span>
                    </div>
                  </div>

                  {/* Step 4: Delivered */}
                  <div className="track-timeline-step" style={{ opacity: stepIndex >= 4 ? 1 : 0.45 }}>
                    <div className="track-step-dot" style={{ backgroundColor: stepIndex >= 4 ? '#2E7D32' : '#E0D6C8', color: stepIndex >= 4 ? '#FFFFFF' : '#8C8074' }}>
                      <MapPin size={12} />
                    </div>
                    <div>
                      <strong className="track-step-title">Delivered</strong>
                      <span className="track-step-desc">
                        {stepIndex >= 4 ? 'Order delivered.' : 'Awaiting delivery confirmation.'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Real Dispatch & Tracking Details Box (prefilled from Admin dispatch data) */}
              {(activeOrder.trackingNumber || activeOrder.courierName) && (
                <div className="track-courier-card" style={{ alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: '1 1 180px' }}>
                    {activeOrder.courierName && (
                      <div>
                        <span style={{ fontSize: '10px', color: '#8C8074', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, display: 'block', marginBottom: '2px' }}>
                          Delivery Company
                        </span>
                        <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-deep-espresso)' }}>
                          {activeOrder.courierName}
                        </div>
                      </div>
                    )}
                    {activeOrder.trackingNumber && (
                      <div>
                        <span style={{ fontSize: '10px', color: '#8C8074', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, display: 'block', marginBottom: '2px' }}>
                          Tracking Number
                        </span>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-deep-espresso)', fontFamily: 'monospace' }}>
                            {activeOrder.trackingNumber}
                          </div>
                          <button
                            type="button"
                            aria-label="Copy tracking number"
                            title="Copy tracking number"
                            onClick={() => handleCopyText(activeOrder.trackingNumber, 'tracking')}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              padding: '3px 6px',
                              borderRadius: '6px',
                              border: '1px solid rgba(28, 22, 20, 0.14)',
                              background: '#FAF8F5',
                              color: copiedField === 'tracking' ? '#2E7D32' : '#7A6E62',
                              fontSize: '10.5px',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            {copiedField === 'tracking' ? <Check size={11} /> : <Copy size={11} />}
                            <span>{copiedField === 'tracking' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {activeOrder.trackingNumber && (
                    <a
                      href={getCourierTrackingUrl(activeOrder.courierName, activeOrder.trackingNumber)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline-editorial track-courier-btn"
                    >
                      <span>Track Parcel</span>
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              )}

              {onViewReceipt && activeOrder.receiptData && (
                <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => onViewReceipt(activeOrder.receiptData)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-border)',
                      backgroundColor: '#FAF8F5',
                      color: 'var(--color-deep-espresso)',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <FileText size={13} />
                    <span>View / Print Receipt</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="track-footer">
          <div className="track-footer-help">
            <span>Need assistance?</span>
            <a
              href="mailto:orders@houseofnina.co.uk"
              style={{ color: 'var(--color-deep-espresso)', fontWeight: 600, textDecoration: 'none' }}
            >
              orders@houseofnina.co.uk
            </a>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '7px 14px',
              background: 'none',
              border: '1px solid var(--color-border-light)',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--color-deep-espresso)',
              cursor: 'pointer'
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
