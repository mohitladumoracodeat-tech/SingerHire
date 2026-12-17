import { apiRequest } from './apiClient';

// Public Singers & Reviews
export const fetchPublicSingersApi = () => apiRequest('/singers', { method: 'GET' });
export const fetchPublicSingerDetailApi = (singerKey) =>
  apiRequest(`/singers/${encodeURIComponent(singerKey)}`, { method: 'GET' });
export const fetchPublicCmsApi = () => apiRequest('/public/cms', { method: 'GET' });
export const fetchPublicCategoriesApi = () =>
  apiRequest('/public/categories', { method: 'GET' });
export const fetchSingerReviewsApi = (singerKey) =>
  apiRequest(`/reviews/singer/${encodeURIComponent(singerKey)}`, { method: 'GET' });

export const changePasswordApi = (currentPassword, newPassword) =>
  apiRequest('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
export const deactivateUserAccountApi = () =>
  apiRequest('/user/deactivate', { method: 'POST' });
export const fetchSingerSettingsApi = () => apiRequest('/singer/settings', { method: 'GET' });
export const updateSingerSettingsApi = (payload) =>
  apiRequest('/singer/settings', { method: 'PUT', body: JSON.stringify(payload) });
export const fetchAdminProfileApi = () => apiRequest('/admin/profile', { method: 'GET' });
export const updateAdminProfileApi = (payload) =>
  apiRequest('/admin/profile', { method: 'PUT', body: JSON.stringify(payload) });

// Singer Panel
export const fetchSingerProfileApi = () => apiRequest('/singer/profile', { method: 'GET' });
export const updateSingerProfileApi = (payload) =>
  apiRequest('/singer/profile', { method: 'PUT', body: JSON.stringify(payload) });
export const fetchSingerPortfolioApi = () => apiRequest('/singer/portfolio', { method: 'GET' });
export const addSingerPortfolioApi = (payload) =>
  apiRequest('/singer/portfolio', { method: 'POST', body: JSON.stringify(payload) });
export const updateSingerPortfolioApi = (id, payload) =>
  apiRequest(`/singer/portfolio/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
export const deleteSingerPortfolioApi = (id) =>
  apiRequest(`/singer/portfolio/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const fetchSingerServicesApi = () => apiRequest('/singer/services', { method: 'GET' });
export const addSingerServiceApi = (payload) =>
  apiRequest('/singer/services', { method: 'POST', body: JSON.stringify(payload) });
export const updateSingerServiceApi = (id, payload) =>
  apiRequest(`/singer/services/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
export const deleteSingerServiceApi = (id) =>
  apiRequest(`/singer/services/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const fetchSingerAvailabilityApi = () =>
  apiRequest('/singer/availability', { method: 'GET' });
export const saveSingerAvailabilityDateApi = (eventDate, status, note = '') =>
  apiRequest('/singer/availability', {
    method: 'PUT',
    body: JSON.stringify({ eventDate, status, note }),
  });

// User Panel: Profile, Favourites, Reviews
export const fetchUserProfileApi = () => apiRequest('/user/profile', { method: 'GET' });
export const updateUserProfileApi = (payload) =>
  apiRequest('/user/profile', { method: 'PUT', body: JSON.stringify(payload) });
export const fetchUserFavouritesApi = () => apiRequest('/user/favourites', { method: 'GET' });
export const toggleUserFavouriteApi = (singerKey) =>
  apiRequest(`/user/favourites/${encodeURIComponent(singerKey)}/toggle`, {
    method: 'POST',
  });
export const fetchMyReviewsApi = () => apiRequest('/reviews/my', { method: 'GET' });
export const submitReviewApi = (payload) =>
  apiRequest('/reviews', { method: 'POST', body: JSON.stringify(payload) });

// Support Tickets
export const createSupportTicketApi = (payload) =>
  apiRequest('/support', { method: 'POST', body: JSON.stringify(payload) });
export const fetchMySupportTicketsApi = () => apiRequest('/support/my', { method: 'GET' });
export const fetchSupportTicketDetailApi = (id) =>
  apiRequest(`/support/${encodeURIComponent(id)}`, { method: 'GET' });
export const replySupportTicketApi = (id, message) =>
  apiRequest(`/support/${encodeURIComponent(id)}/messages`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  });

// Notifications
export const fetchNotificationsApi = () => apiRequest('/notifications', { method: 'GET' });
export const markNotificationReadApi = (id) =>
  apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
export const markAllNotificationsReadApi = () =>
  apiRequest('/notifications/read-all', { method: 'PATCH' });

// Admin Panel
export const fetchAdminDashboardApi = () => apiRequest('/admin/dashboard', { method: 'GET' });
export const fetchAdminUsersApi = () => apiRequest('/admin/users', { method: 'GET' });
export const updateAdminUserStatusApi = (userId, accountStatus) =>
  apiRequest(`/admin/users/${encodeURIComponent(userId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ accountStatus }),
  });
export const fetchAdminReviewsApi = () => apiRequest('/reviews/admin/all', { method: 'GET' });
export const moderateAdminReviewApi = (id, moderationStatus, reason = '') =>
  apiRequest(`/reviews/admin/${encodeURIComponent(id)}/moderate`, {
    method: 'PATCH',
    body: JSON.stringify({ moderationStatus, reason }),
  });
export const fetchAdminCategoriesApi = () => apiRequest('/admin/categories', { method: 'GET' });
export const createAdminCategoryApi = (payload) =>
  apiRequest('/admin/categories', { method: 'POST', body: JSON.stringify(payload) });
export const updateAdminCategoryApi = (id, payload) =>
  apiRequest(`/admin/categories/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
export const fetchAdminSettingApi = (key) =>
  apiRequest(`/admin/settings/${encodeURIComponent(key)}`, { method: 'GET' });
export const saveAdminSettingApi = (key, value) =>
  apiRequest(`/admin/settings/${encodeURIComponent(key)}`, {
    method: 'PUT',
    body: JSON.stringify({ value }),
  });
export const fetchAdminSupportTicketsApi = () =>
  apiRequest('/support/admin/all', { method: 'GET' });
export const updateAdminSupportStatusApi = (id, status) =>
  apiRequest(`/support/admin/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
