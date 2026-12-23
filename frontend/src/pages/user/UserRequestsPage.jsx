import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  DataTable,
  PageHeader,
  PaymentStatusBadge,
  formatPaymentMethod,
} from '../../components/common';
import { fetchMyHiringRequestsApi } from '../../services/hiringRequestApi';
import { fetchMyReviewsApi } from '../../services/platformApi';

const TABS = [
  'All',
  'Pending',
  'Accepted',
  'Rejected',
  'Completed',
  'Cancelled',
];

export default function UserRequestsPage() {
  const [activeTab, setActiveTab] = useState('All');
  const [requests, setRequests] = useState([]);
  const [reviewedBookingIds, setReviewedBookingIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [res, revRes] = await Promise.all([
        fetchMyHiringRequestsApi(),
        fetchMyReviewsApi(),
      ]);
      if (!active) return;
      if (!res.ok) {
        setError(res.error || 'Failed to load hiring requests.');
      } else {
        setRequests(res.requests);
        setError('');
      }
      if (revRes.ok && Array.isArray(revRes.data?.reviews)) {
        setReviewedBookingIds(
          new Set(
            revRes.data.reviews.map((r) =>
              String(r.hiring_request_id || r.hiringRequestId || '')
            )
          )
        );
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered =
    activeTab === 'All'
      ? requests
      : requests.filter((r) => r.status === activeTab);

  const columns = [
    {
      key: 'reference',
      label: 'Reference',
      render: (val) => <span className="font-mono text-xs text-text-muted">{val}</span>,
    },
    { key: 'singerName', label: 'Singer' },
    { key: 'eventType', label: 'Event' },
    {
      key: 'eventDate',
      label: 'Date',
      render: (val) => <span className="tabular-nums">{val}</span>,
    },
    { key: 'city', label: 'City' },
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
          <div className="flex flex-col gap-1">
            <PaymentStatusBadge payment={payment} />
            <span className="text-[11px] text-text-muted">
              {formatPaymentMethod(payment.paymentMethod)}
              {Number(payment.amount) > 0
                ? ` • ₹${Number(payment.amount).toLocaleString('en-IN')}`
                : ''}
            </span>
          </div>
        ) : (
          <span className="text-xs text-text-muted">—</span>
        ),
    },
    {
      key: 'id',
      label: 'Action',
      render: (id, row) => {
        const isReviewed = reviewedBookingIds.has(String(id));
        const targetSingerKey = row?.singerKey || row?.singerId || row?.singer_user_id;
        return (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/user/requests/${id}`}
              className="text-primary font-medium hover:underline"
            >
              View Details
            </Link>
            {row?.status === 'Completed' && (
              isReviewed ? (
                <Badge status="Approved">Reviewed</Badge>
              ) : targetSingerKey ? (
                <Link
                  to={`/singers/${targetSingerKey}#write-a-review`}
                  className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
                >
                  Write a Review
                </Link>
              ) : null
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hiring Requests"
        description="Track all your singer booking requests and their statuses."
      />

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab
                ? 'bg-primary text-white shadow-xs'
                : 'border border-border bg-surface text-text-secondary hover:bg-elevated'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
          Loading your hiring requests...
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filtered}
          emptyTitle={`No ${activeTab === 'All' ? '' : activeTab.toLowerCase()} requests`}
          emptyDescription="Your hiring requests will appear here."
        />
      )}
    </div>
  );
}
