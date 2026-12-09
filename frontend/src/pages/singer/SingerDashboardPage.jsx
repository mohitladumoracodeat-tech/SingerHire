import { Link } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  FolderPlus,
  MessageSquare,
  Star,
  UserCog,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Badge,
  Button,
  Card,
  DataTable,
  PageHeader,
  SectionHeader,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { SINGERS } from '../../data/singers';
import {
  getSingerRequests,
  resolveSingerProfileId,
} from '../../utils/hiringRequests';
import { getSingerReviews } from '../../utils/reviews';
import {
  calculateProfileCompletion,
  getSingerProfileData,
} from '../../utils/singerData';

const SAMPLE_PERFORMANCE_DATA = [
  { month: 'Jul', views: 180, enquiries: 6 },
  { month: 'Aug', views: 240, enquiries: 9 },
  { month: 'Sep', views: 210, enquiries: 7 },
  { month: 'Oct', views: 320, enquiries: 14 },
  { month: 'Nov', views: 410, enquiries: 18 },
  { month: 'Dec', views: 480, enquiries: 22 },
];

export default function SingerDashboardPage() {
  const { user } = useAuth();
  const profileId = resolveSingerProfileId(user);
  const profile = getSingerProfileData(user);
  const publicSinger = SINGERS.find((s) => s.id === profileId);
  const completion = calculateProfileCompletion(profile);
  const requests = getSingerRequests(profileId);
  const userReviews = getSingerReviews(profileId);

  const allRatings = [
    ...userReviews.map((r) => r.rating),
    ...(publicSinger?.reviews || []).map((r) => r.rating),
  ];
  const avgRating =
    allRatings.length > 0
      ? (allRatings.reduce((sum, r) => sum + r, 0) / allRatings.length).toFixed(1)
      : publicSinger?.rating?.toFixed(1) || '0.0';

  const profileViews =
    profile?.profileViews ??
    (publicSinger?.reviewCount ? publicSinger.reviewCount * 35 : 0);
  const pendingCount = requests.filter((r) => r.status === 'Pending').length;
  const acceptedCount = requests.filter((r) => r.status === 'Accepted').length;

  const columns = [
    { key: 'reference', label: 'Ref' },
    { key: 'eventType', label: 'Event' },
    { key: 'eventDate', label: 'Date' },
    { key: 'city', label: 'Location' },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <Badge status={val} />,
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome, ${profile?.stageName || user?.name || 'Singer'}`}
        description="Manage your enquiries, availability, portfolio, and performance."
        actions={
          <div className="flex items-center gap-2.5">
            <Badge status={profile?.status || 'Approved'} />
            <Link to={`/singers/${profileId}`}>
              <Button variant="outline" size="sm" leftIcon={Eye}>
                View Public Profile
              </Button>
            </Link>
          </div>
        }
      />

      {/* Profile Completion Card */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-text-main">
                Profile Completion
              </p>
              <span className="text-sm font-bold text-primary">
                {completion.percentage}% Complete
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-elevated overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${completion.percentage}%` }}
              />
            </div>
            <p className="text-xs text-text-muted">
              {completion.completed} of {completion.total} profile fields completed.
            </p>
          </div>
          <Link to="/singer/profile" className="shrink-0">
            <Button variant="primary" size="sm">
              Complete Your Profile
            </Button>
          </Link>
        </div>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card title="Profile Views" icon={Eye}>
          <p className="text-2xl font-bold text-text-main">
            {profileViews.toLocaleString('en-IN')}
          </p>
        </Card>
        <Card title="Total Enquiries" icon={MessageSquare}>
          <p className="text-2xl font-bold text-primary">{requests.length}</p>
        </Card>
        <Card title="Pending Requests" icon={Clock}>
          <p className="text-2xl font-bold text-warning">{pendingCount}</p>
        </Card>
        <Card title="Accepted Bookings" icon={CheckCircle2}>
          <p className="text-2xl font-bold text-success">{acceptedCount}</p>
        </Card>
        <Card title="Avg Rating" icon={Star}>
          <p className="text-2xl font-bold text-text-main">{avgRating}</p>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <Link to="/singer/profile">
          <Button variant="outline" size="sm" leftIcon={UserCog}>
            Edit Profile
          </Button>
        </Link>
        <Link to="/singer/portfolio">
          <Button variant="outline" size="sm" leftIcon={FolderPlus}>
            Add Portfolio Item
          </Button>
        </Link>
        <Link to="/singer/availability">
          <Button variant="outline" size="sm" leftIcon={CalendarDays}>
            Update Availability
          </Button>
        </Link>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Profile Views (Sample Analytics)"
          subtitle="Monthly profile impressions"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={SAMPLE_PERFORMANCE_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="views"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="Enquiry Trend (Sample Analytics)"
          subtitle="Monthly enquiries received"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SAMPLE_PERFORMANCE_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} />
                <Tooltip />
                <Bar dataKey="enquiries" fill="#7C3AED" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent Enquiries */}
      <section className="space-y-3">
        <SectionHeader
          title="Recent Enquiries"
          action={
            <Link
              to="/singer/enquiries"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Open Inbox
            </Link>
          }
        />
        <DataTable
          columns={columns}
          data={requests.slice(0, 5)}
          emptyTitle="No enquiries yet"
          emptyDescription="When clients send hiring requests, they will appear here."
        />
      </section>
    </div>
  );
}
