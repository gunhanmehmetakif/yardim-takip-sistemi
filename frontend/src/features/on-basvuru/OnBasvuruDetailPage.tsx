import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, CheckCircle2, XCircle, MapPin, Phone, Share2,
  AlignLeft, Clock, ChevronRight, Plus, Trash2,
} from 'lucide-react';
import { useAuthContext } from '../auth/AuthContext';
import { usePermission } from '../../hooks/usePermission';
import Modal from '../../components/shared/Modal';
import RightDrawer from '../../components/shared/RightDrawer';
import { CITY_NAMES, getCounties } from '../../data/turkeyGeo';
import { listYardimKalemleri } from '../ihtiyac-sahibi/services/yardimKalemiService';
import {
  KATEGORI_LABELS,
  BIRIM_LABELS,
} from '../ihtiyac-sahibi/constants';
import {
  getOnBasvuru,
  reddetOnBasvuru,
  kabulEtOnBasvuru,
  type OnBasvuru,
  type KabulPayload,
  type KayitTuru,
  type MedeniDurum,
  type Cinsiyet,
  type CalismaDurumu,
  type KonutDurumu,
} from './services/onBasvuruService';

/* ── Sabitler ── */

const DURUM_LABELS = { BEKLEMEDE: 'Beklemede', KABUL: 'Kabul Edildi', RED: 'Reddedildi' };
const DURUM_COLORS = {
  BEKLEMEDE: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  KABUL: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  RED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};
const MEDENI_DURUM_LABELS: Record<MedeniDurum, string> = {
  EVLI: 'Evli', BEKAR: 'Bekar', DUL: 'Dul', BOSANMIS: 'Boşanmış',
};
const CALISMA_LABELS: Record<CalismaDurumu, string> = {
  CALISMIYOR: 'Çalışmıyor', CALISIYOR: 'Çalışıyor', EMEKLI: 'Emekli', OGRENCI: 'Öğrenci',
};
const KONUT_LABELS: Record<KonutDurumu, string> = {
  KIRALIK: 'Kiralık', EV_SAHIBI: 'Ev Sahibi', AKRABA_YANI: 'Akraba Yanı', DIGER: 'Diğer',
};

const WIZARD_STEPS = [
  { id: 0, label: 'Kişi Bilgileri' },
  { id: 1, label: 'Kimlik & Durum' },
  { id: 2, label: 'Ekonomik Durum' },
  { id: 3, label: 'İhtiyaçlar' },
  { id: 4, label: 'Özet' },
];

type IhtiyacItem = { kalemId: string; miktar: number; tarih: string };

function buildEmptyKabul(b: OnBasvuru): KabulPayload {
  return {
    ad_soyad: b.ad_soyad,
    telefon: b.telefon ?? '',
    il: b.il,
    ilce: b.ilce,
    adres: b.adres ?? '',
    referans: b.referans ?? '',
    kimlik_no: '',
    kayit_turu: 'BIREYSEL',
    medeni_durum: 'BEKAR',
    cinsiyet: undefined,
    dogum_tarihi: undefined,
    calisma_durumu: undefined,
    konut_durumu: undefined,
    aylik_gelir: undefined,
    ihtiyaclar: [],
  };
}

function canProceed(step: number, form: KabulPayload): boolean {
  if (step === 0) return !!(form.ad_soyad && form.il && form.ilce);
  if (step === 1) return !!(form.kimlik_no && form.kayit_turu && form.medeni_durum);
  return true;
}

/* ── Ana bileşen ── */

