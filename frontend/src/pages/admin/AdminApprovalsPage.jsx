import { useCallback, useEffect, useState } from 'react';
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
  fetchAdminSingersApi,
  updateSingerApprovalApi,
} from '../../services/adminApi';

const PER_PAGE = 10;

export default function AdminApprovalsPage() {
  const [singers, setSingers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusTab, setStatusTab] = useState('Pending Review');
  const [page, setPage] = useState(1);
  const [detailSinger, setDetailSinger] = useState(null);
  const [modalAction, setModalAction] = useState(null); // { singer, status }
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const loadSingers = useCallback(async () => {
    setLoading(true);
    const res = await fetchAdminSingersApi();
    if (!res.ok) {
      setError(res.error || 'Failed to load singer applications.');
    } else {
      setSingers(res.singers);
      setError('');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSingers();
  }, [loadSingers]);

  const filteredList =
    statusTab === 'All'
      ? singers
      : singers.filter((s) => s.status === statusTab);

  const handleApprove = async (singer) => {
    if (submitting) return;
    setSubmitting(true);
    const res = await updateSingerApprovalApi(singer.id, 'Approved', '');
    setSubmitting(false);

    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Approval Failed',
        message: res.error || 'Unable to approve singer.',
      });
      return;
    }

    setSingers((prev) =>
      prev.map((s) => (s.id === res.singer.id ? res.singer : s))
    );
    setToast({
      type: 'success',
      title: 'Singer Approved',
      message: `${res.singer.name} is now Approved.`,
    });
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!reason.trim()) {
      setToast({
        type: 'error',
        title: 'Reason Required',
        message: 'Please provide a reason for this action.',
      });
      return;
    }

    setSubmitting(true);
    const res = await updateSingerApprovalApi(
      modalAction.singer.id,
      modalAction.status,
      reason.trim()
    );
    setSubmitting(false);

    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Update Failed',
        message: res.error || 'Unable to update singer status.',
      });
      return;
    }

    setSingers((prev) =>
      prev.map((s) => (s.id === res.singer.id ? res.singer : s))
    );
    setToast({
      type: 'info',
      title: 'Status Updated',
      message: `${res.singer.name} marked as ${modalAction.status}.`,
    });
    setModalAction(null);
    setReason('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Singer Approvals"
        description="Review singer applications, inspect submitted profiles, and approve or reject."
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        {[
          {
            key: 'Pending Review',
            label: `Pending (${singers.filter((s) => s.status === 'Pending Review').length})`,
          },
          {
            key: 'Changes Requested',
            label: `Changes Requested (${singers.filter((s) => s.status === 'Changes Requested').length})`,
          },
          {
            key: 'Approved',
            label: `Approved (${singers.filter((s) => s.status === 'Approved').length})`,
          },
          {
            key: 'Rejected',
            label: `Rejected (${singers.filter((s) => s.status === 'Rejected').length})`,
          },
          { key: 'All', label: `All (${singers.length})` },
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

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <Card>
          <p className="py-6 text-center text-sm text-text-muted">
            Loading singer applications...
          </p>
        </Card>
      ) : filteredList.length === 0 ? (
        <EmptyState
          title={`No ${statusTab.toLowerCase()} applications`}
          description="No singer profiles match this review filter."
        />
      ) : (
        (() => {
          const totalPages = Math.max(1, Math.ceil(filteredList.length / PER_PAGE));
          const safePage = Math.min(page, totalPages);
          const paginated = filteredList.slice(
            (safePage - 1) * PER_PAGE,
            safePage * PER_PAGE
          );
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
                    <p className="text-sm text-text-muted mb-3 line-clamp-3">
                      {singer.bio || 'No artist bio submitted yet.'}
                    </p>
                    <div className="text-xs text-text-muted space-y-1 mb-4">
                      <p>
                        <span className="font-medium text-text-main">Contact:</span>{' '}
                        {singer.email} &bull; {singer.mobile}
                      </p>
                      <p>
                        <span className="font-medium text-text-main">Languages:</span>{' '}
                        {singer.languages.join(', ') || '—'} &bull;{' '}
                        {singer.experienceYears} yrs
                      </p>
                      {singer.reviewReason && (
                        <p className="text-rose-600">
                          <span className="font-medium">Decision Reason:</span>{' '}
                          {singer.reviewReason}
                        </p>
                      )}
                      {singer.reviewedAt && (
                        <p>
                          <span className="font-medium text-text-main">Reviewed:</span>{' '}
                          {new Date(singer.reviewedAt).toLocaleString()}
                          {singer.reviewedByName ? ` by ${singer.reviewedByName}` : ''}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDetailSinger(singer)}
                      >
                        View Details
                      </Button>
                      {singer.status !== 'Approved' && (
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={submitting}
                          onClick={() => handleApprove(singer)}
                        >
                          Approve
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={submitting}
                        onClick={() =>
                          setModalAction({ singer, status: 'Changes Requested' })
                        }
                      >
                        Request Changes
                      </Button>
                      {singer.status !== 'Rejected' && (
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={submitting}
                          onClick={() => setModalAction({ singer, status: 'Rejected' })}
                        >
                          Reject
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredList.length}
                pageSize={PER_PAGE}
                onPageChange={setPage}
              />
            </>
          );
        })()
      )}

      <Modal
        isOpen={Boolean(detailSinger)}
        onClose={() => setDetailSinger(null)}
        title={detailSinger?.name || 'Singer Details'}
        description={`${detailSinger?.fullName || ''} • ${detailSinger?.city || ''}`}
      >
        {detailSinger && (
          <div className="space-y-3 text-sm">
            <p>
              <span className="text-text-muted">Status:</span>{' '}
              <Badge status={detailSinger.status} />
            </p>
            <p>
              <span className="text-text-muted">Performance Type:</span>{' '}
              {detailSinger.performanceType} ({detailSinger.experienceYears} yrs)
            </p>
            <p>
              <span className="text-text-muted">Starting Rate:</span> ₹
              {Number(detailSinger.startingPrice || 0).toLocaleString('en-IN')}{' '}
              ({detailSinger.pricingUnit})
            </p>
            <p>
              <span className="text-text-muted">Event Types:</span>{' '}
              {detailSinger.eventTypes.join(', ') || '—'}
            </p>
            <p>
              <span className="text-text-muted">Service Details:</span>{' '}
              {detailSinger.serviceDescription || '—'}
            </p>
            {detailSinger.socialLink && (
              <p>
                <span className="text-text-muted">Portfolio / Social Link:</span>{' '}
                {detailSinger.socialLink}
              </p>
            )}
            <p className="text-text-muted leading-relaxed">{detailSinger.bio}</p>
          </div>
        )}
      </Modal>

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
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Submit'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
