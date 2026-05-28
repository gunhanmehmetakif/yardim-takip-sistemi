import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, ClipboardCheck, AlertTriangle, MapPin, Phone, Users, Check } from 'lucide-react';
import { useAuthContext } from '../auth/AuthContext';
import RightDrawer from '../../components/shared/RightDrawer';
import { CITY_NAMES, getCounties } from '../../data/turkeyGeo';
import { getYerlesimler } from '../../services/geoService';
import { KATEGORI_LABELS, BIRIM_LABELS } from '../ihtiyac-sahibi/constants';
import {
  listSecilebilirOnBasvurular,
  listSecilebilirIhtiyaclar,
  ekleOnBasvuruZiyaret,
  ekleIhtiyacZiyaret,
  type SecilebilirOnBasvuru,
  type SecilebilirIhtiyacSahibi,
} from './services/ziyaretService';

type Tab = 'on-basvuru' | 'ihtiyac';

interface Props {
  open: boolean;
  onClose: () => void;
  onAdded: () => void;
}

export default function ZiyaretEkleDrawer({ open, onClose, onAdded }: Props) {
  const [tab, setTab] = useState<Tab>('on-basvuru');

  return (
    <RightDrawer open={open} onClose={onClose} title="Ziyaret Ekle" width="max-w-3xl">
      <div className="flex flex-col h-full">
        <div className="flex border-b border-slate-200 dark:border-slate-800 flex-shrink-0">
          <button
            onClick={() => setTab('on-basvuru')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === 'on-basvuru'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700'
            }`}
          >
            <ClipboardCheck size={15} />
            Ön Başvurular
          </button>
          <button
            onClick={() => setTab('ihtiyac')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === 'ihtiyac'
                ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700'
            }`}
          >
            <AlertTriangle size={15} />
            İhtiyaçlar
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {tab === 'on-basvuru' && <OnBasvuruTab onClose={onClose} onAdded={onAdded} />}
          {tab === 'ihtiyac' && <IhtiyacTab onClose={onClose} onAdded={onAdded} />}
        </div>
      </div>
    </RightDrawer>
  );
}

/* ── Ön Başvuru Tab ── */

