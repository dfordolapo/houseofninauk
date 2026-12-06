import React, { useEffect, useState } from 'react';
import { Star, CheckCircle } from 'lucide-react';
import { CUSTOMER_REVIEWS } from '../data/wigData';

const REVIEWS_STORAGE_KEY = 'house_of_nina_admin_reviews_v3';

function loadFeaturedReviews() {
  try {
    const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return CUSTOMER_REVIEWS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return CUSTOMER_REVIEWS;
    const featured = parsed.filter(r => r.status === 'featured');
    if (featured.length === 0) return CUSTOMER_REVIEWS;
    return featured.map(r => ({
      id: r.id,
      author: r.client || r.author || 'Verified Client',
      city: r.location || r.city || 'United Kingdom',
      hairPurchased: r.product || r.hairPurchased || 'House of Nina Unit',
      quote: r.text || r.quote || '',
      rating: Number(r.rating) || 5,
      date: r.date || 'Verified Purchase'
    }));
  } catch {
    return CUSTOMER_REVIEWS;
  }
}

export default function CustomerReviews() {
  const [reviews, setReviews] = useState(loadFeaturedReviews);

  useEffect(() => {
    const sync = () => setReviews(loadFeaturedReviews());
    window.addEventListener('house_of_nina_review_approved', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('house_of_nina_review_approved', sync);
      window.removeEventListener('storage', sync);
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
                  <p className="review-quote review-quote-desktop">“{review.quote}”</p>
                  <p className="review-quote review-quote-mobile">“{mobileQuoteText}”</p>
                </div>

                <div className="review-meta-row">
                  <div className="review-meta-left">
                    <h3 className="reviewer-name">{review.author}</h3>
                    <span className="reviewer-city">
                      {review.city} <span className="reviewer-sep">•</span> <span className="reviewer-hair">{review.hairPurchased}</span>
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
