import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Eye, MessageSquare, TrendingUp } from 'lucide-react';
import { Card, PageHeader } from '../../components/common';

const MONTHLY_DATA = [
  { month: 'Jul', views: 180, bookings: 2 },
  { month: 'Aug', views: 240, bookings: 3 },
  { month: 'Sep', views: 210, bookings: 2 },
  { month: 'Oct', views: 320, bookings: 5 },
  { month: 'Nov', views: 410, bookings: 6 },
  { month: 'Dec', views: 480, bookings: 8 },
];

export default function SingerInsightsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Insights & Analytics"
        description="Sample/demo analytics showing profile reach and booking trends."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="rounded-[18px] border border-border bg-surface p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Profile Views (Sample)</span>
            <span className="w-9 h-9 rounded-xl bg-secondary-container text-secondary flex items-center justify-center">
              <Eye className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold text-text-main tabular-nums">1,840</p>
          <span className="text-xs font-medium text-success">+18% vs last month</span>
        </div>

        <div className="rounded-[18px] border border-border bg-surface p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Total Enquiries (Sample)</span>
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center">
              <MessageSquare className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold text-primary tabular-nums">76</p>
          <span className="text-xs text-text-muted">Across all event categories</span>
        </div>

        <div className="rounded-[18px] border border-border bg-surface p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Acceptance Rate (Sample)</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-success flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold text-success tabular-nums">68%</p>
          <span className="text-xs text-text-muted">Above platform average</span>
        </div>
      </div>

      <Card title="Monthly Profile Views (Sample Data)">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={MONTHLY_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
              <YAxis stroke="#64748B" fontSize={12} />
              <Tooltip />
              <Bar dataKey="views" fill="#7C3AED" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
