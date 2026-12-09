import { Card, EmptyState, PageHeader, StarRating } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { SINGERS } from '../../data/singers';
import { resolveSingerProfileId } from '../../utils/hiringRequests';
import { getSingerReviews } from '../../utils/reviews';

export default function SingerReviewsPage() {
  const { user } = useAuth();
  const profileId = resolveSingerProfileId(user);
  const publicSinger = SINGERS.find((s) => s.id === profileId);
  const userReviews = getSingerReviews(profileId);

  const allReviews = [
    ...userReviews.map((r) => ({
      id: r.id,
      author: 'Client Review',
      rating: r.rating,
      date: r.createdAt,
      comment: r.feedback,
    })),
    ...(publicSinger?.reviews || []),
  ];

  const avg =
    allReviews.length > 0
      ? (
          allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length
        ).toFixed(1)
      : '0.0';

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Client Reviews"
        description="View ratings and feedback from completed events."
      />

      <Card>
        <div className="flex items-center gap-4">
          <p className="text-4xl font-bold text-text-main">{avg}</p>
          <div>
            <StarRating rating={Number(avg)} size="lg" />
            <p className="text-xs text-text-muted mt-1">
              Based on {allReviews.length} review(s)
            </p>
          </div>
        </div>
      </Card>

      {allReviews.length === 0 ? (
        <EmptyState
          title="No reviews yet"
          description="Completed bookings with client feedback will appear here."
        />
      ) : (
        <div className="space-y-4">
          {allReviews.map((rev) => (
            <Card key={rev.id}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-text-main">
                  {rev.author}
                </p>
                <span className="text-xs text-text-muted">{rev.date}</span>
              </div>
              <StarRating rating={rev.rating} className="mt-1" />
              <p className="mt-2 text-sm text-text-muted">{rev.comment}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
