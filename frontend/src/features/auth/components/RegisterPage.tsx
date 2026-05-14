import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthContext } from '../AuthContext';

const schema = z.object({
  name: z.string().optional(),
  email: z.string().email('Geçerli bir e-posta girin'),
  password: z.string().min(8, 'Şifre en az 8 karakter olmalıdır'),
});

type FormValues = z.infer<typeof schema>;

const inputClass =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:ring-offset-2 aria-invalid:border-destructive';

export default function RegisterPage() {
  const { register: registerUser } = useAuthContext();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    try {
      await registerUser(values.email, values.password, values.name || undefined);
      navigate('/', { replace: true });
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string; errors?: { field: string; message: string }[] } } };
      const fieldErrors = apiErr?.response?.data?.errors;
      if (fieldErrors?.length) {
        fieldErrors.forEach(({ field, message }) => {
          if (field === 'email' || field === 'password' || field === 'name') {
            setError(field, { message });
          }
        });
      } else {
        setError('root', { message: apiErr?.response?.data?.message ?? 'Kayıt başarısız.' });
      }
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight">Hesap Oluştur</h1>
          <p className="mt-1 text-sm text-muted-foreground">Ücretsiz başlayın</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {errors.root && (
            <div className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {errors.root.message}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="name" className="text-sm font-medium">
              Ad Soyad <span className="text-muted-foreground">(isteğe bağlı)</span>
            </label>
            <input
              id="name"
              type="text"
              autoComplete="name"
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
              autoComplete="email"
              aria-invalid={!!errors.email}
              {...register('email')}
              className={inputClass}
              placeholder="ornek@email.com"
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="password" className="text-sm font-medium">Şifre</label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              {...register('password')}
              className={inputClass}
              placeholder="Minimum 8 karakter"
            />
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Hesap oluşturuluyor…' : 'Kayıt Ol'}
          </button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Zaten hesabınız var mı?{' '}
          <Link to="/login" className="font-medium underline underline-offset-4 hover:text-foreground">
            Giriş Yap
          </Link>
        </p>
      </div>
    </div>
  );
}
