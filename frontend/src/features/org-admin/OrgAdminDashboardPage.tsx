import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Users, UserCheck, UserX, ShieldCheck, Plus,
  MapPin, Globe, Building, LayoutGrid,
} from 'lucide-react';
import { useAuthContext } from '../auth/AuthContext';
import { listOrgUsers } from './services/orgAdminService';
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

export default function OrgAdminDashboardPage() {
  const { user } = useAuthContext();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['org-users-all'],
    queryFn: () => listOrgUsers(),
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

      {/* İstatistik Kartları */}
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
