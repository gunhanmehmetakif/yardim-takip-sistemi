import { useState, useEffect, useCallback } from 'react';
import { Pencil, Trash2, ToggleLeft, ToggleRight, Search, ChevronLeft, ChevronRight, Users, UserPlus } from 'lucide-react';
import { SkeletonRow } from '../../components/shared/Skeleton';
import EmptyState from '../../components/shared/EmptyState';
import { useToast } from '../../components/shared/toast/ToastContext';
import { listUsers, toggleActivation } from './services/superAdminService';
import EditUserModal from './components/EditUserModal';
import DeleteConfirmDialog from './components/DeleteConfirmDialog';
import CreateUserModal from './components/CreateUserModal';
import type { User, Role } from '../../types';
import { cn } from '../../lib/utils';

const ROLE_LABELS: Record<Role, string> = {
  USER: 'Kullanıcı',
  ADMIN: 'Admin',
  SUPER_ADMIN: 'Süper Admin',
};

const ROLE_BADGE: Record<Role, string> = {
  USER: 'bg-slate-100 text-slate-700',
  ADMIN: 'bg-blue-100 text-blue-700',
  SUPER_ADMIN: 'bg-indigo-100 text-indigo-700',
};

const LIMIT = 10;

type RoleFilter = Role | 'ALL';
type ActiveFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

function getInitials(user: User) {
  if (user.name) return user.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return user.email[0].toUpperCase();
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
  const [isCreating, setIsCreating] = useState(false);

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
        <h1 className="text-2xl font-bold text-slate-100">Kullanıcı Yönetimi</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-400">{total} kullanıcı</span>
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            <UserPlus size={15} />
            Kullanıcı Oluştur
          </button>
        </div>
      </div>

      {/* Filtreler */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="İsim veya e-posta ara…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-64 rounded-md border border-slate-700 bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex rounded-md border border-slate-700 overflow-hidden text-sm">
          {(['ALL', 'USER', 'ADMIN', 'SUPER_ADMIN'] as RoleFilter[]).map((r) => (
            <button
              key={r}
              onClick={() => { setRoleFilter(r); setPage(1); }}
              className={cn(
                'px-3 py-2 transition-colors',
                roleFilter === r
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-100',
              )}
            >
              {r === 'ALL' ? 'Tümü' : ROLE_LABELS[r as Role]}
            </button>
          ))}
        </div>

        <div className="flex rounded-md border border-slate-700 overflow-hidden text-sm">
          {([['ALL', 'Tümü'], ['ACTIVE', 'Aktif'], ['INACTIVE', 'Pasif']] as [ActiveFilter, string][]).map(([val, label]) => (
            <button
              key={val}
              onClick={() => { setActiveFilter(val); setPage(1); }}
              className={cn(
                'px-3 py-2 transition-colors',
                activeFilter === val
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-100',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tablo */}
      <div className="overflow-x-auto rounded-lg border border-slate-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">Kullanıcı</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3">Durum</th>
              <th className="px-4 py-3">Kayıt Tarihi</th>
              <th className="px-4 py-3 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={5}>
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
                  className="border-b border-slate-800 bg-slate-950 transition-colors hover:bg-slate-900"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                        {getInitials(user)}
                      </div>
                      <div>
                        <p className="font-medium text-slate-100">{user.name ?? '—'}</p>
                        <p className="text-xs text-slate-400">{user.email}</p>
                      </div>
                    </div>
                  </td>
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
                  <td className="px-4 py-3 text-slate-400">
                    {new Date(user.createdAt).toLocaleDateString('tr-TR')}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setEditingUser(user)}
                        className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
                        title="Düzenle"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleToggle(user)}
                        className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
                        title={user.isActive ? 'Pasif Yap' : 'Aktif Yap'}
                      >
                        {user.isActive ? <ToggleRight size={15} className="text-emerald-400" /> : <ToggleLeft size={15} />}
                      </button>
                      <button
                        onClick={() => setDeletingUser(user)}
                        className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-red-400"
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
        <div className="flex items-center justify-between text-sm text-slate-400">
          <span>
            {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} / {total}
          </span>
          <div className="flex gap-1">
            <button
              onClick={() => setPage((p) => p - 1)}
              disabled={page === 1}
              className="rounded p-1.5 transition-colors hover:bg-slate-800 disabled:opacity-30"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page === totalPages}
              className="rounded p-1.5 transition-colors hover:bg-slate-800 disabled:opacity-30"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      <CreateUserModal
        open={isCreating}
        onClose={() => setIsCreating(false)}
        onSuccess={(created) => {
          setUsers((prev) => [created, ...prev]);
          setTotal((t) => t + 1);
          setIsCreating(false);
        }}
      />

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
