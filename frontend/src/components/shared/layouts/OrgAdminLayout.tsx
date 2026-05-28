import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Home, Heart, Settings, Menu, X, LogOut, Building2, ClipboardCheck, AlertTriangle, Gift, MapPin } from 'lucide-react';
import SidebarNav, { type NavItem } from '../sidebar/SidebarNav';
import { useAuthContext } from '../../../features/auth/AuthContext';
import ThemeToggle from '../ThemeToggle';

const NAV_ITEMS: NavItem[] = [
  { to: '/org-admin', label: 'Ana Sayfa', Icon: Home, end: true },
  { to: '/org-admin/on-basvuru', label: 'Ön Başvurular', Icon: ClipboardCheck },
  { to: '/org-admin/ihtiyac-sahipleri', label: 'İhtiyaç Sahipleri', Icon: Heart },
  { to: '/org-admin/ihtiyaclar', label: 'İhtiyaçlar', Icon: AlertTriangle },
  { to: '/org-admin/yardimlar', label: 'Yardımlar', Icon: Gift },
  { to: '/org-admin/ziyaretler', label: 'Ziyaretler', Icon: MapPin },
  { to: '/org-admin/ayarlar', label: 'Kurum Ayarları', Icon: Settings },
];

export default function OrgAdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuthContext();

  function closeSidebar() {
    setSidebarOpen(false);
  }

  const orgName = user?.organization?.name ?? 'Kurum Yönetimi';

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      {sidebarOpen && (
        <div className="fixed inset-0 z-20 bg-black/50 md:hidden" onClick={closeSidebar} />
      )}

      <aside
        className={[
          'fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-transform duration-200 shadow-sm',
          'md:static md:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <div className="flex h-16 flex-col justify-center border-b border-slate-200 dark:border-slate-800 px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600">
              <Building2 size={14} className="text-white" />
            </div>
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{orgName}</span>
          </div>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-widest text-emerald-600">
            Kurum Yönetimi
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <SidebarNav items={NAV_ITEMS} onNavigate={closeSidebar} />
        </nav>

        <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-1">
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800 px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
              {user?.name ?? '—'}
            </p>
            <p className="truncate text-xs text-slate-400 font-mono">
              {user?.userCode}
            </p>
          </div>
          <ThemeToggle className="w-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100" />
          <button
            onClick={logout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 dark:text-slate-400 transition-colors hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600"
          >
            <LogOut size={15} />
            Çıkış Yap
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 md:hidden">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="rounded-md p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Menüyü aç"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <span className="ml-3 text-sm font-bold text-slate-900 dark:text-slate-100">{orgName}</span>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
