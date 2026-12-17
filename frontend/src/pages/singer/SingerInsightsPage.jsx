import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, MessageSquare, Star } from 'lucide-react';
import { Card, PageHeader } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { fetchSingerEnquiriesApi } from '../../services/hiringRequestApi';
import { fetchSingerReviewsApi } from '../../services/platformApi';

export default function SingerInsightsPage() {
  const { user } = useAuth();
  const [enquiries, setEnquiries] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    (async () => {
      setLoading(true);
      const [eRes, rRes] = await Promise.all([
        fetchSingerEnquiriesApi(),
        fetchSingerReviewsApi(user.id),
      ]);
      if (!active) return;
      setEnquiries(eRes.ok && eRes.data?.requests ? eRes.data.requests : []);
      setReviews(rRes.ok && rRes.data?.reviews ? rRes.data.reviews : []);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const acceptedCount = enquiries.filter((r) =>
    ['Accepted', 'Confirmed', 'Completed'].includes(r.status)
  ).length;
  const acceptanceRate =
    enquiries.length > 0 ? Math.round((acceptedCount / enquiries.length) * 100) : 0;
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
      : '0.0';

  const monthlyData = useMemo(() => {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      const monthItems = enquiries.filter((r) => String(r.createdAt || '').startsWith(key));
      months.push({
        month: label,
        enquiries: monthItems.length,
        bookings: monthItems.filter((r) =>
          ['Accepted', 'Confirmed', 'Completed'].includes(r.status)
        ).length,
      });
    }
    return months;
  }, [enquiries]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Insights & Analytics"
        description="Live enquiry, booking acceptance, and rating trends from your account."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="rounded-[18px] border border-border bg-surface p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Total Enquiries</span>
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center">
              <MessageSquare className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold text-primary tabular-nums">
            {loading ? '—' : enquiries.length}
          </p>
          <span className="text-xs text-text-muted">Across all event categories</span>
        </div>

        <div className="rounded-[18px] border border-border bg-surface p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Acceptance Rate</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-success flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold text-success tabular-nums">
            {loading ? '—' : `${acceptanceRate}%`}
          </p>
          <span className="text-xs text-text-muted">{acceptedCount} accepted or completed</span>
        </div>

        <div className="rounded-[18px] border border-border bg-surface p-5 shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-muted">Average Rating</span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-warning flex items-center justify-center">
              <Star className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold text-text-main tabular-nums">
            {loading ? '—' : avgRating}
          </p>
          <span className="text-xs text-text-muted">{reviews.length} verified client reviews</span>
        </div>
      </div>

      <Card title="Monthly Enquiries (Last 6 Months)">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
              <YAxis stroke="#64748B" fontSize={12} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="enquiries" fill="#7C3AED" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
