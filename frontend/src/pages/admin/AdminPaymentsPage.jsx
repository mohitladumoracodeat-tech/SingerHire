import { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Modal,
  PageHeader,
  Pagination,
  PaymentStatusBadge,
  SearchInput,
  Select,
  formatPaymentMethod,
} from '../../components/common';
import { fetchAdminPaymentsApi } from '../../services/hiringRequestApi';

const PER_PAGE = 10;

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const res = await fetchAdminPaymentsApi();
      if (!active) return;
      if (!res.ok) {
        setError(res.error || 'Failed to load payments.');
      } else {
        setPayments(res.payments);
        setSummary(res.summary);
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
    return payments.filter((p) => {
      if (methodFilter && p.paymentMethod !== methodFilter) return false;
      if (statusFilter && p.paymentStatus !== statusFilter) return false;
      if (
        q &&
        !String(p.bookingReference || '').toLowerCase().includes(q) &&
        !String(p.transactionReference || '').toLowerCase().includes(q) &&
        !String(p.userName || '').toLowerCase().includes(q) &&
        !String(p.singerName || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [payments, query, methodFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const columns = [
    {
      key: 'transactionReference',
      label: 'Tx Ref',
      render: (val) => (
        <span className="font-mono text-xs text-text-muted">{val || '—'}</span>
      ),
    },
    {
      key: 'bookingReference',
      label: 'Booking',
      render: (val, row) => (
        <div>
          <p className="font-mono text-xs font-semibold text-text-main">
            {val || `#${row.bookingId}`}
          </p>
          <p className="text-[11px] text-text-muted">{row.eventType || ''}</p>
        </div>
      ),
    },
    { key: 'userName', label: 'Client' },
    { key: 'singerName', label: 'Singer' },
    {
      key: 'amount',
      label: 'Amount',
      render: (val) => (
        <span className="font-semibold tabular-nums text-text-main">
          ₹{Number(val || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'paymentMethod',
      label: 'Method',
      render: (val, row) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-medium text-text-main">
            {formatPaymentMethod(val)}
          </span>
          {row.isTest && (
            <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-700">
              Demo / Test Only
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'paymentStatus',
      label: 'Status',
      render: (_, row) => <PaymentStatusBadge payment={row} />,
    },
    {
      key: 'id',
      label: 'Action',
      render: (_, row) => (
        <Button size="sm" variant="outline" onClick={() => setSelected(row)}>
          Inspect
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Transactions"
        description="Track offline booking payments and test-only demo QR simulations. Demo payments are never counted as real revenue."
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs font-semibold text-text-muted">Total Payments</p>
          <p className="mt-1 font-display text-2xl font-bold text-text-main tabular-nums">
            {summary ? summary.totalPayments : payments.length}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-semibold text-text-muted">Pending Offline</p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-600 tabular-nums">
            {summary
              ? summary.pendingOfflineCount
              : payments.filter(
                  (p) =>
                    p.paymentMethod === 'offline' && p.paymentStatus === 'pending'
                ).length}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-semibold text-text-muted">
            Confirmed Offline Revenue
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-600 tabular-nums">
            ₹
            {Number(summary?.confirmedOfflineRevenue || 0).toLocaleString(
              'en-IN'
            )}
          </p>
          <p className="mt-0.5 text-[11px] text-text-muted">
            Excludes demo/test transactions
          </p>
        </Card>
        <Card>
          <p className="text-xs font-semibold text-text-muted">
            Demo Payments (Test Only)
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-primary tabular-nums">
            {summary
              ? summary.demoPaidCount
              : payments.filter(
                  (p) => p.isTest && p.paymentStatus === 'paid'
                ).length}
          </p>
          <p className="mt-0.5 text-[11px] text-text-muted">
            Simulated ₹
            {Number(summary?.demoPaidAmount || 0).toLocaleString('en-IN')}
          </p>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search booking ref, tx ref, client, singer..."
          className="flex-1"
        />
        <Select
          options={[
            { value: '', label: 'All Methods' },
            { value: 'offline', label: 'Offline Payment' },
            { value: 'online_demo', label: 'Online Payment (Demo)' },
          ]}
          value={methodFilter}
          onChange={(v) => {
            setMethodFilter(v);
            setPage(1);
          }}
          className="sm:w-52"
        />
        <Select
          options={[
            { value: '', label: 'All Statuses' },
            { value: 'pending', label: 'Pending' },
            { value: 'paid', label: 'Paid / Paid (Demo)' },
            { value: 'failed', label: 'Failed' },
            { value: 'cancelled', label: 'Cancelled' },
          ]}
          value={statusFilter}
          onChange={(v) => {
            setStatusFilter(v);
            setPage(1);
          }}
          className="sm:w-48"
        />
      </div>

      {loading ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
          Loading payments...
        </div>
      ) : (
        <DataTable columns={columns} data={paginated} />
      )}

      {filtered.length > PER_PAGE && (
        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PER_PAGE}
          onPageChange={setPage}
        />
      )}

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Payment Details — ${selected?.transactionReference || ''}`}
      >
        {selected && (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-border bg-background p-4">
              <div>
                <p className="text-xs text-text-muted">Booking Reference</p>
                <p className="font-mono font-semibold text-text-main">
                  {selected.bookingReference || `#${selected.bookingId}`}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted">Booking Status</p>
                <Badge status={selected.bookingStatus || 'Pending'} />
              </div>
              <div>
                <p className="text-xs text-text-muted">Client</p>
                <p className="font-medium text-text-main">{selected.userName || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted">Singer</p>
                <p className="font-medium text-text-main">{selected.singerName || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted">Method</p>
                <p className="font-medium text-text-main">
                  {formatPaymentMethod(selected.paymentMethod)}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted">Amount</p>
                <p className="font-bold text-text-main">
                  ₹{Number(selected.amount || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-muted">Payment Status</p>
                <div className="mt-0.5">
                  <PaymentStatusBadge payment={selected} />
                </div>
              </div>
              <div>
                <p className="text-xs text-text-muted">Test / Demo Flag</p>
                <p className="font-medium text-text-main">
                  {selected.isTest ? 'Yes (Test Only)' : 'No (Real Offline)'}
                </p>
              </div>
            </div>
            {Array.isArray(selected.auditLog) && selected.auditLog.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                  Audit Trail
                </p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {selected.auditLog.map((entry, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-border px-3 py-2 text-xs"
                    >
                      <p className="font-semibold text-text-main">{entry.action}</p>
                      <p className="text-text-muted">
                        {entry.actor ? `${entry.actor} • ` : ''}
                        {entry.at}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
