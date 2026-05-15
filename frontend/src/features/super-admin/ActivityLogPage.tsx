import { useState, useEffect, useCallback } from 'react';
import { ClipboardList, ChevronLeft, ChevronRight } from 'lucide-react';
import { SkeletonRow } from '../../components/shared/Skeleton';
import { useToast } from '../../components/shared/toast/ToastContext';
import { listActivityLog } from './services/superAdminService';
import type { ActivityLog } from './services/superAdminService';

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

export default function ActivityLogPage() {
  const toast = useToast();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await listActivityLog({ page, limit: LIMIT, actionType: actionFilter || undefined });
      setLogs(res.logs);
      setTotal(res.total);
    } catch {
      toast('Kayıtlar yüklenemedi.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [page, actionFilter, toast]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="space-y-4 p-6 md:p-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ClipboardList size={20} className="text-slate-400" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">İşlem Geçmişi</h1>
        </div>
        <span className="text-sm text-slate-500 dark:text-slate-400">{total} kayıt</span>
      </div>

      <div className="flex gap-2 flex-wrap">
        {[['', 'Tümü'], ['DELETE', 'Arşive Alındı'], ['RESTORE', 'Geri Alındı'], ['ACTIVATE', 'Aktif Edildi'], ['DEACTIVATE', 'Pasif Edildi']].map(([val, label]) => (
          <button
            key={val}
            onClick={() => { setActionFilter(val); setPage(1); }}
            className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
              actionFilter === val
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">Tarih</th>
              <th className="px-4 py-3">İşlem</th>
              <th className="px-4 py-3">Hedef Kullanıcı</th>
              <th className="px-4 py-3">İşlemi Yapan</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-8 text-center text-sm text-slate-400">
                  Henüz işlem kaydı yok.
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const action = ACTION_LABELS[log.actionType] ?? { label: log.actionType, color: 'bg-slate-100 text-slate-700' };
                return (
                  <tr
                    key={log.id}
                    className="border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 transition-colors hover:bg-slate-50 dark:hover:bg-slate-900"
                  >
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">{formatDate(log.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${action.color}`}>
                        {action.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-900 dark:text-slate-100">{log.targetName}</span>
                      <span className="ml-2 font-mono text-xs text-slate-400">{log.targetUserCode}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-900 dark:text-slate-100">{log.performedByName}</span>
                      <span className="ml-2 font-mono text-xs text-slate-400">{log.performedByCode}</span>
                    </td>
                  </tr>
                );
              })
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
