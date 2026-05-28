import { useState, useMemo } from 'react';
import { Outlet } from 'react-router-dom';
import { Home, Heart, Settings, Menu, X, LogOut, Building2, ClipboardCheck, AlertTriangle, Gift, MapPin } from 'lucide-react';
import SidebarNav, { type NavItem } from '../sidebar/SidebarNav';
import { useAuthContext } from '../../../features/auth/AuthContext';
import ThemeToggle from '../ThemeToggle';

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Ana Sayfa', Icon: Home, end: true },
  { to: '/on-basvuru', label: 'Ön Başvurular', Icon: ClipboardCheck, page: 'on-basvuru' },
  { to: '/ihtiyac-sahipleri', label: 'İhtiyaç Sahipleri', Icon: Heart, page: 'ihtiyac-sahibi' },
  { to: '/ihtiyaclar', label: 'İhtiyaçlar', Icon: AlertTriangle, page: 'ihtiyaclar' },
  { to: '/yardimlar', label: 'Yardımlar', Icon: Gift, page: 'yardimlar' },
  { to: '/ziyaretler', label: 'Ziyaretler', Icon: MapPin, page: 'ziyaretler' },
  { to: '/settings', label: 'Ayarlar', Icon: Settings },
];

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuthContext();

  const navItems = useMemo(() => {
    if (user?.role !== 'ORG_USER') return NAV_ITEMS;
    return NAV_ITEMS.filter(
      (item) => !item.page || user.permissions?.some((p) => p.page === item.page && p.canView),
    );
  }, [user]);

  function closeSidebar() {
    setSidebarOpen(false);
  }

  const orgName = user?.organization?.name;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={closeSidebar}
        />
      )}

      <aside
        className={[
          'fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r bg-card transition-transform duration-200',
          'md:static md:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <div className="flex h-14 items-center gap-2 border-b px-4">
          <Building2 size={18} className="text-primary shrink-0" />
          <span className="text-sm font-semibold truncate">{orgName ?? 'Panel'}</span>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          <SidebarNav items={navItems} onNavigate={closeSidebar} />
        </nav>

        <div className="border-t p-3 space-y-1">
          <div className="mb-2 rounded-md bg-muted/50 px-3 py-2">
            <p className="truncate text-sm font-medium">{user?.name ?? '—'}</p>
            <p className="truncate text-xs text-muted-foreground font-mono">{user?.userCode}</p>
          </div>
          <ThemeToggle className="w-full text-muted-foreground hover:bg-accent hover:text-accent-foreground" />
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut size={16} />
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
          <span className="ml-3 text-sm font-semibold">{orgName ?? 'Panel'}</span>
        </header>

        <main className="flex-1 overflow-y-auto bg-muted/20">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
