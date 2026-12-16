import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  DataTable,
  PageHeader,
} from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { getUserRequests } from '../../utils/hiringRequests';

const TABS = [
  'All',
  'Pending',
  'Accepted',
  'Rejected',
  'Completed',
  'Cancelled',
];

export default function UserRequestsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('All');
  const requests = getUserRequests(user?.id);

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
      key: 'id',
      label: 'Action',
      render: (id) => (
        <Link
          to={`/user/requests/${id}`}
          className="text-primary font-medium hover:underline"
        >
          View Details
        </Link>
      ),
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

      <DataTable
        columns={columns}
        data={filtered}
        emptyTitle={`No ${activeTab === 'All' ? '' : activeTab.toLowerCase()} requests`}
        emptyDescription="Your hiring requests will appear here."
      />
    </div>
  );
}
