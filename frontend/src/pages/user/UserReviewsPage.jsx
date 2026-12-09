import { useState } from 'react';
import { Trash2, Edit2 } from 'lucide-react';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Select,
  StarRating,
  Toast,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { getUserRequests } from '../../utils/hiringRequests';
import {
  deleteUserReview,
  getUserReviews,
  saveUserReview,
} from '../../utils/reviews';

export default function UserReviewsPage() {
  const { user } = useAuth();
  const completedRequests = getUserRequests(user?.id).filter(
    (r) => r.status === 'Completed'
  );

  const [reviews, setReviews] = useState(() => getUserReviews(user?.id));
  const [selectedReqId, setSelectedReqId] = useState(
    completedRequests[0]?.id || ''
  );
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const [toast, setToast] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const req = completedRequests.find((r) => r.id === selectedReqId);
    if (!req) return;
    if (!feedback.trim()) {
      setToast({
        type: 'error',
        title: 'Feedback Required',
        message: 'Please write a short review before submitting.',
      });
      return;
    }

    saveUserReview(user.id, {
      requestId: req.id,
      singerId: req.singerId,
      singerName: req.singerName,
      rating,
      feedback: feedback.trim(),
    });
    setReviews(getUserReviews(user.id));
    setFeedback('');
    setToast({
      type: 'success',
      title: 'Review Saved',
      message: `Your review for ${req.singerName} has been saved.`,
    });
  };

  const handleEdit = (rev) => {
    setSelectedReqId(rev.requestId);
    setRating(rev.rating);
    setFeedback(rev.feedback);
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
            <Button type="submit" variant="primary">
              Submit Review
            </Button>
          </form>
        )}
      </Card>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-text-main">
          Submitted Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <EmptyState
            title="No reviews submitted yet"
            description="Your submitted singer reviews will appear here."
          />
        ) : (
          reviews.map((rev) => (
            <Card key={rev.id}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-text-main">
                    {rev.singerName}
                  </p>
                  <StarRating rating={rev.rating} className="mt-1" />
                  <p className="mt-2 text-sm text-text-muted">{rev.feedback}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(rev)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteId(rev.id)}
                  >
                    <Trash2 className="h-4 w-4 text-danger" />
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          setReviews(deleteUserReview(user.id, deleteId));
          setDeleteId(null);
          setToast({
            type: 'info',
            title: 'Review Deleted',
            message: 'Your review has been removed.',
          });
        }}
        title="Delete Review?"
        description="Are you sure you want to delete this review?"
        confirmLabel="Delete"
      />
    </div>
  );
}
