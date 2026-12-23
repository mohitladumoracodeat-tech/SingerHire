import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  Music,
  PlayCircle,
  Star,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  SingerCard,
  StarRating,
  Toast,
} from '../../components/common';
import heroConcertImg from '../../assets/hero-concert.jpg';
import { useAuth } from '../../context/AuthContext';
import {
  fetchMyReviewsApi,
  fetchPublicSingerDetailApi,
  fetchPublicSingersApi,
  fetchUserFavouritesApi,
  submitReviewApi,
  toggleUserFavouriteApi,
} from '../../services/platformApi';
import { fetchMyHiringRequestsApi } from '../../services/hiringRequestApi';
import { normalizePublicSinger } from '../../utils/singerMapper';

const MAX_REVIEW_COMMENT_LENGTH = 1000;

export default function SingerProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [singer, setSinger] = useState(null);
  const [relatedSingers, setRelatedSingers] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Review state
  const [completedBookings, setCompletedBookings] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [reviewRating, setReviewRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  const refreshPublicSinger = async () => {
    const detailRes = await fetchPublicSingerDetailApi(id);
    if (detailRes.ok && detailRes.data?.singer) {
      const s = normalizePublicSinger({
        ...detailRes.data.singer,
        portfolio: detailRes.data.portfolio || [],
        services: detailRes.data.services || [],
        reviews: (detailRes.data.reviews || []).map((r) => ({
          id: r.id,
          author: r.reviewerName,
          photoUrl: r.reviewerPhotoUrl || '',
          title: r.title || '',
          rating: r.rating,
          comment: r.comment,
          date: String(r.createdAt || '').slice(0, 10),
        })),
      });
      setSinger(s);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [detailRes, listRes] = await Promise.all([
        fetchPublicSingerDetailApi(id),
        fetchPublicSingersApi(),
      ]);
      if (!active) return;
      if (detailRes.ok && detailRes.data?.singer) {
        const s = normalizePublicSinger({
          ...detailRes.data.singer,
          portfolio: detailRes.data.portfolio || [],
          services: detailRes.data.services || [],
          reviews: (detailRes.data.reviews || []).map((r) => ({
            id: r.id,
            author: r.reviewerName,
            photoUrl: r.reviewerPhotoUrl || '',
            title: r.title || '',
            rating: r.rating,
            comment: r.comment,
            date: String(r.createdAt || '').slice(0, 10),
          })),
        });
        setSinger(s);
      } else {
        setSinger(null);
      }
      if (listRes.ok && listRes.data?.singers) {
        setRelatedSingers(
          listRes.data.singers
            .filter((x) => String(x.id) !== String(id))
            .slice(0, 3)
            .map(normalizePublicSinger)
        );
      }
      if (user?.role === 'user') {
        const [fRes, hrRes, mrRes] = await Promise.all([
          fetchUserFavouritesApi(),
          fetchMyHiringRequestsApi(),
          fetchMyReviewsApi(),
        ]);
        if (!active) return;
        if (fRes.ok && fRes.data?.favouriteIds) {
          setFavourites(fRes.data.favouriteIds);
        }
        if (hrRes.ok && Array.isArray(hrRes.requests)) {
          setCompletedBookings(
            hrRes.requests.filter((hr) => hr.status === 'Completed')
          );
        }
        if (mrRes.ok && Array.isArray(mrRes.data?.reviews)) {
          setMyReviews(mrRes.data.reviews);
        }
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [id, user?.role]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-text-muted">
        Loading singer profile...
      </div>
    );
  }

  if (!singer) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Singer profile not found"
          description="The singer you are looking for may have been removed or is pending approval."
          actionLabel="Explore Singers"
          onAction={() => navigate('/explore-singers')}
        />
      </div>
    );
  }

  const isFav = favourites.includes(singer.id);

  // Determine review eligibility for the current user and singer
  const matchingCompletedBookings =
    user?.role === 'user'
      ? completedBookings.filter(
          (hr) =>
            String(hr.singer_key) === String(singer.id) ||
            String(hr.singerKey) === String(singer.id) ||
            (singer.userId != null &&
              (String(hr.singer_user_id) === String(singer.userId) ||
                String(hr.singerUserId) === String(singer.userId))) ||
            String(hr.singer_user_id) === String(id) ||
            String(hr.singerUserId) === String(id)
        )
      : [];

  const reviewedBookingIds = new Set(
    myReviews.map((r) => String(r.hiring_request_id || r.hiringRequestId || ''))
  );
  const eligibleBooking = matchingCompletedBookings.find(
    (hr) => !reviewedBookingIds.has(String(hr.id))
  );
  const existingUserReviewsForSinger = myReviews.filter((r) =>
    matchingCompletedBookings.some((hr) => String(hr.id) === String(r.hiring_request_id || r.hiringRequestId))
  );

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (submittingReview) return;
    setReviewError('');
    setReviewSuccess('');

    if (!eligibleBooking) {
      setReviewError('You need an eligible completed booking to submit a review.');
      return;
    }
    if (reviewRating < 1 || reviewRating > 5) {
      setReviewError('Please select a star rating from 1 to 5.');
      return;
    }
    const trimmedComment = reviewComment.trim();
    if (trimmedComment.length < 5) {
      setReviewError('Review comment must be at least 5 characters.');
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await submitReviewApi({
        hiringRequestId: eligibleBooking.id,
        rating: reviewRating,
        title: reviewTitle.trim(),
        comment: trimmedComment,
      });
      if (!res.ok) {
        setReviewError(res.error || 'Could not submit your review. Please try again.');
        return;
      }

      const created = res.data?.review;
      if (created) {
        setMyReviews((prev) => [created, ...prev]);
      } else {
        const mrRes = await fetchMyReviewsApi();
        if (mrRes.ok && Array.isArray(mrRes.data?.reviews)) {
          setMyReviews(mrRes.data.reviews);
        }
      }

      setReviewRating(0);
      setHoverRating(0);
      setReviewTitle('');
      setReviewComment('');
      setReviewSuccess('Thank you! Your review has been submitted.');
      setToastMsg('Your review has been submitted successfully.');
      await refreshPublicSinger();
    } catch {
      setReviewError('Network error while submitting review. Please try again.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const activeStarValue = hoverRating || reviewRating;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {toastMsg && (
        <Toast
          type="info"
          title="Notice"
          message={toastMsg}
          onClose={() => setToastMsg('')}
        />
      )}

      {/* Cover & Header */}
      <div className="rounded-[20px] border border-border bg-surface overflow-hidden shadow-xs">
        <div className="h-48 sm:h-64 w-full bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#4C1D95] overflow-hidden">
          <img
            src={singer.coverImage || heroConcertImg}
            alt={`${singer.name} cover`}
            onError={(e) => {
              if (e.currentTarget.src !== heroConcertImg) {
                e.currentTarget.src = heroConcertImg;
              }
            }}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            {singer.avatar || singer.image ? (
              <img
                src={singer.avatar || singer.image}
                alt={singer.name}
                className="h-24 w-24 rounded-2xl object-cover border-4 border-surface shadow-md -mt-14 sm:-mt-16 bg-surface"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-surface shadow-md -mt-14 sm:-mt-16 bg-gradient-to-br from-primary to-secondary text-2xl font-bold text-white shrink-0">
                {(singer.name || 'S').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-text-main">
                  {singer.name}
                </h1>
                {singer.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified
                  </span>
                )}
                <Badge status={singer.availability === 'Available' ? 'Approved' : 'Pending'}>
                  {singer.availability}
                </Badge>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-text-muted">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {singer.city}
                </span>
                <span>•</span>
                <span>{singer.experienceYears} years experience</span>
                <span>•</span>
                <StarRating rating={singer.rating} reviewCount={singer.reviewCount} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              leftIcon={Heart}
              onClick={async () => {
                if (user?.role !== 'user') {
                  setToastMsg('Please log in with a User account to save favourites.');
                  return;
                }
                const res = await toggleUserFavouriteApi(singer.id);
                if (res.ok && res.data?.favouriteIds) {
                  setFavourites(res.data.favouriteIds);
                } else {
                  setToastMsg(res.error || 'Could not update favourite.');
                }
              }}
            >
              {isFav ? 'Saved' : 'Save'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={Flag}
              onClick={() => setReportOpen(true)}
            >
              Report
            </Button>
            <Link to={`/user/hire-request/${singer.id}`}>
              <Button variant="primary" size="md">
                Hire Singer
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card title="About">
            <p className="text-sm text-text-muted leading-relaxed">{singer.bio}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {singer.genres.map((g) => (
                <span
                  key={g}
                  className="inline-flex items-center gap-1 rounded-lg bg-elevated px-2.5 py-1 text-xs font-medium text-text-main"
                >
                  <Music className="h-3 w-3 text-primary" />
                  {g}
                </span>
              ))}
            </div>
          </Card>

          <Card title="Audio & Video Portfolio">
            {(singer.portfolio || []).length === 0 ? (
              <p className="text-sm text-text-muted">No portfolio items added yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(singer.portfolio || []).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PlayCircle className="h-8 w-8 text-primary shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-text-main truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-text-muted">
                          {item.mediaType || item.type || 'Media'}
                          {item.duration ? ` • ${item.duration}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Write a Review" id="write-a-review">
            {reviewSuccess && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{reviewSuccess}</span>
              </div>
            )}
            {reviewError && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{reviewError}</span>
              </div>
            )}

            {!user ? (
              <div className="rounded-xl border border-border bg-background p-5 text-center space-y-3">
                <p className="text-sm text-text-muted">
                  Please log in with a User account to write a review for {singer.name}.
                </p>
                <Link to="/login">
                  <Button variant="primary" size="sm">
                    Log In to Review
                  </Button>
                </Link>
              </div>
            ) : user.role === 'singer' ? (
              <div className="rounded-xl border border-border bg-background p-5 text-sm text-text-muted">
                Singer accounts cannot submit reviews on singer profiles.
              </div>
            ) : user.role !== 'user' ? (
              <div className="rounded-xl border border-border bg-background p-5 text-sm text-text-muted">
                Only client user accounts with a completed booking can submit a review.
              </div>
            ) : eligibleBooking ? (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-main mb-2">
                    Star Rating <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <div
                      role="radiogroup"
                      aria-label="Star rating"
                      className="inline-flex items-center gap-1"
                    >
                      {[1, 2, 3, 4, 5].map((starValue) => {
                        const isFilled = starValue <= activeStarValue;
                        return (
                          <button
                            key={starValue}
                            type="button"
                            role="radio"
                            aria-checked={reviewRating === starValue}
                            aria-label={`Rate ${starValue} out of 5 stars`}
                            onClick={() => {
                              setReviewRating(starValue);
                              setReviewError('');
                            }}
                            onMouseEnter={() => setHoverRating(starValue)}
                            onMouseLeave={() => setHoverRating(0)}
                            onKeyDown={(e) => {
                              if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                                e.preventDefault();
                                setReviewRating((r) => Math.min(5, r + 1));
                              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                                e.preventDefault();
                                setReviewRating((r) => Math.max(1, r - 1));
                              }
                            }}
                            className="rounded-lg p-1 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <Star
                              className={`h-7 w-7 transition-colors ${
                                isFilled
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <span className="text-sm font-medium text-text-main">
                      {reviewRating > 0
                        ? `${reviewRating} out of 5`
                        : 'Select a rating'}
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="review-title"
                    className="block text-sm font-medium text-text-main mb-1.5"
                  >
                    Review Title{' '}
                    <span className="text-xs font-normal text-text-muted">(Optional)</span>
                  </label>
                  <input
                    id="review-title"
                    type="text"
                    maxLength={120}
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Give your review a title..."
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-text-main placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="review-comment"
                      className="block text-sm font-medium text-text-main"
                    >
                      Review Comment <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-xs text-text-muted">
                      {reviewComment.length}/{MAX_REVIEW_COMMENT_LENGTH}
                    </span>
                  </div>
                  <textarea
                    id="review-comment"
                    rows={4}
                    required
                    maxLength={MAX_REVIEW_COMMENT_LENGTH}
                    value={reviewComment}
                    onChange={(e) => {
                      setReviewComment(e.target.value);
                      if (reviewError) setReviewError('');
                    }}
                    placeholder="Share your experience with this singer..."
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-text-main placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-y"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-xs text-text-muted">
                    Reviewing booking{' '}
                    <span className="font-medium text-text-main">
                      {eligibleBooking.reference || `#${eligibleBooking.id}`}
                    </span>
                  </p>
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={submittingReview}
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </Button>
                </div>
              </form>
            ) : existingUserReviewsForSinger.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>You have already reviewed your completed booking with this singer.</span>
                </div>
                {existingUserReviewsForSinger.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-border bg-background p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StarRating rating={Number(rev.rating || 0)} />
                      <span className="text-xs text-text-muted">
                        {String(rev.created_at || rev.createdAt || '').slice(0, 10)}
                      </span>
                    </div>
                    {rev.title && (
                      <p className="text-sm font-semibold text-text-main">{rev.title}</p>
                    )}
                    <p className="text-sm text-text-muted">{rev.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-background p-5 text-sm text-text-muted flex items-start gap-3">
                <MessageSquare className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-text-main">Completed booking required</p>
                  <p className="mt-1">
                    Only clients who have completed a booking with {singer.name} can leave a review.
                  </p>
                </div>
              </div>
            )}
          </Card>

          <Card title="Client Reviews">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl font-bold text-text-main">
                  {Number(singer.rating || 0).toFixed(1)}
                </span>
                <div>
                  <StarRating rating={Number(singer.rating || 0)} />
                  <p className="text-xs text-text-muted mt-0.5">
                    Based on {singer.reviewCount || singer.reviews.length}{' '}
                    {(singer.reviewCount || singer.reviews.length) === 1
                      ? 'review'
                      : 'reviews'}
                  </p>
                </div>
              </div>
            </div>

            {singer.reviews.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-background p-6 text-center">
                <MessageSquare className="mx-auto h-7 w-7 text-text-muted mb-2" />
                <p className="text-sm font-medium text-text-main">No reviews yet</p>
                <p className="text-xs text-text-muted mt-1">
                  Approved client reviews will appear here after completed bookings.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {singer.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="border-b border-border last:border-0 pb-4 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {rev.photoUrl ? (
                          <img
                            src={rev.photoUrl}
                            alt={rev.author}
                            className="h-9 w-9 rounded-full object-cover border border-border shrink-0"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary shrink-0">
                            {(rev.author || 'U').slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-text-main truncate">
                            {rev.author}
                          </p>
                          <StarRating rating={rev.rating} className="mt-0.5" />
                        </div>
                      </div>
                      <span className="text-xs text-text-muted shrink-0">{rev.date}</span>
                    </div>
                    {rev.title && (
                      <p className="mt-2.5 text-sm font-semibold text-text-main">
                        {rev.title}
                      </p>
                    )}
                    <p className="mt-1.5 text-sm text-text-muted leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Services & Packages">
            {(singer.services || singer.packages || []).length === 0 ? (
              <p className="text-sm text-text-muted">No packages listed yet.</p>
            ) : (
              <div className="space-y-3">
                {(singer.services || singer.packages || []).map((pkg, idx) => (
                  <div
                    key={pkg.id || pkg.title || pkg.name || idx}
                    className="rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-text-main">
                        {pkg.title || pkg.name}
                      </p>
                      <p className="text-sm font-bold text-primary">
                        ₹{Number(pkg.price || 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-text-muted">
                      {pkg.description || pkg.includes || pkg.duration || ''}
                    </p>
                  </div>
                ))}
                <p className="text-xs text-text-muted pt-1">
                  * Final quote depends on event location, duration, and sound
                  setup requirements.
                </p>
              </div>
            )}
          </Card>

          <Card title="Languages & Availability" icon={Calendar}>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-medium text-text-muted">Languages</p>
                <p className="text-text-main mt-0.5">{singer.languages.join(', ')}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-text-muted">Event Types</p>
                <p className="text-text-main mt-0.5">{singer.eventTypes.join(', ')}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Related Singers */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-text-main">Related Singers</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {relatedSingers.map((rel) => (
            <SingerCard
              key={rel.id}
              singer={rel}
              isFavourite={favourites.includes(rel.id)}
              onToggleFavourite={async (fid) => {
                if (user?.role !== 'user') {
                  setToastMsg('Please log in with a User account to save favourites.');
                  return;
                }
                const res = await toggleUserFavouriteApi(fid);
                if (res.ok && res.data?.favouriteIds) {
                  setFavourites(res.data.favouriteIds);
                } else {
                  setToastMsg(res.error || 'Could not update favourite.');
                }
              }}
            />
          ))}
        </div>
      </div>

      <ConfirmDialog
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        onConfirm={() => {
          setReportOpen(false);
          setToastMsg('Thank you. Your report has been submitted for moderation.');
        }}
        title="Report Singer Profile?"
        description="Are you sure you want to report this profile for review by our moderation team?"
        confirmLabel="Submit Report"
      />
    </div>
  );
}
