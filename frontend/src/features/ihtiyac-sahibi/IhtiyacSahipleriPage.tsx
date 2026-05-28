import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuthContext } from '../auth/AuthContext';
import { usePermission } from '../../hooks/usePermission';
import Modal from '../../components/shared/Modal';
import MahalleKoySelect from '../../components/shared/MahalleKoySelect';
import { CITY_NAMES, getCounties } from '../../data/turkeyGeo';
import { getYerlesimler } from '../../services/geoService';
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

const TELEFON_REGEX = /^0[0-9]{10}$/;
const AD_SOYAD_REGEX = /^[a-zA-ZçğıöşüÇĞİÖŞÜ\s\-\.]+$/;
const KIMLIK_REGEX = /^[a-zA-Z0-9]+$/;

type FormErrors = Partial<Record<keyof CreatePayload, string>>;

function validateForm(f: CreatePayload): FormErrors {
  const errors: FormErrors = {};

  if (!f.kimlik_no) {
    errors.kimlik_no = 'Kimlik no zorunludur';
  } else if (f.kimlik_no.length < 5) {
    errors.kimlik_no = 'En az 5 karakter giriniz';
  } else if (f.kimlik_no.length > 20) {
    errors.kimlik_no = 'En fazla 20 karakter girebilirsiniz';
  } else if (!KIMLIK_REGEX.test(f.kimlik_no)) {
    errors.kimlik_no = 'Sadece harf ve rakam kullanınız';
  }

  if (!f.ad_soyad) {
    errors.ad_soyad = 'Ad soyad zorunludur';
  } else if (f.ad_soyad.length < 2) {
    errors.ad_soyad = 'En az 2 karakter giriniz';
  } else if (f.ad_soyad.length > 100) {
    errors.ad_soyad = 'En fazla 100 karakter girebilirsiniz';
  } else if (!AD_SOYAD_REGEX.test(f.ad_soyad)) {
    errors.ad_soyad = 'Sadece harf, boşluk ve tire kullanınız';
  }

  if (f.telefon && !TELEFON_REGEX.test(f.telefon)) {
    errors.telefon = 'Geçerli bir telefon giriniz (0XXXXXXXXXX)';
  }

  if ((f.adres ?? '').length > 500) {
    errors.adres = 'Adres en fazla 500 karakter olabilir';
  }

  if ((f.referans ?? '').length > 200) {
    errors.referans = 'Referans en fazla 200 karakter olabilir';
  }

  if (!f.il) {
    errors.il = 'İl zorunludur';
  }

  if (!f.ilce) {
    errors.ilce = 'İlçe zorunludur';
  }

  if (!f.mahalle_koy) {
    errors.mahalle_koy = 'Mahalle/Köy zorunludur';
  } else if (f.mahalle_koy.length > 150) {
    errors.mahalle_koy = 'En fazla 150 karakter olabilir';
  }

  return errors;
}

