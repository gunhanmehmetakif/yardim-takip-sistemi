import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Plus, Trash2, ChevronDown,
  MapPin, Calendar, Phone, Briefcase, Home,
  Wallet, Share2, UserCheck, MessageSquare,
} from 'lucide-react';
import { useAuthContext } from '../auth/AuthContext';
import { usePermission } from '../../hooks/usePermission';
import Modal from '../../components/shared/Modal';
import { listYardimKalemleri } from './services/yardimKalemiService';
import {
  getIhtiyacSahibi,
  changeDurum,
  addHaneBireyi,
  deleteHaneBireyi,
  addIhtiyac,
  deleteIhtiyac,
  changeIhtiyacDurum,
  addYardim,
  deleteYardim,
  addNot,
  deleteNot,
  type IhtiyacDurum,
  type IhtiyacKayitDurum,
  type Yakinlik,
  type YardimKategori,
  type HaneBireyiPayload,
  type IhtiyacPayload,
  type YardimPayload,
} from './services/ihtiyacSahibiService';
import {
  DURUM_LABELS,
  DURUM_COLORS,
  KAYIT_TURU_LABELS,
  MEDENI_DURUM_LABELS,
  CINSIYET_LABELS,
  CALISMA_DURUMU_LABELS,
  KONUT_DURUMU_LABELS,
  YAKINLIK_LABELS,
  KATEGORI_LABELS,
  BIRIM_LABELS,
} from './constants';

type ActiveTab = 'IHTIYAC' | 'YARDIM';

const AD_SOYAD_REGEX = /^[a-zA-ZçğıöşüÇĞİÖŞÜ\s\-\.]+$/;
const KIMLIK_REGEX = /^[a-zA-Z0-9]+$/;

type HaneErrors = { ad_soyad?: string; kimlik_no?: string };

function validateHaneForm(f: HaneBireyiPayload): HaneErrors {
  const errors: HaneErrors = {};
  if (f.ad_soyad) {
    if (f.ad_soyad.length < 2) errors.ad_soyad = 'En az 2 karakter giriniz';
    else if (f.ad_soyad.length > 100) errors.ad_soyad = 'En fazla 100 karakter girebilirsiniz';
    else if (!AD_SOYAD_REGEX.test(f.ad_soyad)) errors.ad_soyad = 'Sadece harf, boşluk ve tire kullanınız';
  }
  if (f.kimlik_no) {
    if (f.kimlik_no.length < 5) errors.kimlik_no = 'En az 5 karakter giriniz';
    else if (f.kimlik_no.length > 20) errors.kimlik_no = 'En fazla 20 karakter girebilirsiniz';
    else if (!KIMLIK_REGEX.test(f.kimlik_no)) errors.kimlik_no = 'Sadece harf ve rakam kullanınız';
  }
  return errors;
}

