import { useId } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getYerlesimler } from '../../services/geoService';

export const MAHALLE_KOY_LISTEDE_YOK = 'Listede yok';

interface Props {
  il: string;
  ilce: string;
  value: string;
  onChange: (val: string) => void;
  error?: string;
  className?: string;
  placeholder?: string;
}

export default function MahalleKoySelect({
  il, ilce, value, onChange, error, className, placeholder,
}: Props) {
  const listId = useId();
  const enabled = !!il && !!ilce;

  const { data, isLoading } = useQuery({
    queryKey: ['geo', 'yerlesimler', il, ilce],
    queryFn: () => getYerlesimler(il, ilce),
    enabled,
    staleTime: 60 * 60 * 1000,
  });

  const items = data ?? [];
  const baseCls = `w-full rounded-md border bg-white dark:bg-slate-900 px-3 py-2 text-sm disabled:opacity-40 ${
    error ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'
  } ${className ?? ''}`;

  const placeholderText = !enabled
    ? '— Önce il ve ilçe seçin —'
    : isLoading
    ? 'Yükleniyor…'
    : placeholder ?? 'Yazıp arayın veya listeden seçin';

  return (
    <>
      <input
        list={listId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={!enabled || isLoading}
        placeholder={placeholderText}
        className={baseCls}
        autoComplete="off"
      />
      <datalist id={listId}>
        <option value={MAHALLE_KOY_LISTEDE_YOK} label="(Listede yoksa seçin)" />
        {items.map((y) => (
          <option
            key={`${y.tur}-${y.ad}`}
            value={y.ad}
            label={y.tur === 'koy' ? `${y.ad} (köy)` : y.ad}
          />
        ))}
      </datalist>
    </>
  );
}
