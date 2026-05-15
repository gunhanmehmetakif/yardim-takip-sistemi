import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Users, Building2, Menu, X, LogOut, LayoutDashboard, ClipboardList } from 'lucide-react';
import SidebarNav, { type NavItem } from '../sidebar/SidebarNav';
import { useAuthContext } from '../../../features/auth/AuthContext';
import ThemeToggle from '../ThemeToggle';

const SA_NAV_ITEMS: NavItem[] = [
  { to: '/super-admin', label: 'Dashboard', Icon: LayoutDashboard, end: true },
  { to: '/super-admin/organizations', label: 'Kurumlar', Icon: Building2 },
  { to: '/super-admin/users', label: 'Tüm Kullanıcılar', Icon: Users },
  { to: '/super-admin/activity-log', label: 'İşlem Geçmişi', Icon: ClipboardList },
];

export default function SuperAdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuthContext();

  function closeSidebar() {
    setSidebarOpen(false);
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100 dark:bg-slate-950">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/60 md:hidden"
          onClick={closeSidebar}
        />
      )}

      <aside
        className={[
          'fixed inset-y-0 left-0 z-30 flex w-60 flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-transform duration-200',
          'md:static md:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <div className="flex h-14 items-center border-b border-slate-200 dark:border-slate-800 px-4">
          <span className="text-sm font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Super Admin
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          <SidebarNav items={SA_NAV_ITEMS} variant="dark" onNavigate={closeSidebar} />
        </nav>

        <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-1">
          <div className="mb-2 px-3 py-1">
            <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">{user?.name ?? user?.userCode}</p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">Kod: {user?.userCode}</p>
          </div>
          <ThemeToggle className="w-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white" />
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-500 dark:text-slate-400 transition-colors hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600"
          >
            <LogOut size={18} />
            Çıkış Yap
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 md:hidden">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="rounded-md p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Menüyü aç"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <span className="ml-3 text-sm font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Super Admin
          </span>
        </header>

        <main className="flex-1 overflow-y-auto bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
