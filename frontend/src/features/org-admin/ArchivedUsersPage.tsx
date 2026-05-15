import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArchiveRestore, Archive } from 'lucide-react';
import { listArchivedOrgUsers, restoreOrgUser } from './services/orgAdminService';

export default function ArchivedUsersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['org-users-archived', search],
    queryFn: () => listArchivedOrgUsers({ search: search || undefined }),
  });

  const restoreMut = useMutation({
    mutationFn: restoreOrgUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['org-users-archived'] });
      qc.invalidateQueries({ queryKey: ['org-users'] });
    },
    onError: (e: { response?: { data?: { message?: string } } }) =>
      alert(e.response?.data?.message ?? 'Geri alınamadı'),
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Archive size={20} className="text-muted-foreground" />
        <h1 className="text-xl font-bold">Arşivlenmiş Kullanıcılar</h1>
      </div>

      <p className="text-sm text-muted-foreground">
        Arşivlenen kullanıcılar sisteme giriş yapamaz. Gerektiğinde geri alınabilir.
      </p>

      <input
        type="text"
        placeholder="Ad veya kod ara…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-sm rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
      />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Yükleniyor…</p>
      ) : (
        <div className="rounded-md border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-xs font-medium uppercase text-muted-foreground">
                <th className="px-4 py-3">İsim</th>
                <th className="px-4 py-3">Kod</th>
                <th className="px-4 py-3">Kapsam</th>
                <th className="px-4 py-3">İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {data?.users.map((u) => (
                <tr key={u.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-muted-foreground">{u.name ?? '-'}</td>
                  <td className="px-4 py-3 font-mono text-muted-foreground">{u.userCode}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {u.scope === 'NATIONAL' ? 'Tüm Türkiye' : u.scope === 'CITY' ? 'Şehir' : 'İlçe'}
                    {u.il && ` / ${u.il}`}
                    {u.ilce && ` / ${u.ilce}`}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      title="Geri Al"
                      onClick={() => {
                        if (confirm(`"${u.name ?? u.userCode}" kullanıcısı geri alınacak. Devam edilsin mi?`))
                          restoreMut.mutate(u.id);
                      }}
                      disabled={restoreMut.isPending}
                      className="flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 disabled:opacity-50"
                    >
                      <ArchiveRestore size={14} />
                      Geri Al
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data?.users.length === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">Arşivlenmiş kullanıcı yok.</p>
          )}
        </div>
      )}

      {data && data.total > 0 && (
        <p className="text-xs text-muted-foreground">Toplam {data.total} arşivlenmiş kullanıcı</p>
      )}
    </div>
  );
}
