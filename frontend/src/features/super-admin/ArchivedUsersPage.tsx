import { useState, useEffect, useCallback } from 'react';
import { Archive, ArchiveRestore, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { SkeletonRow } from '../../components/shared/Skeleton';
import { useToast } from '../../components/shared/toast/ToastContext';
import { listArchivedUsers, restoreUser } from './services/superAdminService';
import type { User, Role } from '../../types';
import { cn } from '../../lib/utils';

const ROLE_LABELS: Record<Role, string> = {
  ORG_USER: 'Kullanıcı',
  ORG_ADMIN: 'Kurum Yöneticisi',
  SUPER_ADMIN: 'Süper Admin',
};

const LIMIT = 10;

function getInitials(user: User) {
  if (user.name) return user.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return user.userCode.slice(0, 2);
}

export default function ArchivedUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await listArchivedUsers({ page, limit: LIMIT, search: search || undefined });
      setUsers(res.users);
      setTotal(res.total);
    } catch {
      toast('Arşiv yüklenemedi.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [page, search, toast]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  async function handleRestore(user: User) {
    if (!confirm(`"${user.name ?? user.userCode}" kullanıcısı geri alınacak. Devam edilsin mi?`)) return;
    try {
      await restoreUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setTotal((t) => t - 1);
      toast('Kullanıcı geri alındı.', 'success');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'İşlem başarısız.';
      toast(msg, 'error');
    }
  }

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="space-y-4 p-6 md:p-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Archive size={20} className="text-slate-400" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Arşivlenmiş Kullanıcılar</h1>
        </div>
        <span className="text-sm text-slate-500 dark:text-slate-400">{total} kullanıcı</span>
      </div>

      <p className="text-sm text-slate-500 dark:text-slate-400">
        Arşivlenen kullanıcılar sisteme giriş yapamaz. Gerektiğinde geri alınabilir.
      </p>

      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="İsim veya kod ara…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">Kullanıcı</th>
              <th className="px-4 py-3">Kod</th>
              <th className="px-4 py-3">Kurum</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-sm text-slate-400">
                  Arşivlenmiş kullanıcı yok.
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
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-400 text-xs font-bold text-white">
                        {getInitials(user)}
                      </div>
                      <p className={cn('font-medium', 'text-slate-500 dark:text-slate-400')}>{user.name ?? '—'}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400">{user.userCode}</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{user.organization?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{ROLE_LABELS[user.role]}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end">
                      <button
                        onClick={() => handleRestore(user)}
                        className="flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                        title="Geri Al"
                      >
                        <ArchiveRestore size={14} />
                        Geri Al
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
          <span>{(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} / {total}</span>
          <div className="flex gap-1">
            <button onClick={() => setPage((p) => p - 1)} disabled={page === 1} className="rounded p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
              <ChevronLeft size={16} />
            </button>
            <button onClick={() => setPage((p) => p + 1)} disabled={page === totalPages} className="rounded p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
