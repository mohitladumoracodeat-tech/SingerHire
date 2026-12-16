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

      {/* Stitch Secondary-Violet Profile Completion Banner */}
      <div className="rounded-[20px] border border-secondary/20 bg-secondary-container p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-text-main">
              Profile Completion: <span className="text-secondary tabular-nums">{completion.percentage}%</span>
            </p>
            <span className="text-xs font-medium text-secondary tabular-nums">
              {completion.completed} of {completion.total} fields completed
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-surface overflow-hidden">
            <div
              className="h-full rounded-full bg-secondary transition-all duration-300"
              style={{ width: `${completion.percentage}%` }}
            />
          </div>
        </div>
        <Link to="/singer/profile" className="shrink-0">
          <Button variant="secondary" size="sm">
            Complete Your Profile
          </Button>
        </Link>
      </div>

      {/* Stitch KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Profile Views</span>
            <span className="w-9 h-9 rounded-xl bg-secondary-container text-secondary flex items-center justify-center">
              <Eye className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-bold text-text-main tabular-nums">
            {profileViews.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Total Enquiries</span>
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center">
              <MessageSquare className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-bold text-primary tabular-nums">{requests.length}</p>
        </div>

        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Pending Requests</span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-warning flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-bold text-warning tabular-nums">{pendingCount}</p>
        </div>

        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Accepted Bookings</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-success flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-bold text-success tabular-nums">{acceptedCount}</p>
        </div>

        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Avg Rating</span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-warning flex items-center justify-center">
              <Star className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-bold text-text-main tabular-nums">{avgRating}</p>
        </div>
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
