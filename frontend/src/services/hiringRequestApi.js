import { apiRequest } from './apiClient';

export async function createHiringRequestApi(payload) {
  const res = await apiRequest('/hiring-requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok || !res.data?.request) {
    return {
      ok: false,
      status: res.status,
      error: res.error || 'Failed to submit hiring request.',
    };
  }
  return { ok: true, request: res.data.request };
}

export async function fetchMyHiringRequestsApi() {
  const res = await apiRequest('/hiring-requests/my', { method: 'GET' });
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      requests: [],
      error: res.error || 'Failed to load hiring requests.',
    };
  }
  return { ok: true, requests: res.data?.requests || [] };
}

export async function fetchHiringRequestByIdApi(requestId) {
  const res = await apiRequest(`/hiring-requests/${encodeURIComponent(requestId)}`, {
    method: 'GET',
  });
  if (!res.ok || !res.data?.request) {
    return {
      ok: false,
      status: res.status,
      request: null,
      error: res.error || 'Failed to load hiring request details.',
    };
  }
  return { ok: true, request: res.data.request };
}

export async function cancelMyHiringRequestApi(requestId, reason) {
  const res = await apiRequest(
    `/hiring-requests/${encodeURIComponent(requestId)}/cancel`,
    {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    }
  );
  if (!res.ok || !res.data?.request) {
    return {
      ok: false,
      status: res.status,
      error: res.error || 'Failed to cancel hiring request.',
    };
  }
  return { ok: true, request: res.data.request };
}

export async function fetchSingerEnquiriesApi() {
  const res = await apiRequest('/hiring-requests/enquiries', { method: 'GET' });
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      requests: [],
      error: res.error || 'Failed to load singer enquiries.',
    };
  }
  return { ok: true, requests: res.data?.requests || [] };
}

export async function updateEnquiryBySingerApi(requestId, updates) {
  const res = await apiRequest(
    `/hiring-requests/${encodeURIComponent(requestId)}/singer-action`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
  if (!res.ok || !res.data?.request) {
    return {
      ok: false,
      status: res.status,
      error: res.error || 'Failed to update enquiry.',
    };
  }
  return { ok: true, request: res.data.request };
}

export async function fetchAdminHiringRequestsApi() {
  const res = await apiRequest('/hiring-requests/admin/all', { method: 'GET' });
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      requests: [],
      error: res.error || 'Failed to load all hiring requests.',
    };
  }
  return { ok: true, requests: res.data?.requests || [] };
}

export async function updateAdminHiringRequestStatusApi(
  requestId,
  status,
  reason
) {
  const res = await apiRequest(
    `/hiring-requests/admin/${encodeURIComponent(requestId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    }
  );
  if (!res.ok || !res.data?.request) {
    return {
      ok: false,
      status: res.status,
      error: res.error || 'Failed to update request status.',
    };
  }
  return { ok: true, request: res.data.request };
}
