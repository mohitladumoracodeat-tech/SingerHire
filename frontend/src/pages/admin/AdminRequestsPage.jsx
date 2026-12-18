import { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  DataTable,
  Drawer,
  Input,
  Modal,
  PageHeader,
  Pagination,
  PaymentStatusBadge,
  SearchInput,
  Select,
  StatusTimeline,
  Toast,
} from '../../components/common';
import {
  fetchAdminHiringRequestsApi,
  updateAdminHiringRequestStatusApi,
} from '../../services/hiringRequestApi';

const PER_PAGE = 10;

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [statusModal, setStatusModal] = useState(false);
  const [nextStatus, setNextStatus] = useState('Completed');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const res = await fetchAdminHiringRequestsApi();
      if (!active) return;
      if (!res.ok) {
        setError(res.error || 'Failed to load hiring requests.');
      } else {
        setRequests(res.requests);
        setError('');
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (
        q &&
        !r.reference.toLowerCase().includes(q) &&
        !r.singerName.toLowerCase().includes(q) &&
        !r.city.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [requests, query, statusFilter]);

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!reason.trim()) {
      setToast({
        type: 'error',
        title: 'Reason Required',
        message: 'Please provide a reason for updating the request status.',
      });
      return;
    }
    setSubmitting(true);
    const res = await updateAdminHiringRequestStatusApi(
      selected.id,
      nextStatus,
      reason.trim()
    );
    setSubmitting(false);

    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Update Failed',
        message: res.error || 'Unable to update request status.',
      });
      return;
    }

    setRequests((prev) =>
      prev.map((r) => (r.id === res.request.id ? res.request : r))
    );
    setSelected(res.request);
    setStatusModal(false);
    setReason('');
    setToast({
      type: 'success',
      title: 'Request Updated',
      message: `Status updated to ${nextStatus}.`,
    });
  };

  const columns = [
    { key: 'reference', label: 'Request ID' },
    { key: 'contactDetails', label: 'Client' },
    { key: 'singerName', label: 'Singer' },
    { key: 'eventDate', label: 'Event Date' },
    { key: 'city', label: 'City' },
    { key: 'submittedAt', label: 'Submitted' },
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
    {
      key: 'id',
      label: 'Action',
      render: (_, row) => (
        <Button size="sm" variant="outline" onClick={() => setSelected(row)}>
          Manage
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hiring Requests"
        description="Monitor and manage all platform hiring requests."
      />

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

      {loading && (
        <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
          Loading hiring requests...
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search ref, singer, or city..."
          className="sm:max-w-xs"
        />
        <Select
          placeholder="Filter by status"
          options={[
            { value: 'Pending', label: 'Pending' },
            { value: 'Accepted', label: 'Accepted' },
            { value: 'Completed', label: 'Completed' },
            { value: 'Rejected', label: 'Rejected' },
            { value: 'Cancelled', label: 'Cancelled' },
          ]}
          value={statusFilter}
          onChange={(v) => {
            setStatusFilter(v);
            setPage(1);
          }}
          searchable={false}
          className="sm:w-44"
        />
      </div>

      {(() => {
        const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
        const safePage = Math.min(page, totalPages);
        const paginated = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
        return (
          <>
            <DataTable columns={columns} data={paginated} />
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={PER_PAGE}
              onPageChange={setPage}
            />
          </>
        );
      })()}

      <Drawer
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.reference || 'Request Details'}
        description={`${selected?.singerName} • ${selected?.eventType}`}
        footer={
          <Button
            variant="primary"
            className="w-full"
            onClick={() => setStatusModal(true)}
          >
            Update Status
          </Button>
        }
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <Badge status={selected.status} />
            <p><span className="text-text-muted">Client:</span> {selected.contactDetails}</p>
            <p><span className="text-text-muted">Venue:</span> {selected.venueName}, {selected.city}</p>
            <p><span className="text-text-muted">Event Date:</span> {selected.eventDate}</p>
            <p><span className="text-text-muted">Budget:</span> {selected.budgetRange}</p>
            <div className="pt-4 border-t border-border">
              <p className="font-semibold text-text-main mb-3">Status Timeline</p>
              <StatusTimeline
                steps={[
                  { title: 'Submitted', timestamp: selected.submittedAt, status: 'done' },
                  { title: `Current: ${selected.status}`, status: 'current' },
                ]}
              />
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        isOpen={statusModal}
        onClose={() => setStatusModal(false)}
        title="Update Request Status"
      >
        <form onSubmit={handleUpdateStatus} className="space-y-4">
          <Select
            label="New Status"
            options={[
              { value: 'Pending', label: 'Pending' },
              { value: 'Accepted', label: 'Accepted' },
              { value: 'Completed', label: 'Completed' },
              { value: 'Rejected', label: 'Rejected' },
              { value: 'Cancelled', label: 'Cancelled' },
            ]}
            value={nextStatus}
            onChange={setNextStatus}
            searchable={false}
          />
          <Input
            label="Mandatory Reason *"
            placeholder="Admin status override reason..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setStatusModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Status
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
