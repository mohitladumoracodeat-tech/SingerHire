import { apiRequest } from './apiClient';

export async function fetchAdminSingersApi() {
  const res = await apiRequest('/admin/singers', { method: 'GET' });
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      singers: [],
      error: res.error || 'Failed to load singer applications.',
    };
  }
  return { ok: true, singers: res.data?.singers || [] };
}

export async function updateSingerApprovalApi(singerUserId, status, reason = '') {
  const res = await apiRequest(
    `/admin/singers/${encodeURIComponent(singerUserId)}/approval`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    }
  );
  if (!res.ok || !res.data?.singer) {
    return {
      ok: false,
      status: res.status,
      error: res.error || 'Failed to update singer approval status.',
    };
  }
  return { ok: true, singer: res.data.singer };
}
