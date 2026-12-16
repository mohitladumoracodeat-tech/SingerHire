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
  SectionHeader,
} from '../../components/common';
import {
  getAllRequestsForAdmin,
  getAllSingersForAdmin,
  getAllUsersForAdmin,
} from '../../utils/adminData';

const GROWTH_DATA = [
  { month: 'Jul', users: 18, singers: 5, requests: 12 },
  { month: 'Aug', users: 26, singers: 8, requests: 19 },
  { month: 'Sep', users: 34, singers: 11, requests: 25 },
  { month: 'Oct', users: 45, singers: 14, requests: 38 },
  { month: 'Nov', users: 58, singers: 19, requests: 49 },
  { month: 'Dec', users: 72, singers: 24, requests: 61 },
];

export default function AdminDashboardPage() {
  const users = getAllUsersForAdmin();
  const singers = getAllSingersForAdmin();
  const requests = getAllRequestsForAdmin();

  const pendingApprovals = singers.filter((s) => s.status === 'Pending');
  const completedRequests = requests.filter((r) => r.status === 'Completed');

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
        <Card title="User Registrations (Sample)">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={GROWTH_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} />
                <Tooltip />
                <Line type="monotone" dataKey="users" stroke="#2563EB" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Singer Registrations (Sample)">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={GROWTH_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} />
                <Tooltip />
                <Bar dataKey="singers" fill="#7C3AED" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Hiring Request Volume (Sample)">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={GROWTH_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} />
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
