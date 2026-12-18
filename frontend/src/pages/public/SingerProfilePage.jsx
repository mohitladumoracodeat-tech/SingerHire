import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  Calendar,
  Flag,
  Heart,
  MapPin,
  Music,
  PlayCircle,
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
  fetchPublicSingerDetailApi,
  fetchPublicSingersApi,
  fetchUserFavouritesApi,
  toggleUserFavouriteApi,
} from '../../services/platformApi';
import { normalizePublicSinger } from '../../utils/singerMapper';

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
        const fRes = await fetchUserFavouritesApi();
        if (active && fRes.ok && fRes.data?.favouriteIds) {
          setFavourites(fRes.data.favouriteIds);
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

          <Card title="Client Reviews">
            {singer.reviews.length === 0 ? (
              <p className="text-sm text-text-muted">No reviews yet.</p>
            ) : (
              <div className="space-y-4">
                {singer.reviews.map((rev) => (
                  <div key={rev.id} className="border-b border-border last:border-0 pb-4 last:pb-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-text-main">{rev.author}</p>
                      <span className="text-xs text-text-muted">{rev.date}</span>
                    </div>
                    <StarRating rating={rev.rating} className="mt-1" />
                    <p className="mt-2 text-sm text-text-muted">{rev.comment}</p>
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
              onToggleFavourite={(fid) => setFavourites(toggleFavouriteId(fid))}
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
