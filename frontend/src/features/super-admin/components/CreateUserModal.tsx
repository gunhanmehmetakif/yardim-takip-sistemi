import { useState, type FormEvent } from 'react';
import Modal from '../../../components/shared/Modal';
import { useToast } from '../../../components/shared/toast/ToastContext';
import { createUser } from '../services/superAdminService';
import type { User, Role } from '../../../types';

interface CreateUserModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (created: User) => void;
}

const ROLES: { value: Role; label: string }[] = [
  { value: 'USER', label: 'Kullanıcı' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'SUPER_ADMIN', label: 'Süper Admin' },
];

const inputClass =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-50';

export default function CreateUserModal({ open, onClose, onSuccess }: CreateUserModalProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('USER');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function reset() {
    setName('');
    setEmail('');
    setPassword('');
    setRole('USER');
  }

  function handleClose() {
    reset();
    onClose();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const created = await createUser({ email, password, name: name || undefined, role });
      toast('Kullanıcı oluşturuldu.', 'success');
      reset();
      onSuccess(created);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Kullanıcı oluşturulamadı.';
      toast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={handleClose} title="Yeni Kullanıcı Oluştur">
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
          <label className="text-sm font-medium">E-posta <span className="text-destructive">*</span></label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            placeholder="ornek@email.com"
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">Şifre <span className="text-destructive">*</span></label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            placeholder="En az 8 karakter"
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
            onClick={handleClose}
            className="rounded-md border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
          >
            İptal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isSubmitting ? 'Oluşturuluyor…' : 'Oluştur'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
