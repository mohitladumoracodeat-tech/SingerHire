import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { fetchAdminHiringRequestsApi } from '../../services/hiringRequestApi';
import {
  fetchAdminUsersApi,
  updateAdminUserStatusApi,
} from '../../services/platformApi';

const PER_PAGE = 10;

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [confirmUser, setConfirmUser] = useState(null);
  const [toast, setToast] = useState(null);

  const loadData = useCallback(async () => {
    const [uRes, rRes] = await Promise.all([
      fetchAdminUsersApi(),
      fetchAdminHiringRequestsApi(),
    ]);
    if (uRes.ok && uRes.data?.users) {
      setUsers(
        uRes.data.users.map((u) => ({
          ...u,
          status: u.accountStatus,
          registeredAt: String(u.createdAt || '').slice(0, 10),
        }))
      );
    } else if (!uRes.ok) {
      setToast({
        type: 'error',
        title: 'Load Failed',
        message: uRes.error || 'Unable to load users.',
      });
    }
    if (rRes.ok) {
      setRequests(rRes.requests || []);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((u) => {
        if (roleFilter && u.role !== roleFilter) return false;
        if (
          q &&
          !u.name.toLowerCase().includes(q) &&
          !u.email.toLowerCase().includes(q) &&
          !(u.city || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortBy === 'date'
          ? (b.registeredAt || '').localeCompare(a.registeredAt || '')
          : a.name.localeCompare(b.name)
      );
  }, [users, query, roleFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'city', label: 'City' },
    { key: 'role', label: 'Role' },
    {
      key: 'status',
      label: 'Status',
      render: (val) => (
        <Badge status={val === 'Active' ? 'Approved' : 'Suspended'}>{val}</Badge>
      ),
    },
    {
      key: 'id',
      label: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedUser(row);
            }}
          >
            Details
          </Button>
          <Button
            size="sm"
            variant={row.status === 'Active' ? 'danger' : 'primary'}
            onClick={(e) => {
              e.stopPropagation();
              setConfirmUser(row);
            }}
          >
            {row.status === 'Active' ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="View registered users, inspect details, and manage account status."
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
          placeholder="Search name, email, or city..."
          className="sm:max-w-xs"
        />
        <Select
          placeholder="Filter by role"
          options={[
            { value: 'user', label: 'User' },
            { value: 'singer', label: 'Singer' },
            { value: 'admin', label: 'Admin' },
          ]}
          value={roleFilter}
          onChange={(v) => {
            setRoleFilter(v);
            setPage(1);
          }}
          searchable={false}
          className="sm:w-44"
        />
        <Select
          options={[
            { value: 'name', label: 'Sort: Name' },
            { value: 'date', label: 'Sort: Recent' },
          ]}
          value={sortBy}
          onChange={setSortBy}
          searchable={false}
          className="sm:w-40"
        />
      </div>

      <DataTable columns={columns} data={paginated} />
      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={PER_PAGE}
        onPageChange={setPage}
      />

      <Drawer
        isOpen={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.name || 'User Details'}
        description={selectedUser?.email}
      >
        {selectedUser && (
          <div className="space-y-3 text-sm">
            <p><span className="text-text-muted">Mobile:</span> {selectedUser.mobile}</p>
            <p><span className="text-text-muted">City:</span> {selectedUser.city}</p>
            <p><span className="text-text-muted">Role:</span> {selectedUser.role}</p>
            <p><span className="text-text-muted">Registered:</span> {selectedUser.registeredAt}</p>
            <p><span className="text-text-muted">Status:</span> {selectedUser.status}</p>
            <div className="pt-4 border-t border-border">
              <p className="font-semibold text-text-main mb-2">Request History</p>
              {requests
                .filter((r) => r.userId === selectedUser.id)
                .map((r) => (
                  <div key={r.id} className="text-xs py-1.5 border-b border-border last:border-0">
                    {r.reference} • {r.singerName} ({r.status})
                  </div>
                ))}
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        isOpen={Boolean(confirmUser)}
        onClose={() => setConfirmUser(null)}
        onConfirm={async () => {
          const nextStatus =
            confirmUser.status === 'Active' ? 'Suspended' : 'Active';
          const res = await updateAdminUserStatusApi(confirmUser.id, nextStatus);
          setConfirmUser(null);
          if (!res.ok) {
            setToast({
              type: 'error',
              title: 'Update Failed',
              message: res.error || 'Unable to update user status.',
            });
            return;
          }
          await loadData();
          setToast({
            type: 'success',
            title: 'User Status Updated',
            message: `${confirmUser.name} is now ${nextStatus}.`,
          });
        }}
        title={`${confirmUser?.status === 'Active' ? 'Deactivate' : 'Activate'} User?`}
        description={`Are you sure you want to change account status for ${confirmUser?.name}?`}
        confirmLabel="Confirm"
      />
    </div>
  );
}
