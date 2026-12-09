import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Drawer,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Toast,
} from '../../components/common';
import {
  getAllSingersForAdmin,
  updateSingerStatusByAdmin,
} from '../../utils/adminData';

const PER_PAGE = 10;

export default function AdminSingersPage() {
  const [singers, setSingers] = useState(getAllSingersForAdmin);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [genreFilter, setGenreFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [confirmSuspend, setConfirmSuspend] = useState(null);
  const [toast, setToast] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return singers.filter((s) => {
      if (statusFilter && s.status !== statusFilter) return false;
      if (genreFilter && !s.genres.includes(genreFilter)) return false;
      if (cityFilter && s.city !== cityFilter) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.city.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [singers, query, statusFilter, genreFilter, cityFilter]);

  const columns = [
    { key: 'name', label: 'Singer' },
    { key: 'city', label: 'City' },
    {
      key: 'genres',
      label: 'Genres',
      render: (g) => g.slice(0, 2).join(', '),
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <Badge status={val} />,
    },
    {
      key: 'id',
      label: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setSelected(row)}>
            Review
          </Button>
          <Button
            size="sm"
            variant={row.status === 'Suspended' ? 'primary' : 'danger'}
            onClick={() => setConfirmSuspend(row)}
          >
            {row.status === 'Suspended' ? 'Reactivate' : 'Suspend'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Singer Management"
        description="Manage all singer profiles, verification status, and suspensions."
      />

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search singer or city..."
          className="sm:max-w-xs"
        />
        <Select
          placeholder="Filter by status"
          options={[
            { value: 'Pending', label: 'Pending' },
            { value: 'Approved', label: 'Approved' },
            { value: 'Changes Requested', label: 'Changes Requested' },
            { value: 'Rejected', label: 'Rejected' },
            { value: 'Suspended', label: 'Suspended' },
          ]}
          value={statusFilter}
          onChange={(v) => {
            setStatusFilter(v);
            setPage(1);
          }}
          searchable={false}
          className="sm:w-44"
        />
        <Select
          placeholder="Filter by genre"
          options={['Playback', 'Bollywood', 'Sufi', 'Classical', 'Folk', 'Indie Pop', 'Live Band'].map((g) => ({ value: g, label: g }))}
          value={genreFilter}
          onChange={(v) => {
            setGenreFilter(v);
            setPage(1);
          }}
          searchable={false}
          className="sm:w-40"
        />
        <Select
          placeholder="Filter by city"
          options={['Mumbai', 'Delhi', 'Jaipur', 'Bengaluru', 'Pune', 'Chennai', 'Chandigarh'].map((c) => ({ value: c, label: c }))}
          value={cityFilter}
          onChange={(v) => {
            setCityFilter(v);
            setPage(1);
          }}
          searchable={false}
          className="sm:w-40"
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
        title={selected?.name || 'Singer Details'}
        description={`${selected?.city} • ${selected?.experienceYears} yrs`}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <Badge status={selected.status} />
            <p className="text-text-muted">{selected.bio}</p>
            <p><span className="font-medium">Genres:</span> {selected.genres.join(', ')}</p>
            <p><span className="font-medium">Languages:</span> {selected.languages.join(', ')}</p>
            <p><span className="font-medium">Starting Fee:</span> ₹{selected.startingFee.toLocaleString('en-IN')}</p>
            <div className="pt-3 border-t border-border">
              <p className="font-semibold text-text-main mb-1">Services &amp; Packages</p>
              {(selected.packages || []).map((p) => (
                <p key={p.name} className="text-xs text-text-muted">
                  • {p.name} — ₹{p.price.toLocaleString('en-IN')}
                </p>
              ))}
            </div>
            <div className="pt-3 border-t border-border">
              <p className="font-semibold text-text-main mb-1">Portfolio</p>
              {(selected.portfolio || []).map((item) => (
                <p key={item.id} className="text-xs text-text-muted">
                  • [{item.type}] {item.title} ({item.duration})
                </p>
              ))}
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        isOpen={Boolean(confirmSuspend)}
        onClose={() => setConfirmSuspend(null)}
        onConfirm={() => {
          const nextStatus =
            confirmSuspend.status === 'Suspended' ? 'Approved' : 'Suspended';
          updateSingerStatusByAdmin(confirmSuspend.id, nextStatus);
          setSingers(getAllSingersForAdmin());
          setToast({
            type: 'success',
            title: 'Singer Updated',
            message: `${confirmSuspend.name} is now ${nextStatus}.`,
          });
          setConfirmSuspend(null);
        }}
        title={`${confirmSuspend?.status === 'Suspended' ? 'Reactivate' : 'Suspend'} Singer?`}
        description={`Confirm status change for ${confirmSuspend?.name}?`}
        confirmLabel="Confirm"
      />
    </div>
  );
}
