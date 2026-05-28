import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, CheckCircle2, XCircle, MapPin, Phone, Share2,
  AlignLeft, Clock, ChevronRight,
} from 'lucide-react';
import { useAuthContext } from '../auth/AuthContext';
import { usePermission } from '../../hooks/usePermission';
import Modal from '../../components/shared/Modal';
import KabulWizardDrawer from './KabulWizardDrawer';
import {
  getOnBasvuru,
  reddetOnBasvuru,
  type Oncelik,
} from './services/onBasvuruService';

const ONCELIK_LABELS: Record<Oncelik, string> = { ACIL: 'Acil', NORMAL: 'Normal', DUSUK: 'Düşük' };
const ONCELIK_COLORS: Record<Oncelik, string> = {
  ACIL: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  NORMAL: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  DUSUK: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

const DURUM_LABELS = { BEKLEMEDE: 'Beklemede', KABUL: 'Kabul Edildi', RED: 'Reddedildi' };
const DURUM_COLORS = {
  BEKLEMEDE: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  KABUL: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  RED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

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

  const { data: basvuru, isLoading } = useQuery({
    queryKey: ['on-basvuru', id],
    queryFn: () => getOnBasvuru(id!),
    enabled: !!id,
  });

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
      <button
        onClick={() => navigate(backPath)}
        className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
      >
        <ArrowLeft size={16} />
        Listeye Dön
      </button>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">{basvuru.ad_soyad}</h1>
              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${ONCELIK_COLORS[basvuru.oncelik]}`}>
                {ONCELIK_LABELS[basvuru.oncelik]}
              </span>
              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${DURUM_COLORS[basvuru.durum]}`}>
                {DURUM_LABELS[basvuru.durum]}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5"><MapPin size={13} />{basvuru.il} / {basvuru.ilce}{basvuru.mahalle_koy ? ` / ${basvuru.mahalle_koy}` : ''}</span>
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

          {basvuru.durum === 'BEKLEMEDE' && perm.canEdit && (
            <div className="flex gap-2 sm:flex-col">
              <button
                onClick={() => setShowKabulDrawer(true)}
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

      {basvuru && (
        <KabulWizardDrawer
          open={showKabulDrawer}
          onClose={() => setShowKabulDrawer(false)}
          basvuru={basvuru}
          onSuccess={(result) => navigate(`${ihtiyacBasePath}/${result.ihtiyacSahibi.id}`)}
        />
      )}
    </div>
  );
}
