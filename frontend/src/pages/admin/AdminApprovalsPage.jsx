import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Toast,
} from '../../components/common';
import {
  getAllSingersForAdmin,
  updateSingerStatusByAdmin,
} from '../../utils/adminData';

const PER_PAGE = 10;

export default function AdminApprovalsPage() {
  const [singers, setSingers] = useState(getAllSingersForAdmin);
  const [statusTab, setStatusTab] = useState('All');
  const [page, setPage] = useState(1);
  const [modalAction, setModalAction] = useState(null); // { singer, status }
  const [reason, setReason] = useState('');
  const [toast, setToast] = useState(null);

  const allPending = singers.filter(
    (s) => s.status === 'Pending' || s.status === 'Changes Requested'
  );
  const pendingList =
    statusTab === 'All'
      ? allPending
      : allPending.filter((s) => s.status === statusTab);

  const handleApprove = (singer) => {
    updateSingerStatusByAdmin(singer.id, 'Approved');
    setSingers(getAllSingersForAdmin());
    setToast({
      type: 'success',
      title: 'Singer Approved',
      message: `${singer.name} is now Approved.`,
    });
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setToast({
        type: 'error',
        title: 'Reason Required',
        message: 'Please provide a reason for this action.',
      });
      return;
    }
    updateSingerStatusByAdmin(
      modalAction.singer.id,
      modalAction.status,
      reason.trim()
    );
    setSingers(getAllSingersForAdmin());
    setToast({
      type: 'info',
      title: 'Status Updated',
      message: `${modalAction.singer.name} marked as ${modalAction.status}.`,
    });
    setModalAction(null);
    setReason('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Singer Approvals"
        description="Review pending singer applications, approve profiles, or request changes."
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        {[
          { key: 'All', label: `All (${allPending.length})` },
          {
            key: 'Pending',
            label: `Pending (${allPending.filter((s) => s.status === 'Pending').length})`,
          },
          {
            key: 'Changes Requested',
            label: `Changes Requested (${allPending.filter((s) => s.status === 'Changes Requested').length})`,
          },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setStatusTab(tab.key);
              setPage(1);
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              statusTab === tab.key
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

      {pendingList.length === 0 ? (
        <EmptyState
          title="No pending approvals"
          description="All singer applications have been reviewed."
        />
      ) : (
        (() => {
          const totalPages = Math.max(1, Math.ceil(pendingList.length / PER_PAGE));
          const safePage = Math.min(page, totalPages);
          const paginated = pendingList.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
          return (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {paginated.map((singer) => (
                  <Card
                    key={singer.id}
                    title={singer.name}
                    subtitle={`${singer.city} • ${singer.genres.join(', ')}`}
                    headerAction={<Badge status={singer.status} />}
                  >
                    <p className="text-sm text-text-muted mb-4">{singer.bio}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleApprove(singer)}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setModalAction({ singer, status: 'Changes Requested' })
                        }
                      >
                        Request Changes
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setModalAction({ singer, status: 'Rejected' })}
                      >
                        Reject
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={pendingList.length}
                pageSize={PER_PAGE}
                onPageChange={setPage}
              />
            </>
          );
        })()
      )}

      <Modal
        isOpen={Boolean(modalAction)}
        onClose={() => setModalAction(null)}
        title={modalAction?.status || 'Action'}
        description={`Provide a reason for ${modalAction?.singer?.name}`}
      >
        <form onSubmit={handleModalSubmit} className="space-y-4">
          <Input
            label="Reason *"
            placeholder="Please add more portfolio clips..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalAction(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Submit
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
