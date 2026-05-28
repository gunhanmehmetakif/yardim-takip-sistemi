import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Package } from 'lucide-react';
import { useAuthContext } from '../auth/AuthContext';
import { usePermission } from '../../hooks/usePermission';
import { listYardimKalemleri } from '../ihtiyac-sahibi/services/yardimKalemiService';
import { CITY_NAMES, getCounties } from '../../data/turkeyGeo';
import { getYerlesimler } from '../../services/geoService';
import {
  listIhtiyaclar,
  getKalemOzeti,
  changeIhtiyacDurum,
  type Oncelik,
  type ListIhtiyaclarParams,
} from './services/ihtiyaclarService';
import type { IhtiyacKayitDurum } from '../ihtiyac-sahibi/services/ihtiyacSahibiService';
import {
  DURUM_LABELS,
  DURUM_COLORS,
  BIRIM_LABELS,
  KATEGORI_LABELS,
  IHTIYAC_KAYIT_DURUM_LABELS,
} from '../ihtiyac-sahibi/constants';

const PAGE_SIZE = 20;

export default function IhtiyaclarPage() {
  const { user } = useAuthContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const perm = usePermission('ihtiyaclar');

  const isOrgAdmin = user?.role === 'ORG_ADMIN';
  const detailBasePath = isOrgAdmin ? '/org-admin/ihtiyac-sahipleri' : '/ihtiyac-sahipleri';

  // Yetki kapsamı — ORG_ADMIN her zaman NATIONAL gibi davranır.
  const scope = isOrgAdmin ? 'NATIONAL' : user?.scope ?? 'NATIONAL';
  const userIl = user?.il ?? '';
  const userIlce = user?.ilce ?? '';
  const showIlFilter = scope === 'NATIONAL';
  const showIlceFilter = scope === 'NATIONAL' || scope === 'CITY';

  const [page, setPage] = useState(1);
  const [kalemId, setKalemId] = useState('');
  const [oncelik, setOncelik] = useState<Oncelik | ''>('');
  const [durum, setDurum] = useState<IhtiyacKayitDurum | ''>('BEKLEMEDE');
  const [ilFilter, setIlFilter] = useState('');
  const [ilceFilter, setIlceFilter] = useState('');
  const [mahalleFilter, setMahalleFilter] = useState('');

  const effectiveIl = showIlFilter ? ilFilter : userIl;
  const effectiveIlce = showIlceFilter ? ilceFilter : userIlce;
  const ilceOptions = useMemo(() => (effectiveIl ? getCounties(effectiveIl) : []), [effectiveIl]);

  const { data: yerlesimler } = useQuery({
    queryKey: ['geo', 'yerlesimler', effectiveIl, effectiveIlce],
    queryFn: () => getYerlesimler(effectiveIl, effectiveIlce),
    enabled: !!effectiveIl && !!effectiveIlce,
    staleTime: 60 * 60 * 1000,
  });

  const params: ListIhtiyaclarParams = {
    page,
    limit: PAGE_SIZE,
    kalemId: kalemId || undefined,
    oncelik: oncelik || undefined,
    durum: durum || undefined,
    il: showIlFilter ? (ilFilter || undefined) : undefined,
    ilce: showIlceFilter ? (ilceFilter || undefined) : undefined,
    mahalle_koy: mahalleFilter || undefined,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['ihtiyaclar', params],
    queryFn: () => listIhtiyaclar(params),
  });

  const { data: ozet } = useQuery({
    queryKey: ['ihtiyaclar-ozet'],
    queryFn: getKalemOzeti,
  });

  const { data: kalemleri } = useQuery({
    queryKey: ['yardim-kalemleri'],
    queryFn: listYardimKalemleri,
  });

  const changeDurumMut = useMutation({
    mutationFn: ({ id, d }: { id: string; d: IhtiyacKayitDurum }) => changeIhtiyacDurum(id, d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ihtiyaclar'] });
      qc.invalidateQueries({ queryKey: ['ihtiyaclar-ozet'] });
      qc.invalidateQueries({ queryKey: ['yardimlar'] });
    },
  });

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;

  function handleKalemOzetClick(id: string) {
    setKalemId(id);
    setPage(1);
  }

  return (
    <div className="p-6 space-y-6">
      {/* Başlık */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">İhtiyaçlar</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {data ? `Toplam ${data.total} kayıt` : 'Yükleniyor...'}
        </p>
      </div>

      {/* Kalem özeti kartları */}
      {ozet && ozet.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Bekleyen İhtiyaçlar — Kalem Bazlı
          </p>
          <div className="flex flex-wrap gap-3">
            {ozet.map((item) => (
              <button
                key={item.kalem.id}
                onClick={() => handleKalemOzetClick(kalemId === item.kalem.id ? '' : item.kalem.id)}
                className={`rounded-lg border px-4 py-3 text-left transition-colors ${
                  kalemId === item.kalem.id
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                    : 'border-slate-200 bg-white hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-emerald-600'
                }`}
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {KATEGORI_LABELS[item.kalem.kategori]}
                </p>
                <p className="font-semibold text-slate-900 dark:text-slate-100">{item.kalem.ad}</p>
                <p className="mt-0.5 flex items-center gap-1 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  <Package size={13} />
                  {item.bekleyenSayisi} kişi bekliyor
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filtre satırı */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={kalemId}
          onChange={(e) => { setKalemId(e.target.value); setPage(1); }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="">Tüm Kalemler</option>
          {kalemleri?.filter((k) => k.aktif).map((k) => (
            <option key={k.id} value={k.id}>{k.ad}</option>
          ))}
        </select>

        <select
          value={oncelik}
          onChange={(e) => { setOncelik(e.target.value as Oncelik | ''); setPage(1); }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="">Tüm Öncelikler</option>
          {(['ACIL', 'NORMAL', 'DUSUK'] as Oncelik[]).map((o) => (
            <option key={o} value={o}>{DURUM_LABELS[o]}</option>
          ))}
        </select>

        <select
          value={durum}
          onChange={(e) => { setDurum(e.target.value as IhtiyacKayitDurum | ''); setPage(1); }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="">Tüm Durumlar</option>
          {(['BEKLEMEDE', 'KARSILANDI', 'KISMI'] as IhtiyacKayitDurum[]).map((d) => (
            <option key={d} value={d}>{IHTIYAC_KAYIT_DURUM_LABELS[d]}</option>
          ))}
        </select>

        {showIlFilter && (
          <select
            value={ilFilter}
            onChange={(e) => {
              setIlFilter(e.target.value);
              setIlceFilter('');
              setMahalleFilter('');
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="">Tüm İller</option>
            {CITY_NAMES.map((il) => <option key={il} value={il}>{il}</option>)}
          </select>
        )}

        {showIlceFilter && (
          <select
            value={ilceFilter}
            onChange={(e) => { setIlceFilter(e.target.value); setMahalleFilter(''); setPage(1); }}
            disabled={!effectiveIl}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="">{effectiveIl ? 'Tüm İlçeler' : '— Önce il seçin —'}</option>
            {ilceOptions.map((ilce) => <option key={ilce} value={ilce}>{ilce}</option>)}
          </select>
        )}

        <select
          value={mahalleFilter}
          onChange={(e) => { setMahalleFilter(e.target.value); setPage(1); }}
          disabled={!effectiveIl || !effectiveIlce}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="">
            {!effectiveIl || !effectiveIlce ? '— Önce il/ilçe seçin —' : 'Tüm Mahalle/Köyler'}
          </option>
          {yerlesimler?.map((y) => (
            <option key={`${y.tur}-${y.ad}`} value={y.ad}>
              {y.tur === 'koy' ? `${y.ad} (köy)` : y.ad}
            </option>
          ))}
        </select>

        {(kalemId || oncelik || durum || ilFilter || ilceFilter || mahalleFilter) && (
          <button
            onClick={() => {
              setKalemId(''); setOncelik(''); setDurum('BEKLEMEDE');
              setIlFilter(''); setIlceFilter(''); setMahalleFilter('');
              setPage(1);
            }}
            className="text-sm text-slate-500 underline hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          >
            Filtreleri Temizle
          </button>
        )}
      </div>

      {/* Tablo */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">Yükleniyor...</div>
        ) : !data || data.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <Package size={40} className="mb-3 opacity-30" />
            <p className="text-sm">Kayıt bulunamadı</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50">
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Öncelik</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Ad Soyad</th>
                  {showIlFilter && <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">İl</th>}
                  {showIlceFilter && <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">İlçe</th>}
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Mahalle/Köy</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Kalem</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Miktar</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Tarih</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Durum</th>
                  {perm.canEdit && <th className="px-4 py-3 text-right font-medium text-slate-600 dark:text-slate-300">İşlem</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.items.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${DURUM_COLORS[item.ihtiyacSahibi.oncelik]}`}>
                        {DURUM_LABELS[item.ihtiyacSahibi.oncelik]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => navigate(`${detailBasePath}/${item.ihtiyacSahibi.id}`)}
                        className="font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        {item.ihtiyacSahibi.ad_soyad}
                      </button>
                    </td>
                    {showIlFilter && <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.ihtiyacSahibi.il}</td>}
                    {showIlceFilter && <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.ihtiyacSahibi.ilce ?? '—'}</td>}
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.ihtiyacSahibi.mahalle_koy ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800 dark:text-slate-200">{item.kalem.ad}</div>
                      <div className="text-xs text-slate-400">{KATEGORI_LABELS[item.kalem.kategori]}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {parseFloat(item.miktar).toLocaleString('tr-TR')} {BIRIM_LABELS[item.kalem.birim]}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {new Date(item.tarih).toLocaleDateString('tr-TR')}
                    </td>
                    <td className="px-4 py-3">
                      {item.durum === 'KARSILANDI' ? (
                        <span className="inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                          Karşılanmıştır
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full px-2 py-0.5 text-xs font-medium bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
                          Beklemededir
                        </span>
                      )}
                    </td>
                    {perm.canEdit && (
                      <td className="px-4 py-3 text-right">
                        {item.durum === 'KARSILANDI' ? (
                          <button
                            onClick={() => changeDurumMut.mutate({ id: item.id, d: 'BEKLEMEDE' })}
                            disabled={changeDurumMut.isPending}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            Geri Al
                          </button>
                        ) : (
                          <button
                            onClick={() => changeDurumMut.mutate({ id: item.id, d: 'KARSILANDI' })}
                            disabled={changeDurumMut.isPending}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Verildi
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Sayfa {page} / {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <ChevronLeft size={16} /> Önceki
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Sonraki <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
