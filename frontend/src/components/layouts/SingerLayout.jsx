import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCircle,
  FolderKanban,
  Briefcase,
  CalendarDays,
  MessageSquare,
  Star,
  BarChart3,
  Settings,
  HelpCircle,
  LogOut,
} from 'lucide-react';
import { DashboardShell } from './DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { getSingerProfileData } from '../../utils/singerData';

const SINGER_NAV_ITEMS = [
  { to: '/singer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/singer/profile', label: 'My Profile', icon: UserCircle },
  { to: '/singer/portfolio', label: 'Portfolio', icon: FolderKanban },
  { to: '/singer/services', label: 'Services & Pricing', icon: Briefcase },
  { to: '/singer/availability', label: 'Availability', icon: CalendarDays },
  { to: '/singer/enquiries', label: 'Enquiries', icon: MessageSquare },
  { to: '/singer/reviews', label: 'Reviews', icon: Star },
  { to: '/singer/insights', label: 'Insights', icon: BarChart3 },
  { to: '/singer/settings', label: 'Settings', icon: Settings },
  { to: '/singer/support', label: 'Help & Support', icon: HelpCircle },
  { label: 'Logout', icon: LogOut, action: 'logout' },
];

export function SingerLayout({ profileStatus, children }) {
  const { user } = useAuth();
  const profile = user ? getSingerProfileData(user) : null;
  const resolvedStatus = profileStatus || profile?.status || user?.status || 'Pending Review';
  const resolvedName = profile?.stageName || user?.name || 'Singer';
  const resolvedSubtitle =
    resolvedStatus === 'Approved' ? 'Verified Vocalist' : 'Artist Account';

  return (
    <DashboardShell
      roleLabel="Singer Studio"
      navItems={SINGER_NAV_ITEMS}
      userName={resolvedName}
      userSubtitle={resolvedSubtitle}
      statusBadge={resolvedStatus}
      showCollapsedTooltips
    >
      {children || <Outlet />}
    </DashboardShell>
  );
}
