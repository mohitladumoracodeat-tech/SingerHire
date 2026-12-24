import { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Button,
  DataTable,
  Input,
  Modal,
  PageHeader,
  Pagination,
  StarRating,
  Toast,
} from '../../components/common';
import {
  fetchAdminReviewsApi,
  moderateAdminReviewApi,
} from '../../services/platformApi';

const PER_PAGE = 10;

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [modalAction, setModalAction] = useState(null); // { id, status }
  const [reason, setReason] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [toast, setToast] = useState(null);

  const loadReviews = useCallback(async () => {
    const res = await fetchAdminReviewsApi();
    if (res.ok && res.data?.reviews) {
      setReviews(
        res.data.reviews.map((r) => ({
          id: r.id,
          singerName: r.singer_name || r.singer_key,
          rating: r.rating,
          feedback: r.comment,
          createdAt: String(r.created_at || '').slice(0, 10),
          moderationStatus: r.moderation_status || 'Visible',
        }))
      );
    } else if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Load Failed',
        message: res.error || 'Unable to load reviews.',
      });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadReviews();
  }, [loadReviews]);

  const filteredReviews =
    statusFilter === 'All'
      ? reviews
      : statusFilter === 'PendingModeration'
        ? reviews.filter((r) => r.moderationStatus !== 'Visible')
        : reviews.filter((r) => r.moderationStatus === statusFilter);

  const handleModerate = async (id, status, modReason = '') => {
    if (processingId === id) return;
    setProcessingId(id);
    const res = await moderateAdminReviewApi(id, status, modReason);
    setProcessingId(null);
    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Moderation Failed',
        message: res.error || 'Unable to moderate review.',
      });
      return;
    }
    setReviews((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, moderationStatus: status } : r
      )
    );
    await loadReviews();
    setToast({
      type: status === 'Visible' ? 'success' : 'info',
      title: status === 'Visible' ? 'Review Approved' : 'Review Moderated',
      message:
        status === 'Visible'
          ? 'Review approved successfully.'
          : `Review marked as ${status}.`,
    });
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setToast({
        type: 'error',
        title: 'Reason Required',
        message: 'Please provide a moderation reason.',
      });
      return;
    }
    handleModerate(modalAction.id, modalAction.status, reason.trim());
    setModalAction(null);
    setReason('');
  };

  const columns = [
    { key: 'singerName', label: 'Singer' },
    {
      key: 'rating',
      label: 'Rating',
      render: (val) => <StarRating rating={val} />,
    },
    { key: 'feedback', label: 'Feedback' },
    { key: 'createdAt', label: 'Date' },
    {
      key: 'moderationStatus',
      label: 'Status',
      render: (val) => <Badge status={val} />,
    },
    {
      key: 'id',
      label: 'Actions',
      render: (id) => (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={processingId === id}
            onClick={() => handleModerate(id, 'Visible', '')}
          >
            {processingId === id ? 'Approving...' : 'Approve'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setModalAction({ id, status: 'Flagged' })}
          >
            Flag
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => setModalAction({ id, status: 'Hidden' })}
          >
            Hide
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews & Moderation"
        description="Approve, flag, or hide client-submitted reviews."
      />

      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'All', label: `All (${reviews.length})` },
          {
            key: 'PendingModeration',
            label: `Pending Moderation (${reviews.filter((r) => r.moderationStatus !== 'Visible').length})`,
          },
          {
            key: 'Flagged',
            label: `Flagged (${reviews.filter((r) => r.moderationStatus === 'Flagged').length})`,
          },
          {
            key: 'Visible',
            label: `Published (${reviews.filter((r) => r.moderationStatus === 'Visible').length})`,
          },
          {
            key: 'Hidden',
            label: `Hidden (${reviews.filter((r) => r.moderationStatus === 'Hidden').length})`,
          },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setStatusFilter(tab.key);
              setPage(1);
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === tab.key
                ? 'bg-primary text-white shadow-xs'
                : 'border border-border bg-surface text-text-secondary hover:bg-elevated'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {(() => {
        const totalPages = Math.max(1, Math.ceil(filteredReviews.length / PER_PAGE));
        const safePage = Math.min(page, totalPages);
        const paginated = filteredReviews.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
        return (
          <>
            <DataTable
              columns={columns}
              data={paginated}
              emptyTitle="No user-submitted reviews yet"
              emptyDescription="Reviews matching this filter will appear here."
            />
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredReviews.length}
              pageSize={PER_PAGE}
              onPageChange={setPage}
            />
          </>
        );
      })()}

      <Modal
        isOpen={Boolean(modalAction)}
        onClose={() => setModalAction(null)}
        title={`${modalAction?.status || 'Moderate'} Review`}
      >
        <form onSubmit={handleModalSubmit} className="space-y-4">
          <Input
            label="Moderation Reason *"
            placeholder="Inappropriate language or spam..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalAction(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Confirm
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
