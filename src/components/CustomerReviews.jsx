import React, { useEffect, useState } from 'react';
import { Star, CheckCircle } from 'lucide-react';
import { CUSTOMER_REVIEWS } from '../data/wigData';
import { fetchReviewsFromDb } from '../lib/supabase';

const REVIEWS_STORAGE_KEY = 'house_of_nina_admin_reviews_v3';

function normalizeFeatured(list) {
  return list
    .filter(r => r && (r.status === 'featured'))
    .map(r => ({
      id: r.id,
      author: r.client || r.author || 'Verified Client',
      city: r.location || r.city || 'United Kingdom',
      hairPurchased: r.productName || r.product || r.hairPurchased || 'House of Nina Unit',
      quote: r.text || r.quote || '',
      rating: Number(r.rating) || 5,
      date: r.date || 'Verified Purchase'
    }));
}

function loadFeaturedReviewsLocal() {
  try {
    const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return normalizeFeatured(parsed);
  } catch {
    return [];
  }
}

export default function CustomerReviews() {
  const [reviews, setReviews] = useState(() => {
    const local = loadFeaturedReviewsLocal();
    return local.length > 0 ? local : CUSTOMER_REVIEWS;
  });

  useEffect(() => {
    let mounted = true;
    const syncLocal = () => {
      const local = loadFeaturedReviewsLocal();
      if (mounted && local.length > 0) setReviews(local);
    };
    const syncCloud = async () => {
      const { data } = await fetchReviewsFromDb({ statuses: ['featured'] });
      if (!mounted || !Array.isArray(data) || data.length === 0) return;
      const featured = normalizeFeatured(data);
      if (featured.length > 0) setReviews(featured);
    };

    syncLocal();
    syncCloud();
    window.addEventListener('house_of_nina_review_approved', syncLocal);
    window.addEventListener('house_of_nina_review_approved', syncCloud);
    window.addEventListener('storage', syncLocal);
    return () => {
      mounted = false;
      window.removeEventListener('house_of_nina_review_approved', syncLocal);
      window.removeEventListener('house_of_nina_review_approved', syncCloud);
      window.removeEventListener('storage', syncLocal);
    };
  }, []);

  return (
    <section className="section-wrapper" aria-label="Customer Reviews">
      <div className="container">
        <header className="section-header">
          <span className="section-label">Client Voices</span>
          <h2 className="section-heading">The hair has been speaking.</h2>
        </header>

        <div className="reviews-grid">
          {reviews.map((review) => {
            const mobileQuoteText = review.mobileQuote || (
              review.quote.length > 85
                ? review.quote.substring(0, review.quote.lastIndexOf(' ', 82)) + '...'
                : review.quote
            );

            return (
              <article key={review.id} className="review-card">
                <div>
                  <div className="review-stars" aria-label={`${review.rating} out of 5 stars`}>
                    {[...Array(review.rating)].map((_, i) => (
                      <Star key={i} size={16} fill="var(--color-dusty-rose)" color="var(--color-dusty-rose)" />
                    ))}
                  </div>
                  <p className="review-quote review-quote-desktop">�{review.quote}�</p>
                  <p className="review-quote review-quote-mobile">�{mobileQuoteText}�</p>
                </div>

                <div className="review-meta-row">
                  <div className="review-meta-left">
                    <h3 className="reviewer-name">{review.author}</h3>
                    <span className="reviewer-city">
                      {review.city} <span className="reviewer-sep">�</span> <span className="reviewer-hair">{review.hairPurchased}</span>
                    </span>
                  </div>
                  <span className="reviewer-tag">
                    <CheckCircle size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: '-1px' }} />
                    {review.date}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
