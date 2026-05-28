import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MapPin, Phone, AlignLeft, User as UserIcon, CheckCircle2, XCircle, X,
  Package, Calendar, ClipboardCheck, AlertTriangle,
} from 'lucide-react';
import Modal from '../../components/shared/Modal';
import KabulWizardDrawer from '../on-basvuru/KabulWizardDrawer';
import { useAuthContext } from '../auth/AuthContext';
import { KATEGORI_LABELS, BIRIM_LABELS, IHTIYAC_KAYIT_DURUM_COLORS, IHTIYAC_KAYIT_DURUM_LABELS } from '../ihtiyac-sahibi/constants';
import {
  iptalZiyaret,
  kalemVerildi,
  tumunuVerildi,
  reddetZiyaret,
  kabulZiyaret,
  type Ziyaret,
} from './services/ziyaretService';
import {
  ZIYARET_HEDEF_COLORS, ZIYARET_HEDEF_BADGE, ZIYARET_HEDEF_LABELS,
  ZIYARET_SONUC_COLORS, ZIYARET_SONUC_LABELS, ZIYARET_DURUM_COLORS, ZIYARET_DURUM_LABELS,
} from './constants';

interface Props {
  z: Ziyaret;
  canEdit: boolean;
  /** Geçmiş tab'ı için: aksiyon butonları gizlenir */
  readOnly?: boolean;
}