export default function IhtiyacSahipleriPage() {
  const { user } = useAuthContext();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const isOrgAdmin = user?.role === 'ORG_ADMIN';
  const basePath = isOrgAdmin ? '/org-admin/ihtiyac-sahipleri' : '/ihtiyac-sahipleri';
  const perm = usePermission('ihtiyac-sahibi');

  // Yetki kapsamı — ORG_ADMIN her zaman NATIONAL gibi davranır.
  const scope = isOrgAdmin ? 'NATIONAL' : user?.scope ?? 'NATIONAL';
  const userIl = user?.il ?? '';
  const userIlce = user?.ilce ?? '';

  const showIlFilter = scope === 'NATIONAL';
  const showIlceFilter = scope === 'NATIONAL' || scope === 'CITY';

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [oncelikFilter, setOncelikFilter] = useState<IhtiyacDurum | ''>('');
  const [turFilter, setTurFilter] = useState<KayitTuru | ''>('');
  const [ilFilter, setIlFilter] = useState('');
  const [ilceFilter, setIlceFilter] = useState('');
  const [mahalleFilter, setMahalleFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState('');
  const [formErrors, setFormErrors] = useState<FormErrors>({});

  // Etkin il/ilçe — kapsam sabitse user değerinden, değilse seçilen dropdown'dan.
  const effectiveIl = showIlFilter ? ilFilter : userIl;
  const effectiveIlce = showIlceFilter ? ilceFilter : userIlce;

  const ilceOptions = useMemo(() => (effectiveIl ? getCounties(effectiveIl) : []), [effectiveIl]);

  const { data: yerlesimler } = useQuery({
    queryKey: ['geo', 'yerlesimler', effectiveIl, effectiveIlce],
    queryFn: () => getYerlesimler(effectiveIl, effectiveIlce),
    enabled: !!effectiveIl && !!effectiveIlce,
    staleTime: 60 * 60 * 1000,
  });

  // Yetki kapsamına göre form'da il/ilçe değerleri prefill edilir; CITY/DISTRICT
  // kullanıcısı bunları seçemez, kayıt otomatik kendi kapsamına eklenir.
  const emptyForm: CreatePayload = {
    kimlik_no: '', ad_soyad: '', telefon: '', kayit_turu: 'BIREYSEL',
    medeni_durum: 'BEKAR',
    il: showIlFilter ? '' : userIl,
    ilce: showIlceFilter ? '' : userIlce,
    mahalle_koy: '', adres: '', referans: '', oncelik: 'NORMAL',
  };
  const [form, setForm] = useState<CreatePayload>(emptyForm);

  const { data, isLoading } = useQuery({
    queryKey: ['ihtiyac-sahipleri', page, search, oncelikFilter, turFilter, ilFilter, ilceFilter, mahalleFilter],
    queryFn: () => listIhtiyacSahipleri({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      oncelik: oncelikFilter || undefined,
      kayit_turu: turFilter || undefined,
      il: showIlFilter ? (ilFilter || undefined) : undefined,
      ilce: showIlceFilter ? (ilceFilter || undefined) : undefined,
      mahalle_koy: mahalleFilter || undefined,
    }),
  });

  const createMut = useMutation({
    mutationFn: createIhtiyacSahibi,
    onSuccess: (record) => {
      qc.invalidateQueries({ queryKey: ['ihtiyac-sahipleri'] });
      setShowCreate(false);
      setForm(emptyForm);
      setError('');
      setFormErrors({});
      navigate(`${basePath}/${record.id}`);
    },
    onError: (e: any) => setError(e.response?.data?.message ?? 'Bir hata oluştu'),
  });

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;

  // Sabit kolonlar: Ad Soyad, Kimlik No, Tür, Mahalle/Köy, Durum, Kayıt Tarihi = 6
  const colCount = 6 + (showIlFilter ? 1 : 0) + (showIlceFilter ? 1 : 0);

  function handleSearchChange(val: string) {
    setSearch(val);
    setPage(1);
  }

  function handleFilterChange() {
    setPage(1);
  }

  function handleSubmit() {
    const errors = validateForm(form);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    createMut.mutate(form);
  }

  function updateField<K extends keyof CreatePayload>(key: K, value: CreatePayload[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setFormErrors((e) => ({ ...e, [key]: '' }));
  }

  const errCls = 'mt-1 text-xs text-red-600 dark:text-red-400';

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
            onClick={() => { setShowCreate(true); setForm(emptyForm); setError(''); setFormErrors({}); }}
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
          value={oncelikFilter}
          onChange={(e) => { setOncelikFilter(e.target.value as IhtiyacDurum | ''); handleFilterChange(); }}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="">Tüm Öncelikler</option>
          <option value="ACIL">Acil</option>
          <option value="NORMAL">Normal</option>
          <option value="DUSUK">Düşük</option>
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

        {showIlFilter && (
          <select
            value={ilFilter}
            onChange={(e) => {
              setIlFilter(e.target.value);
              setIlceFilter('');
              setMahalleFilter('');
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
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
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-40"
          >
            <option value="">{effectiveIl ? 'Tüm İlçeler' : '— Önce il seçin —'}</option>
            {ilceOptions.map((ilce) => <option key={ilce} value={ilce}>{ilce}</option>)}
          </select>
        )}

        <select
          value={mahalleFilter}
          onChange={(e) => { setMahalleFilter(e.target.value); setPage(1); }}
          disabled={!effectiveIl || !effectiveIlce}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-40"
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
      </div>

      {/* Tablo */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-left text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="px-4 py-3">Ad Soyad</th>
              <th className="px-4 py-3">Kimlik No</th>
              <th className="px-4 py-3">Tür</th>
              {showIlFilter && <th className="px-4 py-3">İl</th>}
              {showIlceFilter && <th className="px-4 py-3">İlçe</th>}
              <th className="px-4 py-3">Mahalle/Köy</th>
              <th className="px-4 py-3">Durum</th>
              <th className="px-4 py-3">Kayıt Tarihi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {isLoading ? (
              <tr><td colSpan={colCount} className="px-4 py-8 text-center text-sm text-slate-400">Yükleniyor…</td></tr>
            ) : !data || data.items.length === 0 ? (
              <tr><td colSpan={colCount} className="px-4 py-8 text-center text-sm text-slate-400">Kayıt bulunamadı.</td></tr>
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
                {showIlFilter && <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.il}</td>}
                {showIlceFilter && <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.ilce ?? '—'}</td>}
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.mahalle_koy ?? '—'}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${DURUM_COLORS[item.oncelik]}`}>
                    {DURUM_LABELS[item.oncelik]}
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
      <Modal open={showCreate} onClose={() => { setShowCreate(false); setError(''); setFormErrors({}); }} title="Yeni İhtiyaç Sahibi Kaydı">
        <div className="space-y-3">
          {error && <p className="rounded-md bg-red-50 dark:bg-red-900/20 px-3 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Kimlik No *</label>
              <input
                value={form.kimlik_no}
                onChange={(e) => updateField('kimlik_no', e.target.value)}
                className={`w-full rounded-md border ${formErrors.kimlik_no ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'} bg-white dark:bg-slate-900 px-3 py-2 text-sm`}
                placeholder="TC / Pasaport / Oturma İzni"
                maxLength={20}
              />
              {formErrors.kimlik_no && <p className={errCls}>{formErrors.kimlik_no}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Ad Soyad *</label>
              <input
                value={form.ad_soyad}
                onChange={(e) => updateField('ad_soyad', e.target.value)}
                className={`w-full rounded-md border ${formErrors.ad_soyad ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'} bg-white dark:bg-slate-900 px-3 py-2 text-sm`}
                maxLength={100}
              />
              {formErrors.ad_soyad && <p className={errCls}>{formErrors.ad_soyad}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Kayıt Türü *</label>
              <select
                value={form.kayit_turu}
                onChange={(e) => updateField('kayit_turu', e.target.value as KayitTuru)}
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
                onChange={(e) => updateField('medeni_durum', e.target.value as MedeniDurum)}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                {Object.entries(MEDENI_DURUM_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Öncelik</label>
            <select
              value={form.oncelik ?? 'NORMAL'}
              onChange={(e) => updateField('oncelik', e.target.value as IhtiyacDurum)}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              {(Object.entries(DURUM_LABELS) as [IhtiyacDurum, string][]).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>

          {(showIlFilter || showIlceFilter) && (
            <div className={`grid ${showIlFilter && showIlceFilter ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
              {showIlFilter && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">İl *</label>
                  <select
                    value={form.il}
                    onChange={(e) => { updateField('il', e.target.value); updateField('ilce', ''); updateField('mahalle_koy', ''); }}
                    className={`w-full rounded-md border ${formErrors.il ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'} bg-white dark:bg-slate-900 px-3 py-2 text-sm`}
                  >
                    <option value="">Seçiniz</option>
                    {CITY_NAMES.map((il) => <option key={il} value={il}>{il}</option>)}
                  </select>
                  {formErrors.il && <p className={errCls}>{formErrors.il}</p>}
                </div>
              )}
              {showIlceFilter && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">İlçe *</label>
                  <select
                    value={form.ilce ?? ''}
                    onChange={(e) => { updateField('ilce', e.target.value); updateField('mahalle_koy', ''); }}
                    disabled={!form.il}
                    className={`w-full rounded-md border ${formErrors.ilce ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'} bg-white dark:bg-slate-900 px-3 py-2 text-sm disabled:opacity-40`}
                  >
                    <option value="">{form.il ? 'Seçiniz' : '— Önce il seçin —'}</option>
                    {form.il && getCounties(form.il).map((ilce) => (
                      <option key={ilce} value={ilce}>{ilce}</option>
                    ))}
                  </select>
                  {formErrors.ilce && <p className={errCls}>{formErrors.ilce}</p>}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Mahalle / Köy *</label>
            <MahalleKoySelect
              il={form.il}
              ilce={form.ilce ?? ''}
              value={form.mahalle_koy ?? ''}
              onChange={(v) => updateField('mahalle_koy', v)}
              error={formErrors.mahalle_koy}
            />
            {formErrors.mahalle_koy && <p className={errCls}>{formErrors.mahalle_koy}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Telefon</label>
              <input
                value={form.telefon ?? ''}
                onChange={(e) => updateField('telefon', e.target.value)}
                className={`w-full rounded-md border ${formErrors.telefon ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'} bg-white dark:bg-slate-900 px-3 py-2 text-sm`}
                placeholder="05XXXXXXXXX"
                maxLength={11}
              />
              {formErrors.telefon && <p className={errCls}>{formErrors.telefon}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Referans <span className="text-slate-400 font-normal">(opsiyonel)</span></label>
              <input
                value={form.referans ?? ''}
                onChange={(e) => updateField('referans', e.target.value)}
                className={`w-full rounded-md border ${formErrors.referans ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'} bg-white dark:bg-slate-900 px-3 py-2 text-sm`}
                placeholder="Kim yönlendirdi?"
                maxLength={200}
              />
              {formErrors.referans && <p className={errCls}>{formErrors.referans}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Adres
              <span className="ml-1 text-slate-400 font-normal">({(form.adres ?? '').length}/500)</span>
            </label>
            <textarea
              value={form.adres ?? ''}
              onChange={(e) => updateField('adres', e.target.value)}
              rows={2}
              maxLength={500}
              className={`w-full rounded-md border ${formErrors.adres ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'} bg-white dark:bg-slate-900 px-3 py-2 text-sm resize-none`}
            />
            {formErrors.adres && <p className={errCls}>{formErrors.adres}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => { setShowCreate(false); setError(''); setFormErrors({}); }}
              className="rounded-md border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              İptal
            </button>
            <button
              disabled={createMut.isPending || !form.kimlik_no || !form.ad_soyad || !form.il || !form.ilce || !form.mahalle_koy}
              onClick={handleSubmit}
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
