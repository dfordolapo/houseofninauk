import React, { useState, useEffect } from 'react';
import { X, Star, Heart, Send, Check, CheckCircle2, ShoppingBag } from 'lucide-react';
import { fetchReviewsFromDb, submitReviewInDb } from '../lib/supabase';
import { getStoredLocation, subscribeToLocation, SUPPORTED_LOCATIONS } from '../lib/location';
import { useScrollLock } from '../lib/scrollLock';
import { useSwipeToClose, ModalDragHandle } from '../lib/useSwipeToClose';

export default function LookReviewsModal({
  isOpen,
  onClose,
  post,
  onQuickView,
  onAddToCart
}) {
  const [reviews, setReviews] = useState([]);
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [isLiked, setIsLiked] = useState(false);
  const [successMessage, setSuccessMessage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [locationName, setLocationName] = useState(() => (getStoredLocation() || SUPPORTED_LOCATIONS[0]).name);
  useScrollLock(isOpen);
  const { dragHandleProps, sheetStyle, backdropStyle, isDragging } = useSwipeToClose({ isOpen, onClose });

  useEffect(() => subscribeToLocation(() => {
    setLocationName((getStoredLocation() || SUPPORTED_LOCATIONS[0]).name);
  }), []);

  // Initialize or update reviews whenever post/product changes
  useEffect(() => {
    if (post) {
      const storageKey = `house_of_nina_reviews_${post.id}`;
      let storedList = null;
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) storedList = JSON.parse(raw);
      } catch (e) {
        console.warn('Failed to parse stored reviews', e);
      }

      const localReviews = Array.isArray(storedList)
        ? storedList.filter(r => r && !String(r.id || '').startsWith('default-'))
        : [];
      setReviews(localReviews);
      setSuccessMessage(false);
      setReviewText('');
      setAuthorName('');

      fetchReviewsFromDb({ productId: post.id, statuses: ['featured'] })
        .then(({ data }) => {
          if (!Array.isArray(data) || data.length === 0) return;
          setReviews(prev => {
            const ids = new Set(data.map(r => r.id));
            const approved = data.map(r => ({
              ...r,
              author: r.author || r.client,
              time: r.time || r.date,
              verified: true
            }));
            return [...approved, ...prev.filter(r => !ids.has(r.id))];
          });
        })
        .catch(() => {});
    }
  }, [post]);

  // Listen for admin review approvals to refresh live comments dynamically
  useEffect(() => {
    const handleApproved = () => {
      if (!post) return;
      try {
        const raw = localStorage.getItem(`house_of_nina_reviews_${post.id}`);
        if (raw) setReviews(JSON.parse(raw));
      } catch (e) {}
      fetchReviewsFromDb({ productId: post.id, statuses: ['featured'] })
        .then(({ data }) => {
          if (!Array.isArray(data) || data.length === 0) return;
          setReviews(prev => {
            const ids = new Set(data.map(r => r.id));
            return [...data.map(r => ({ ...r, author: r.author || r.client, verified: true })), ...prev.filter(r => !ids.has(r.id))];
          });
        })
        .catch(() => {});
    };
    window.addEventListener('house_of_nina_review_approved', handleApproved);
    return () => window.removeEventListener('house_of_nina_review_approved', handleApproved);
  }, [post]);

  if (!isOpen || !post) return null;

  const title = post.name || post.productName || 'Signature Unit';
  const priceFormatted = typeof post.price === 'number' ? `£${post.price}` : (post.price || '£10');
  const descriptionText = post.caption || post.description || "Crafted from verified single-donor raw hair with invisible Swiss HD lace.";

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!authorName.trim() || !reviewText.trim() || isSubmitting) return;
    setIsSubmitting(true);

    const newRev = {
      id: `rev-${Date.now()}`,
      productId: post.id,
      author: authorName.trim(),
      client: authorName.trim(),
      productName: title,
      rating: rating,
      time: "Just now",
      date: new Date().toISOString().split('T')[0],
      verified: true,
      text: reviewText.trim(),
      status: 'pending' // Initial status: Awaiting admin approval
    };

    // Save pending review in product-specific storage
    try {
      const existingProd = JSON.parse(localStorage.getItem(`house_of_nina_reviews_${post.id}`) || '[]');
      const updatedProd = [newRev, ...existingProd];
      localStorage.setItem(`house_of_nina_reviews_${post.id}`, JSON.stringify(updatedProd));
      setReviews(updatedProd);
    } catch (err) {
      console.warn('Failed to persist review', err);
    }

    // Direct synchronization to Admin Reviews portal for moderation
    const adminEntry = {
      id: newRev.id,
      productId: post.id,
      client: newRev.author,
      author: newRev.author,
      productName: title,
      rating: newRev.rating,
      date: newRev.date,
      text: newRev.text,
      status: 'pending' // Displays in Admin Dashboard under "Awaiting Approval"
    };
    try {
      const adminKey = 'house_of_nina_admin_reviews_v3';
      const existingAdmin = JSON.parse(localStorage.getItem(adminKey) || '[]');
      const updatedAdmin = [adminEntry, ...existingAdmin.filter(r => r.id !== adminEntry.id)];
      localStorage.setItem(adminKey, JSON.stringify(updatedAdmin));
      window.dispatchEvent(new CustomEvent('house_of_nina_new_review', { detail: adminEntry }));
    } catch (err) {
      console.warn('Failed to sync review to admin portal', err);
    }

    try {
      // Persist remotely so the review reaches an admin on any device
      const { error } = await submitReviewInDb(adminEntry);
      if (error) console.warn('[House of Nina] Remote review submission failed', error);
    } finally {
      setReviewText('');
      setAuthorName('');
      setSuccessMessage(true);
      setIsSubmitting(false);
      setTimeout(() => setSuccessMessage(false), 4500);
    }
  };

  return (
    <div className="look-reviews-backdrop animate-fade-in" style={backdropStyle} onClick={onClose} role="dialog" aria-modal="true">
      <div className="look-reviews-dialog animate-scale-up hn-modal-enter" style={sheetStyle} onClick={(e) => e.stopPropagation()}>
        <ModalDragHandle dragHandleProps={dragHandleProps} isDragging={isDragging} overlay />
        
        {/* Left Side: Product / Look Image Showcase */}
        <div className="look-reviews-media-col">
          <img src={post.image} alt={title} className="look-reviews-img" />
          <div className="look-reviews-img-overlay">
            <span className="look-reviews-cat-tag">{post.category || 'Luxury Hair'}</span>
            <span className="look-reviews-price-tag">{priceFormatted}</span>
          </div>
        </div>

        {/* Right Side: Instagram-style Comments & Reviews Stream */}
        <div className="look-reviews-content-col">
          
          {/* Header */}
          <div className="look-reviews-col-header" {...dragHandleProps}>
            <div className="look-reviews-author-meta">
              <div className="look-author-avatar-wrap">
                <img 
                  src="/images/ig_bg.jpeg" 
                  alt="House of Nina" 
                  className="look-author-avatar" 
                />
              </div>
              <div>
                <h3 className="look-author-title">houseofnina</h3>
                <span className="look-author-sub">{title}</span>
              </div>
            </div>
            <button 
              type="button" 
              className="look-reviews-close-btn" 
              onClick={onClose}
              aria-label="Close comments"
            >
              <X size={20} />
            </button>
          </div>

          {/* Caption Box */}
          <div className="look-reviews-caption-row">
            <p className="look-reviews-caption-p">
              <strong>houseofnina</strong> {descriptionText}
            </p>
            {post.timeAgo && <span className="look-caption-time">{post.timeAgo}</span>}
          </div>

          {/* Reviews & Comments Scrollable Stream */}
          <div className="look-reviews-stream-wrap">
            <div className="look-stream-title-row">
              <span className="look-stream-label">
                Customer Reviews ({reviews.filter(r => r.status !== 'pending' && r.status !== 'awaiting_approval' && r.status !== 'rejected' && r.status !== 'declined').length})
              </span>
            </div>

            {successMessage && (
              <div className="look-review-success-toast animate-pop">
                <CheckCircle2 size={16} />
                <span>Your review has been submitted and is awaiting approval.</span>
              </div>
            )}

            <div className="look-comments-list">
              {reviews.filter(r => r.status !== 'pending' && r.status !== 'awaiting_approval' && r.status !== 'rejected' && r.status !== 'declined').length === 0 ? (
                <p style={{ fontSize: '12px', color: '#8C8074', fontStyle: 'italic', padding: '16px 0', margin: 0 }}>
                  Be the first to leave a review for this piece.
                </p>
              ) : (
                reviews.filter(r => r.status !== 'pending' && r.status !== 'awaiting_approval' && r.status !== 'rejected' && r.status !== 'declined').map((rev) => (
                  <div key={rev.id} className="look-single-comment-card">
                    <div className="look-comment-header">
                      <div className="look-comment-author-wrap">
                        <strong className="look-commenter-name">{rev.author}</strong>
                        {rev.verified && (
                          <span className="look-verified-chip">
                            <Check size={10} /> Verified
                          </span>
                        )}
                      </div>
                      <span className="look-comment-time">{rev.time}</span>
                    </div>

                    <div className="look-comment-stars">
                      {[...Array(rev.rating || 5)].map((_, i) => (
                        <Star key={i} size={13} fill="var(--color-gold)" color="var(--color-gold)" />
                      ))}
                    </div>

                    <p className="look-comment-text">{rev.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Write a Review / Comment Form */}
          <div className="look-reviews-footer-form-wrap">
            
            {/* Star Rating Selection */}
            <div className="look-star-picker-row">
              <span className="look-rate-label">Your Rating:</span>
              <div className="look-star-buttons">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className="look-star-btn"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} star`}
                  >
                    <Star 
                      size={17} 
                      fill={star <= rating ? "var(--color-gold)" : "none"} 
                      color="var(--color-gold)" 
                    />
                  </button>
                ))}
                <span className="look-rating-score">{rating}.0</span>
              </div>
            </div>

            <form onSubmit={handleSubmitReview} className="look-add-review-form">
              <input
                type="text"
                placeholder="Your name"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="look-author-input"
                maxLength={40}
                required
              />
              <div className="look-comment-input-row">
                <textarea
                  placeholder="Share your experience..."
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  className="look-comment-textarea"
                  rows={2}
                  required
                />
                <button 
                  type="submit" 
                  className="look-post-btn"
                  disabled={!authorName.trim() || !reviewText.trim() || isSubmitting}
                >
                  {isSubmitting ? 'Sending...' : 'Post'}
                </button>
              </div>
            </form>

            {/* Quick Action to Shop this look */}
            <div className="look-modal-bottom-cta">
              <button
                type="button"
                className="look-shop-unit-btn"
                onClick={() => {
                  onClose();
                  if (onQuickView) onQuickView(post);
                }}
              >
                <ShoppingBag size={14} />
                <span>Shop {title} ({priceFormatted})</span>
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}

