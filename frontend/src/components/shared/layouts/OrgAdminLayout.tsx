import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Users, Menu, X, LogOut, LayoutDashboard } from 'lucide-react';
import SidebarNav, { type NavItem } from '../sidebar/SidebarNav';
import { useAuthContext } from '../../../features/auth/AuthContext';

const NAV_ITEMS: NavItem[] = [
  { to: '/org-admin', label: 'Dashboard', Icon: LayoutDashboard, end: true },
  { to: '/org-admin/users', label: 'Kullanıcılar', Icon: Users },
];

export default function OrgAdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuthContext();

  function closeSidebar() {
    setSidebarOpen(false);
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {sidebarOpen && (
        <div className="fixed inset-0 z-20 bg-black/50 md:hidden" onClick={closeSidebar} />
      )}

      <aside
        className={[
          'fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r bg-card transition-transform duration-200',
          'md:static md:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <div className="flex h-14 items-center border-b px-4">
          <span className="text-sm font-semibold text-primary">Kurum Yönetimi</span>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          <SidebarNav items={NAV_ITEMS} onNavigate={closeSidebar} />
        </nav>

        <div className="border-t p-3">
          <div className="mb-2 px-3 py-1">
            <p className="truncate text-sm font-medium">{user?.name ?? user?.userCode}</p>
            <p className="truncate text-xs text-muted-foreground">Kod: {user?.userCode}</p>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <LogOut size={18} />
            Çıkış Yap
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center border-b bg-card px-4 md:hidden">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="rounded-md p-2 text-muted-foreground hover:bg-accent"
            aria-label="Menüyü aç"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <span className="ml-3 text-sm font-semibold text-primary">Kurum Yönetimi</span>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
