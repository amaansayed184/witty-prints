import React, { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { reviewsAPI } from '../../../services/api';
import { useNavigationStore } from '../../shared/store/navigationStore';

function StarRow({ rating, size = 'w-4 h-4' }) {
  return (
    <div className="flex text-[#facc15]">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`${size} ${i <= Math.round(rating) ? 'fill-[#facc15]' : 'fill-none text-zinc-300'}`} />
      ))}
    </div>
  );
}

/**
 * ReviewsSection
 * Star rating summary + distribution bars, an "Add a review" form (login
 * required to submit, matches the old WooCommerce site's core behavior),
 * and the review list. Everything here is real data from DynamoDB via
 * reviewsAPI - no mocked reviews or fabricated counts.
 */
export default function ReviewsSection({ productId }) {
  const { isLoggedIn, user, setLoginDrawerOpen } = useNavigationStore();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [formRating, setFormRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    setLoading(true);
    setSubmitSuccess(false);
    reviewsAPI.getReviews(productId)
      .then((res) => setReviews(res.reviews || []))
      .catch((err) => console.error('Failed to load reviews', err))
      .finally(() => setLoading(false));
  }, [productId]);

  const reviewCount = reviews.length;
  const avgRating = reviewCount > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviewCount : 0;
  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.rating === star).length;
    return { star, count, pct: reviewCount > 0 ? Math.round((count / reviewCount) * 100) : 0 };
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);

    if (formRating < 1) {
      setSubmitError('Please select a star rating.');
      return;
    }
    if (!reviewText.trim()) {
      setSubmitError('Please write a review.');
      return;
    }

    setSubmitting(true);
    try {
      await reviewsAPI.addReview(productId, {
        rating: formRating,
        reviewText: reviewText.trim(),
        reviewerName: reviewerName.trim() || user?.name || user?.username || 'Anonymous',
      });
      const res = await reviewsAPI.getReviews(productId);
      setReviews(res.reviews || []);
      setSubmitSuccess(true);
      setFormRating(0);
      setReviewText('');
      setReviewerName('');
    } catch (err) {
      setSubmitError(err.message || 'Failed to submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="reviews" className="flex flex-col gap-8 pt-4 border-t border-zinc-200">
      {/* Rating summary + distribution */}
      <div className="flex flex-col sm:flex-row gap-6 sm:gap-10 items-start">
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <span className="text-5xl font-bold text-zinc-900">{avgRating.toFixed(1)}</span>
          <StarRow rating={avgRating} size="w-5 h-5" />
          <span className="text-sm text-zinc-500">
            {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
          </span>
        </div>

        {reviewCount > 0 && (
          <div className="flex-1 w-full flex flex-col gap-1.5">
            {distribution.map(({ star, count, pct }) => (
              <div key={star} className="flex items-center gap-2 text-xs text-zinc-600">
                <span className="w-12 shrink-0">{star} star</span>
                <div className="flex-1 h-2 bg-zinc-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#facc15]" style={{ width: `${pct}%` }} />
                </div>
                <span className="w-8 text-right shrink-0">{count}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add a review */}
      <div className="flex flex-col gap-4">
        <h3 className="text-lg font-bold text-zinc-900">Add a review</h3>

        {!isLoggedIn ? (
          <div className="flex flex-wrap items-center gap-3 bg-zinc-50 border border-zinc-200 rounded-xl p-4">
            <span className="text-sm text-zinc-600">You need to be logged in to write a review.</span>
            <button
              type="button"
              onClick={() => setLoginDrawerOpen(true)}
              className="text-sm font-semibold text-[#5e4da1] hover:underline shrink-0 cursor-pointer"
            >
              Log in
            </button>
          </div>
        ) : submitSuccess ? (
          <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl p-4">
            Thanks — your review has been posted.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-lg">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm text-zinc-700">
                Your rating <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-1" onMouseLeave={() => setHoverRating(0)}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    type="button"
                    onMouseEnter={() => setHoverRating(i)}
                    onClick={() => setFormRating(i)}
                    className="cursor-pointer"
                    aria-label={`Rate ${i} star${i > 1 ? 's' : ''}`}
                  >
                    <Star className={`w-6 h-6 ${i <= (hoverRating || formRating) ? 'fill-[#facc15] text-[#facc15]' : 'fill-none text-zinc-300'}`} />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="review-text" className="text-sm text-zinc-700">
                Your review <span className="text-red-500">*</span>
              </label>
              <textarea
                id="review-text"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                rows={4}
                required
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm text-zinc-900 outline-none focus:border-[#5e4da1] focus:ring-1 focus:ring-[#5e4da1] transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reviewer-name" className="text-sm text-zinc-700">
                Name (shown publicly)
              </label>
              <input
                id="reviewer-name"
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder={user?.name || user?.username || ''}
                className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm text-zinc-900 outline-none focus:border-[#5e4da1] focus:ring-1 focus:ring-[#5e4da1] transition-all"
              />
            </div>

            {submitError && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                <p className="text-sm text-red-700">{submitError}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="self-start px-6 h-11 bg-[#5e4da1] hover:bg-[#4a3d82] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        )}
      </div>

      {/* Review list */}
      {!loading && reviews.length > 0 && (
        <div className="flex flex-col gap-5">
          {reviews.map((r) => (
            <div key={r.reviewId} className="flex flex-col gap-1.5 pb-5 border-b border-zinc-100 last:border-0">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-sm text-zinc-900">{r.reviewerName}</span>
                <span className="text-xs text-zinc-400 shrink-0">
                  {new Date(r.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
              </div>
              <StarRow rating={r.rating} size="w-3.5 h-3.5" />
              <p className="text-sm text-zinc-600 leading-relaxed">{r.reviewText}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
