import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthContext } from '../AuthContext';

const schema = z.object({
  userCode: z.string().length(6, 'Kullanıcı kodu 6 haneli olmalıdır').regex(/^\d{6}$/, 'Sadece rakam giriniz'),
  password: z.string().min(1, 'Şifre zorunludur'),
});

type FormValues = z.infer<typeof schema>;

const inputClass =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:ring-offset-2 aria-invalid:border-destructive';

export default function LoginPage() {
  const { login } = useAuthContext();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    try {
      const user = await login(values.userCode, values.password);
      if (user.role === 'SUPER_ADMIN') navigate('/super-admin', { replace: true });
      else if (user.role === 'ORG_ADMIN') navigate('/org-admin', { replace: true });
      else navigate('/', { replace: true });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Giriş başarısız. Bilgilerinizi kontrol edin.';
      setError('root', { message: msg });
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight">Giriş Yap</h1>
          <p className="mt-1 text-sm text-muted-foreground">Kullanıcı kodunuz ve şifrenizle giriş yapın</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {errors.root && (
            <div className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {errors.root.message}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="userCode" className="text-sm font-medium">Kullanıcı Kodu</label>
            <input
              id="userCode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              autoComplete="username"
              aria-invalid={!!errors.userCode}
              {...register('userCode')}
              className={inputClass}
              placeholder="000000"
            />
            {errors.userCode && (
              <p className="text-xs text-destructive">{errors.userCode.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="password" className="text-sm font-medium">Şifre</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              {...register('password')}
              className={inputClass}
              placeholder="••••••••"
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
            {isSubmitting ? 'Giriş yapılıyor…' : 'Giriş Yap'}
          </button>
        </form>
      </div>
    </div>
  );
}