export default function OnBasvuruDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthContext();
  const qc = useQueryClient();
  const perm = usePermission('on-basvuru');

  const isOrgAdmin = user?.role === 'ORG_ADMIN';
  const backPath = isOrgAdmin ? '/org-admin/on-basvuru' : '/on-basvuru';
  const ihtiyacBasePath = isOrgAdmin ? '/org-admin/ihtiyac-sahipleri' : '/ihtiyac-sahipleri';

  const [showRedModal, setShowRedModal] = useState(false);
  const [redNeden, setRedNeden] = useState('');
  const [redError, setRedError] = useState('');

  const [showKabulDrawer, setShowKabulDrawer] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [kabulForm, setKabulForm] = useState<KabulPayload | null>(null);
  const [kabulError, setKabulError] = useState('');

  const { data: basvuru, isLoading } = useQuery({
    queryKey: ['on-basvuru', id],
    queryFn: () => getOnBasvuru(id!),
    enabled: !!id,
  });

  const { data: kalemleri = [] } = useQuery({
    queryKey: ['yardim-kalemleri'],
    queryFn: listYardimKalemleri,
  });

  const aktifKalemler = kalemleri.filter((k) => k.aktif);

  const redMut = useMutation({
    mutationFn: (neden: string) => reddetOnBasvuru(id!, neden),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['on-basvuru', id] });
      qc.invalidateQueries({ queryKey: ['on-basvuru'] });
      setShowRedModal(false);
      setRedNeden('');
      setRedError('');
    },
    onError: (e: any) => setRedError(e.response?.data?.message ?? 'Bir hata oluştu'),
  });

  const kabulMut = useMutation({
    mutationFn: (payload: KabulPayload) => kabulEtOnBasvuru(id!, payload),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['on-basvuru'] });
      navigate(`${ihtiyacBasePath}/${result.ihtiyacSahibi.id}`);
    },
    onError: (e: any) => setKabulError(e.response?.data?.message ?? 'Bir hata oluştu'),
  });

  function openKabulDrawer() {
    if (!basvuru) return;
    setKabulForm(buildEmptyKabul(basvuru));
    setWizardStep(0);
    setKabulError('');
    setShowKabulDrawer(true);
  }

  function addIhtiyac() {
    if (aktifKalemler.length === 0) return;
    setKabulForm((f) => f && ({
      ...f,
      ihtiyaclar: [
        ...f.ihtiyaclar,
        { kalemId: aktifKalemler[0].id, miktar: 1, tarih: new Date().toISOString().slice(0, 10) },
      ],
    }));
  }

  function removeIhtiyac(idx: number) {
    setKabulForm((f) => f && ({
      ...f,
      ihtiyaclar: f.ihtiyaclar.filter((_, i) => i !== idx),
    }));
  }

  function updateIhtiyac(idx: number, patch: Partial<IhtiyacItem>) {
    setKabulForm((f) => f && ({
      ...f,
      ihtiyaclar: f.ihtiyaclar.map((item, i) => i === idx ? { ...item, ...patch } : item),
    }));
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-48 bg-slate-100 dark:bg-slate-800 rounded-lg" />
      </div>
    );
  }
  if (!basvuru) return <div className="p-6 text-sm text-slate-400">Kayıt bulunamadı.</div>;

  return (
    <div className="p-6 space-y-5">
      {/* Geri */}
      <button
        onClick={() => navigate(backPath)}
        className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
      >
        <ArrowLeft size={16} />
        Listeye Dön
      </button>

      {/* Başvuru Kartı */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">{basvuru.ad_soyad}</h1>
              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${DURUM_COLORS[basvuru.durum]}`}>
                {DURUM_LABELS[basvuru.durum]}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5"><MapPin size={13} />{basvuru.il} / {basvuru.ilce}</span>
              {basvuru.telefon && <span className="flex items-center gap-1.5"><Phone size={13} />{basvuru.telefon}</span>}
              {basvuru.referans && <span className="flex items-center gap-1.5"><Share2 size={13} />{basvuru.referans}</span>}
              <span className="flex items-center gap-1.5">
                <Clock size={13} />
                {new Date(basvuru.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            </div>
            {basvuru.adres && (
              <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                <AlignLeft size={13} className="mt-0.5 flex-shrink-0" />{basvuru.adres}
              </p>
            )}
          </div>

          {/* Aksiyonlar */}
          {basvuru.durum === 'BEKLEMEDE' && perm.canEdit && (
            <div className="flex gap-2 sm:flex-col">
              <button
                onClick={openKabulDrawer}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
              >
                <CheckCircle2 size={15} />
                Kabul Et
              </button>
              <button
                onClick={() => { setRedNeden(''); setRedError(''); setShowRedModal(true); }}
                className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                <XCircle size={15} />
                Reddet
              </button>
            </div>
          )}

          {basvuru.durum === 'KABUL' && basvuru.ihtiyacSahibiId && (
            <button
              onClick={() => navigate(`${ihtiyacBasePath}/${basvuru.ihtiyacSahibiId}`)}
              className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-800 px-4 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
            >
              Kaydı Görüntüle
              <ChevronRight size={15} />
            </button>
          )}
        </div>

        {basvuru.durum === 'RED' && basvuru.red_neden && (
          <div className="mt-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3">
            <p className="text-xs font-medium text-red-600 dark:text-red-400 mb-0.5">Red Nedeni</p>
            <p className="text-sm text-red-700 dark:text-red-300">{basvuru.red_neden}</p>
          </div>
        )}
      </div>

      {/* Red Modalı */}
      <Modal open={showRedModal} onClose={() => setShowRedModal(false)} title="Başvuruyu Reddet">
        <div className="space-y-3">
          {redError && <p className="rounded-md bg-red-50 dark:bg-red-900/20 px-3 py-2 text-sm text-red-600">{redError}</p>}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Red Nedeni *</label>
            <textarea
              value={redNeden}
              onChange={(e) => setRedNeden(e.target.value)}
              rows={3}
              placeholder="Başvurunun neden reddedildiğini açıklayın…"
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              onClick={() => setShowRedModal(false)}
              className="rounded-md border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              İptal
            </button>
            <button
              disabled={!redNeden.trim() || redMut.isPending}
              onClick={() => redMut.mutate(redNeden)}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {redMut.isPending ? 'Kaydediliyor…' : 'Reddet'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Kabul Drawer */}
      {kabulForm && (
        <RightDrawer
          open={showKabulDrawer}
          onClose={() => setShowKabulDrawer(false)}
          title="Kabul ve Kayıt"
          subtitle={basvuru.ad_soyad}
        >
          <div className="flex flex-col h-full">
            {/* Adım göstergesi */}
            <div className="px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
              <div className="flex items-center gap-1">
                {WIZARD_STEPS.map((step, i) => (
                  <div key={step.id} className="flex items-center gap-1 flex-1 min-w-0">
                    <button
                      onClick={() => i < wizardStep && setWizardStep(i)}
                      className={[
                        'flex-shrink-0 h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors',
                        i < wizardStep
                          ? 'bg-emerald-600 text-white cursor-pointer hover:bg-emerald-700'
                          : i === wizardStep
                            ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 ring-2 ring-emerald-500'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default',
                      ].join(' ')}
                    >
                      {i < wizardStep ? '✓' : i + 1}
                    </button>
                    <span className={`hidden sm:block text-xs truncate ${
                      i === wizardStep ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-slate-400'
                    }`}>
                      {step.label}
                    </span>
                    {i < WIZARD_STEPS.length - 1 && (
                      <div className={`flex-1 h-px mx-1 ${i < wizardStep ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'}`} />
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                Adım {wizardStep + 1}: {WIZARD_STEPS[wizardStep].label}
              </p>
            </div>

            {/* İçerik */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {kabulError && (
                <p className="rounded-md bg-red-50 dark:bg-red-900/20 px-3 py-2 text-sm text-red-600 dark:text-red-400">{kabulError}</p>
              )}

              {/* Adım 0 — Kişi Bilgileri */}
              {wizardStep === 0 && (
                <div className="space-y-4">
                  <FormField label="Ad Soyad *">
                    <input
                      value={kabulForm.ad_soyad}
                      onChange={(e) => setKabulForm((f) => f && ({ ...f, ad_soyad: e.target.value }))}
                      className={inputCls}
                    />
                  </FormField>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField label="İl *">
                      <select
                        value={kabulForm.il}
                        onChange={(e) => setKabulForm((f) => f && ({ ...f, il: e.target.value, ilce: '' }))}
                        className={inputCls}
                      >
                        <option value="">Seçiniz</option>
                        {CITY_NAMES.map((il) => <option key={il} value={il}>{il}</option>)}
                      </select>
                    </FormField>
                    <FormField label="İlçe *">
                      <select
                        value={kabulForm.ilce}
                        onChange={(e) => setKabulForm((f) => f && ({ ...f, ilce: e.target.value }))}
                        disabled={!kabulForm.il}
                        className={inputCls + ' disabled:opacity-40'}
                      >
                        <option value="">{kabulForm.il ? 'Seçiniz' : '— Önce il —'}</option>
                        {kabulForm.il && getCounties(kabulForm.il).map((ilce) => (
                          <option key={ilce} value={ilce}>{ilce}</option>
                        ))}
                      </select>
                    </FormField>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField label="Telefon">
                      <input
                        value={kabulForm.telefon ?? ''}
                        onChange={(e) => setKabulForm((f) => f && ({ ...f, telefon: e.target.value }))}
                        className={inputCls}
                        placeholder="05xx xxx xx xx"
                      />
                    </FormField>
                    <FormField label="Referans">
                      <input
                        value={kabulForm.referans ?? ''}
                        onChange={(e) => setKabulForm((f) => f && ({ ...f, referans: e.target.value }))}
                        className={inputCls}
                        placeholder="Kim yönlendirdi?"
                      />
                    </FormField>
                  </div>
                  <FormField label="Adres">
                    <textarea
                      value={kabulForm.adres ?? ''}
                      onChange={(e) => setKabulForm((f) => f && ({ ...f, adres: e.target.value }))}
                      rows={3}
                      className={inputCls + ' resize-none'}
                    />
                  </FormField>
                </div>
              )}

              {/* Adım 1 — Kimlik & Durum */}
              {wizardStep === 1 && (
                <div className="space-y-4">
                  <FormField label="Kimlik No *">
                    <input
                      value={kabulForm.kimlik_no}
                      onChange={(e) => setKabulForm((f) => f && ({ ...f, kimlik_no: e.target.value }))}
                      className={inputCls}
                      placeholder="TC / Pasaport / Oturma İzni"
                    />
                  </FormField>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField label="Kayıt Türü *">
                      <select
                        value={kabulForm.kayit_turu}
                        onChange={(e) => setKabulForm((f) => f && ({ ...f, kayit_turu: e.target.value as KayitTuru }))}
                        className={inputCls}
                      >
                        <option value="BIREYSEL">Bireysel</option>
                        <option value="AILE">Aile</option>
                      </select>
                    </FormField>
                    <FormField label="Medeni Durum *">
                      <select
                        value={kabulForm.medeni_durum}
                        onChange={(e) => setKabulForm((f) => f && ({ ...f, medeni_durum: e.target.value as MedeniDurum }))}
                        className={inputCls}
                      >
                        {Object.entries(MEDENI_DURUM_LABELS).map(([v, l]) => (
                          <option key={v} value={v}>{l}</option>
                        ))}
                      </select>
                    </FormField>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField label="Cinsiyet">
                      <select
                        value={kabulForm.cinsiyet ?? ''}
                        onChange={(e) => setKabulForm((f) => f && ({ ...f, cinsiyet: (e.target.value as Cinsiyet) || undefined }))}
                        className={inputCls}
                      >
                        <option value="">Belirtilmemiş</option>
                        <option value="ERKEK">Erkek</option>
                        <option value="KADIN">Kadın</option>
                      </select>
                    </FormField>
                    <FormField label="Doğum Tarihi">
                      <input
                        type="date"
                        value={kabulForm.dogum_tarihi ?? ''}
                        onChange={(e) => setKabulForm((f) => f && ({ ...f, dogum_tarihi: e.target.value || undefined }))}
                        className={inputCls}
                      />
                    </FormField>
                  </div>
                </div>
              )}

              {/* Adım 2 — Ekonomik Durum */}
              {wizardStep === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField label="Çalışma Durumu">
                      <select
                        value={kabulForm.calisma_durumu ?? ''}
                        onChange={(e) => setKabulForm((f) => f && ({ ...f, calisma_durumu: (e.target.value as CalismaDurumu) || undefined }))}
                        className={inputCls}
                      >
                        <option value="">Belirtilmemiş</option>
                        {Object.entries(CALISMA_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    </FormField>
                    <FormField label="Konut Durumu">
                      <select
                        value={kabulForm.konut_durumu ?? ''}
                        onChange={(e) => setKabulForm((f) => f && ({ ...f, konut_durumu: (e.target.value as KonutDurumu) || undefined }))}
                        className={inputCls}
                      >
                        <option value="">Belirtilmemiş</option>
                        {Object.entries(KONUT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    </FormField>
                  </div>
                  <FormField label="Aylık Gelir (₺)">
                    <input
                      type="number"
                      min="0"
                      value={kabulForm.aylik_gelir ?? ''}
                      onChange={(e) => setKabulForm((f) => f && ({ ...f, aylik_gelir: e.target.value ? parseInt(e.target.value) : undefined }))}
                      className={inputCls}
                      placeholder="0"
                    />
                  </FormField>
                </div>
              )}

              {/* Adım 3 — İhtiyaçlar */}
              {wizardStep === 3 && (
                <div className="space-y-3">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Kişinin ihtiyaç duyduğu yardım kalemlerini ekleyin. Bu alan isteğe bağlıdır.
                  </p>

                  {kabulForm.ihtiyaclar.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-10 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                      <p className="text-sm text-slate-400">Henüz ihtiyaç eklenmedi.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {kabulForm.ihtiyaclar.map((item, idx) => {
                        const kalem = aktifKalemler.find((k) => k.id === item.kalemId);
                        return (
                          <div key={idx} className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <select
                                value={item.kalemId}
                                onChange={(e) => updateIhtiyac(idx, { kalemId: e.target.value })}
                                className={inputCls + ' flex-1'}
                              >
                                {aktifKalemler.map((k) => (
                                  <option key={k.id} value={k.id}>
                                    {KATEGORI_LABELS[k.kategori]} — {k.ad}
                                  </option>
                                ))}
                              </select>
                              <button
                                onClick={() => removeIhtiyac(idx)}
                                className="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex-shrink-0"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                                  Miktar {kalem ? `(${BIRIM_LABELS[kalem.birim]})` : ''}
                                </label>
                                <input
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  value={item.miktar}
                                  onChange={(e) => updateIhtiyac(idx, { miktar: parseFloat(e.target.value) || 1 })}
                                  className={inputCls}
                                />
                              </div>
                              <div>
                                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Tarih</label>
                                <input
                                  type="date"
                                  value={item.tarih}
                                  onChange={(e) => updateIhtiyac(idx, { tarih: e.target.value })}
                                  className={inputCls}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {aktifKalemler.length > 0 ? (
                    <button
                      onClick={addIhtiyac}
                      className="flex items-center gap-2 w-full justify-center rounded-lg border-2 border-dashed border-emerald-300 dark:border-emerald-700 py-2.5 text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                    >
                      <Plus size={15} />
                      İhtiyaç Ekle
                    </button>
                  ) : (
                    <p className="text-xs text-slate-400 text-center">Kurumunuza ait aktif yardım kalemi bulunamadı.</p>
                  )}
                </div>
              )}

              {/* Adım 4 — Özet */}
              {wizardStep === 4 && (
                <div className="space-y-4 text-sm">
                  <SummarySection title="Kişi Bilgileri">
                    <SummaryRow label="Ad Soyad" value={kabulForm.ad_soyad} />
                    <SummaryRow label="İl / İlçe" value={`${kabulForm.il} / ${kabulForm.ilce}`} />
                    {kabulForm.telefon && <SummaryRow label="Telefon" value={kabulForm.telefon} />}
                    {kabulForm.referans && <SummaryRow label="Referans" value={kabulForm.referans} />}
                    {kabulForm.adres && <SummaryRow label="Adres" value={kabulForm.adres} />}
                  </SummarySection>
                  <SummarySection title="Kimlik & Durum">
                    <SummaryRow label="Kimlik No" value={kabulForm.kimlik_no} mono />
                    <SummaryRow label="Kayıt Türü" value={kabulForm.kayit_turu === 'BIREYSEL' ? 'Bireysel' : 'Aile'} />
                    <SummaryRow label="Medeni Durum" value={MEDENI_DURUM_LABELS[kabulForm.medeni_durum]} />
                    {kabulForm.cinsiyet && <SummaryRow label="Cinsiyet" value={kabulForm.cinsiyet === 'ERKEK' ? 'Erkek' : 'Kadın'} />}
                    {kabulForm.dogum_tarihi && <SummaryRow label="Doğum Tarihi" value={new Date(kabulForm.dogum_tarihi).toLocaleDateString('tr-TR')} />}
                  </SummarySection>
                  {(kabulForm.calisma_durumu || kabulForm.konut_durumu || kabulForm.aylik_gelir != null) && (
                    <SummarySection title="Ekonomik Durum">
                      {kabulForm.calisma_durumu && <SummaryRow label="Çalışma" value={CALISMA_LABELS[kabulForm.calisma_durumu]} />}
                      {kabulForm.konut_durumu && <SummaryRow label="Konut" value={KONUT_LABELS[kabulForm.konut_durumu]} />}
                      {kabulForm.aylik_gelir != null && <SummaryRow label="Aylık Gelir" value={`₺${kabulForm.aylik_gelir}`} />}
                    </SummarySection>
                  )}
                  {kabulForm.ihtiyaclar.length > 0 && (
                    <SummarySection title={`İhtiyaçlar (${kabulForm.ihtiyaclar.length})`}>
                      {kabulForm.ihtiyaclar.map((item, idx) => {
                        const kalem = aktifKalemler.find((k) => k.id === item.kalemId);
                        return (
                          <SummaryRow
                            key={idx}
                            label={kalem ? `${KATEGORI_LABELS[kalem.kategori]} — ${kalem.ad}` : item.kalemId}
                            value={`${item.miktar} ${kalem ? BIRIM_LABELS[kalem.birim] : ''} · ${new Date(item.tarih).toLocaleDateString('tr-TR')}`}
                          />
                        );
                      })}
                    </SummarySection>
                  )}
                </div>
              )}
            </div>

            {/* Footer — sabit navigasyon */}
            <div className="flex-shrink-0 border-t border-slate-200 dark:border-slate-800 px-6 py-4 bg-white dark:bg-slate-900 flex items-center justify-between gap-3">
              <button
                onClick={() => wizardStep === 0 ? setShowKabulDrawer(false) : setWizardStep((s) => s - 1)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {wizardStep === 0 ? 'İptal' : '← Geri'}
              </button>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">{wizardStep + 1} / {WIZARD_STEPS.length}</span>
                {wizardStep < WIZARD_STEPS.length - 1 ? (
                  <button
                    disabled={!canProceed(wizardStep, kabulForm)}
                    onClick={() => setWizardStep((s) => s + 1)}
                    className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                  >
                    İleri →
                  </button>
                ) : (
                  <button
                    disabled={kabulMut.isPending}
                    onClick={() => kabulMut.mutate(kabulForm)}
                    className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                  >
                    {kabulMut.isPending ? 'Kaydediliyor…' : 'Kaydet ve Onayla ✓'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </RightDrawer>
      )}
    </div>
  );
}

/* ── Yardımcı bileşenler ── */

const inputCls = 'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition';

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function SummarySection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">{title}</p>
      <div className="rounded-xl border border-slate-100 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
        {children}
      </div>
    </div>
  );
}

function SummaryRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50/50 dark:bg-slate-800/30">
      <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
      <span className={`text-sm font-medium text-slate-800 dark:text-slate-200 text-right max-w-[60%] ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}
