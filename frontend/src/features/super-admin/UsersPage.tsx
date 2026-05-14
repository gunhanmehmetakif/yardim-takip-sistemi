import { useState, useEffect, useCallback } from 'react';
import { Pencil, Trash2, ToggleLeft, ToggleRight, Search, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { SkeletonRow } from '../../components/shared/Skeleton';
import EmptyState from '../../components/shared/EmptyState';
import { useToast } from '../../components/shared/toast/ToastContext';
import { listUsers, toggleActivation } from './services/superAdminService';
import EditUserModal from './components/EditUserModal';
import DeleteConfirmDialog from './components/DeleteConfirmDialog';
import type { User, Role } from '../../types';
import { cn } from '../../lib/utils';

const ROLE_LABELS: Record<Role, string> = {
  ORG_USER: 'Kullanıcı',
  ORG_ADMIN: 'Kurum Yöneticisi',
  SUPER_ADMIN: 'Süper Admin',
};

const ROLE_BADGE: Record<Role, string> = {
  ORG_USER: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
  ORG_ADMIN: 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300',
  SUPER_ADMIN: 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300',
};

const LIMIT = 10;

type RoleFilter = Role | 'ALL';
type ActiveFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

function getInitials(user: User) {
  if (user.name) return user.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return user.userCode.slice(0, 2);
}

export default function UsersPage() {
  const toast = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('ALL');

  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await listUsers({
        page,
        limit: LIMIT,
        search: search || undefined,
        role: roleFilter !== 'ALL' ? roleFilter : undefined,
        isActive: activeFilter === 'ALL' ? undefined : activeFilter === 'ACTIVE',
      });
      setUsers(res.users);
      setTotal(res.total);
    } catch {
      toast('Kullanıcılar yüklenemedi.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [page, search, roleFilter, activeFilter, toast]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  async function handleToggle(user: User) {
    try {
      const updated = await toggleActivation(user.id);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      toast(updated.isActive ? 'Kullanıcı aktif edildi.' : 'Kullanıcı pasif edildi.', 'success');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'İşlem başarısız.';
      toast(msg, 'error');
    }
  }

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="space-y-4 p-6 md:p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Tüm Kullanıcılar</h1>
        <span className="text-sm text-slate-500 dark:text-slate-400">{total} kullanıcı</span>
      </div>

      <p className="text-sm text-slate-500 dark:text-slate-400">
        Kullanıcılar kurum yöneticileri tarafından oluşturulur.
        Yeni kullanıcı eklemek için <strong className="text-slate-700 dark:text-slate-300">Kurumlar</strong> sayfasından ilgili kurumu seçin.
      </p>

      {/* Filtreler */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="İsim veya kod ara…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-64 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden text-sm">
          {(['ALL', 'ORG_USER', 'ORG_ADMIN', 'SUPER_ADMIN'] as RoleFilter[]).map((r) => (
            <button
              key={r}
              onClick={() => { setRoleFilter(r); setPage(1); }}
              className={cn(
                'px-3 py-2 transition-colors',
                roleFilter === r
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100',
              )}
            >
              {r === 'ALL' ? 'Tümü' : ROLE_LABELS[r as Role]}
            </button>
          ))}
        </div>

        <div className="flex rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden text-sm">
          {([['ALL', 'Tümü'], ['ACTIVE', 'Aktif'], ['INACTIVE', 'Pasif']] as [ActiveFilter, string][]).map(([val, label]) => (
            <button
              key={val}
              onClick={() => { setActiveFilter(val); setPage(1); }}
              className={cn(
                'px-3 py-2 transition-colors',
                activeFilter === val
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tablo */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">Kullanıcı</th>
              <th className="px-4 py-3">Kod</th>
              <th className="px-4 py-3">Kurum</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3">Durum</th>
              <th className="px-4 py-3 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <EmptyState
                    Icon={Users}
                    title="Kullanıcı bulunamadı"
                    description="Arama veya filtre kriterlerinizi değiştirmeyi deneyin."
                  />
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 transition-colors hover:bg-slate-50 dark:hover:bg-slate-900"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                        {getInitials(user)}
                      </div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">{user.name ?? '—'}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">{user.userCode}</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{user.organization?.name ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', ROLE_BADGE[user.role])}>
                      {ROLE_LABELS[user.role]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1.5">
                      <span className={cn('h-2 w-2 rounded-full', user.isActive ? 'bg-emerald-500' : 'bg-red-500')} />
                      <span className={user.isActive ? 'text-emerald-400' : 'text-red-400'}>
                        {user.isActive ? 'Aktif' : 'Pasif'}
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setEditingUser(user)}
                        className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                        title="Düzenle"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleToggle(user)}
                        className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                        title={user.isActive ? 'Pasif Yap' : 'Aktif Yap'}
                      >
                        {user.isActive ? <ToggleRight size={15} className="text-emerald-500 dark:text-emerald-400" /> : <ToggleLeft size={15} />}
                      </button>
                      <button
                        onClick={() => setDeletingUser(user)}
                        className="rounded p-1.5 text-slate-400 transition-colors hover:bg-red-50 dark:hover:bg-slate-800 hover:text-red-500 dark:hover:text-red-400"
                        title="Sil"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Sayfalama */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
          <span>{(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} / {total}</span>
          <div className="flex gap-1">
            <button onClick={() => setPage((p) => p - 1)} disabled={page === 1} className="rounded p-1.5 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
              <ChevronLeft size={16} />
            </button>
            <button onClick={() => setPage((p) => p + 1)} disabled={page === totalPages} className="rounded p-1.5 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      <EditUserModal
        user={editingUser}
        onClose={() => setEditingUser(null)}
        onSuccess={(updated) => {
          setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
          setEditingUser(null);
        }}
      />

      <DeleteConfirmDialog
        user={deletingUser}
        onClose={() => setDeletingUser(null)}
        onSuccess={(id) => {
          setUsers((prev) => prev.filter((u) => u.id !== id));
          setTotal((t) => t - 1);
          setDeletingUser(null);
        }}
      />
    </div>
  );
}
