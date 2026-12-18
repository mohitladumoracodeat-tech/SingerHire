import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
  CalendarCheck,
  CheckCircle2,
  Clock,
  Mic2,
  Users,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  PageHeader,
  PaymentStatusBadge,
  SectionHeader,
} from '../../components/common';
import { fetchAdminSingersApi } from '../../services/adminApi';
import { fetchAdminHiringRequestsApi } from '../../services/hiringRequestApi';
import {
  fetchAdminDashboardApi,
  fetchAdminUsersApi,
} from '../../services/platformApi';

function buildGrowthSeries(users = [], singers = [], requests = []) {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short' });
    months.push({
      month: label,
      users: users.filter((u) => String(u.createdAt || u.created_at || '').startsWith(key)).length,
      singers: singers.filter((s) => String(s.createdAt || s.created_at || '').startsWith(key)).length,
      requests: requests.filter((r) => String(r.createdAt || r.created_at || '').startsWith(key)).length,
    });
  }
  return months;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [singers, setSingers] = useState([]);
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [dashRes, usrRes, sngRes, reqRes] = await Promise.all([
        fetchAdminDashboardApi(),
        fetchAdminUsersApi(),
        fetchAdminSingersApi(),
        fetchAdminHiringRequestsApi(),
      ]);
      if (!active) return;
      if (dashRes.ok && dashRes.data?.stats) setStats(dashRes.data.stats);
      if (usrRes.ok && usrRes.data?.users) setUsers(usrRes.data.users);
      if (sngRes.ok) setSingers(sngRes.singers || []);
      if (reqRes.ok) setRequests(reqRes.requests || []);
    })();
    return () => {
      active = false;
    };
  }, []);

  const pendingApprovals = singers.filter(
    (s) => s.status === 'Pending Review' || s.status === 'Changes Requested'
  );
  const completedRequests = requests.filter((r) => r.status === 'Completed');
  const growthData = useMemo(
    () => buildGrowthSeries(users, singers, requests),
    [users, singers, requests]
  );
  const totalUsersCount = stats?.totalUsers ?? users.length;
  const totalSingersCount = stats?.totalSingers ?? singers.length;
  const pendingCount = stats?.pendingApprovals ?? pendingApprovals.length;
  const totalRequestsCount = stats?.totalRequests ?? requests.length;

  void totalUsersCount;
  void totalSingersCount;
  void pendingCount;
  void totalRequestsCount;

  const requestCols = [
    { key: 'reference', label: 'Ref' },
    { key: 'singerName', label: 'Singer' },
    { key: 'eventType', label: 'Event' },
    { key: 'eventDate', label: 'Date' },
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
        title="Admin Dashboard"
        description="Platform overview, registrations, singer approvals, and booking activity."
      />

      {/* Stitch KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Total Users</span>
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-bold text-text-main tabular-nums">{users.length}</p>
        </div>

        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Total Singers</span>
            <span className="w-9 h-9 rounded-xl bg-secondary-container text-secondary flex items-center justify-center">
              <Mic2 className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-bold text-primary tabular-nums">{singers.length}</p>
        </div>

        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Pending Approvals</span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-warning flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-bold text-warning tabular-nums">
            {pendingApprovals.length}
          </p>
        </div>

        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Total Requests</span>
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center">
              <CalendarCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-bold text-text-main tabular-nums">{requests.length}</p>
        </div>

        <div className="bg-surface border border-border rounded-[18px] p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Completed</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-success flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-bold text-success tabular-nums">
            {completedRequests.length}
          </p>
        </div>
      </div>

      {/* Quick Links */}
      <div className="flex flex-wrap gap-2.5">
        <Link to="/admin/approvals"><Button variant="primary" size="sm">Approvals</Button></Link>
        <Link to="/admin/users"><Button variant="outline" size="sm">Users</Button></Link>
        <Link to="/admin/singers"><Button variant="outline" size="sm">Singers</Button></Link>
        <Link to="/admin/requests"><Button variant="outline" size="sm">Requests</Button></Link>
        <Link to="/admin/categories"><Button variant="outline" size="sm">Categories</Button></Link>
        <Link to="/admin/reports"><Button variant="outline" size="sm">Reports</Button></Link>
      </div>

      {/* Charts (4) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="User Registrations (Last 6 Months)">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="users" stroke="#2563EB" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Singer Registrations (Last 6 Months)">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={growthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="singers" fill="#7C3AED" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Hiring Request Volume (Last 6 Months)">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={growthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="requests" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Request Status Distribution">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[
                  { status: 'Pending', count: requests.filter((r) => r.status === 'Pending').length },
                  { status: 'Accepted', count: requests.filter((r) => r.status === 'Accepted').length },
                  { status: 'Completed', count: completedRequests.length },
                  { status: 'Rejected', count: requests.filter((r) => r.status === 'Rejected').length },
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="status" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" fill="#16A34A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Tables (3) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="space-y-3">
          <SectionHeader title="Recent Registrations" />
          <DataTable
            columns={[
              { key: 'name', label: 'Name' },
              { key: 'role', label: 'Role' },
              { key: 'city', label: 'City' },
            ]}
            data={users.slice(0, 5)}
          />
        </section>

        <section className="space-y-3">
          <SectionHeader title="Pending Singer Approvals" />
          <DataTable
            columns={[
              { key: 'name', label: 'Singer' },
              { key: 'city', label: 'City' },
              { key: 'status', label: 'Status', render: (v) => <Badge status={v} /> },
            ]}
            data={pendingApprovals.slice(0, 5)}
          />
        </section>
      </div>

      {/* Latest Requests */}
      <section className="space-y-3">
        <SectionHeader
          title="Latest Hiring Requests"
          action={
            <Link to="/admin/requests" className="text-xs font-semibold text-primary hover:underline">
              View All
            </Link>
          }
        />
        <DataTable columns={requestCols} data={requests.slice(0, 5)} />
      </section>
    </div>
  );
}
