import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, MapPin, History, ListChecks } from 'lucide-react';
import { usePermission } from '../../hooks/usePermission';
import { useAuthContext } from '../auth/AuthContext';
import { CITY_NAMES, getCounties } from '../../data/turkeyGeo';
import {
  listAktifZiyaretler,
  listGecmisZiyaretler,
  type ZiyaretHedef,
} from './services/ziyaretService';
import ZiyaretEkleDrawer from './ZiyaretEkleDrawer';
import ZiyaretKart from './ZiyaretKart';

type Tab = 'aktif' | 'gecmis';

export default function ZiyaretlerPage() {
  const perm = usePermission('ziyaretler');
  const { user } = useAuthContext();
  const isOrgAdmin = user?.role === 'ORG_ADMIN';
  const scope = isOrgAdmin ? 'NATIONAL' : user?.scope ?? 'NATIONAL';
  const showIlFilter = scope === 'NATIONAL';
  const showIlceFilter = scope === 'NATIONAL' || scope === 'CITY';

  const [tab, setTab] = useState<Tab>('aktif');
  const [showEkleDrawer, setShowEkleDrawer] = useState(false);
  const [hedefTip, setHedefTip] = useState<ZiyaretHedef | ''>('');
  const [il, setIl] = useState('');
  const [ilce, setIlce] = useState('');

  const params = {
    hedefTip: hedefTip || undefined,
    il: il || undefined,
    ilce: ilce || undefined,
  };

  const { data: aktifData, isLoading: aktifLoading } = useQuery({
    queryKey: ['ziyaretler', 'aktif', params],
    queryFn: () => listAktifZiyaretler(params),
    enabled: tab === 'aktif',
  });

  const { data: gecmisData, isLoading: gecmisLoading } = useQuery({
    queryKey: ['ziyaretler', 'gecmis', params],
    queryFn: () => listGecmisZiyaretler(params),
    enabled: tab === 'gecmis',
  });

  const aktifItems = aktifData?.items ?? [];
  const gecmisItems = gecmisData?.items ?? [];

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <MapPin size={22} className="text-emerald-600" />
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">Ziyaretler</h1>
            <p className="text-xs text-slate-500">Saha çalışması planlama ve takip</p>
          </div>
        </div>
        {perm.canCreate && (
          <button
            onClick={() => setShowEkleDrawer(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
          >
            <Plus size={15} />
            Ziyaret Ekle
          </button>
        )}
      </div>

      {/* Tab'lar */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setTab('aktif')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === 'aktif'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700'
          }`}
        >
          <ListChecks size={14} />
          Aktif {aktifData ? `(${aktifData.total})` : ''}
        </button>
        <button
          onClick={() => setTab('gecmis')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === 'gecmis'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700'
          }`}
        >
          <History size={14} />
          Geçmiş {gecmisData ? `(${gecmisData.total})` : ''}
        </button>
      </div>

      {/* Filtreler */}
      <div className="flex flex-wrap items-center gap-2">
        {!isOrgAdmin && (
          <p className="text-xs text-slate-500 dark:text-slate-400 italic mr-2">
            Kişisel liste — sadece kendi ziyaretlerinizi görür ve değiştirebilirsiniz.
          </p>
        )}
        <select
          value={hedefTip}
          onChange={(e) => setHedefTip(e.target.value as ZiyaretHedef | '')}
          className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
        >
          <option value="">Tüm türler</option>
          <option value="ON_BASVURU">Ön Başvuru</option>
          <option value="IHTIYAC_SAHIBI">İhtiyaç</option>
        </select>
        {showIlFilter && (
          <select
            value={il}
            onChange={(e) => { setIl(e.target.value); setIlce(''); }}
            className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
          >
            <option value="">Tüm iller</option>
            {CITY_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
        {showIlceFilter && (
          <select
            value={ilce}
            onChange={(e) => setIlce(e.target.value)}
            disabled={showIlFilter && !il}
            className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs disabled:opacity-50"
          >
            <option value="">Tüm ilçeler</option>
            {(il ? getCounties(il) : (user?.il ? getCounties(user.il) : [])).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        )}
      </div>

      {/* İçerik */}
      <div className="space-y-3">
        {tab === 'aktif' ? (
          <>
            {aktifLoading && <p className="text-sm text-slate-400 text-center py-8">Yükleniyor…</p>}
            {!aktifLoading && aktifItems.length === 0 && (
              <div className="rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 py-12 text-center">
                <p className="text-sm text-slate-400">Henüz aktif ziyaret yok.</p>
                {perm.canCreate && (
                  <button
                    onClick={() => setShowEkleDrawer(true)}
                    className="mt-3 inline-flex items-center gap-1.5 text-sm text-emerald-600 hover:underline"
                  >
                    <Plus size={14} /> Ziyaret Ekle
                  </button>
                )}
              </div>
            )}
            {aktifItems.map((z) => <ZiyaretKart key={z.id} z={z} canEdit={perm.canEdit} />)}
          </>
        ) : (
          <>
            {gecmisLoading && <p className="text-sm text-slate-400 text-center py-8">Yükleniyor…</p>}
            {!gecmisLoading && gecmisItems.length === 0 && (
              <div className="rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 py-12 text-center">
                <p className="text-sm text-slate-400">Geçmiş ziyaret kaydı yok.</p>
              </div>
            )}
            {gecmisItems.map((z) => <ZiyaretKart key={z.id} z={z} canEdit={false} readOnly />)}
          </>
        )}
      </div>

      <ZiyaretEkleDrawer
        open={showEkleDrawer}
        onClose={() => setShowEkleDrawer(false)}
        onAdded={() => setShowEkleDrawer(false)}
      />
    </div>
  );
}
