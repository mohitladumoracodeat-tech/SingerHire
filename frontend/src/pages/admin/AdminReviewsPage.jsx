import { useState } from 'react';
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
import { getAllReviewsForAdmin, moderateReview } from '../../utils/adminData';

const PER_PAGE = 10;

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState(getAllReviewsForAdmin);
  const [page, setPage] = useState(1);
  const [modalAction, setModalAction] = useState(null); // { id, status }
  const [reason, setReason] = useState('');
  const [toast, setToast] = useState(null);

  const handleModerate = (id, status, modReason = '') => {
    moderateReview(id, status, modReason);
    setReviews(getAllReviewsForAdmin());
    setToast({
      type: 'info',
      title: 'Review Moderated',
      message: `Review marked as ${status}.`,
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
          <Button size="sm" variant="outline" onClick={() => handleModerate(id, 'Approved')}>
            Approve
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

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {(() => {
        const totalPages = Math.max(1, Math.ceil(reviews.length / PER_PAGE));
        const safePage = Math.min(page, totalPages);
        const paginated = reviews.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
        return (
          <>
            <DataTable
              columns={columns}
              data={paginated}
              emptyTitle="No user-submitted reviews yet"
              emptyDescription="Reviews submitted by clients for completed bookings will appear here."
            />
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={reviews.length}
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
