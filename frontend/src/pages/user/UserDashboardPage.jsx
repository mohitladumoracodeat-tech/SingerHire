import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  Heart,
  User,
} from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  PageHeader,
  PaymentStatusBadge,
  SectionHeader,
  SingerCard,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { fetchMyHiringRequestsApi } from '../../services/hiringRequestApi';
import {
  fetchPublicSingersApi,
  fetchUserFavouritesApi,
  toggleUserFavouriteApi,
} from '../../services/platformApi';
import { normalizePublicSinger } from '../../utils/singerMapper';

export default function UserDashboardPage() {
  const { user } = useAuth();
  const [favourites, setFavourites] = useState([]);
  const [requests, setRequests] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      const [hrRes, favRes, sngRes] = await Promise.all([
        fetchMyHiringRequestsApi(),
        fetchUserFavouritesApi(),
        fetchPublicSingersApi(),
      ]);
      if (!active) return;
      if (!hrRes.ok) {
        setError(hrRes.error || 'Failed to load dashboard data.');
      } else {
        setRequests(hrRes.requests || []);
      }
      if (favRes.ok && favRes.data?.favouriteIds) {
        setFavourites(favRes.data.favouriteIds);
      }
      if (sngRes.ok && sngRes.data?.singers) {
        setRecommended(
          sngRes.data.singers.slice(0, 3).map(normalizePublicSinger)
        );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleFav = async (id) => {
    const res = await toggleUserFavouriteApi(id);
    if (res.ok && res.data?.favouriteIds) {
      setFavourites(res.data.favouriteIds);
    } else if (!res.ok) {
      setError(res.error || 'Unable to update favourite.');
    }
  };

  const totalCount = requests.length;
  const pendingCount = requests.filter((r) => r.status === 'Pending').length;
  const acceptedCount = requests.filter((r) => r.status === 'Accepted').length;
  const savedCount = favourites.length;

  const columns = [
    { key: 'singerName', label: 'Singer' },
    { key: 'eventDate', label: 'Event Date' },
    { key: 'city', label: 'Location' },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <Badge status={val} />,
    },
    {
      key: 'payment',
      label: 'Payment',
      render: (payment) =>
        payment ? (
          <PaymentStatusBadge payment={payment} />
        ) : (
          <span className="text-xs text-text-muted">—</span>
        ),
    },
    {
      key: 'id',
      label: 'Action',
      render: (id) => (
        <Link to={`/user/requests/${id}`} className="text-primary font-medium hover:underline">
          View Details
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome back, ${user?.name || 'User'}`}
        description="Track your hiring requests, saved singers, and upcoming events."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/user/compare">
              <Button variant="outline" size="sm">
                Compare Shortlist
              </Button>
            </Link>
            <Link to="/user/hire">
              <Button variant="primary" size="sm" leftIcon={Compass}>
                New Hire Request
              </Button>
            </Link>
          </div>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Stitch KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Total Requests</span>
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center">
              <CalendarCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold text-text-main tabular-nums">{totalCount}</p>
          <span className="text-xs text-text-muted">All submitted enquiries</span>
        </div>

        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Pending</span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-warning flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold text-warning tabular-nums">{pendingCount}</p>
          <span className="text-xs text-text-muted">Awaiting singer response</span>
        </div>

        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Accepted</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-success flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold text-success tabular-nums">{acceptedCount}</p>
          <span className="text-xs text-text-muted">Confirmed bookings</span>
        </div>

        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Saved Singers</span>
            <span className="w-9 h-9 rounded-xl bg-secondary-container text-secondary flex items-center justify-center">
              <Heart className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold text-secondary tabular-nums">{savedCount}</p>
          <span className="text-xs text-text-muted">Shortlisted vocalists</span>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <Link to="/explore-singers">
          <Button variant="outline" size="sm" leftIcon={Compass}>
            Find a Singer
          </Button>
        </Link>
        <Link to="/user/favourites">
          <Button variant="outline" size="sm" leftIcon={Heart}>
            View Favourites
          </Button>
        </Link>
        <Link to="/user/requests">
          <Button variant="outline" size="sm" leftIcon={CalendarCheck}>
            Track Requests
          </Button>
        </Link>
        <Link to="/user/profile">
          <Button variant="outline" size="sm" leftIcon={User}>
            Edit Profile
          </Button>
        </Link>
      </div>

      {/* Recent Hiring Requests */}
      <section className="space-y-3">
        <SectionHeader
          title="Recent Hiring Requests"
          action={
            <Link to="/user/requests" className="text-xs font-semibold text-primary hover:underline">
              View All
            </Link>
          }
        />
        <DataTable
          columns={columns}
          data={requests.slice(0, 5)}
          emptyTitle="No hiring requests yet"
          emptyDescription="Explore singers and send your first hiring request."
        />
      </section>

      {/* Recommended Singers */}
      <section className="space-y-3">
        <SectionHeader
          title="Recommended Singers"
          description="Top-rated vocalists for your upcoming events."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {recommended.map((singer) => (
            <SingerCard
              key={singer.id}
              singer={singer}
              isFavourite={favourites.includes(singer.id)}
              onToggleFavourite={handleToggleFav}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
