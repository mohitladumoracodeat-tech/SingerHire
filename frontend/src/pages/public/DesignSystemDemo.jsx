import { useState } from 'react';
import { Mic2, Mail, Plus, Trash2, Sparkles } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  DashboardCardSkeleton,
  Drawer,
  EmptyState,
  FilterControls,
  FormField,
  Input,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  SectionHeader,
  Select,
  SingerCardSkeleton,
  StarRating,
  StatusTimeline,
  Toast,
} from '../../components/common';

const GENRE_OPTIONS = [
  { value: 'bollywood', label: 'Bollywood' },
  { value: 'sufi', label: 'Sufi' },
  { value: 'classical', label: 'Classical' },
  { value: 'pop', label: 'Indie Pop' },
  { value: 'ghazal', label: 'Ghazal' },
];

const DEMO_ROWS = [
  { id: 1, singer: 'Aarav Mehta', genre: 'Bollywood', city: 'Mumbai', fee: '₹25,000', status: 'Accepted' },
  { id: 2, singer: 'Neha Sharma', genre: 'Sufi', city: 'Delhi', fee: '₹30,000', status: 'Pending' },
  { id: 3, singer: 'Rohan Verma', genre: 'Classical', city: 'Jaipur', fee: '₹18,000', status: 'Completed' },
  { id: 4, singer: 'Kavya Nair', genre: 'Indie Pop', city: 'Bengaluru', fee: '₹22,000', status: 'Changes Requested' },
];

const TABLE_COLUMNS = [
  { key: 'singer', label: 'Singer' },
  { key: 'genre', label: 'Genre' },
  { key: 'city', label: 'City' },
  { key: 'fee', label: 'Fee' },
  {
    key: 'status',
    label: 'Status',
    render: (val) => <Badge status={val} />,
  },
];

