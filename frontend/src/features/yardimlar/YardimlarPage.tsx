import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Gift } from 'lucide-react';
import { useAuthContext } from '../auth/AuthContext';
import { listYardimKalemleri } from '../ihtiyac-sahibi/services/yardimKalemiService';
import { listYardimlar, type ListYardimlarParams } from './services/yardimlarService';
import { BIRIM_LABELS, KATEGORI_LABELS } from '../ihtiyac-sahibi/constants';
import { CITY_NAMES, getCounties } from '../../data/turkeyGeo';
import { getYerlesimler } from '../../services/geoService';

const PAGE_SIZE = 20;

export default function YardimlarPage() {
  const { user } = useAuthContext();
  const navigate = useNavigate();

  const isOrgAdmin = user?.role === 'ORG_ADMIN';
  const detailBasePath = isOrgAdmin ? '/org-admin/ihtiyac-sahipleri' : '/ihtiyac-sahipleri';

  // Yetki kapsamı: ORG_ADMIN her zaman NATIONAL gibi davranır.
  const scope = isOrgAdmin ? 'NATIONAL' : user?.scope ?? 'NATIONAL';
  const userIl = user?.il ?? '';
  const userIlce = user?.ilce ?? '';

  const showIlFilter = scope === 'NATIONAL';
  const showIlceFilter = scope === 'NATIONAL' || scope === 'CITY';
  const showMahalleFilter = true; // her seviyede mahalle/köy filtresi açık

  const [page, setPage] = useState(1);
  const [kalemId, setKalemId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [ilFilter, setIlFilter] = useState('');
  const [ilceFilter, setIlceFilter] = useState('');
  const [mahalleFilter, setMahalleFilter] = useState('');

  // Sunucuya gönderilen etkin il/ilçe — kapsam sabitse kullanıcı bilgisinden,
  // değilse seçilen dropdown'dan gelir.
  const effectiveIl = showIlFilter ? ilFilter : userIl;
  const effectiveIlce = showIlceFilter ? ilceFilter : userIlce;

  const params: ListYardimlarParams = {
    page,
    limit: PAGE_SIZE,
    kalemId: kalemId || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    il: showIlFilter ? (ilFilter || undefined) : undefined,
    ilce: showIlceFilter ? (ilceFilter || undefined) : undefined,
    mahalle_koy: mahalleFilter || undefined,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['yardimlar', params],
    queryFn: () => listYardimlar(params),
  });

  const { data: kalemleri } = useQuery({
    queryKey: ['yardim-kalemleri'],
    queryFn: listYardimKalemleri,
  });

  // İlçe seçenekleri — etkin il'e göre
  const ilceOptions = useMemo(() => {
    if (!effectiveIl) return [];
    return getCounties(effectiveIl);
  }, [effectiveIl]);

  // Mahalle/köy seçenekleri — etkin il + ilçeye göre
  const { data: yerlesimler } = useQuery({
    queryKey: ['geo', 'yerlesimler', effectiveIl, effectiveIlce],
    queryFn: () => getYerlesimler(effectiveIl, effectiveIlce),
    enabled: !!effectiveIl && !!effectiveIlce,
    staleTime: 60 * 60 * 1000,
  });

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;

  const hasAnyFilter =
    kalemId || startDate || endDate || ilFilter || ilceFilter || mahalleFilter;

  function clearFilters() {
    setKalemId('');
    setStartDate('');
    setEndDate('');
    setIlFilter('');
    setIlceFilter('');
    setMahalleFilter('');
    setPage(1);
  }

  return (
    <div className="p-6 space-y-6">
      {/* Başlık */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Yardımlar</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {data ? `Toplam ${data.total} kayıt` : 'Yükleniyor...'}
        </p>
      </div>

      {/* Filtre satırı */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={kalemId}
          onChange={(e) => { setKalemId(e.target.value); setPage(1); }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="">Tüm Kalemler</option>
          {kalemleri?.map((k) => (
            <option key={k.id} value={k.id}>{k.ad}</option>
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
            {CITY_NAMES.map((il) => (
              <option key={il} value={il}>{il}</option>
            ))}
          </select>
        )}

        {showIlceFilter && (
          <select
            value={ilceFilter}
            onChange={(e) => {
              setIlceFilter(e.target.value);
              setMahalleFilter('');
              setPage(1);
            }}
            disabled={!effectiveIl}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="">{effectiveIl ? 'Tüm İlçeler' : '— Önce il seçin —'}</option>
            {ilceOptions.map((ilce) => (
              <option key={ilce} value={ilce}>{ilce}</option>
            ))}
          </select>
        )}

        {showMahalleFilter && (
          <select
            value={mahalleFilter}
            onChange={(e) => { setMahalleFilter(e.target.value); setPage(1); }}
            disabled={!effectiveIl || !effectiveIlce}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="">
              {!effectiveIl || !effectiveIlce
                ? '— Önce il/ilçe seçin —'
                : 'Tüm Mahalle/Köyler'}
            </option>
            {yerlesimler?.map((y) => (
              <option key={`${y.tur}-${y.ad}`} value={y.ad}>
                {y.tur === 'koy' ? `${y.ad} (köy)` : y.ad}
              </option>
            ))}
          </select>
        )}

        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-500 dark:text-slate-400">Başlangıç:</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          />
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-500 dark:text-slate-400">Bitiş:</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          />
        </div>

        {hasAnyFilter && (
          <button
            onClick={clearFilters}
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
            <Gift size={40} className="mb-3 opacity-30" />
            <p className="text-sm">Kayıt bulunamadı</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50">
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Ad Soyad</th>
                  {showIlFilter && <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">İl</th>}
                  {showIlceFilter && <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">İlçe</th>}
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Mahalle/Köy</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Kalem</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Miktar</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Tarih</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">Ekleyen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.items.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <button
                        onClick={() => navigate(`${detailBasePath}/${item.ihtiyacSahibi.id}`)}
                        className="font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        {item.ihtiyacSahibi.ad_soyad}
                      </button>
                    </td>
                    {showIlFilter && (
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {item.ihtiyacSahibi.il}
                      </td>
                    )}
                    {showIlceFilter && (
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {item.ihtiyacSahibi.ilce ?? '—'}
                      </td>
                    )}
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {item.ihtiyacSahibi.mahalle_koy ?? '—'}
                    </td>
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
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {item.ekleyenUser.name ?? item.ekleyenUser.userCode}
                    </td>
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
