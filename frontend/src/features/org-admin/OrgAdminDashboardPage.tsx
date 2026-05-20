import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Users, UserCheck, UserX, ShieldCheck, Plus,
  MapPin, Globe, Building, LayoutGrid, AlertCircle, FileText,
  Calendar, TrendingUp, ChevronRight,
} from 'lucide-react';
import { useAuthContext } from '../auth/AuthContext';
import { listOrgUsers } from './services/orgAdminService';
import { getDashboardStats } from '../dashboard/dashboardService';
import type { User } from '../../types';

const SCOPE_LABELS = { NATIONAL: 'Tüm Türkiye', CITY: 'Şehir', DISTRICT: 'İlçe' } as const;
const SCOPE_ICONS = { NATIONAL: Globe, CITY: Building, DISTRICT: MapPin } as const;

function StatCard({ label, value, Icon, color }: {
  label: string; value: number; Icon: React.ElementType; color: string;
}) {
  return (
    <div className="rounded-xl border bg-white dark:bg-slate-900 p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-1.5 text-3xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
        </div>
        <div className={`rounded-lg p-2.5 ${color}`}>
          <Icon size={18} className="text-white" />
        </div>
      </div>
    </div>
  );
}

function UserRow({ user }: { user: User }) {
  const ScopeIcon = SCOPE_ICONS[user.scope ?? 'NATIONAL'];
  return (
    <tr className="border-b last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
            {user.name ? user.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() : user.userCode.slice(0, 2)}
          </div>
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{user.name ?? '—'}</p>
            <p className="text-xs font-mono text-slate-400">{user.userCode}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
          <ScopeIcon size={12} />
          {SCOPE_LABELS[user.scope ?? 'NATIONAL']}
          {user.il && <span className="text-slate-400">/ {user.il}</span>}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className={`inline-flex h-5 items-center rounded-full px-2 text-xs font-medium ${
          user.isActive
            ? 'bg-emerald-100 text-emerald-700'
            : 'bg-red-100 text-red-600'
        }`}>
          {user.isActive ? 'Aktif' : 'Pasif'}
        </span>
      </td>
    </tr>
  );
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Az önce';
  if (mins < 60) return `${mins}dk önce`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}sa önce`;
  return `${Math.floor(hours / 24)}g önce`;
}

export default function OrgAdminDashboardPage() {
  const { user } = useAuthContext();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['org-users-all'],
    queryFn: () => listOrgUsers(),
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: getDashboardStats,
    refetchInterval: 60_000,
  });

  const allUsers = data?.users ?? [];
  const orgUsers = allUsers.filter((u) => u.role === 'ORG_USER');
  const admins = allUsers.filter((u) => u.role === 'ORG_ADMIN');
  const active = orgUsers.filter((u) => u.isActive);
  const inactive = orgUsers.filter((u) => !u.isActive);

  const nationalCount = orgUsers.filter((u) => u.scope === 'NATIONAL').length;
  const cityCount = orgUsers.filter((u) => u.scope === 'CITY').length;
  const districtCount = orgUsers.filter((u) => u.scope === 'DISTRICT').length;

  const recentUsers = [...orgUsers].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  ).slice(0, 6);

  return (
    <div className="min-h-full space-y-6 p-6 md:p-8">
      {/* Başlık */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {user?.organization?.name ?? 'Kurum Yönetimi'}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Hoş geldiniz,{' '}
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {user?.name ?? user?.userCode}
            </span>
          </p>
        </div>
        <button
          onClick={() => navigate('/org-admin/users')}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
        >
          <Plus size={16} /> Yeni Kullanıcı
        </button>
      </div>

      {/* Operasyonel Metrikler */}
      <div className="rounded-xl border bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <FileText size={15} className="text-slate-400" />
            Operasyonel Özet
          </span>
          <span className="text-xs text-slate-400">Otomatik yenilenir</span>
        </div>
        {statsLoading ? (
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Bekleyen Başvuru', value: stats?.onBasvuru.beklemede ?? 0, Icon: AlertCircle, color: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20', urgent: true, path: '/org-admin/on-basvuru' },
              { label: 'Bugün Başvuru', value: stats?.onBasvuru.bugun ?? 0, Icon: Calendar, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20', path: '/org-admin/on-basvuru' },
              { label: 'Bu Hafta Başvuru', value: stats?.onBasvuru.buHafta ?? 0, Icon: TrendingUp, color: 'text-violet-600 bg-violet-50 dark:bg-violet-900/20', path: '/org-admin/on-basvuru' },
              { label: 'Toplam Kayıt', value: stats?.ihtiyacSahibi.toplam ?? 0, Icon: Users, color: 'text-slate-600 bg-slate-100 dark:bg-slate-800', path: '/org-admin/ihtiyac-sahibi' },
              { label: 'Aktif Kayıt', value: stats?.ihtiyacSahibi.aktif ?? 0, Icon: UserCheck, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20', path: '/org-admin/ihtiyac-sahibi' },
              { label: 'Bugün Kayıt', value: stats?.ihtiyacSahibi.bugun ?? 0, Icon: Calendar, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20', path: '/org-admin/ihtiyac-sahibi' },
            ].map(({ label, value, Icon, color, urgent, path }) => (
              <button
                key={label}
                onClick={() => navigate(path)}
                className={`relative flex flex-col items-start gap-1.5 rounded-lg border p-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${urgent && value > 0 ? 'border-orange-300 dark:border-orange-700' : ''}`}
              >
                {urgent && value > 0 && (
                  <span className="absolute right-2 top-2 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-500" />
                  </span>
                )}
                <span className={`rounded-md p-1.5 ${color}`}>
                  <Icon size={13} />
                </span>
                <span className={`text-xl font-bold ${urgent && value > 0 ? 'text-orange-600 dark:text-orange-400' : 'text-slate-900 dark:text-slate-100'}`}>{value}</span>
                <span className="text-xs text-slate-500 leading-tight">{label}</span>
              </button>
            ))}
          </div>
        )}
        {/* Bekleyen başvurular listesi */}
        {!statsLoading && (stats?.sonEklenenBasvurular.length ?? 0) > 0 && (
          <div className="mt-2 border-t pt-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Bekleyen Ön Başvurular</span>
              <button onClick={() => navigate('/org-admin/on-basvuru')} className="text-xs text-emerald-600 hover:underline">Tümünü gör →</button>
            </div>
            <ul className="space-y-1">
              {stats?.sonEklenenBasvurular.map((b) => (
                <li
                  key={b.id}
                  onClick={() => navigate(`/org-admin/on-basvuru/${b.id}`)}
                  className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                      {b.ad_soyad.charAt(0)}
                    </span>
                    <span className="text-sm text-slate-800 dark:text-slate-200">{b.ad_soyad}</span>
                    <span className="text-xs text-slate-400">{b.il}{b.ilce ? ` / ${b.ilce}` : ''}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">{timeAgo(b.createdAt)}</span>
                    <ChevronRight size={13} className="text-slate-400" />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Kullanıcı İstatistik Kartları */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl border bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Toplam Kullanıcı" value={orgUsers.length} Icon={Users} color="bg-slate-600" />
          <StatCard label="Aktif" value={active.length} Icon={UserCheck} color="bg-emerald-600" />
          <StatCard label="Pasif" value={inactive.length} Icon={UserX} color="bg-red-500" />
          <StatCard label="Yönetici" value={admins.length} Icon={ShieldCheck} color="bg-blue-600" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Coğrafi Dağılım */}
        <div className="rounded-xl border bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
            <LayoutGrid size={16} className="text-slate-400" />
            Coğrafi Kapsam Dağılımı
          </div>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-8 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {[
                { label: 'Tüm Türkiye', count: nationalCount, Icon: Globe, color: 'text-blue-600 bg-blue-50' },
                { label: 'Şehir', count: cityCount, Icon: Building, color: 'text-violet-600 bg-violet-50' },
                { label: 'İlçe', count: districtCount, Icon: MapPin, color: 'text-amber-600 bg-amber-50' },
              ].map(({ label, count, Icon, color }) => (
                <div key={label} className="flex items-center justify-between rounded-lg border px-3 py-2.5">
                  <span className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <span className={`rounded-md p-1 ${color}`}>
                      <Icon size={13} />
                    </span>
                    {label}
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{count}</span>
                </div>
              ))}
              {orgUsers.length === 0 && (
                <p className="text-center text-xs text-slate-400 py-4">Henüz kullanıcı yok</p>
              )}
            </div>
          )}
        </div>

        {/* Son Eklenen Kullanıcılar */}
        <div className="rounded-xl border bg-white dark:bg-slate-900 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Son Eklenen Kullanıcılar</span>
            <button
              onClick={() => navigate('/org-admin/users')}
              className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
            >
              Tümünü Gör →
            </button>
          </div>
          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : recentUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <Users size={32} className="mb-3 opacity-30" />
              <p className="text-sm">Henüz kullanıcı eklenmemiş</p>
              <button
                onClick={() => navigate('/org-admin/users')}
                className="mt-3 text-xs font-medium text-emerald-600 hover:underline"
              >
                İlk kullanıcıyı ekle →
              </button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50 dark:bg-slate-800/50 text-left text-xs font-medium uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3">Kullanıcı</th>
                  <th className="px-4 py-3">Kapsam</th>
                  <th className="px-4 py-3">Durum</th>
                </tr>
              </thead>
              <tbody>
                {recentUsers.map((u) => <UserRow key={u.id} user={u} />)}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
