import { useState, useEffect, type FormEvent } from 'react';
import Modal from '../../../components/shared/Modal';
import { useToast } from '../../../components/shared/toast/ToastContext';
import { updateUser } from '../services/superAdminService';
import type { User, Role } from '../../../types';

interface EditUserModalProps {
  user: User | null;
  onClose: () => void;
  onSuccess: (updated: User) => void;
}

const ROLES: { value: Role; label: string }[] = [
  { value: 'USER', label: 'Kullanıcı' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'SUPER_ADMIN', label: 'Süper Admin' },
];

const inputClass =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-50';

export default function EditUserModal({ user, onClose, onSuccess }: EditUserModalProps) {
  const toast = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [role, setRole] = useState<Role>(user?.role ?? 'USER');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setName(user?.name ?? '');
    setEmail(user?.email ?? '');
    setRole(user?.role ?? 'USER');
  }, [user]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setIsSubmitting(true);
    try {
      const updated = await updateUser(user.id, { name: name || undefined, email, role });
      toast('Kullanıcı güncellendi.', 'success');
      onSuccess(updated);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Güncelleme başarısız.';
      toast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal open={user !== null} onClose={onClose} title="Kullanıcıyı Düzenle">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="text-sm font-medium">Ad Soyad</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            placeholder="Ad Soyad"
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">E-posta</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">Rol</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            className={inputClass}
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
          >
            İptal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isSubmitting ? 'Kaydediliyor…' : 'Kaydet'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