export default function DesignSystemDemo() {
  const [textVal, setTextVal] = useState('');
  const [passwordVal, setPasswordVal] = useState('secret123');
  const [singleSelect, setSingleSelect] = useState('bollywood');
  const [multiSelect, setMultiSelect] = useState(['bollywood', 'sufi']);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [rating, setRating] = useState(4);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toastType, setToastType] = useState(null);
  const [loadingBtn, setLoadingBtn] = useState(false);

  const filteredRows = DEMO_ROWS.filter((r) =>
    r.singer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleLoadingClick = () => {
    setLoadingBtn(true);
    setTimeout(() => setLoadingBtn(false), 1200);
  };

  return (
    <div className="min-h-screen bg-background text-text-main">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        <PageHeader
          title="SingerHire Design System"
          description="Internal UI verification page for Phase 2 light-theme components."
          actions={
            <>
              <Button variant="outline" onClick={() => setDrawerOpen(true)}>
                Open Drawer
              </Button>
              <Button variant="primary" leftIcon={Plus} onClick={() => setModalOpen(true)}>
                Open Modal
              </Button>
            </>
          }
        />

        {/* Buttons */}
        <section>
          <SectionHeader
            title="Buttons"
            description="Variants, sizes, and interactive loading/disabled states."
          />
          <Card>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger" leftIcon={Trash2} onClick={() => setConfirmOpen(true)}>
                Danger
              </Button>
              <Button variant="primary" loading={loadingBtn} onClick={handleLoadingClick}>
                {loadingBtn ? 'Saving...' : 'Click to Load'}
              </Button>
              <Button variant="primary" disabled>
                Disabled
              </Button>
            </div>
          </Card>
        </section>

        {/* Inputs & Selects */}
        <section>
          <SectionHeader
            title="Inputs & Selects"
            description="Form controls with validation, helper text, password toggle, and multi-select chips."
          />
          <Card>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                id="demo-email"
                label="Email Address"
                placeholder="you@example.com"
                leftIcon={Mail}
                value={textVal}
                onChange={(e) => setTextVal(e.target.value)}
                helperText="We will never share your email."
              />
              <Input
                id="demo-password"
                type="password"
                label="Password"
                value={passwordVal}
                onChange={(e) => setPasswordVal(e.target.value)}
                helperText="Click the eye icon to toggle visibility."
              />
              <Input
                id="demo-error"
                label="Error State"
                placeholder="Invalid input"
                error="This field is required."
              />
              <Input
                id="demo-disabled"
                label="Disabled Input"
                value="Read-only value"
                disabled
              />
              <Select
                label="Primary Genre (Single Select)"
                options={GENRE_OPTIONS}
                value={singleSelect}
                onChange={setSingleSelect}
              />
              <Select
                label="Performance Genres (Multi-Select)"
                options={GENRE_OPTIONS}
                value={multiSelect}
                onChange={setMultiSelect}
                multiple
              />
            </div>
          </Card>
        </section>

        {/* Badges, Avatars, Ratings, Timeline */}
        <section>
          <SectionHeader
            title="Status Badges, Avatars, Ratings & Timeline"
            description="All booking and verification statuses."
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card title="Status Badges" icon={Sparkles}>
              <div className="flex flex-wrap gap-2">
                <Badge status="Draft" />
                <Badge status="Pending" />
                <Badge status="Accepted" />
                <Badge status="Approved" />
                <Badge status="Completed" />
                <Badge status="Rejected" />
                <Badge status="Cancelled" />
                <Badge status="Changes Requested" />
                <Badge status="Suspended" />
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-4 pt-4 border-t border-border">
                <Avatar name="Aarav Mehta" size="sm" />
                <Avatar name="Neha Sharma" size="md" />
                <Avatar name="Rohan Verma" size="lg" />
                <StarRating rating={rating} reviewCount={42} interactive onChange={setRating} size="lg" />
              </div>
            </Card>

            <Card title="Booking Status Timeline" icon={Mic2}>
              <StatusTimeline
                steps={[
                  { title: 'Booking Request Sent', timestamp: 'Dec 08, 10:00 AM', status: 'done' },
                  { title: 'Singer Accepted Request', timestamp: 'Dec 08, 11:30 AM', status: 'done' },
                  { title: 'Event Performance', timestamp: 'Dec 15, 07:00 PM', status: 'current' },
                  { title: 'Review & Completion', status: 'pending' },
                ]}
              />
            </Card>
          </div>
        </section>

        {/* Toasts */}
        <section>
          <SectionHeader
            title="Toasts & Alerts"
            description="Interactive feedback banners."
          />
          <Card>
            <div className="flex flex-wrap gap-2 mb-4">
              <Button size="sm" variant="outline" onClick={() => setToastType('success')}>
                Show Success
              </Button>
              <Button size="sm" variant="outline" onClick={() => setToastType('error')}>
                Show Error
              </Button>
              <Button size="sm" variant="outline" onClick={() => setToastType('warning')}>
                Show Warning
              </Button>
              <Button size="sm" variant="outline" onClick={() => setToastType('info')}>
                Show Info
              </Button>
            </div>
            {toastType && (
              <Toast
                type={toastType}
                title={`${toastType.toUpperCase()} Notification`}
                message="This is a live reusable Toast component."
                onClose={() => setToastType(null)}
              />
            )}
          </Card>
        </section>

        {/* Data Table & Pagination */}
        <section className="space-y-4">
          <SectionHeader
            title="Data Table, Search & Pagination"
            description="Responsive table with live search filtering."
          />
          <FilterControls
            hasActiveFilters={Boolean(searchQuery)}
            onReset={() => setSearchQuery('')}
          >
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search singer name..."
              className="max-w-xs"
            />
          </FilterControls>
          <DataTable columns={TABLE_COLUMNS} data={filteredRows} />
          <Pagination currentPage={page} totalPages={3} onPageChange={setPage} />
        </section>

        {/* Skeletons & Empty State */}
        <section className="space-y-4">
          <SectionHeader
            title="Loading Skeletons & Empty State"
            description="Consistent loading placeholders and empty-state guidance."
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <DashboardCardSkeleton />
            <SingerCardSkeleton />
            <EmptyState
              title="No bookings yet"
              description="Once you hire a singer, your bookings will appear here."
              actionLabel="Browse Singers"
              onAction={() => setToastType('info')}
            />
          </div>
        </section>
      </div>

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Book Singer"
        description="Send a booking request to Aarav Mehta."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setModalOpen(false)}>
              Send Request
            </Button>
          </>
        }
      >
        <FormField label="Event Date" required>
          <Input type="date" />
        </FormField>
      </Modal>

      {/* Drawer */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Filter Singers"
        description="Refine your discovery results."
        footer={
          <Button variant="primary" className="w-full" onClick={() => setDrawerOpen(false)}>
            Apply Filters
          </Button>
        }
      >
        <Select
          label="Genres"
          options={GENRE_OPTIONS}
          value={multiSelect}
          onChange={setMultiSelect}
          multiple
        />
      </Drawer>

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          setToastType('success');
        }}
        title="Cancel Booking?"
        description="Are you sure you want to cancel this booking request? This action cannot be undone."
        confirmLabel="Yes, Cancel"
      />
    </div>
  );
}
