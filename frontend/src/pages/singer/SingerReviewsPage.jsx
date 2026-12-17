import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { EmptyState, PageHeader, StarRating, Toast } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { fetchSingerReviewsApi } from '../../services/platformApi';

export default function SingerReviewsPage() {
  const { user } = useAuth();
  const [allReviews, setAllReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    (async () => {
      setLoading(true);
      const res = await fetchSingerReviewsApi(user.id);
      if (!active) return;
      if (res.ok && res.data?.reviews) {
        setAllReviews(
          res.data.reviews.map((r) => ({
            id: r.id,
            author: r.reviewerName || 'Client Review',
            rating: Number(r.rating || 0),
            date: String(r.createdAt || '').slice(0, 10),
            comment: r.comment || '',
          }))
        );
        setError('');
      } else {
        setAllReviews([]);
        setError(res.error || 'Unable to load reviews.');
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const avg =
    allReviews.length > 0
      ? (
          allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length
        ).toFixed(1)
      : '0.0';

  const breakdown = [5, 4, 3, 2, 1].map((stars) => {
    const count = allReviews.filter((r) => Math.round(r.rating) === stars).length;
    const pct = allReviews.length > 0 ? Math.round((count / allReviews.length) * 100) : 0;
    return { stars, count, pct };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client Reviews"
        description="View ratings and feedback from completed events."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Rating Summary */}
        <section className="lg:col-span-4 rounded-[20px] border border-border bg-surface p-6 shadow-xs space-y-4">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-4xl font-bold text-text-main tabular-nums">
              {avg}
            </span>
            <span className="text-sm text-text-muted">
              out of 5 ({allReviews.length} reviews)
            </span>
          </div>
          <StarRating rating={Number(avg)} size="lg" />
          <div className="space-y-2 pt-2 border-t border-border text-xs font-medium tabular-nums">
            {breakdown.map((row) => (
              <div key={row.stars} className="flex items-center gap-2.5">
                <span className="w-8 text-text-secondary">{row.stars} ★</span>
                <div className="flex-1 h-2 rounded-full bg-elevated overflow-hidden">
                  <div
                    className="h-full rounded-full bg-warning"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <span className="w-6 text-right text-text-muted">{row.count}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Review List */}
        <section className="lg:col-span-8 space-y-4">
          {allReviews.length === 0 ? (
            <EmptyState
              title="No reviews yet"
              description="Completed bookings with client feedback will appear here."
            />
          ) : (
            allReviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-[20px] border border-border bg-surface p-6 shadow-xs space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-text-main">{rev.author}</p>
                    <p className="text-xs text-text-muted tabular-nums">{rev.date}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-warning text-xs font-semibold tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {Number(rev.rating).toFixed(1)}
                  </span>
                </div>
                <p className="text-sm text-text-secondary leading-relaxed">{rev.comment}</p>
              </article>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
