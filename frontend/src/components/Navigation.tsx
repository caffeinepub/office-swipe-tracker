import { Link, useRouterState } from '@tanstack/react-router';
import { CalendarDays, BarChart2, Calendar } from 'lucide-react';

const navItems = [
  { to: '/', label: 'Daily Entry', icon: CalendarDays },
  { to: '/weekly', label: 'Weekly', icon: BarChart2 },
  { to: '/monthly', label: 'Monthly', icon: Calendar },
];

export default function Navigation() {
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;

  return (
    <nav className="flex items-center gap-1">
      {navItems.map(({ to, label, icon: Icon }) => {
        const isActive = currentPath === to;
        return (
          <Link
            key={to}
            to={to}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              isActive
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Icon size={15} />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
