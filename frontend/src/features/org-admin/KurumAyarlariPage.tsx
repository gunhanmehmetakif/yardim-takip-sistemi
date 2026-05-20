import { useSearchParams } from 'react-router-dom';
import { Settings } from 'lucide-react';
import OrgUsersPage from './OrgUsersPage';
import ActivityLogPage from './ActivityLogPage';
import YardimKalemleriPage from '../ihtiyac-sahibi/YardimKalemleriPage';

type Tab = 'kullanicilar' | 'yardim-kalemleri' | 'islem-gecmisi';

const TABS: { key: Tab; label: string }[] = [
  { key: 'kullanicilar', label: 'Kullanıcılar' },
  { key: 'yardim-kalemleri', label: 'Yardım Kalemleri' },
  { key: 'islem-gecmisi', label: 'İşlem Geçmişi' },
];

export default function KurumAyarlariPage() {
  const [params, setParams] = useSearchParams();
  const active = (params.get('tab') as Tab) ?? 'kullanicilar';

  function setTab(tab: Tab) {
    setParams({ tab });
  }

  return (
    <div className="p-6 space-y-0">
      <div className="flex items-center gap-3 mb-5">
        <Settings size={20} className="text-slate-500 dark:text-slate-400" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">Kurum Ayarları</h1>
      </div>

      <div className="flex gap-0 border-b border-slate-200 dark:border-slate-800 mb-6">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              active === t.key
                ? 'border-emerald-600 text-emerald-600'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {active === 'kullanicilar' && <OrgUsersPage embedded />}
      {active === 'yardim-kalemleri' && <YardimKalemleriPage embedded />}
      {active === 'islem-gecmisi' && <ActivityLogPage embedded />}
    </div>
  );
}
