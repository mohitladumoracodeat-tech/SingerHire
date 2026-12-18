import { useCallback, useEffect, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  Drawer,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Toast,
} from '../../components/common';
import {
  fetchAdminSupportTicketsApi,
  fetchSupportTicketDetailApi,
  replySupportTicketApi,
  updateAdminSupportStatusApi,
} from '../../services/platformApi';

const PER_PAGE = 10;

const STATUS_OPTIONS = [
  { value: 'Open', label: 'Open' },
  { value: 'In Progress', label: 'In Progress' },
  { value: 'Resolved', label: 'Resolved' },
  { value: 'Closed', label: 'Closed' },
];

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [savingReply, setSavingReply] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [toast, setToast] = useState(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    const res = await fetchAdminSupportTicketsApi();
    if (res.ok && res.data?.tickets) {
      setTickets(
        res.data.tickets.map((t) => ({
          id: t.id,
          reference: t.reference,
          subject: t.subject,
          category: t.category,
          priority: t.priority,
          status: t.status,
          userRole: t.user_role,
          userName: t.user_name || 'User',
          userEmail: t.user_email || '',
          createdAt: String(t.created_at || '').slice(0, 10),
        }))
      );
      setError('');
    } else {
      setTickets([]);
      setError(res.error || 'Unable to load support tickets.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadTickets();
  }, [loadTickets]);

  const openTicket = async (row) => {
    setSelected(row);
    setMessages([]);
    setReplyText('');
    setLoadingDetail(true);
    const res = await fetchSupportTicketDetailApi(row.id);
    if (res.ok && res.data) {
      setMessages(res.data.messages || []);
      if (res.data.ticket?.status) {
        setSelected((prev) =>
          prev ? { ...prev, status: res.data.ticket.status } : prev
        );
      }
    } else {
      setToast({
        type: 'error',
        title: 'Load Failed',
        message: res.error || 'Unable to load ticket conversation.',
      });
    }
    setLoadingDetail(false);
  };

  const handleStatusChange = async (newStatus) => {
    if (!selected || updatingStatus || !newStatus) return;
    setUpdatingStatus(true);
    const res = await updateAdminSupportStatusApi(selected.id, newStatus);
    setUpdatingStatus(false);
    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Update Failed',
        message: res.error || 'Unable to update ticket status.',
      });
      return;
    }
    setSelected((prev) => (prev ? { ...prev, status: newStatus } : prev));
    setTickets((prev) =>
      prev.map((t) => (t.id === selected.id ? { ...t, status: newStatus } : t))
    );
    setToast({
      type: 'success',
      title: 'Status Updated',
      message: `Ticket ${selected.reference} marked as ${newStatus}.`,
    });
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!selected || savingReply) return;
    const trimmed = replyText.trim();
    if (!trimmed) {
      setToast({
        type: 'error',
        title: 'Message Required',
        message: 'Please enter a reply message.',
      });
      return;
    }
    setSavingReply(true);
    const res = await replySupportTicketApi(selected.id, trimmed);
    setSavingReply(false);
    if (!res.ok) {
      setToast({
        type: 'error',
        title: 'Reply Failed',
        message: res.error || 'Unable to send reply.',
      });
      return;
    }
    setReplyText('');
    const detail = await fetchSupportTicketDetailApi(selected.id);
    if (detail.ok && detail.data?.messages) {
      setMessages(detail.data.messages);
    }
    setToast({
      type: 'success',
      title: 'Reply Sent',
      message: 'Your reply has been saved to MySQL.',
    });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter && t.status !== statusFilter) return false;
      if (
        q &&
        !t.reference.toLowerCase().includes(q) &&
        !t.subject.toLowerCase().includes(q) &&
        !t.userName.toLowerCase().includes(q) &&
        !t.userEmail.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tickets, query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const columns = [
    { key: 'reference', label: 'Reference' },
    { key: 'subject', label: 'Subject' },
    { key: 'userName', label: 'Submitted By' },
    { key: 'category', label: 'Category' },
    {
      key: 'status',
      label: 'Status',
      render: (val) => (
        <Badge
          status={
            val === 'Resolved' || val === 'Closed'
              ? 'Approved'
              : val === 'In Progress'
                ? 'Pending'
                : 'Pending Review'
          }
        >
          {val}
        </Badge>
      ),
    },
    { key: 'createdAt', label: 'Created' },
    {
      key: 'id',
      label: 'Actions',
      render: (_, row) => (
        <Button size="sm" variant="outline" onClick={() => openTicket(row)}>
          View &amp; Reply
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support Tickets"
        description="Review user and singer support tickets, reply, and manage resolution status."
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
        <Toast
          type="error"
          title="Load Failed"
          message={error}
          onClose={() => setError('')}
        />
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search reference, subject, user..."
          className="sm:max-w-xs"
        />
        <Select
          placeholder="Filter by status"
          options={STATUS_OPTIONS}
          value={statusFilter}
          onChange={(v) => {
            setStatusFilter(v);
            setPage(1);
          }}
          searchable={false}
          className="sm:w-48"
        />
      </div>

      <DataTable
        columns={columns}
        data={paginated}
        emptyMessage={
          loading ? 'Loading support tickets...' : 'No support tickets found.'
        }
      />

      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={PER_PAGE}
        onPageChange={setPage}
      />

      <Drawer
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.reference} — ${selected.subject}` : 'Ticket Details'}
        description={
          selected
            ? `${selected.userName} (${selected.userEmail}) • ${selected.category}`
            : ''
        }
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-text-muted">
                Priority: <strong className="text-text-main">{selected.priority}</strong>
              </span>
              <div className="w-44">
                <Select
                  label="Ticket Status"
                  options={STATUS_OPTIONS}
                  value={selected.status}
                  onChange={handleStatusChange}
                  disabled={updatingStatus}
                  searchable={false}
                />
              </div>
            </div>

            <div className="border-t border-border pt-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Conversation History
              </p>
              {loadingDetail ? (
                <p className="text-xs text-text-muted">Loading messages...</p>
              ) : messages.length === 0 ? (
                <p className="text-xs text-text-muted">No messages yet.</p>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3 text-xs space-y-1 ${
                        m.sender_role === 'admin'
                          ? 'border-primary/20 bg-primary-container/40'
                          : 'border-border bg-background'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-text-main">
                          {m.sender_name || m.sender_role} ({m.sender_role})
                        </span>
                        <span className="text-[11px] text-text-muted tabular-nums">
                          {String(m.created_at || '').slice(0, 16).replace('T', ' ')}
                        </span>
                      </div>
                      <p className="text-text-secondary leading-relaxed">{m.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleSendReply} className="border-t border-border pt-4 space-y-3">
              <label className="block text-xs font-semibold text-text-main">
                Reply as Admin
              </label>
              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a helpful response..."
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-main focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                leftIcon={Send}
                disabled={savingReply}
              >
                {savingReply ? 'Sending...' : 'Send Reply'}
              </Button>
            </form>
          </div>
        )}
      </Drawer>
    </div>
  );
}
