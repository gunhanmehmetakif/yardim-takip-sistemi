import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, ToggleLeft, ToggleRight } from 'lucide-react';
import Modal from '../../components/shared/Modal';
import {
  listYardimKalemleri,
  createYardimKalemi,
  updateYardimKalemi,
  toggleYardimKalemi,
  type YardimKalemi,
  type CreateKalemPayload,
} from './services/yardimKalemiService';
import { KATEGORI_LABELS, BIRIM_LABELS } from './constants';
import type { YardimKategori, YardimBirim } from './services/ihtiyacSahibiService';

const KATEGORILER: YardimKategori[] = ['GIDA', 'KIYAFET', 'NAKIT', 'BEYAZ_ESYA', 'MOBILYA', 'DIGER'];
const BIRIMLER: YardimBirim[] = ['ADET', 'TL', 'KG', 'PAKET'];

const emptyForm: CreateKalemPayload = { ad: '', kategori: 'GIDA', birim: 'ADET' };

interface Props { embedded?: boolean; }

export default function YardimKalemleriPage({ embedded = false }: Props) {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editKalem, setEditKalem] = useState<YardimKalemi | null>(null);
  const [form, setForm] = useState<CreateKalemPayload>(emptyForm);
  const [error, setError] = useState('');

  const { data: kalemleri = [], isLoading } = useQuery({
    queryKey: ['yardim-kalemleri'],
    queryFn: listYardimKalemleri,
  });

  const createMut = useMutation({
    mutationFn: createYardimKalemi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['yardim-kalemleri'] }); closeModal(); },
    onError: (e: any) => setError(e.response?.data?.message ?? 'Hata'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CreateKalemPayload> }) => updateYardimKalemi(id, payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['yardim-kalemleri'] }); closeModal(); },
    onError: (e: any) => setError(e.response?.data?.message ?? 'Hata'),
  });

  const toggleMut = useMutation({
    mutationFn: toggleYardimKalemi,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['yardim-kalemleri'] }),
  });

  function openCreate() {
    setEditKalem(null);
    setForm(emptyForm);
    setError('');
    setShowModal(true);
  }

  function openEdit(k: YardimKalemi) {
    setEditKalem(k);
    setForm({ ad: k.ad, kategori: k.kategori, birim: k.birim });
    setError('');
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditKalem(null);
    setForm(emptyForm);
    setError('');
  }

  function handleSubmit() {
    if (editKalem) {
      updateMut.mutate({ id: editKalem.id, payload: form });
    } else {
      createMut.mutate(form);
    }
  }

  const isPending = createMut.isPending || updateMut.isPending;

  // Kategoriye göre grupla
  const grouped = KATEGORILER.map((kat) => ({
    kategori: kat,
    items: kalemleri.filter((k) => k.kategori === kat),
  })).filter((g) => g.items.length > 0);

  return (
    <div className={embedded ? 'space-y-4' : 'p-6 space-y-6'}>
      <div className="flex items-center justify-between">
        {!embedded && (
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">Yardım Kalemleri</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Kurumunuza ait yardım kalemlerini yönetin
            </p>
          </div>
        )}
        {embedded && <div />}
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        >
          <Plus size={16} />
          Yeni Kalem
        </button>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-400">Yükleniyor…</p>
      ) : kalemleri.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">Henüz yardım kalemi eklenmemiş.</p>
          <button onClick={openCreate} className="mt-3 text-sm text-emerald-600 hover:underline">İlk kalemi ekle →</button>
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(({ kategori, items }) => (
            <div key={kategori}>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2">
                {KATEGORI_LABELS[kategori]}
              </h3>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-left text-xs font-medium uppercase text-slate-500 dark:text-slate-400">
                      <th className="px-4 py-3">Kalem Adı</th>
                      <th className="px-4 py-3">Birim</th>
                      <th className="px-4 py-3">Durum</th>
                      <th className="px-4 py-3 text-right">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {items.map((k) => (
                      <tr key={k.id} className={k.aktif ? '' : 'opacity-50'}>
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{k.ad}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{BIRIM_LABELS[k.birim]}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                            k.aktif
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}>
                            {k.aktif ? 'Aktif' : 'Pasif'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openEdit(k)}
                              title="Düzenle"
                              className="rounded p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              onClick={() => toggleMut.mutate(k.id)}
                              title={k.aktif ? 'Pasife Al' : 'Aktife Al'}
                              className="rounded p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                              {k.aktif ? <ToggleRight size={16} className="text-green-500" /> : <ToggleLeft size={16} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={closeModal} title={editKalem ? 'Kalem Düzenle' : 'Yeni Yardım Kalemi'}>
        <div className="space-y-3">
          {error && <p className="rounded-md bg-red-50 dark:bg-red-900/20 px-3 py-2 text-sm text-red-600">{error}</p>}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Kalem Adı *</label>
            <input
              value={form.ad}
              onChange={(e) => setForm((f) => ({ ...f, ad: e.target.value }))}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              placeholder="Örn: Kuru Gıda Kolisi"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Kategori *</label>
              <select
                value={form.kategori}
                onChange={(e) => setForm((f) => ({ ...f, kategori: e.target.value as YardimKategori }))}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                {KATEGORILER.map((k) => <option key={k} value={k}>{KATEGORI_LABELS[k]}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Birim *</label>
              <select
                value={form.birim}
                onChange={(e) => setForm((f) => ({ ...f, birim: e.target.value as YardimBirim }))}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                {BIRIMLER.map((b) => <option key={b} value={b}>{BIRIM_LABELS[b]}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={closeModal}
              className="rounded-md border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">
              İptal
            </button>
            <button
              onClick={handleSubmit}
              disabled={isPending || !form.ad}
              className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {isPending ? 'Kaydediliyor…' : 'Kaydet'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