function initials(name: string) {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

function calcAge(dateStr: string) {
  const birth = new Date(dateStr);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return `${age} yaş`;
}

function displayUser(u: { name: string | null; userCode: string }) {
  return u.name ?? u.userCode;
}

function userInitials(u: { name: string | null; userCode: string }) {
  return initials(u.name ?? u.userCode);
}

function kategoriColor(k: YardimKategori) {
  const map: Record<YardimKategori, string> = {
    GIDA: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800',
    KIYAFET: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800',
    NAKIT: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800',
    BEYAZ_ESYA: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800',
    MOBILYA: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800',
    DIGER: 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  };
  return map[k] ?? map.DIGER;
}

const emptyForm = { kalemId: '', miktar: 1, tarih: new Date().toISOString().slice(0, 10) };

export default function IhtiyacSahibiDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthContext();
  const qc = useQueryClient();

  const isOrgAdmin = user?.role === 'ORG_ADMIN';
  const backPath = isOrgAdmin ? '/org-admin/ihtiyac-sahipleri' : '/ihtiyac-sahipleri';
  const perm = usePermission('ihtiyac-sahibi');

  const [activeTab, setActiveTab] = useState<ActiveTab>('IHTIYAC');
  const [showDurumModal, setShowDurumModal] = useState(false);
  const [showHaneModal, setShowHaneModal] = useState(false);
  const [showIhtiyacModal, setShowIhtiyacModal] = useState(false);
  const [showYardimModal, setShowYardimModal] = useState(false);
  const [notText, setNotText] = useState('');
  const [modalError, setModalError] = useState('');

  const emptyHane: HaneBireyiPayload = { ad_soyad: '', kimlik_no: '', yakinlik: undefined, engelli: false };
  const [haneForm, setHaneForm] = useState<HaneBireyiPayload>(emptyHane);
  const [haneErrors, setHaneErrors] = useState<HaneErrors>({});
  const [ihtiyacForm, setIhtiyacForm] = useState<IhtiyacPayload>(emptyForm);
  const [yardimForm, setYardimForm] = useState<YardimPayload>(emptyForm);

  const { data: detay, isLoading } = useQuery({
    queryKey: ['ihtiyac-sahibi', id],
    queryFn: () => getIhtiyacSahibi(id!),
    enabled: !!id,
  });

  const { data: kalemleri = [] } = useQuery({
    queryKey: ['yardim-kalemleri'],
    queryFn: listYardimKalemleri,
  });

  const aktifKalemler = kalemleri.filter((k) => k.aktif);

  const durumMut = useMutation({
    mutationFn: (durum: IhtiyacDurum) => changeDurum(id!, durum),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['ihtiyac-sahibi', id] }); setShowDurumModal(false); },
  });

  const haneMut = useMutation({
    mutationFn: (payload: HaneBireyiPayload) => addHaneBireyi(id!, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ihtiyac-sahibi', id] });
      setShowHaneModal(false);
      setHaneForm(emptyHane);
      setHaneErrors({});
      setModalError('');
    },
    onError: (e: any) => setModalError(e.response?.data?.message ?? 'Hata oluştu'),
  });

  const deleteHaneMut = useMutation({
    mutationFn: (bid: string) => deleteHaneBireyi(id!, bid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ihtiyac-sahibi', id] }),
  });

  // İhtiyaç/yardım değişiklikleri standalone İhtiyaçlar ve Yardımlar listelerini de etkiler
  const invalidateRelated = () => {
    qc.invalidateQueries({ queryKey: ['ihtiyac-sahibi', id] });
    qc.invalidateQueries({ queryKey: ['ihtiyaclar'] });
    qc.invalidateQueries({ queryKey: ['ihtiyaclar-ozet'] });
    qc.invalidateQueries({ queryKey: ['yardimlar'] });
  };

  const ihtiyacMut = useMutation({
    mutationFn: (payload: IhtiyacPayload) => addIhtiyac(id!, payload),
    onSuccess: () => {
      invalidateRelated();
      setShowIhtiyacModal(false);
      setIhtiyacForm(emptyForm);
      setModalError('');
    },
    onError: (e: any) => setModalError(e.response?.data?.message ?? 'Hata oluştu'),
  });

  const changeIhtiyacDurumMut = useMutation({
    mutationFn: ({ iid, durum }: { iid: string; durum: IhtiyacKayitDurum }) =>
      changeIhtiyacDurum(id!, iid, durum),
    onSuccess: invalidateRelated,
  });

  const deleteIhtiyacMut = useMutation({
    mutationFn: (iid: string) => deleteIhtiyac(id!, iid),
    onSuccess: invalidateRelated,
  });

  const yardimMut = useMutation({
    mutationFn: (payload: YardimPayload) => addYardim(id!, payload),
    onSuccess: () => {
      invalidateRelated();
      setShowYardimModal(false);
      setYardimForm(emptyForm);
      setModalError('');
    },
    onError: (e: any) => setModalError(e.response?.data?.message ?? 'Hata oluştu'),
  });

  const deleteYardimMut = useMutation({
    mutationFn: (yid: string) => deleteYardim(id!, yid),
    onSuccess: invalidateRelated,
  });

  const notMut = useMutation({
    mutationFn: (icerik: string) => addNot(id!, icerik),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['ihtiyac-sahibi', id] }); setNotText(''); },
  });

  const deleteNotMut = useMutation({
    mutationFn: (nid: string) => deleteNot(id!, nid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ihtiyac-sahibi', id] }),
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4 animate-pulse">
        <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-32 bg-slate-100 dark:bg-slate-800 rounded-xl" />
        <div className="grid grid-cols-3 gap-4">
          <div className="h-64 bg-slate-100 dark:bg-slate-800 rounded-xl" />
          <div className="col-span-2 h-64 bg-slate-100 dark:bg-slate-800 rounded-xl" />
        </div>
      </div>
    );
  }
  if (!detay) return <div className="p-6 text-sm text-slate-400">Kayıt bulunamadı.</div>;

  const haneToplamKisi = 1 + detay.haneBireyleri.length;

  return (
    <div className="p-6 space-y-5 max-w-6xl mx-auto">

      {/* Geri */}
      <button
        onClick={() => navigate(backPath)}
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
      >
        <ArrowLeft size={15} />
        Listeye Dön
      </button>

      {/* ── Profil Header ── */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
        <div className="px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-slate-800 dark:bg-slate-100 flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-bold text-white dark:text-slate-900">{initials(detay.ad_soyad)}</span>
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{detay.ad_soyad}</h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                <span className="text-xs font-mono text-slate-400 dark:text-slate-500">TC {detay.kimlik_no}</span>
                {detay.il && (
                  <span className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                    <MapPin size={11} />
                    {detay.il}{detay.ilce ? ` · ${detay.ilce}` : ''}{detay.mahalle_koy ? ` · ${detay.mahalle_koy}` : ''}
                  </span>
                )}
                <span className="text-xs text-slate-400 dark:text-slate-500">{KAYIT_TURU_LABELS[detay.kayit_turu]}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${DURUM_COLORS[detay.oncelik]}`}>
              {DURUM_LABELS[detay.oncelik]}
            </span>
            {perm.canEdit && (
              <button
                onClick={() => setShowDurumModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Öncelik Değiştir
                <ChevronDown size={12} />
              </button>
            )}
          </div>
        </div>

        {/* İstatistik satırı */}
        <div className="border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 divide-x divide-slate-100 dark:divide-slate-800">
          <StatCell value={`${haneToplamKisi} kişi`} label="Hane büyüklüğü" />
          <StatCell value={`${detay.ihtiyaclar.length}`} label="İhtiyaç kaydı" />
          <StatCell value={`${detay.yardimlar.length}`} label="Verilen yardım" />
        </div>
      </div>

      {/* ── İki Sütun Gövde ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">

        {/* Sol: Kişisel Bilgiler + Hane */}
        <div className="lg:col-span-1 space-y-5">

          {/* Kişisel Bilgiler */}
          <Panel title="Kişisel Bilgiler">
            <dl className="space-y-3">
              <InfoRow label="TC Kimlik No" value={detay.kimlik_no} mono />
              <InfoRow label="Kayıt Türü" value={KAYIT_TURU_LABELS[detay.kayit_turu]} />
              <InfoRow label="Medeni Durum" value={MEDENI_DURUM_LABELS[detay.medeni_durum]} />
              {detay.cinsiyet && <InfoRow label="Cinsiyet" value={CINSIYET_LABELS[detay.cinsiyet]} />}
              {detay.dogum_tarihi && (
                <InfoRow
                  label="Doğum Tarihi"
                  value={`${new Date(detay.dogum_tarihi).toLocaleDateString('tr-TR')} (${calcAge(detay.dogum_tarihi)})`}
                  icon={<Calendar size={13} />}
                />
              )}
              {detay.telefon && <InfoRow label="Telefon" value={detay.telefon} icon={<Phone size={13} />} />}
              {detay.calisma_durumu && (
                <InfoRow label="Çalışma Durumu" value={CALISMA_DURUMU_LABELS[detay.calisma_durumu]} icon={<Briefcase size={13} />} />
              )}
              {detay.konut_durumu && (
                <InfoRow label="Konut Durumu" value={KONUT_DURUMU_LABELS[detay.konut_durumu]} icon={<Home size={13} />} />
              )}
              {detay.aylik_gelir != null && (
                <InfoRow label="Aylık Gelir" value={`₺${(detay.aylik_gelir / 100).toFixed(2)}`} icon={<Wallet size={13} />} />
              )}
              {detay.referans && <InfoRow label="Referans" value={detay.referans} icon={<Share2 size={13} />} />}
              {detay.mahalle_koy && <InfoRow label="Mahalle / Köy" value={detay.mahalle_koy} icon={<MapPin size={13} />} />}
              {detay.adres && <InfoRow label="Adres" value={detay.adres} />}
              {detay.createdBy && (
                <InfoRow
                  label="Kaydı Oluşturan"
                  value={detay.createdBy.name ? `${detay.createdBy.name} (${detay.createdBy.userCode})` : detay.createdBy.userCode}
                  icon={<UserCheck size={13} />}
                />
              )}
              <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                <InfoRow
                  label="Kayıt Tarihi"
                  value={new Date(detay.createdAt).toLocaleDateString('tr-TR')}
                />
              </div>
            </dl>
          </Panel>

          {/* Hane Bireyleri */}
          <Panel
            title="Hane Bireyleri"
            badge={detay.haneBireyleri.length}
            action={
              perm.canCreate ? (
                <button
                  onClick={() => { setHaneForm(emptyHane); setModalError(''); setShowHaneModal(true); }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  <Plus size={13} /> Ekle
                </button>
              ) : undefined
            }
          >
            {detay.haneBireyleri.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500 py-3 text-center">Hane bireyi eklenmemiş.</p>
            ) : (
              <div className="space-y-2">
                {detay.haneBireyleri.map((b) => (
                  <div key={b.id} className="flex items-start justify-between gap-2 py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{b.ad_soyad ?? '—'}</p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                        {b.kimlik_no && <span className="text-xs font-mono text-slate-400">{b.kimlik_no}</span>}
                        {b.yakinlik && <span className="text-xs text-slate-400">{YAKINLIK_LABELS[b.yakinlik]}</span>}
                        {b.dogum_tarihi && <span className="text-xs text-slate-400">{calcAge(b.dogum_tarihi)}</span>}
                        {b.engelli && (
                          <span className="inline-flex rounded px-1.5 py-0.5 text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800">
                            Engelli
                          </span>
                        )}
                      </div>
                    </div>
                    {perm.canDelete && (
                      <button
                        onClick={() => deleteHaneMut.mutate(b.id)}
                        className="flex-shrink-0 p-1 text-slate-300 dark:text-slate-600 hover:text-red-500 transition-colors mt-0.5"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                ))}
                <p className="text-xs text-slate-400 dark:text-slate-500 pt-1">
                  Toplam {haneToplamKisi} kişilik hane
                </p>
              </div>
            )}
          </Panel>
        </div>

        {/* Sağ: İhtiyaçlar/Yardımlar + Notlar */}
        <div className="lg:col-span-2 space-y-5">

          {/* İhtiyaç / Yardım Tablosu */}
          <Panel
            title=""
            action={
              perm.canCreate ? (
                <button
                  onClick={() => {
                    if (activeTab === 'IHTIYAC') {
                      setIhtiyacForm(emptyForm);
                      setModalError('');
                      setShowIhtiyacModal(true);
                    } else {
                      setYardimForm(emptyForm);
                      setModalError('');
                      setShowYardimModal(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white transition-colors"
                >
                  <Plus size={13} />
                  {activeTab === 'IHTIYAC' ? 'İhtiyaç Ekle' : 'Yardım Kaydet'}
                </button>
              ) : undefined
            }
            noPadding
          >
            {/* Tab header */}
            <div className="flex border-b border-slate-200 dark:border-slate-700">
              <TabButton
                active={activeTab === 'IHTIYAC'}
                onClick={() => setActiveTab('IHTIYAC')}
                label="İhtiyaçlar"
                count={detay.ihtiyaclar.length}
              />
              <TabButton
                active={activeTab === 'YARDIM'}
                onClick={() => setActiveTab('YARDIM')}
                label="Verilen Yardımlar"
                count={detay.yardimlar.length}
              />
            </div>

            {/* Tab içeriği */}
            <div className="p-5">
              {activeTab === 'IHTIYAC' && (
                detay.ihtiyaclar.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-sm text-slate-400 dark:text-slate-500">Henüz ihtiyaç kaydı eklenmemiş.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto -mx-1">
                    <table className="w-full text-sm">
                      <thead>
                        <tr>
                          <Th>Kalem</Th>
                          <Th>Kategori</Th>
                          <Th>Miktar</Th>
                          <Th>Tarih</Th>
                          <Th>Durum</Th>
                          <Th>Ekleyen</Th>
                          {(perm.canEdit || perm.canDelete) && <th />}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {detay.ihtiyaclar.map((ihtiyac) => (
                          <tr key={ihtiyac.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                            <td className="py-2.5 px-1 font-medium text-slate-800 dark:text-slate-200">{ihtiyac.kalem.ad}</td>
                            <td className="py-2.5 px-1">
                              <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-medium border ${kategoriColor(ihtiyac.kalem.kategori)}`}>
                                {KATEGORI_LABELS[ihtiyac.kalem.kategori]}
                              </span>
                            </td>
                            <td className="py-2.5 px-1 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {ihtiyac.miktar} <span className="text-slate-400 text-xs">{BIRIM_LABELS[ihtiyac.kalem.birim]}</span>
                            </td>
                            <td className="py-2.5 px-1 text-slate-500 dark:text-slate-400 whitespace-nowrap text-xs">
                              {new Date(ihtiyac.tarih).toLocaleDateString('tr-TR')}
                            </td>
                            <td className="py-2.5 px-1">
                              <div className="flex items-center gap-2">
                                {ihtiyac.durum === 'KARSILANDI' ? (
                                  <span className="inline-flex rounded px-2 py-0.5 text-[11px] font-medium border bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-900">
                                    Karşılanmıştır
                                  </span>
                                ) : (
                                  <span className="inline-flex rounded px-2 py-0.5 text-[11px] font-medium border bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-900">
                                    Beklemededir
                                  </span>
                                )}
                                {perm.canEdit && (
                                  ihtiyac.durum === 'KARSILANDI' ? (
                                    <button
                                      onClick={() => changeIhtiyacDurumMut.mutate({ iid: ihtiyac.id, durum: 'BEKLEMEDE' })}
                                      className="rounded border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                                    >
                                      Geri Al
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => changeIhtiyacDurumMut.mutate({ iid: ihtiyac.id, durum: 'KARSILANDI' })}
                                      className="rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-emerald-700"
                                    >
                                      Verildi
                                    </button>
                                  )
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-1">
                              <div className="flex items-center gap-1.5">
                                <span className="h-5 w-5 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[9px] font-semibold text-slate-600 dark:text-slate-300 flex-shrink-0">
                                  {userInitials(ihtiyac.ekleyenUser)}
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400">{displayUser(ihtiyac.ekleyenUser)}</span>
                              </div>
                            </td>
                            {perm.canDelete && (
                              <td className="py-2.5 px-1 text-right">
                                <button
                                  onClick={() => deleteIhtiyacMut.mutate(ihtiyac.id)}
                                  className="p-1.5 text-slate-300 dark:text-slate-600 hover:text-red-500 transition-colors"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {activeTab === 'YARDIM' && (
                detay.yardimlar.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-sm text-slate-400 dark:text-slate-500">Henüz yardım kaydı eklenmemiş.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto -mx-1">
                    <table className="w-full text-sm">
                      <thead>
                        <tr>
                          <Th>Kalem</Th>
                          <Th>Kategori</Th>
                          <Th>Miktar</Th>
                          <Th>Tarih</Th>
                          <Th>Ekleyen</Th>
                          {perm.canDelete && <th />}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {detay.yardimlar.map((yardim) => (
                          <tr key={yardim.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                            <td className="py-2.5 px-1 font-medium text-slate-800 dark:text-slate-200">{yardim.kalem.ad}</td>
                            <td className="py-2.5 px-1">
                              <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-medium border ${kategoriColor(yardim.kalem.kategori)}`}>
                                {KATEGORI_LABELS[yardim.kalem.kategori]}
                              </span>
                            </td>
                            <td className="py-2.5 px-1 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {yardim.miktar} <span className="text-slate-400 text-xs">{BIRIM_LABELS[yardim.kalem.birim]}</span>
                            </td>
                            <td className="py-2.5 px-1 text-slate-500 dark:text-slate-400 whitespace-nowrap text-xs">
                              {new Date(yardim.tarih).toLocaleDateString('tr-TR')}
                            </td>
                            <td className="py-2.5 px-1">
                              <div className="flex items-center gap-1.5">
                                <span className="h-5 w-5 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[9px] font-semibold text-slate-600 dark:text-slate-300 flex-shrink-0">
                                  {userInitials(yardim.ekleyenUser)}
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400">{displayUser(yardim.ekleyenUser)}</span>
                              </div>
                            </td>
                            {perm.canDelete && (
                              <td className="py-2.5 px-1 text-right">
                                <button
                                  onClick={() => deleteYardimMut.mutate(yardim.id)}
                                  className="p-1.5 text-slate-300 dark:text-slate-600 hover:text-red-500 transition-colors"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}
            </div>
          </Panel>

          {/* Notlar */}
          <Panel
            title="Notlar"
            badge={detay.notlar.length}
            icon={<MessageSquare size={14} className="text-slate-400" />}
          >
            {detay.notlar.length > 0 && (
              <div className="space-y-4 mb-5">
                {detay.notlar.map((n) => (
                  <div key={n.id} className="flex gap-3">
                    <span className="flex-shrink-0 h-7 w-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                      {userInitials(n.user)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">{n.icerik}</p>
                      <div className="flex items-center justify-between mt-1.5">
                        <span className="text-xs text-slate-400">
                          <span className="font-medium text-slate-500 dark:text-slate-400">{displayUser(n.user)}</span>
                          {' · '}
                          {new Date(n.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </span>
                        {perm.canDelete && (
                          <button
                            onClick={() => deleteNotMut.mutate(n.id)}
                            className="p-1 text-slate-300 dark:text-slate-600 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {detay.notlar.length === 0 && !perm.canCreate && (
              <p className="text-xs text-slate-400 dark:text-slate-500 py-3 text-center">Henüz not eklenmemiş.</p>
            )}

            {perm.canCreate && (
              <div className={`${detay.notlar.length > 0 ? 'pt-4 border-t border-slate-100 dark:border-slate-800' : ''}`}>
                <textarea
                  value={notText}
                  onChange={(e) => setNotText(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="Not ekle…"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                />
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-slate-400">{notText.length > 0 ? `${notText.length}/2000 karakter` : ''}</span>
                  <button
                    onClick={() => notMut.mutate(notText)}
                    disabled={!notText.trim() || notMut.isPending}
                    className="rounded-lg bg-slate-800 dark:bg-slate-200 px-4 py-1.5 text-xs font-medium text-white dark:text-slate-900 hover:bg-slate-700 dark:hover:bg-slate-300 disabled:opacity-40 transition-colors"
                  >
                    {notMut.isPending ? 'Gönderiliyor…' : 'Gönder'}
                  </button>
                </div>
              </div>
            )}
          </Panel>
        </div>
      </div>

      {/* ── Modallar ── */}

      {/* Öncelik Değiştir */}
      <Modal open={showDurumModal} onClose={() => setShowDurumModal(false)} title="Öncelik Değiştir">
        <div className="space-y-2">
          {(['ACIL', 'NORMAL', 'DUSUK'] as IhtiyacDurum[]).map((d) => (
            <button
              key={d}
              disabled={detay.oncelik === d || durumMut.isPending}
              onClick={() => durumMut.mutate(d)}
              className={`w-full rounded-lg px-4 py-3 text-left transition-colors ${
                detay.oncelik === d
                  ? 'bg-slate-50 dark:bg-slate-800 opacity-50 cursor-default'
                  : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${DURUM_COLORS[d]}`}>
                  {DURUM_LABELS[d]}
                </span>
                {detay.oncelik === d && <span className="text-xs text-slate-400">Mevcut öncelik</span>}
              </div>
            </button>
          ))}
        </div>
      </Modal>

      {/* Hane Bireyi Ekle */}
      <Modal open={showHaneModal} onClose={() => { setShowHaneModal(false); setModalError(''); setHaneErrors({}); }} title="Hane Bireyi Ekle">
        <div className="space-y-4">
          {modalError && <ErrorBox message={modalError} />}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ad Soyad">
              <input
                value={haneForm.ad_soyad ?? ''}
                onChange={(e) => { setHaneForm((f) => ({ ...f, ad_soyad: e.target.value })); setHaneErrors((err) => ({ ...err, ad_soyad: '' })); }}
                className={`${inputCls} ${haneErrors.ad_soyad ? 'border-red-400' : ''}`}
                maxLength={100}
              />
              {haneErrors.ad_soyad && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{haneErrors.ad_soyad}</p>}
            </Field>
            <Field label="Kimlik No">
              <input
                value={haneForm.kimlik_no ?? ''}
                onChange={(e) => { setHaneForm((f) => ({ ...f, kimlik_no: e.target.value })); setHaneErrors((err) => ({ ...err, kimlik_no: '' })); }}
                className={`${inputCls} ${haneErrors.kimlik_no ? 'border-red-400' : ''}`}
                maxLength={20}
              />
              {haneErrors.kimlik_no && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{haneErrors.kimlik_no}</p>}
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Yakınlık">
              <select
                value={haneForm.yakinlik ?? ''}
                onChange={(e) => setHaneForm((f) => ({ ...f, yakinlik: (e.target.value as Yakinlik) || undefined }))}
                className={inputCls}
              >
                <option value="">Seçiniz</option>
                {Object.entries(YAKINLIK_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <Field label="Doğum Tarihi">
              <input
                type="date"
                value={haneForm.dogum_tarihi ?? ''}
                onChange={(e) => setHaneForm((f) => ({ ...f, dogum_tarihi: e.target.value || undefined }))}
                className={inputCls}
              />
            </Field>
          </div>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer select-none">
            <input
              type="checkbox"
              checked={haneForm.engelli ?? false}
              onChange={(e) => setHaneForm((f) => ({ ...f, engelli: e.target.checked }))}
              className="rounded"
            />
            <span className="text-slate-700 dark:text-slate-300">Engelli bireydir</span>
          </label>
          <ModalActions
            onCancel={() => { setShowHaneModal(false); setModalError(''); setHaneErrors({}); }}
            onConfirm={() => {
              const errors = validateHaneForm(haneForm);
              if (Object.keys(errors).length > 0) { setHaneErrors(errors); return; }
              haneMut.mutate(haneForm);
            }}
            loading={haneMut.isPending}
            confirmLabel="Ekle"
          />
        </div>
      </Modal>

      {/* İhtiyaç Ekle */}
      <Modal
        open={showIhtiyacModal}
        onClose={() => { setShowIhtiyacModal(false); setModalError(''); }}
        title="İhtiyaç Ekle"
      >
        <div className="space-y-4">
          {modalError && <ErrorBox message={modalError} />}
          <Field label="Yardım Kalemi *">
            <select
              value={ihtiyacForm.kalemId}
              onChange={(e) => setIhtiyacForm((f) => ({ ...f, kalemId: e.target.value }))}
              className={inputCls}
            >
              <option value="">Seçiniz</option>
              {aktifKalemler.map((k) => (
                <option key={k.id} value={k.id}>
                  {KATEGORI_LABELS[k.kategori]} — {k.ad} ({BIRIM_LABELS[k.birim]})
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Miktar *">
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={ihtiyacForm.miktar}
                onChange={(e) => setIhtiyacForm((f) => ({ ...f, miktar: parseFloat(e.target.value) || 0 }))}
                className={inputCls}
              />
            </Field>
            <Field label="Tarih *">
              <input
                type="date"
                value={ihtiyacForm.tarih}
                onChange={(e) => setIhtiyacForm((f) => ({ ...f, tarih: e.target.value }))}
                className={inputCls}
              />
            </Field>
          </div>
          <ModalActions
            onCancel={() => { setShowIhtiyacModal(false); setModalError(''); }}
            onConfirm={() => ihtiyacMut.mutate(ihtiyacForm)}
            loading={ihtiyacMut.isPending}
            confirmLabel="Kaydet"
            confirmDisabled={!ihtiyacForm.kalemId || !ihtiyacForm.miktar}
          />
        </div>
      </Modal>

      {/* Yardım Kaydet */}
      <Modal
        open={showYardimModal}
        onClose={() => { setShowYardimModal(false); setModalError(''); }}
        title="Yardım Verildi Olarak Kaydet"
      >
        <div className="space-y-4">
          {modalError && <ErrorBox message={modalError} />}
          <Field label="Yardım Kalemi *">
            <select
              value={yardimForm.kalemId}
              onChange={(e) => setYardimForm((f) => ({ ...f, kalemId: e.target.value }))}
              className={inputCls}
            >
              <option value="">Seçiniz</option>
              {aktifKalemler.map((k) => (
                <option key={k.id} value={k.id}>
                  {KATEGORI_LABELS[k.kategori]} — {k.ad} ({BIRIM_LABELS[k.birim]})
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Miktar *">
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={yardimForm.miktar}
                onChange={(e) => setYardimForm((f) => ({ ...f, miktar: parseFloat(e.target.value) || 0 }))}
                className={inputCls}
              />
            </Field>
            <Field label="Tarih *">
              <input
                type="date"
                value={yardimForm.tarih}
                onChange={(e) => setYardimForm((f) => ({ ...f, tarih: e.target.value }))}
                className={inputCls}
              />
            </Field>
          </div>
          <ModalActions
            onCancel={() => { setShowYardimModal(false); setModalError(''); }}
            onConfirm={() => yardimMut.mutate(yardimForm)}
            loading={yardimMut.isPending}
            confirmLabel="Kaydet"
            confirmDisabled={!yardimForm.kalemId || !yardimForm.miktar}
          />
        </div>
      </Modal>
    </div>
  );
}

// --- Alt bileşenler ---

const inputCls = 'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition';

function StatCell({ value, label }: { value: string; label: string }) {
  return (
    <div className="py-3 px-4 text-center">
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{value}</p>
      <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{label}</p>
    </div>
  );
}

function Panel({
  title, icon, badge, action, children, noPadding = false,
}: {
  title: string;
  icon?: React.ReactNode;
  badge?: number;
  action?: React.ReactNode;
  children: React.ReactNode;
  noPadding?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
      {(title || action) && (
        <div className={`flex items-center justify-between ${noPadding ? 'px-5 py-3.5' : 'px-5 pt-4 pb-3'} ${!noPadding ? 'border-b border-slate-100 dark:border-slate-800' : ''}`}>
          <div className="flex items-center gap-2">
            {icon}
            {title && <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">{title}</h2>}
            {badge !== undefined && (
              <span className="inline-flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-500 dark:text-slate-400 min-w-[20px]">
                {badge}
              </span>
            )}
          </div>
          {action}
        </div>
      )}
      <div className={noPadding ? '' : 'px-5 py-4'}>{children}</div>
    </div>
  );
}

function InfoRow({ label, value, mono = false, icon }: { label: string; value: string; mono?: boolean; icon?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 min-w-0">
      <dt className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 flex-shrink-0 pt-0.5">
        {icon && <span className="text-slate-300 dark:text-slate-600">{icon}</span>}
        {label}
      </dt>
      <dd className={`text-xs font-medium text-slate-700 dark:text-slate-300 text-right min-w-0 break-words ${mono ? 'font-mono' : ''}`}>
        {value}
      </dd>
    </div>
  );
}

function TabButton({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
        active
          ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 dark:border-emerald-500'
          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
      }`}
    >
      {label}
      <span className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold min-w-[18px] ${
        active
          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
      }`}>
        {count}
      </span>
    </button>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="pb-2.5 px-1 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
      {children}
    </th>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <p className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-3 py-2 text-sm text-red-600 dark:text-red-400">
      {message}
    </p>
  );
}

function ModalActions({
  onCancel, onConfirm, loading, confirmLabel, confirmDisabled = false,
}: {
  onCancel: () => void;
  onConfirm: () => void;
  loading: boolean;
  confirmLabel: string;
  confirmDisabled?: boolean;
}) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <button
        onClick={onCancel}
        className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
      >
        İptal
      </button>
      <button
        onClick={onConfirm}
        disabled={loading || confirmDisabled}
        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
      >
        {loading ? 'İşleniyor…' : confirmLabel}
      </button>
    </div>
  );
}
