import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Heart,
  GitCompare,
  CalendarCheck,
  Star,
  User,
  Settings,
  HelpCircle,
  LogOut,
} from 'lucide-react';
import { DashboardShell } from './DashboardShell';
import { SearchInput } from '../common';

const USER_NAV_ITEMS = [
  { to: '/user/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/user/explore', label: 'Explore Singers', icon: Compass },
  { to: '/user/favourites', label: 'Favourites', icon: Heart },
  { to: '/user/compare', label: 'Compare Singers', icon: GitCompare },
  { to: '/user/requests', label: 'Hiring Requests', icon: CalendarCheck },
  { to: '/user/reviews', label: 'My Reviews', icon: Star },
  { to: '/user/profile', label: 'Profile', icon: User },
  { to: '/user/settings', label: 'Settings', icon: Settings },
  { to: '/user/support', label: 'Help & Support', icon: HelpCircle },
  { label: 'Logout', icon: LogOut, action: 'logout' },
];

export function UserLayout({ children }) {
  const [search, setSearch] = useState('');

  return (
    <DashboardShell
      roleLabel="User Panel"
      navItems={USER_NAV_ITEMS}
      userName="Priya Patel"
      userSubtitle="Event Organizer"
      showCollapsedTooltips
      headerExtra={
        <div className="hidden md:block w-56">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search singers..."
          />
        </div>
      }
    >
      {children || <Outlet />}
    </DashboardShell>
  );
}
