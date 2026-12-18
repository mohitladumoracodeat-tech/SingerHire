import { useEffect, useMemo, useState } from 'react';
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
  PaymentStatusBadge,
  SectionHeader,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { fetchSingerEnquiriesApi } from '../../services/hiringRequestApi';
import {
  fetchSingerProfileApi,
  fetchSingerReviewsApi,
} from '../../services/platformApi';

function calculateProfileCompletion(profile = {}) {
  const checks = [
    Boolean(profile.stageName?.trim()),
    Boolean(profile.city?.trim()),
    Boolean(profile.bio?.trim()),
    Array.isArray(profile.genres) ? profile.genres.length > 0 : Boolean(profile.primaryGenre),
    Array.isArray(profile.languages) && profile.languages.length > 0,
    Number(profile.experience ?? profile.experienceYears ?? 0) > 0,
    Boolean(profile.soloOrBand || profile.performanceType),
    Boolean(
      profile.socialLinks?.instagram ||
        profile.socialLinks?.youtube ||
        profile.socialLinks?.spotify ||
        profile.socialLink
    ),
  ];
  const completed = checks.filter(Boolean).length;
  const total = checks.length;
  return {
    percentage: Math.round((completed / total) * 100),
    completed,
    total,
  };
}

function buildMonthlyEnquirySeries(requests = []) {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short' });
    months.push({
      month: label,
      enquiries: requests.filter((r) => String(r.createdAt || '').startsWith(key)).length,
    });
  }
  return months;
}

export default function SingerDashboardPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [requests, setRequests] = useState([]);
  const [avgRating, setAvgRating] = useState('0.0');

  useEffect(() => {
    let active = true;
    (async () => {
      const [profRes, revRes, enqRes] = await Promise.all([
        fetchSingerProfileApi(),
        user?.id ? fetchSingerReviewsApi(user.id) : Promise.resolve({ ok: false }),
        user?.status === 'Approved'
          ? fetchSingerEnquiriesApi()
          : Promise.resolve({ ok: true, requests: [] }),
      ]);
      if (!active) return;
      if (profRes.ok && profRes.data?.profile) {
        const p = profRes.data.profile;
        setProfile({
          ...p,
          genres: [p.primaryGenre, ...(p.additionalGenres || [])].filter(Boolean),
          experience: p.experienceYears,
        });
      }
      if (revRes.ok && revRes.data) {
        setAvgRating(Number(revRes.data.avgRating || 0).toFixed(1));
      }
      if (enqRes.ok) {
        setRequests(enqRes.requests || []);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.id, user?.status]);

  const completion = calculateProfileCompletion(profile || {});
  const profileViews = 0;
  const pendingCount = requests.filter((r) => r.status === 'Pending').length;
  const acceptedCount = requests.filter((r) => r.status === 'Accepted').length;
  const completedCount = requests.filter((r) => r.status === 'Completed').length;
  const rejectedCount = requests.filter(
    (r) => r.status === 'Rejected' || r.status === 'Cancelled'
  ).length;
  const monthlyEnquiries = useMemo(() => buildMonthlyEnquirySeries(requests), [requests]);
  const statusBreakdown = useMemo(
    () => [
      { status: 'Pending', count: pendingCount },
      { status: 'Accepted', count: acceptedCount },
      { status: 'Completed', count: completedCount },
      { status: 'Closed', count: rejectedCount },
    ],
    [pendingCount, acceptedCount, completedCount, rejectedCount]
  );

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
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome, ${profile?.stageName || user?.name || 'Singer'}`}
        description="Manage your enquiries, availability, portfolio, and performance."
        actions={
          <div className="flex items-center gap-2.5">
            <Badge status={profile?.status || 'Approved'} />
            <Link to={`/singers/${user?.id || ''}`}>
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
          title="Enquiry Status Breakdown"
          subtitle="Live distribution from your hiring requests"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={statusBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="status" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="Monthly Enquiries (Last 6 Months)"
          subtitle="Real enquiries received from MySQL"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyEnquiries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} allowDecimals={false} />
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
