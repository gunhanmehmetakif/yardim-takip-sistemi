import { NavLink } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../../lib/utils';

export interface NavItem {
  to: string;
  label: string;
  Icon: LucideIcon;
  end?: boolean;
  page?: string;
}

interface SidebarNavProps {
  items: NavItem[];
  variant?: 'light' | 'dark';
  onNavigate?: () => void;
}

export default function SidebarNav({ items, variant = 'light', onNavigate }: SidebarNavProps) {
  return (
    <ul className="space-y-1">
      {items.map(({ to, label, Icon, end }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                variant === 'dark'
                  ? isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  : isActive
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}
