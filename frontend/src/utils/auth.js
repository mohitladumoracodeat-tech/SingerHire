export function getDashboardPathByRole(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'singer') return '/singer/dashboard';
  return '/user/dashboard';
}
