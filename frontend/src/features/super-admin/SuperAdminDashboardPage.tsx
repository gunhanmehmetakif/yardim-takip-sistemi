import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, UserCheck, ArrowRight } from 'lucide-react';
import { listUsers } from './services/superAdminService';

interface Stats {
  total: number;
  active: number;
}

export default function SuperAdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    Promise.all([
      listUsers({ page: 1, limit: 1 }),
      listUsers({ page: 1, limit: 1, isActive: true }),
    ])
      .then(([all, active]) => {
        setStats({ total: all.total, active: active.total });
      })
      .catch(() => {
        setStats({ total: 0, active: 0 });
      });
  }, []);

  const cards = [
    {
      label: 'Toplam Kullanıcı',
      value: stats?.total ?? '—',
      Icon: Users,
      color: 'text-indigo-600 dark:text-indigo-400',
      bg: 'bg-indigo-100 dark:bg-indigo-950',
    },
    {
      label: 'Aktif Kullanıcı',
      value: stats?.active ?? '—',
      Icon: UserCheck,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-100 dark:bg-emerald-950',
    },
  ];

  return (
    <div className="space-y-6 p-6 md:p-8">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Yönetim Paneli</h1>

      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map(({ label, value, Icon, color, bg }) => (
          <div key={label} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
                <p className="mt-2 text-4xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
              </div>
              <div className={`rounded-lg p-3 ${bg}`}>
                <Icon size={22} className={color} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <Link
        to="/super-admin/users"
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
      >
        <Users size={16} />
        Kullanıcıları Yönet
        <ArrowRight size={14} className="ml-auto" />
      </Link>
    </div>
  );
}
