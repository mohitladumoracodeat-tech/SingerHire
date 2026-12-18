import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Mic2,
  UserCheck,
  CalendarCheck,
  CreditCard,
  Tags,
  MessageSquareWarning,
  FileText,
  HelpCircle,
  BarChart2,
  Settings,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { DashboardShell } from './DashboardShell';
import { useAuth } from '../../context/AuthContext';

const ADMIN_NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/singers', label: 'Singers', icon: Mic2 },
  { to: '/admin/approvals', label: 'Singer Approvals', icon: UserCheck },
  { to: '/admin/requests', label: 'Hiring Requests', icon: CalendarCheck },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/reviews', label: 'Reviews & Moderation', icon: MessageSquareWarning },
  { to: '/admin/cms', label: 'CMS', icon: FileText },
  { to: '/admin/support', label: 'Support Tickets', icon: HelpCircle },
  { to: '/admin/reports', label: 'Reports', icon: BarChart2 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
  { to: '/admin/profile', label: 'Admin Profile', icon: ShieldCheck },
  { label: 'Logout', icon: LogOut, action: 'logout' },
];

export function AdminLayout({ children }) {
  const { user } = useAuth();

  return (
    <DashboardShell
      roleLabel="Admin Console"
      navItems={ADMIN_NAV_ITEMS}
      userName={user?.name || 'Admin User'}
      userSubtitle="Platform Administrator"
      showCollapsedTooltips
    >
      {children || <Outlet />}
    </DashboardShell>
  );
}
