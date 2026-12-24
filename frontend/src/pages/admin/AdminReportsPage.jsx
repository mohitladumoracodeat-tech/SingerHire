import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button, Card, DataTable, Input, PageHeader, Pagination, Toast } from '../../components/common';
import { fetchAdminHiringRequestsApi } from '../../services/hiringRequestApi';

const PER_PAGE = 10;

export default function AdminReportsPage() {
  const [allRequests, setAllRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const res = await fetchAdminHiringRequestsApi();
      if (!active) return;
      if (res.ok && Array.isArray(res.requests)) {
        setAllRequests(res.requests);
        setError('');
      } else {
        setAllRequests([]);
        setError(res.error || 'Unable to load reports data.');
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const reportData = useMemo(() => {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      months.push({
        month: label,
        requests: allRequests.filter((r) => String(r.createdAt || '').startsWith(key)).length,
      });
    }
    return months;
  }, [allRequests]);

  const requests = allRequests.filter((r) => {
    if (startDate && r.eventDate < startDate) return false;
    if (endDate && r.eventDate > endDate) return false;
    return true;
  });

  const exportCsv = () => {
    const header = ['Reference', 'Singer', 'Event Type', 'Event Date', 'City', 'Status'];
    const rows = requests.map((r) => [
      r.reference,
      r.singerName,
      r.eventType,
      r.eventDate,
      r.city,
      r.status,
    ]);
    const csvContent = [header, ...rows]
      .map((row) => row.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'singerhire-requests-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Platform growth metrics and downloadable CSV reports."
        actions={
          <Button
            variant="primary"
            size="sm"
            leftIcon={Download}
            onClick={exportCsv}
          >
            Export Requests CSV
          </Button>
        }
      />

      {error && (
        <Toast type="error" title="Load Failed" message={error} onClose={() => setError('')} />
      )}

      {/* Stitch Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="rounded-[18px] border border-border bg-surface p-5 shadow-xs flex flex-col gap-1">
          <span className="text-xs font-semibold text-text-muted">Filtered Requests</span>
          <p className="font-display text-3xl font-bold text-text-main tabular-nums">
            {requests.length}
          </p>
        </div>
        <div className="rounded-[18px] border border-border bg-surface p-5 shadow-xs flex flex-col gap-1">
          <span className="text-xs font-semibold text-text-muted">Accepted &amp; Completed</span>
          <p className="font-display text-3xl font-bold text-success tabular-nums">
            {requests.filter((r) => r.status === 'Accepted' || r.status === 'Completed').length}
          </p>
        </div>
        <div className="rounded-[18px] border border-border bg-surface p-5 shadow-xs flex flex-col gap-1">
          <span className="text-xs font-semibold text-text-muted">Pending Review</span>
          <p className="font-display text-3xl font-bold text-warning tabular-nums">
            {requests.filter((r) => r.status === 'Pending').length}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <Input
          label="From Event Date"
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(1);
          }}
          className="w-44"
        />
        <Input
          label="To Event Date"
          type="date"
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setPage(1);
          }}
          className="w-44"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card title="Filtered Requests">
          <p className="text-2xl font-bold text-text-main">{requests.length}</p>
        </Card>
        <Card title="Accepted">
          <p className="text-2xl font-bold text-primary">
            {requests.filter((r) => r.status === 'Accepted').length}
          </p>
        </Card>
        <Card title="Completed">
          <p className="text-2xl font-bold text-success">
            {requests.filter((r) => r.status === 'Completed').length}
          </p>
        </Card>
      </div>

      <Card title="Monthly Requests (Last 6 Months)">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reportData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
              <YAxis stroke="#64748B" fontSize={12} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="requests" fill="#2563EB" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {(() => {
        const totalPages = Math.max(1, Math.ceil(requests.length / PER_PAGE));
        const safePage = Math.min(page, totalPages);
        const paginated = requests.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
        return (
          <>
            <DataTable
              columns={[
                { key: 'reference', label: 'Reference' },
                { key: 'singerName', label: 'Singer' },
                { key: 'eventType', label: 'Event' },
                { key: 'eventDate', label: 'Date' },
                { key: 'city', label: 'City' },
                { key: 'status', label: 'Status' },
              ]}
              data={paginated}
              emptyMessage={loading ? 'Loading requests...' : 'No requests match the selected date range.'}
            />
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={requests.length}
              pageSize={PER_PAGE}
              onPageChange={setPage}
            />
          </>
        );
      })()}
    </div>
  );
}
