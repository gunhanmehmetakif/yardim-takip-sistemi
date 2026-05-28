import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useAuthContext } from '../auth/AuthContext';
import RightDrawer from '../../components/shared/RightDrawer';
import MahalleKoySelect from '../../components/shared/MahalleKoySelect';
import { CITY_NAMES, getCounties } from '../../data/turkeyGeo';
import { listYardimKalemleri } from '../ihtiyac-sahibi/services/yardimKalemiService';
import { KATEGORI_LABELS, BIRIM_LABELS } from '../ihtiyac-sahibi/constants';
import {
  kabulEtOnBasvuru,
  type OnBasvuru,
  type KabulPayload,
  type KayitTuru,
  type MedeniDurum,
  type Cinsiyet,
  type CalismaDurumu,
  type KonutDurumu,
  type Oncelik,
} from './services/onBasvuruService';

export type KabulResult = { ihtiyacSahibi: { id: string }; onBasvuru: OnBasvuru };

const ONCELIK_LABELS: Record<Oncelik, string> = { ACIL: 'Acil', NORMAL: 'Normal', DUSUK: 'Düşük' };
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

const TELEFON_REGEX = /^0[0-9]{10}$/;
const AD_SOYAD_REGEX = /^[a-zA-ZçğıöşüÇĞİÖŞÜ\s\-\.]+$/;
const KIMLIK_REGEX = /^[a-zA-Z0-9]+$/;

type StepErrors = Record<string, string>;

function validateStep(step: number, form: KabulPayload): StepErrors {
  const errors: StepErrors = {};
  if (step === 0) {
    if (!form.ad_soyad) errors.ad_soyad = 'Ad soyad zorunludur';
    else if (form.ad_soyad.length < 2) errors.ad_soyad = 'En az 2 karakter giriniz';
    else if (form.ad_soyad.length > 100) errors.ad_soyad = 'En fazla 100 karakter girebilirsiniz';
    else if (!AD_SOYAD_REGEX.test(form.ad_soyad)) errors.ad_soyad = 'Sadece harf, boşluk ve tire kullanınız';

    if (form.telefon && !TELEFON_REGEX.test(form.telefon)) {
      errors.telefon = 'Geçerli bir telefon giriniz (0XXXXXXXXXX)';
    }
    if ((form.adres ?? '').length > 500) errors.adres = 'Adres en fazla 500 karakter olabilir';
    if ((form.referans ?? '').length > 200) errors.referans = 'Referans en fazla 200 karakter olabilir';
    if (!form.il) errors.il = 'İl zorunludur';
    if (!form.ilce) errors.ilce = 'İlçe zorunludur';
    if (!form.mahalle_koy) errors.mahalle_koy = 'Mahalle/Köy zorunludur';
    else if (form.mahalle_koy.length > 150) errors.mahalle_koy = 'En fazla 150 karakter olabilir';
  }
  if (step === 1) {
    if (!form.kimlik_no) errors.kimlik_no = 'Kimlik no zorunludur';
    else if (form.kimlik_no.length < 5) errors.kimlik_no = 'En az 5 karakter giriniz';
    else if (form.kimlik_no.length > 20) errors.kimlik_no = 'En fazla 20 karakter girebilirsiniz';
    else if (!KIMLIK_REGEX.test(form.kimlik_no)) errors.kimlik_no = 'Sadece harf ve rakam kullanınız';
  }
  return errors;
}

function buildEmptyKabul(b: OnBasvuru): KabulPayload {
  return {
    ad_soyad: b.ad_soyad,
    telefon: b.telefon ?? '',
    il: b.il,
    ilce: b.ilce,
    mahalle_koy: b.mahalle_koy ?? '',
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
    oncelik: b.oncelik,
  };
}

function canProceed(step: number, form: KabulPayload): boolean {
  if (step === 0) return !!(form.ad_soyad && form.il && form.ilce && form.mahalle_koy);
  if (step === 1) return !!(form.kimlik_no && form.kayit_turu && form.medeni_durum);
  return true;
}

