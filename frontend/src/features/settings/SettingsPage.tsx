import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthContext } from '../auth/AuthContext';
import { useToast } from '../../components/shared/toast/ToastContext';
import { updateProfile, changePassword } from './services/settingsService';

const inputClass =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-50 aria-invalid:border-destructive';

// ─── Profile Form ────────────────────────────────────────────────────────────

const profileSchema = z.object({
  name: z.string().optional(),
  email: z.string().email('Geçerli bir e-posta girin'),
});
type ProfileValues = z.infer<typeof profileSchema>;

function ProfileForm() {
  const { user, updateUser } = useAuthContext();
  const toast = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? '', email: user?.email ?? '' },
  });

  async function onSubmit(values: ProfileValues) {
    try {
      const updated = await updateProfile({ name: values.name || undefined, email: values.email });
      updateUser(updated);
      toast('Profil güncellendi.', 'success');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Güncelleme başarısız.';
      toast(msg, 'error');
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-1">
        <label htmlFor="name" className="text-sm font-medium">Ad Soyad</label>
        <input
          id="name"
          type="text"
          {...register('name')}
          className={inputClass}
          placeholder="Ahmet Yılmaz"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="email" className="text-sm font-medium">E-posta</label>
        <input
          id="email"
          type="email"
          aria-invalid={!!errors.email}
          {...register('email')}
          className={inputClass}
        />
        {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting || !isDirty}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
      </div>
    </form>
  );
}

// ─── Password Form ────────────────────────────────────────────────────────────

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Mevcut şifre zorunludur'),
    newPassword: z.string().min(8, 'Yeni şifre en az 8 karakter olmalıdır'),
    confirm: z.string().min(1, 'Şifre onayı zorunludur'),
  })
  .refine((d) => d.newPassword === d.confirm, {
    path: ['confirm'],
    message: 'Şifreler eşleşmiyor',
  });
type PasswordValues = z.infer<typeof passwordSchema>;

function PasswordForm() {
  const toast = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema) });

  async function onSubmit(values: PasswordValues) {
    try {
      await changePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword });
      toast('Şifre başarıyla değiştirildi.', 'success');
      reset();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Şifre değiştirme başarısız.';
      toast(msg, 'error');
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-1">
        <label htmlFor="currentPassword" className="text-sm font-medium">Mevcut Şifre</label>
        <input
          id="currentPassword"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.currentPassword}
          {...register('currentPassword')}
          className={inputClass}
          placeholder="••••••••"
        />
        {errors.currentPassword && <p className="text-xs text-destructive">{errors.currentPassword.message}</p>}
      </div>

      <div className="space-y-1">
        <label htmlFor="newPassword" className="text-sm font-medium">Yeni Şifre</label>
        <input
          id="newPassword"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.newPassword}
          {...register('newPassword')}
          className={inputClass}
          placeholder="Minimum 8 karakter"
        />
        {errors.newPassword && <p className="text-xs text-destructive">{errors.newPassword.message}</p>}
      </div>

      <div className="space-y-1">
        <label htmlFor="confirm" className="text-sm font-medium">Yeni Şifre (Tekrar)</label>
        <input
          id="confirm"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.confirm}
          {...register('confirm')}
          className={inputClass}
          placeholder="••••••••"
        />
        {errors.confirm && <p className="text-xs text-destructive">{errors.confirm.message}</p>}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? 'Değiştiriliyor…' : 'Şifreyi Değiştir'}
        </button>
      </div>
    </form>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8 p-6 md:p-8">
      <h1 className="text-2xl font-bold">Ayarlar</h1>

      <section className="rounded-lg border bg-card p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold">Profil Bilgileri</h2>
        <ProfileForm />
      </section>

      <section className="rounded-lg border bg-card p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold">Şifre Değiştir</h2>
        <PasswordForm />
      </section>
    </div>
  );
}
