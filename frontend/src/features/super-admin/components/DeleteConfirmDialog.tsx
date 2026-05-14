import { useState, useEffect } from 'react';
import Modal from '../../../components/shared/Modal';
import { useToast } from '../../../components/shared/toast/ToastContext';
import { deleteUser } from '../services/superAdminService';
import type { User } from '../../../types';

interface DeleteConfirmDialogProps {
  user: User | null;
  onClose: () => void;
  onSuccess: (id: string) => void;
}

export default function DeleteConfirmDialog({ user, onClose, onSuccess }: DeleteConfirmDialogProps) {
  const toast = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (user) setIsDeleting(false);
  }, [user]);

  async function handleDelete() {
    if (!user) return;
    setIsDeleting(true);
    try {
      await deleteUser(user.id);
      toast('Kullanıcı silindi.', 'success');
      onSuccess(user.id);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Silme işlemi başarısız.';
      toast(msg, 'error');
      setIsDeleting(false);
    }
  }

  return (
    <Modal open={user !== null} onClose={onClose} title="Kullanıcıyı Sil">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{user?.name ?? user?.userCode}</span> adlı
          kullanıcıyı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
        </p>
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="rounded-md border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50"
          >
            İptal
          </button>
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isDeleting ? 'Siliniyor…' : 'Evet, Sil'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
