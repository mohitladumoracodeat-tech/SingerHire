import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
        <Card title="Profile Views (Sample)">
          <p className="text-3xl font-bold text-text-main">1,840</p>
        </Card>
        <Card title="Total Enquiries (Sample)">
          <p className="text-3xl font-bold text-primary">76</p>
        </Card>
        <Card title="Acceptance Rate (Sample)">
          <p className="text-3xl font-bold text-success">68%</p>
        </Card>
      </div>

      <Card title="Monthly Profile Views (Sample Data)">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={MONTHLY_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
              <YAxis stroke="#64748B" fontSize={12} />
              <Tooltip />
              <Bar dataKey="views" fill="#2563EB" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
