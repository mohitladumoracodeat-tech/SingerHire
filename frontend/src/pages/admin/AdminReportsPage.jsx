import { useState } from 'react';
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
import { Button, Card, DataTable, Input, PageHeader, Pagination } from '../../components/common';
import { getAllRequestsForAdmin } from '../../utils/adminData';

const REPORT_DATA = [
  { month: 'Jul', users: 18, singers: 5, requests: 12 },
  { month: 'Aug', users: 26, singers: 8, requests: 19 },
  { month: 'Sep', users: 34, singers: 11, requests: 25 },
  { month: 'Oct', users: 45, singers: 14, requests: 38 },
  { month: 'Nov', users: 58, singers: 19, requests: 49 },
  { month: 'Dec', users: 72, singers: 24, requests: 61 },
];

const PER_PAGE = 10;

export default function AdminReportsPage() {
  const allRequests = getAllRequestsForAdmin();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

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

      <Card title="Monthly Requests (Sample)">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={REPORT_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
              <YAxis stroke="#64748B" fontSize={12} />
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
