import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, ChevronLeft, ChevronRight } from 'lucide-react';
import { listOrgActivityLog } from './services/orgAdminService';

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  DELETE:     { label: 'Arşive Alındı',  color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  RESTORE:    { label: 'Geri Alındı',    color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  ACTIVATE:   { label: 'Aktif Edildi',   color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  DEACTIVATE: { label: 'Pasif Edildi',   color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
};

const LIMIT = 20;

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
}

interface Props { embedded?: boolean; }

export default function ActivityLogPage({ embedded = false }: Props) {
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['org-activity-log', page, actionFilter],
    queryFn: () => listOrgActivityLog({ page, limit: LIMIT, actionType: actionFilter || undefined }),
  });

  const totalPages = Math.ceil((data?.total ?? 0) / LIMIT);

  return (
    <div className={embedded ? 'space-y-4' : 'p-6 space-y-6'}>
      {!embedded && (
        <div className="flex items-center gap-3">
          <ClipboardList size={20} className="text-muted-foreground" />
          <h1 className="text-xl font-bold">İşlem Geçmişi</h1>
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        {[['', 'Tümü'], ['DELETE', 'Arşive Alındı'], ['RESTORE', 'Geri Alındı'], ['ACTIVATE', 'Aktif Edildi'], ['DEACTIVATE', 'Pasif Edildi']].map(([val, label]) => (
          <button
            key={val}
            onClick={() => { setActionFilter(val); setPage(1); }}
            className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
              actionFilter === val
                ? 'bg-primary text-primary-foreground border-primary'
                : 'border-input bg-background text-muted-foreground hover:bg-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Yükleniyor…</p>
      ) : (
        <div className="rounded-md border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-xs font-medium uppercase text-muted-foreground">
                <th className="px-4 py-3">Tarih</th>
                <th className="px-4 py-3">İşlem</th>
                <th className="px-4 py-3">Hedef Kullanıcı</th>
                <th className="px-4 py-3">İşlemi Yapan</th>
              </tr>
            </thead>
            <tbody>
              {data?.logs.map((log) => {
                const action = ACTION_LABELS[log.actionType] ?? { label: log.actionType, color: 'bg-slate-100 text-slate-700' };
                return (
                  <tr key={log.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{formatDate(log.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${action.color}`}>
                        {action.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium">{log.targetName}</span>
                      <span className="ml-2 font-mono text-xs text-muted-foreground">{log.targetUserCode}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium">{log.performedByName}</span>
                      <span className="ml-2 font-mono text-xs text-muted-foreground">{log.performedByCode}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {data?.logs.length === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">Henüz işlem kaydı yok.</p>
          )}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, data?.total ?? 0)} / {data?.total}</span>
          <div className="flex gap-1">
            <button onClick={() => setPage((p) => p - 1)} disabled={page === 1} className="rounded p-1.5 hover:bg-muted disabled:opacity-30">
              <ChevronLeft size={16} />
            </button>
            <button onClick={() => setPage((p) => p + 1)} disabled={page === totalPages} className="rounded p-1.5 hover:bg-muted disabled:opacity-30">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