function OnBasvuruTab({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const qc = useQueryClient();
  const { user } = useAuthContext();
  const isOrgAdmin = user?.role === 'ORG_ADMIN';
  const scope = isOrgAdmin ? 'NATIONAL' : user?.scope ?? 'NATIONAL';
  const showIlFilter = scope === 'NATIONAL';
  const showIlceFilter = scope === 'NATIONAL' || scope === 'CITY';
  const userIl = user?.il ?? '';
  const userIlce = user?.ilce ?? '';

  const [search, setSearch] = useState('');
  const [il, setIl] = useState('');
  const [ilce, setIlce] = useState('');
  const [mahalleKoy, setMahalleKoy] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');

  const effectiveIl = showIlFilter ? il : userIl;
  const effectiveIlce = showIlceFilter ? ilce : userIlce;

  const { data: yerlesimler } = useQuery({
    queryKey: ['geo', 'yerlesimler', effectiveIl, effectiveIlce],
    queryFn: () => getYerlesimler(effectiveIl, effectiveIlce),
    enabled: !!effectiveIl && !!effectiveIlce,
    staleTime: 60 * 60 * 1000,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['ziyaretler-secilebilir-on-basvuru', search, il, ilce, mahalleKoy],
    queryFn: () => listSecilebilirOnBasvurular({
      search: search || undefined,
      il: il || undefined,
      ilce: ilce || undefined,
      mahalle_koy: mahalleKoy || undefined,
    }),
  });

  const items = data?.items ?? [];
  const allSelected = items.length > 0 && items.every((it) => selected.has(it.id));

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(items.map((it) => it.id)));
  }

  const ekleMut = useMutation({
    mutationFn: (ids: string[]) => ekleOnBasvuruZiyaret(ids),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ziyaretler'] });
      qc.invalidateQueries({ queryKey: ['ziyaretler-secilebilir-on-basvuru'] });
      onAdded();
      onClose();
    },
    onError: (e: any) => setError(e.response?.data?.message ?? 'Bir hata oluştu'),
  });

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 space-y-2 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ad soyad ara…"
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {showIlFilter && (
            <select
              value={il}
              onChange={(e) => { setIl(e.target.value); setIlce(''); setMahalleKoy(''); }}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="">Tüm iller</option>
              {CITY_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          {showIlceFilter && (
            <select
              value={ilce}
              onChange={(e) => { setIlce(e.target.value); setMahalleKoy(''); }}
              disabled={showIlFilter && !il}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm disabled:opacity-50"
            >
              <option value="">Tüm ilçeler</option>
              {(il ? getCounties(il) : (user?.il ? getCounties(user.il) : [])).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}
          <select
            value={mahalleKoy}
            onChange={(e) => setMahalleKoy(e.target.value)}
            disabled={!effectiveIl || !effectiveIlce}
            className={`rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm disabled:opacity-50 ${
              !showIlFilter && !showIlceFilter ? 'col-span-2' : showIlFilter && showIlceFilter ? 'col-span-2' : ''
            }`}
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
        {items.length > 0 && (
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 pt-1">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} className="rounded" />
            Tümünü seç ({items.length})
          </label>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {error && <p className="rounded-md bg-red-50 dark:bg-red-900/20 px-3 py-2 text-sm text-red-600">{error}</p>}
        {isLoading && <p className="text-sm text-slate-400 text-center py-8">Yükleniyor…</p>}
        {!isLoading && items.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-8">Bekleyen ön başvuru bulunamadı.</p>
        )}
        {items.map((it) => <OnBasvuruRow key={it.id} item={it} checked={selected.has(it.id)} onToggle={() => toggle(it.id)} />)}
      </div>

      <div className="flex-shrink-0 border-t border-slate-200 dark:border-slate-800 px-4 py-3 bg-white dark:bg-slate-900 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500">{selected.size} seçili</span>
        <div className="flex gap-2">
          <button onClick={onClose} className="rounded-md border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">İptal</button>
          <button
            disabled={selected.size === 0 || ekleMut.isPending}
            onClick={() => ekleMut.mutate([...selected])}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {ekleMut.isPending ? 'Ekleniyor…' : `Listeme Ekle (${selected.size})`}
          </button>
        </div>
      </div>
    </div>
  );
}

function OnBasvuruRow({ item, checked, onToggle }: { item: SecilebilirOnBasvuru; checked: boolean; onToggle: () => void }) {
  return (
    <label className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
      checked
        ? 'border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-900/10'
        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
    }`}>
      <input type="checkbox" checked={checked} onChange={onToggle} className="mt-1 rounded" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.ad_soyad}</p>
        <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1"><MapPin size={11} />{item.il} / {item.ilce}{item.mahalle_koy ? ` / ${item.mahalle_koy}` : ''}</span>
          {item.telefon && <span className="flex items-center gap-1"><Phone size={11} />{item.telefon}</span>}
        </div>
        {item.adres && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{item.adres}</p>}
        {item.digerListelerde.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5 flex-wrap">
            <Users size={11} className="text-amber-500" />
            <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
              {item.digerListelerde.map((d) => d.userName ?? d.userCode).join(', ')} listesinde
            </span>
          </div>
        )}
      </div>
    </label>
  );
}

/* ── İhtiyaç Tab ── */

function IhtiyacTab({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const qc = useQueryClient();
  const { user } = useAuthContext();
  const isOrgAdmin = user?.role === 'ORG_ADMIN';
  const scope = isOrgAdmin ? 'NATIONAL' : user?.scope ?? 'NATIONAL';
  const showIlFilter = scope === 'NATIONAL';
  const showIlceFilter = scope === 'NATIONAL' || scope === 'CITY';
  const userIl = user?.il ?? '';
  const userIlce = user?.ilce ?? '';

  const [search, setSearch] = useState('');
  const [il, setIl] = useState('');
  const [ilce, setIlce] = useState('');
  const [mahalleKoy, setMahalleKoy] = useState('');
  const [kalemId, setKalemId] = useState('');
  // Seçilen ihtiyaçlar: kişi başına
  const [selectedByPerson, setSelectedByPerson] = useState<Record<string, Set<string>>>({});
  const [error, setError] = useState('');

  const effectiveIl = showIlFilter ? il : userIl;
  const effectiveIlce = showIlceFilter ? ilce : userIlce;

  const { data: yerlesimler } = useQuery({
    queryKey: ['geo', 'yerlesimler', effectiveIl, effectiveIlce],
    queryFn: () => getYerlesimler(effectiveIl, effectiveIlce),
    enabled: !!effectiveIl && !!effectiveIlce,
    staleTime: 60 * 60 * 1000,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['ziyaretler-secilebilir-ihtiyaclar', search, il, ilce, mahalleKoy, kalemId],
    queryFn: () => listSecilebilirIhtiyaclar({
      search: search || undefined,
      il: il || undefined,
      ilce: ilce || undefined,
      mahalle_koy: mahalleKoy || undefined,
      kalemId: kalemId || undefined,
    }),
  });

  const items = data?.items ?? [];

  // Tüm benzersiz kalemler (filtre dropdown için)
  const kalemOpts = useMemo(() => {
    const map = new Map<string, string>();
    for (const sahip of items) {
      for (const ih of sahip.ihtiyaclar) map.set(ih.kalem.id, ih.kalem.ad);
    }
    return [...map.entries()];
  }, [items]);

  function togglePersonIhtiyac(personId: string, ihtiyacId: string) {
    setSelectedByPerson((prev) => {
      const cur = new Set(prev[personId] ?? []);
      if (cur.has(ihtiyacId)) cur.delete(ihtiyacId); else cur.add(ihtiyacId);
      return { ...prev, [personId]: cur };
    });
  }

  function togglePersonAll(person: SecilebilirIhtiyacSahibi) {
    const cur = selectedByPerson[person.id] ?? new Set();
    const allIds = person.ihtiyaclar.map((i) => i.id);
    const all = allIds.every((id) => cur.has(id));
    setSelectedByPerson((prev) => ({
      ...prev,
      [person.id]: all ? new Set() : new Set(allIds),
    }));
  }

  const ekleMut = useMutation({
    mutationFn: async () => {
      // Her kişi için ayrı POST
      const entries = Object.entries(selectedByPerson).filter(([, ids]) => ids.size > 0);
      for (const [personId, ids] of entries) {
        await ekleIhtiyacZiyaret(personId, [...ids]);
      }
      return entries.length;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ziyaretler'] });
      qc.invalidateQueries({ queryKey: ['ziyaretler-secilebilir-ihtiyaclar'] });
      setSelectedByPerson({});
      onAdded();
      onClose();
    },
    onError: (e: any) => setError(e.response?.data?.message ?? 'Bir hata oluştu'),
  });

  const totalSelected = Object.values(selectedByPerson).reduce((acc, s) => acc + s.size, 0);

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 space-y-2 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
        <div className="grid grid-cols-2 gap-2">
          <div className="relative col-span-2">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ad soyad ara…"
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          {showIlFilter && (
            <select
              value={il}
              onChange={(e) => { setIl(e.target.value); setIlce(''); setMahalleKoy(''); }}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="">Tüm iller</option>
              {CITY_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          {showIlceFilter && (
            <select
              value={ilce}
              onChange={(e) => { setIlce(e.target.value); setMahalleKoy(''); }}
              disabled={showIlFilter && !il}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm disabled:opacity-50"
            >
              <option value="">Tüm ilçeler</option>
              {(il ? getCounties(il) : (user?.il ? getCounties(user.il) : [])).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}
          <select
            value={mahalleKoy}
            onChange={(e) => setMahalleKoy(e.target.value)}
            disabled={!effectiveIl || !effectiveIlce}
            className={`rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm disabled:opacity-50 ${
              !showIlFilter && !showIlceFilter ? 'col-span-2' : showIlFilter && showIlceFilter ? 'col-span-2' : ''
            }`}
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
          {kalemOpts.length > 0 && (
            <select
              value={kalemId}
              onChange={(e) => setKalemId(e.target.value)}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm col-span-2"
            >
              <option value="">Tüm kalemler (filtre uygulansa bile diğer ihtiyaçlar da görünür)</option>
              {kalemOpts.map(([id, ad]) => <option key={id} value={id}>{ad}</option>)}
            </select>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {error && <p className="rounded-md bg-red-50 dark:bg-red-900/20 px-3 py-2 text-sm text-red-600">{error}</p>}
        {isLoading && <p className="text-sm text-slate-400 text-center py-8">Yükleniyor…</p>}
        {!isLoading && items.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-8">Bekleyen ihtiyaç bulunamadı.</p>
        )}
        {items.map((person) => (
          <PersonGroup
            key={person.id}
            person={person}
            selected={selectedByPerson[person.id] ?? new Set()}
            onTogglePerson={() => togglePersonAll(person)}
            onToggleIhtiyac={(ihtiyacId) => togglePersonIhtiyac(person.id, ihtiyacId)}
          />
        ))}
      </div>

      <div className="flex-shrink-0 border-t border-slate-200 dark:border-slate-800 px-4 py-3 bg-white dark:bg-slate-900 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500">{totalSelected} ihtiyaç seçili</span>
        <div className="flex gap-2">
          <button onClick={onClose} className="rounded-md border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">İptal</button>
          <button
            disabled={totalSelected === 0 || ekleMut.isPending}
            onClick={() => ekleMut.mutate()}
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {ekleMut.isPending ? 'Ekleniyor…' : `Listeme Ekle (${totalSelected})`}
          </button>
        </div>
      </div>
    </div>
  );
}

function PersonGroup({
  person, selected, onTogglePerson, onToggleIhtiyac,
}: {
  person: SecilebilirIhtiyacSahibi;
  selected: Set<string>;
  onTogglePerson: () => void;
  onToggleIhtiyac: (id: string) => void;
}) {
  const allIds = person.ihtiyaclar.map((i) => i.id);
  const allSelected = allIds.length > 0 && allIds.every((id) => selected.has(id));

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={onTogglePerson}
          className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center flex-shrink-0 ${
            allSelected
              ? 'bg-emerald-600 border-emerald-600 text-white'
              : 'border-slate-300 dark:border-slate-600'
          }`}
        >
          {allSelected && <Check size={11} />}
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{person.ad_soyad}</p>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1"><MapPin size={11} />{person.il} / {person.ilce}{person.mahalle_koy ? ` / ${person.mahalle_koy}` : ''}</span>
            {person.telefon && <span className="flex items-center gap-1"><Phone size={11} />{person.telefon}</span>}
          </div>
          {person.adres && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">{person.adres}</p>}
        </div>
        <span className="text-[11px] text-slate-400">{person.ihtiyaclar.length} ihtiyaç</span>
      </div>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {person.ihtiyaclar.map((ih) => (
          <label key={ih.id} className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/30">
            <input
              type="checkbox"
              checked={selected.has(ih.id)}
              onChange={() => onToggleIhtiyac(ih.id)}
              className="rounded"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-slate-800 dark:text-slate-200">
                <span className="font-medium">{ih.kalem.ad}</span>
                <span className="text-xs text-slate-500 ml-1">({KATEGORI_LABELS[ih.kalem.kategori]})</span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {Number(ih.miktar)} {BIRIM_LABELS[ih.kalem.birim]}
              </p>
              {ih.digerListelerde.length > 0 && (
                <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5 flex items-center gap-1">
                  <Users size={10} />
                  {ih.digerListelerde.map((d) => d.userName ?? d.userCode).join(', ')} listesinde
                </p>
              )}
            </div>
          </label>
        ))}
      </div>
    </div>
  );
}
