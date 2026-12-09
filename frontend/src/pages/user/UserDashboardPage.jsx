import { useState } from 'react';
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
  Card,
  DataTable,
  PageHeader,
  SectionHeader,
  SingerCard,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { SINGERS } from '../../data/singers';
import { getFavouriteIds, toggleFavouriteId } from '../../utils/favourites';
import { getUserRequests } from '../../utils/hiringRequests';

export default function UserDashboardPage() {
  const { user } = useAuth();
  const [favourites, setFavourites] = useState(getFavouriteIds);
  const requests = getUserRequests(user?.id);

  const totalCount = requests.length;
  const pendingCount = requests.filter((r) => r.status === 'Pending').length;
  const acceptedCount = requests.filter((r) => r.status === 'Accepted').length;
  const savedCount = favourites.length;

  const recommended = SINGERS.filter((s) => s.featured).slice(0, 3);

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
          <Link to="/explore-singers">
            <Button variant="primary" leftIcon={Compass}>
              Explore Singers
            </Button>
          </Link>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card title="Total Requests" icon={CalendarCheck}>
          <p className="text-3xl font-bold text-text-main">{totalCount}</p>
        </Card>
        <Card title="Pending" icon={Clock}>
          <p className="text-3xl font-bold text-warning">{pendingCount}</p>
        </Card>
        <Card title="Accepted" icon={CheckCircle2}>
          <p className="text-3xl font-bold text-success">{acceptedCount}</p>
        </Card>
        <Card title="Saved Singers" icon={Heart}>
          <p className="text-3xl font-bold text-primary">{savedCount}</p>
        </Card>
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
              onToggleFavourite={(id) => setFavourites(toggleFavouriteId(id))}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