interface Props {
  open: boolean;
  onClose: () => void;
  basvuru: OnBasvuru;
  /**
   * Kabul edildiğinde çağrılır. Custom submit (örn. ziyaret close) için onSubmit kullanın.
   */
  onSuccess: (result: KabulResult) => void;
  /**
   * Verildiyse `kabulEtOnBasvuru` yerine bu fonksiyon çağrılır.
   * Ziyaretler sayfası ziyaret close ile birlikte kabul etmek için kullanır.
   */
  onSubmit?: (payload: KabulPayload) => Promise<KabulResult>;
}

export default function KabulWizardDrawer({ open, onClose, basvuru, onSuccess, onSubmit }: Props) {
  const { user } = useAuthContext();
  const qc = useQueryClient();
  const isOrgAdmin = user?.role === 'ORG_ADMIN';
  const scope = isOrgAdmin ? 'NATIONAL' : user?.scope ?? 'NATIONAL';
  const showIlField = scope === 'NATIONAL';
  const showIlceField = scope === 'NATIONAL' || scope === 'CITY';

  const [wizardStep, setWizardStep] = useState(0);
  const [kabulForm, setKabulForm] = useState<KabulPayload>(() => buildEmptyKabul(basvuru));
  const [kabulError, setKabulError] = useState('');
  const [stepErrors, setStepErrors] = useState<StepErrors>({});

  // Drawer her açıldığında form'u sıfırla
  useEffect(() => {
    if (open) {
      setKabulForm(buildEmptyKabul(basvuru));
      setWizardStep(0);
      setKabulError('');
      setStepErrors({});
    }
  }, [open, basvuru]);

  const { data: kalemleri = [] } = useQuery({
    queryKey: ['yardim-kalemleri'],
    queryFn: listYardimKalemleri,
  });
  const aktifKalemler = kalemleri.filter((k) => k.aktif);

  const kabulMut = useMutation({
    mutationFn: (payload: KabulPayload) =>
      onSubmit ? onSubmit(payload) : kabulEtOnBasvuru(basvuru.id, payload),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['on-basvuru'] });
      onSuccess(result);
    },
    onError: (e: any) => setKabulError(e.response?.data?.message ?? 'Bir hata oluştu'),
  });

  function handleWizardNext() {
    const errors = validateStep(wizardStep, kabulForm);
    if (Object.keys(errors).length > 0) {
      setStepErrors(errors);
      return;
    }
    setStepErrors({});
    setWizardStep((s) => s + 1);
  }

  function updateKabulField<K extends keyof KabulPayload>(key: K, value: KabulPayload[K]) {
    setKabulForm((f) => ({ ...f, [key]: value }));
    setStepErrors((e) => ({ ...e, [key as string]: '' }));
  }

  function addIhtiyac() {
    if (aktifKalemler.length === 0) return;
    setKabulForm((f) => ({
      ...f,
      ihtiyaclar: [
        ...f.ihtiyaclar,
        { kalemId: aktifKalemler[0].id, miktar: 1, tarih: new Date().toISOString().slice(0, 10) },
      ],
    }));
  }

  function removeIhtiyac(idx: number) {
    setKabulForm((f) => ({ ...f, ihtiyaclar: f.ihtiyaclar.filter((_, i) => i !== idx) }));
  }

  function updateIhtiyac(idx: number, patch: Partial<IhtiyacItem>) {
    setKabulForm((f) => ({
      ...f,
      ihtiyaclar: f.ihtiyaclar.map((item, i) => i === idx ? { ...item, ...patch } : item),
    }));
  }

  return (
    <RightDrawer open={open} onClose={onClose} title="Kabul ve Kayıt" subtitle={basvuru.ad_soyad}>
      <div className="flex flex-col h-full">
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

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {kabulError && (
            <p className="rounded-md bg-red-50 dark:bg-red-900/20 px-3 py-2 text-sm text-red-600 dark:text-red-400">{kabulError}</p>
          )}

          {wizardStep === 0 && (
            <div className="space-y-4">
              <FormField label="Ad Soyad *">
                <input
                  value={kabulForm.ad_soyad}
                  onChange={(e) => updateKabulField('ad_soyad', e.target.value)}
                  className={`${inputCls} ${stepErrors.ad_soyad ? 'border-red-400' : ''}`}
                  maxLength={100}
                />
                {stepErrors.ad_soyad && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{stepErrors.ad_soyad}</p>}
              </FormField>
              {(showIlField || showIlceField) && (
                <div className={`grid ${showIlField && showIlceField ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
                  {showIlField && (
                    <FormField label="İl *">
                      <select
                        value={kabulForm.il}
                        onChange={(e) => { updateKabulField('il', e.target.value); updateKabulField('ilce', ''); updateKabulField('mahalle_koy', ''); }}
                        className={`${inputCls} ${stepErrors.il ? 'border-red-400' : ''}`}
                      >
                        <option value="">Seçiniz</option>
                        {CITY_NAMES.map((il) => <option key={il} value={il}>{il}</option>)}
                      </select>
                      {stepErrors.il && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{stepErrors.il}</p>}
                    </FormField>
                  )}
                  {showIlceField && (
                    <FormField label="İlçe *">
                      <select
                        value={kabulForm.ilce}
                        onChange={(e) => { updateKabulField('ilce', e.target.value); updateKabulField('mahalle_koy', ''); }}
                        disabled={!kabulForm.il}
                        className={`${inputCls} disabled:opacity-40 ${stepErrors.ilce ? 'border-red-400' : ''}`}
                      >
                        <option value="">{kabulForm.il ? 'Seçiniz' : '— Önce il —'}</option>
                        {kabulForm.il && getCounties(kabulForm.il).map((ilce) => (
                          <option key={ilce} value={ilce}>{ilce}</option>
                        ))}
                      </select>
                      {stepErrors.ilce && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{stepErrors.ilce}</p>}
                    </FormField>
                  )}
                </div>
              )}
              <FormField label="Mahalle / Köy *">
                <MahalleKoySelect
                  il={kabulForm.il}
                  ilce={kabulForm.ilce}
                  value={kabulForm.mahalle_koy ?? ''}
                  onChange={(v) => updateKabulField('mahalle_koy', v)}
                  error={stepErrors.mahalle_koy}
                />
                {stepErrors.mahalle_koy && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{stepErrors.mahalle_koy}</p>}
              </FormField>
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Telefon">
                  <input
                    value={kabulForm.telefon ?? ''}
                    onChange={(e) => updateKabulField('telefon', e.target.value)}
                    className={`${inputCls} ${stepErrors.telefon ? 'border-red-400' : ''}`}
                    placeholder="05XXXXXXXXX"
                    maxLength={11}
                  />
                  {stepErrors.telefon && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{stepErrors.telefon}</p>}
                </FormField>
                <FormField label="Referans">
                  <input
                    value={kabulForm.referans ?? ''}
                    onChange={(e) => updateKabulField('referans', e.target.value)}
                    className={`${inputCls} ${stepErrors.referans ? 'border-red-400' : ''}`}
                    placeholder="Kim yönlendirdi?"
                    maxLength={200}
                  />
                  {stepErrors.referans && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{stepErrors.referans}</p>}
                </FormField>
              </div>
              <FormField label={`Adres ${kabulForm.adres ? `(${kabulForm.adres.length}/500)` : ''}`}>
                <textarea
                  value={kabulForm.adres ?? ''}
                  onChange={(e) => updateKabulField('adres', e.target.value)}
                  rows={3}
                  maxLength={500}
                  className={`${inputCls} resize-none ${stepErrors.adres ? 'border-red-400' : ''}`}
                />
                {stepErrors.adres && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{stepErrors.adres}</p>}
              </FormField>
            </div>
          )}

          {wizardStep === 1 && (
            <div className="space-y-4">
              <FormField label="Öncelik">
                <select
                  value={kabulForm.oncelik}
                  onChange={(e) => setKabulForm((f) => ({ ...f, oncelik: e.target.value as Oncelik }))}
                  className={inputCls}
                >
                  <option value="ACIL">Acil</option>
                  <option value="NORMAL">Normal</option>
                  <option value="DUSUK">Düşük</option>
                </select>
              </FormField>
              <FormField label="Kimlik No *">
                <input
                  value={kabulForm.kimlik_no}
                  onChange={(e) => updateKabulField('kimlik_no', e.target.value)}
                  className={`${inputCls} ${stepErrors.kimlik_no ? 'border-red-400' : ''}`}
                  placeholder="TC / Pasaport / Oturma İzni"
                  maxLength={20}
                />
                {stepErrors.kimlik_no && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{stepErrors.kimlik_no}</p>}
              </FormField>
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Kayıt Türü *">
                  <select
                    value={kabulForm.kayit_turu}
                    onChange={(e) => setKabulForm((f) => ({ ...f, kayit_turu: e.target.value as KayitTuru }))}
                    className={inputCls}
                  >
                    <option value="BIREYSEL">Bireysel</option>
                    <option value="AILE">Aile</option>
                  </select>
                </FormField>
                <FormField label="Medeni Durum *">
                  <select
                    value={kabulForm.medeni_durum}
                    onChange={(e) => setKabulForm((f) => ({ ...f, medeni_durum: e.target.value as MedeniDurum }))}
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
                    onChange={(e) => setKabulForm((f) => ({ ...f, cinsiyet: (e.target.value as Cinsiyet) || undefined }))}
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
                    onChange={(e) => setKabulForm((f) => ({ ...f, dogum_tarihi: e.target.value || undefined }))}
                    className={inputCls}
                  />
                </FormField>
              </div>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Çalışma Durumu">
                  <select
                    value={kabulForm.calisma_durumu ?? ''}
                    onChange={(e) => setKabulForm((f) => ({ ...f, calisma_durumu: (e.target.value as CalismaDurumu) || undefined }))}
                    className={inputCls}
                  >
                    <option value="">Belirtilmemiş</option>
                    {Object.entries(CALISMA_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </FormField>
                <FormField label="Konut Durumu">
                  <select
                    value={kabulForm.konut_durumu ?? ''}
                    onChange={(e) => setKabulForm((f) => ({ ...f, konut_durumu: (e.target.value as KonutDurumu) || undefined }))}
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
                  onChange={(e) => setKabulForm((f) => ({ ...f, aylik_gelir: e.target.value ? parseInt(e.target.value) : undefined }))}
                  className={inputCls}
                  placeholder="0"
                />
              </FormField>
            </div>
          )}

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

          {wizardStep === 4 && (
            <div className="space-y-4 text-sm">
              <SummarySection title="Kişi Bilgileri">
                <SummaryRow label="Ad Soyad" value={kabulForm.ad_soyad} />
                <SummaryRow label="İl / İlçe" value={`${kabulForm.il} / ${kabulForm.ilce}`} />
                {kabulForm.mahalle_koy && <SummaryRow label="Mahalle / Köy" value={kabulForm.mahalle_koy} />}
                {kabulForm.telefon && <SummaryRow label="Telefon" value={kabulForm.telefon} />}
                {kabulForm.referans && <SummaryRow label="Referans" value={kabulForm.referans} />}
                {kabulForm.adres && <SummaryRow label="Adres" value={kabulForm.adres} />}
              </SummarySection>
              <SummarySection title="Kimlik & Durum">
                <SummaryRow label="Öncelik" value={ONCELIK_LABELS[kabulForm.oncelik]} />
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

        <div className="flex-shrink-0 border-t border-slate-200 dark:border-slate-800 px-6 py-4 bg-white dark:bg-slate-900 flex items-center justify-between gap-3">
          <button
            onClick={() => wizardStep === 0 ? onClose() : setWizardStep((s) => s - 1)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {wizardStep === 0 ? 'İptal' : '← Geri'}
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">{wizardStep + 1} / {WIZARD_STEPS.length}</span>
            {wizardStep < WIZARD_STEPS.length - 1 ? (
              <button
                disabled={!canProceed(wizardStep, kabulForm)}
                onClick={handleWizardNext}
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
  );
}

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
