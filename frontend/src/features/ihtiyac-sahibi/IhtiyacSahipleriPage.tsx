import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuthContext } from '../auth/AuthContext';
import { usePermission } from '../../hooks/usePermission';
import Modal from '../../components/shared/Modal';
import { CITY_NAMES, getCounties } from '../../data/turkeyGeo';
import {
  listIhtiyacSahipleri,
  createIhtiyacSahibi,
  type IhtiyacDurum,
  type KayitTuru,
  type MedeniDurum,
  type CreatePayload,
} from './services/ihtiyacSahibiService';
import {
  DURUM_LABELS,
  DURUM_COLORS,
  KAYIT_TURU_LABELS,
  MEDENI_DURUM_LABELS,
} from './constants';

const PAGE_SIZE = 20;

export default function IhtiyacSahipleriPage() {
  const { user } = useAuthContext();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const isOrgAdmin = user?.role === 'ORG_ADMIN';
  const basePath = isOrgAdmin ? '/org-admin/ihtiyac-sahipleri' : '/ihtiyac-sahipleri';
  const perm = usePermission('ihtiyac-sahibi');

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [durumFilter, setDurumFilter] = useState<IhtiyacDurum | ''>('');
  const [turFilter, setTurFilter] = useState<KayitTuru | ''>('');
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState('');

  const emptyForm: CreatePayload = {
    kimlik_no: '', ad_soyad: '', telefon: '', kayit_turu: 'BIREYSEL',
    medeni_durum: 'BEKAR', il: '', ilce: '', adres: '', referans: '',
  };
  const [form, setForm] = useState<CreatePayload>(emptyForm);

  const { data, isLoading } = useQuery({
    queryKey: ['ihtiyac-sahipleri', page, search, durumFilter, turFilter],
    queryFn: () => listIhtiyacSahipleri({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      durum: durumFilter || undefined,
      kayit_turu: turFilter || undefined,
    }),
  });

  const createMut = useMutation({
    mutationFn: createIhtiyacSahibi,
    onSuccess: (record) => {
      qc.invalidateQueries({ queryKey: ['ihtiyac-sahipleri'] });
      setShowCreate(false);
      setForm(emptyForm);
      setError('');
      navigate(`${basePath}/${record.id}`);
    },
    onError: (e: any) => setError(e.response?.data?.message ?? 'Bir hata oluştu'),
  });

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;

  function handleSearchChange(val: string) {
    setSearch(val);
    setPage(1);
  }

  function handleFilterChange() {
    setPage(1);
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">İhtiyaç Sahipleri</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {data ? `${data.total} kayıt` : ''}
          </p>
        </div>
        {perm.canCreate && (
          <button
            onClick={() => { setShowCreate(true); setForm(emptyForm); setError(''); }}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            <Plus size={16} />
            Yeni Kayıt
          </button>
        )}
      </div>

      {/* Filtreler */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Ad soyad veya kimlik no ara…"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={durumFilter}
          onChange={(e) => { setDurumFilter(e.target.value as IhtiyacDurum | ''); handleFilterChange(); }}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="">Tüm Durumlar</option>
          <option value="AKTIF">Aktif</option>
          <option value="BEKLEMEDE">Beklemede</option>
          <option value="PASIF">Pasif</option>
        </select>
        <select
          value={turFilter}
          onChange={(e) => { setTurFilter(e.target.value as KayitTuru | ''); handleFilterChange(); }}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="">Tüm Türler</option>
          <option value="BIREYSEL">Bireysel</option>
          <option value="AILE">Aile</option>
        </select>
      </div>

      {/* Tablo */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-left text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="px-4 py-3">Ad Soyad</th>
              <th className="px-4 py-3">Kimlik No</th>
              <th className="px-4 py-3">Tür</th>
              <th className="px-4 py-3">Konum</th>
              <th className="px-4 py-3">Durum</th>
              <th className="px-4 py-3">Kayıt Tarihi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {isLoading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">Yükleniyor…</td></tr>
            ) : !data || data.items.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">Kayıt bulunamadı.</td></tr>
            ) : data.items.map((item) => (
              <tr
                key={item.id}
                onClick={() => navigate(`${basePath}/${item.id}`)}
                className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{item.ad_soyad}</td>
                <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400">{item.kimlik_no}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    {KAYIT_TURU_LABELS[item.kayit_turu]}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                  {item.il}{item.ilce ? ` / ${item.ilce}` : ''}
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${DURUM_COLORS[item.durum]}`}>
                    {DURUM_LABELS[item.durum]}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                  {new Date(item.createdAt).toLocaleDateString('tr-TR')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Sayfalama */}
      {data && totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
          <span>Sayfa {page} / {totalPages}</span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-md border border-slate-200 dark:border-slate-700 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="rounded-md border border-slate-200 dark:border-slate-700 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Yeni Kayıt Modalı */}
      <Modal open={showCreate} onClose={() => { setShowCreate(false); setError(''); }} title="Yeni İhtiyaç Sahibi Kaydı">
        <div className="space-y-3">
          {error && <p className="rounded-md bg-red-50 dark:bg-red-900/20 px-3 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Kimlik No *</label>
              <input
                value={form.kimlik_no}
                onChange={(e) => setForm((f) => ({ ...f, kimlik_no: e.target.value }))}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                placeholder="TC / Pasaport / Oturma İzni"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Ad Soyad *</label>
              <input
                value={form.ad_soyad}
                onChange={(e) => setForm((f) => ({ ...f, ad_soyad: e.target.value }))}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Kayıt Türü *</label>
              <select
                value={form.kayit_turu}
                onChange={(e) => setForm((f) => ({ ...f, kayit_turu: e.target.value as KayitTuru }))}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="BIREYSEL">Bireysel</option>
                <option value="AILE">Aile</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Medeni Durum *</label>
              <select
                value={form.medeni_durum}
                onChange={(e) => setForm((f) => ({ ...f, medeni_durum: e.target.value as MedeniDurum }))}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                {Object.entries(MEDENI_DURUM_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">İl *</label>
              <select
                value={form.il}
                onChange={(e) => setForm((f) => ({ ...f, il: e.target.value, ilce: '' }))}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="">Seçiniz</option>
                {CITY_NAMES.map((il) => <option key={il} value={il}>{il}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">İlçe *</label>
              <select
                value={form.ilce ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, ilce: e.target.value }))}
                disabled={!form.il}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm disabled:opacity-40"
              >
                <option value="">{form.il ? 'Seçiniz' : '— Önce il seçin —'}</option>
                {form.il && getCounties(form.il).map((ilce) => (
                  <option key={ilce} value={ilce}>{ilce}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Telefon</label>
              <input
                value={form.telefon ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, telefon: e.target.value }))}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                placeholder="05xx xxx xx xx"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Referans <span className="text-slate-400 font-normal">(opsiyonel)</span></label>
              <input
                value={form.referans ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, referans: e.target.value }))}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                placeholder="Kim yönlendirdi?"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Adres</label>
            <textarea
              value={form.adres ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, adres: e.target.value }))}
              rows={2}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => { setShowCreate(false); setError(''); }}
              className="rounded-md border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              İptal
            </button>
            <button
              disabled={createMut.isPending || !form.kimlik_no || !form.ad_soyad || !form.il || !form.ilce}
              onClick={() => createMut.mutate(form)}
              className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {createMut.isPending ? 'Kaydediliyor…' : 'Kaydet'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
