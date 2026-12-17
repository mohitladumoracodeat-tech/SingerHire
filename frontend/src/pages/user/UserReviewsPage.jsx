import { useEffect, useState } from 'react';
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  Select,
  StarRating,
  Toast,
} from '../../components/common';
import { fetchMyHiringRequestsApi } from '../../services/hiringRequestApi';
import { fetchMyReviewsApi, submitReviewApi } from '../../services/platformApi';

export default function UserReviewsPage() {
  const [completedRequests, setCompletedRequests] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [selectedReqId, setSelectedReqId] = useState('');
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [hrRes, revRes] = await Promise.all([
        fetchMyHiringRequestsApi(),
        fetchMyReviewsApi(),
      ]);
      if (!active) return;
      if (hrRes.ok) {
        const comp = (hrRes.requests || []).filter(
          (r) => r.status === 'Completed'
        );
        setCompletedRequests(comp);
        if (comp[0]) setSelectedReqId(String(comp[0].id));
      }
      if (revRes.ok && revRes.data?.reviews) {
        setReviews(revRes.data.reviews);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const req = completedRequests.find(
      (r) => String(r.id) === String(selectedReqId)
    );
    if (!req) return;
    if (!feedback.trim() || feedback.trim().length < 5) {
      setToast({
        type: 'error',
        title: 'Feedback Required',
        message: 'Please write at least 5 characters before submitting.',
      });
      return;
    }

    setSubmitting(true);
    const res = await submitReviewApi({
      hiringRequestId: req.id,
      rating,
      comment: feedback.trim(),
    });
    setSubmitting(false);

    if (!res.ok || !res.data?.review) {
      setToast({
        type: 'error',
        title: 'Review Failed',
        message: res.error || 'Unable to submit review.',
      });
      return;
    }

    const revRes = await fetchMyReviewsApi();
    if (revRes.ok && revRes.data?.reviews) {
      setReviews(revRes.data.reviews);
    }
    setFeedback('');
    setToast({
      type: 'success',
      title: 'Review Saved',
      message: `Your review for ${req.singerName} has been saved.`,
    });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="My Reviews"
        description="Rate and review singers from your completed events."
      />

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <Card title="Write or Update a Review">
        {completedRequests.length === 0 ? (
          <p className="text-sm text-text-muted">
            You can submit a review once a hiring request is marked as{' '}
            <span className="font-semibold text-text-main">Completed</span>.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Select
              label="Completed Event"
              options={completedRequests.map((r) => ({
                value: r.id,
                label: `${r.singerName} — ${r.eventType} (${r.eventDate})`,
              }))}
              value={selectedReqId}
              onChange={setSelectedReqId}
              searchable={false}
            />
            <div>
              <label className="block text-sm font-medium text-text-main mb-1.5">
                Rating
              </label>
              <StarRating
                rating={rating}
                interactive
                onChange={setRating}
                size="lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1.5">
                Written Feedback
              </label>
              <textarea
                rows={3}
                placeholder="Share your experience..."
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-main focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
              />
            </div>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Review'}
            </Button>
          </form>
        )}
      </Card>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-text-main">
          Submitted Reviews ({reviews.length})
        </h2>
        {loading ? (
          <Card>
            <p className="py-4 text-center text-sm text-text-muted">
              Loading your reviews...
            </p>
          </Card>
        ) : reviews.length === 0 ? (
          <EmptyState
            title="No reviews submitted yet"
            description="Your submitted singer reviews will appear here."
          />
        ) : (
          reviews.map((rev) => (
            <Card key={rev.id}>
              <div>
                <p className="text-sm font-semibold text-text-main">
                  {rev.singer_name || rev.singerName}
                </p>
                <StarRating rating={rev.rating} className="mt-1" />
                <p className="mt-2 text-sm text-text-muted">
                  {rev.comment || rev.feedback}
                </p>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
