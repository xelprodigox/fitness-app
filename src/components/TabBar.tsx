import { NavLink } from 'react-router';
import { ClipboardCheck, Dumbbell, Sun, TrendingUp, UserRound, type LucideIcon } from 'lucide-react';

const TABS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/heute', label: 'Heute', icon: Sun },
  { to: '/training', label: 'Training', icon: Dumbbell },
  { to: '/fortschritt', label: 'Fortschritt', icon: TrendingUp },
  { to: '/checkin', label: 'Check-in', icon: ClipboardCheck },
  { to: '/profil', label: 'Profil', icon: UserRound },
];

/** Die Leiste unten mit den fünf Hauptbereichen. */
export function TabBar() {
  return (
    <nav className="tabbar" aria-label="Hauptbereiche">
      {TABS.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'tab active' : 'tab')}>
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