export default function ZiyaretKart({ z, canEdit, readOnly = false }: Props) {
  const qc = useQueryClient();
  const { user } = useAuthContext();
  // Liste kişiye özel: yalnız sahibi aksiyon yapabilir. ORG_ADMIN dahil diğerleri salt-okunur.
  const isOwner = !!user && z.userId === user.id;
  const canAct = canEdit && isOwner;
  const [showVerildiModal, setShowVerildiModal] = useState<{ kalemId: string; kalemAd: string } | null>(null);
  const [showTumVerildiModal, setShowTumVerildiModal] = useState(false);
  const [showIptalModal, setShowIptalModal] = useState(false);
  const [showRedModal, setShowRedModal] = useState(false);
  const [showKabulDrawer, setShowKabulDrawer] = useState(false);
  const [redNeden, setRedNeden] = useState('');
  const [actionError, setActionError] = useState('');

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['ziyaretler'] });
    qc.invalidateQueries({ queryKey: ['ihtiyaclar'] });
    qc.invalidateQueries({ queryKey: ['yardimlar'] });
    qc.invalidateQueries({ queryKey: ['on-basvuru'] });
  };

  const verildiMut = useMutation({
    mutationFn: ({ kalemId }: { kalemId: string }) => kalemVerildi(z.id, kalemId),
    onSuccess: () => { invalidate(); setShowVerildiModal(null); },
    onError: (e: any) => setActionError(e.response?.data?.message ?? 'İşlem başarısız'),
  });

  const tumVerildiMut = useMutation({
    mutationFn: () => tumunuVerildi(z.id),
    onSuccess: () => { invalidate(); setShowTumVerildiModal(false); },
    onError: (e: any) => setActionError(e.response?.data?.message ?? 'İşlem başarısız'),
  });

  const iptalMut = useMutation({
    mutationFn: () => iptalZiyaret(z.id),
    onSuccess: () => { invalidate(); setShowIptalModal(false); },
    onError: (e: any) => setActionError(e.response?.data?.message ?? 'İşlem başarısız'),
  });

  const redMut = useMutation({
    mutationFn: (neden: string) => reddetZiyaret(z.id, neden),
    onSuccess: () => { invalidate(); setShowRedModal(false); setRedNeden(''); },
    onError: (e: any) => setActionError(e.response?.data?.message ?? 'İşlem başarısız'),
  });

  const hedef = z.hedefTip === 'ON_BASVURU' ? z.onBasvuru : z.ihtiyacSahibi;
  if (!hedef) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 text-sm text-slate-400">
        Hedef kayıt bulunamadı (silinmiş olabilir).
      </div>
    );
  }

  const tamAdres = `${hedef.il} / ${hedef.ilce}${hedef.mahalle_koy ? ` / ${hedef.mahalle_koy}` : ''}`;
  const bekleyenKalemler = z.kalemler.filter((k) => k.ihtiyac.durum === 'BEKLEMEDE');

  return (
    <div className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden ${ZIYARET_HEDEF_COLORS[z.hedefTip]}`}>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${ZIYARET_HEDEF_BADGE[z.hedefTip]}`}>
                {ZIYARET_HEDEF_LABELS[z.hedefTip]}
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">{hedef.ad_soyad}</h3>
              {readOnly && z.sonuc && (
                <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${ZIYARET_SONUC_COLORS[z.sonuc]}`}>
                  {ZIYARET_SONUC_LABELS[z.sonuc]}
                </span>
              )}
              {readOnly && z.durum === 'IPTAL' && (
                <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${ZIYARET_DURUM_COLORS.IPTAL}`}>
                  {ZIYARET_DURUM_LABELS.IPTAL}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1"><MapPin size={11} />{tamAdres}</span>
              {hedef.telefon && <span className="flex items-center gap-1"><Phone size={11} />{hedef.telefon}</span>}
            </div>
            {hedef.adres && (
              <p className="mt-1 flex items-start gap-1 text-xs text-slate-500 dark:text-slate-400">
                <AlignLeft size={11} className="mt-0.5 flex-shrink-0" />{hedef.adres}
              </p>
            )}
            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-400">
              <UserIcon size={10} />
              {z.user.name ?? z.user.userCode}{z.userId !== undefined ? '' : ''} listesi
              {z.tamamlananTarih && (
                <span className="ml-2 flex items-center gap-0.5">
                  <Calendar size={10} />
                  {new Date(z.tamamlananTarih).toLocaleDateString('tr-TR')}
                </span>
              )}
            </p>
          </div>

          {/* Aksiyonlar: hedefTip'e göre — yalnız liste sahibi */}
          {!readOnly && canAct && z.durum === 'PLANLANAN' && (
            <div className="flex flex-col gap-1.5 flex-shrink-0">
              {z.hedefTip === 'ON_BASVURU' ? (
                <>
                  <button
                    onClick={() => { setActionError(''); setShowKabulDrawer(true); }}
                    className="flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 size={12} /> Kabul Et
                  </button>
                  <button
                    onClick={() => { setActionError(''); setRedNeden(''); setShowRedModal(true); }}
                    className="flex items-center gap-1 rounded-md border border-red-200 dark:border-red-800 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    <XCircle size={12} /> Reddet
                  </button>
                </>
              ) : (
                <>
                  {bekleyenKalemler.length > 1 && (
                    <button
                      onClick={() => { setActionError(''); setShowTumVerildiModal(true); }}
                      className="flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <Package size={12} /> Tümü Verildi
                    </button>
                  )}
                  <button
                    onClick={() => { setActionError(''); setShowIptalModal(true); }}
                    className="flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <X size={12} /> İptal
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {actionError && (
          <p className="mt-2 rounded-md bg-red-50 dark:bg-red-900/20 px-3 py-1.5 text-xs text-red-600">{actionError}</p>
        )}

        {/* Kalemler (ihtiyaç ziyareti) */}
        {z.hedefTip === 'IHTIYAC_SAHIBI' && z.kalemler.length > 0 && (
          <div className="mt-3 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Götürülecekler</p>
            <div className="rounded-lg border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              {z.kalemler.map((k) => (
                <div key={k.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      <Package size={11} className="inline mr-1 text-emerald-500" />
                      {k.ihtiyac.kalem.ad}
                      <span className="text-xs text-slate-500 ml-1.5">
                        {Number(k.ihtiyac.miktar)} {BIRIM_LABELS[k.ihtiyac.kalem.birim]} · {KATEGORI_LABELS[k.ihtiyac.kalem.kategori]}
                      </span>
                    </p>
                  </div>
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${IHTIYAC_KAYIT_DURUM_COLORS[k.ihtiyac.durum]}`}>
                    {IHTIYAC_KAYIT_DURUM_LABELS[k.ihtiyac.durum]}
                  </span>
                  {!readOnly && canAct && z.durum === 'PLANLANAN' && k.ihtiyac.durum === 'BEKLEMEDE' && (
                    <button
                      onClick={() => { setActionError(''); setShowVerildiModal({ kalemId: k.id, kalemAd: k.ihtiyac.kalem.ad }); }}
                      className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                    >
                      Verildi
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ön başvuru detayları (özet) */}
        {z.hedefTip === 'ON_BASVURU' && z.onBasvuru && (
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ClipboardCheck size={12} className="text-blue-500" />
            <span>Ön başvurunun değerlendirilmesi: <strong>Kabul Et</strong> veya <strong>Reddet</strong></span>
          </div>
        )}

        {z.not && (
          <p className="mt-2 text-xs text-slate-500 italic">{z.not}</p>
        )}
      </div>

      {/* Verildi onay modalı */}
      <Modal open={!!showVerildiModal} onClose={() => setShowVerildiModal(null)} title="Yardım Verildi Onayı">
        <div className="space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <strong>{showVerildiModal?.kalemAd}</strong> ihtiyacının verildiğini onaylıyor musunuz?
          </p>
          <p className="text-xs text-slate-500">Bu işlem ihtiyacı karşılandı olarak işaretler ve Yardımlar listesine kayıt ekler.</p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowVerildiModal(null)} className="rounded-md border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm text-slate-600 dark:text-slate-300">
              Vazgeç
            </button>
            <button
              disabled={verildiMut.isPending}
              onClick={() => showVerildiModal && verildiMut.mutate({ kalemId: showVerildiModal.kalemId })}
              className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {verildiMut.isPending ? 'Kaydediliyor…' : 'Verildi ✓'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={showTumVerildiModal} onClose={() => setShowTumVerildiModal(false)} title="Tüm Kalemler Verildi">
        <div className="space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Bu ziyaretin bekleyen <strong>{bekleyenKalemler.length}</strong> kaleminin tümünü verildi olarak işaretliyorsunuz.
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowTumVerildiModal(false)} className="rounded-md border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm text-slate-600 dark:text-slate-300">
              Vazgeç
            </button>
            <button
              disabled={tumVerildiMut.isPending}
              onClick={() => tumVerildiMut.mutate()}
              className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {tumVerildiMut.isPending ? 'Kaydediliyor…' : 'Tümünü Onayla ✓'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={showIptalModal} onClose={() => setShowIptalModal(false)} title="Ziyareti İptal Et">
        <div className="space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">Bu ziyareti iptal etmek istediğinize emin misiniz?</p>
          <p className="text-xs text-slate-500">İptal edilen ziyaretler geçmişte tutulur, listeden silinmez.</p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowIptalModal(false)} className="rounded-md border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm text-slate-600 dark:text-slate-300">
              Vazgeç
            </button>
            <button
              disabled={iptalMut.isPending}
              onClick={() => iptalMut.mutate()}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {iptalMut.isPending ? 'İptal ediliyor…' : 'İptal Et'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={showRedModal} onClose={() => setShowRedModal(false)} title="Başvuruyu Reddet">
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-md bg-amber-50 dark:bg-amber-900/20 px-3 py-2">
            <AlertTriangle size={14} className="text-amber-600 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-amber-700 dark:text-amber-300">
              Reddedilen ön başvuru tüm kullanıcıların ziyaret listesinden de düşer.
            </p>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Red Nedeni *</label>
            <textarea
              value={redNeden}
              onChange={(e) => setRedNeden(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Başvurunun neden reddedildiğini açıklayın…"
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowRedModal(false)} className="rounded-md border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm text-slate-600 dark:text-slate-300">
              Vazgeç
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

      {z.hedefTip === 'ON_BASVURU' && z.onBasvuru && (
        <KabulWizardDrawer
          open={showKabulDrawer}
          onClose={() => setShowKabulDrawer(false)}
          basvuru={{
            id: z.onBasvuru.id,
            organizationId: z.organizationId,
            ad_soyad: z.onBasvuru.ad_soyad,
            telefon: z.onBasvuru.telefon,
            il: z.onBasvuru.il,
            ilce: z.onBasvuru.ilce,
            mahalle_koy: z.onBasvuru.mahalle_koy,
            adres: z.onBasvuru.adres,
            referans: z.onBasvuru.referans,
            oncelik: z.onBasvuru.oncelik,
            durum: 'BEKLEMEDE',
            red_neden: null,
            ihtiyacSahibiId: null,
            createdAt: z.createdAt,
            updatedAt: z.updatedAt,
          }}
          onSubmit={async (payload) => {
            const result = await kabulZiyaret(z.id, payload);
            invalidate();
            return { ihtiyacSahibi: result.ihtiyacSahibi, onBasvuru: result.onBasvuru };
          }}
          onSuccess={() => setShowKabulDrawer(false)}
        />
      )}
    </div>
  );
}
