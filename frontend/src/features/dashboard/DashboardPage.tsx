import { useAuthContext } from '../auth/AuthContext';
import { MapPin, Building2, ShieldOff, FileText, BarChart3, Lock } from 'lucide-react';
import type { UserPermission } from '../../types';

const SCOPE_LABELS = {
  NATIONAL: 'Tüm Türkiye',
  CITY: 'Şehir',
  DISTRICT: 'İlçe',
} as const;

const SCOPE_COLOR = {
  NATIONAL: 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  CITY: 'bg-violet-50 dark:bg-violet-950 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
  DISTRICT: 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
} as const;

interface ModuleCard {
  key: string;
  label: string;
  description: string;
  Icon: React.ElementType;
  href?: string;
}

const ALL_MODULES: ModuleCard[] = [
  {
    key: 'basvurular',
    label: 'Başvurular',
    description: 'Yardım başvurularını görüntüleyin ve yönetin.',
    Icon: FileText,
    href: '/basvurular',
  },
  {
    key: 'raporlar',
    label: 'Raporlar',
    description: 'İstatistik ve analiz raporlarına erişin.',
    Icon: BarChart3,
    href: '/raporlar',
  },
];

function permFor(permissions: UserPermission[], key: string) {
  return permissions.find((p) => p.page === key);
}

export default function DashboardPage() {
  const { user } = useAuthContext();

  const permissions = user?.permissions ?? [];
  const scope = user?.scope ?? 'NATIONAL';
  const scopeLabel =
    scope === 'CITY' && user?.il
      ? user.il
      : scope === 'DISTRICT' && user?.il && user?.ilce
      ? `${user.il} / ${user.ilce}`
      : SCOPE_LABELS[scope];

  const accessibleModules = ALL_MODULES.filter((m) => permFor(permissions, m.key)?.canView);
  const lockedModules = ALL_MODULES.filter((m) => !permFor(permissions, m.key)?.canView);

  return (
    <div className="min-h-full p-6 md:p-8 space-y-8">
      {/* Karşılama */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              Hoş geldiniz{user?.name ? `, ${user.name}` : ''}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Kullanıcı kodunuz: <span className="font-mono font-semibold text-foreground">{user?.userCode}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {user?.organization && (
              <span className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-sm font-medium">
                <Building2 size={13} className="text-muted-foreground" />
                {user.organization.name}
              </span>
            )}
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${SCOPE_COLOR[scope]}`}>
              <MapPin size={13} />
              {scopeLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Erişilebilir Modüller */}
      {accessibleModules.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">Modülleriniz</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {accessibleModules.map((mod) => {
              const perm = permFor(permissions, mod.key)!;
              return (
                <div
                  key={mod.key}
                  className="group relative rounded-xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-md cursor-pointer"
                  onClick={() => mod.href && (window.location.href = mod.href)}
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <mod.Icon size={20} className="text-primary" />
                  </div>
                  <h3 className="font-semibold">{mod.label}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{mod.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {perm.canView && <Chip label="Görüntüle" />}
                    {perm.canCreate && <Chip label="Ekle" />}
                    {perm.canEdit && <Chip label="Düzenle" />}
                    {perm.canDelete && <Chip label="Sil" />}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Kilitli Modüller */}
      {lockedModules.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-muted-foreground">
            {accessibleModules.length === 0 ? 'Modüller' : 'Erişiminiz Olmayan Modüller'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lockedModules.map((mod) => (
              <div
                key={mod.key}
                className="relative rounded-xl border bg-card/50 p-5 opacity-60"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                  <mod.Icon size={20} className="text-muted-foreground" />
                </div>
                <h3 className="font-semibold text-muted-foreground">{mod.label}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{mod.description}</p>
                <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Lock size={11} />
                  Erişim yetkiniz yok
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Hiç yetki yoksa */}
      {permissions.length === 0 && (
        <div className="rounded-xl border border-dashed bg-card p-10 text-center">
          <ShieldOff size={32} className="mx-auto mb-3 text-muted-foreground" />
          <h3 className="font-semibold">Henüz yetki atanmadı</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Kurum yöneticinizle iletişime geçin.
          </p>
        </div>
      )}
    </div>
  );
}

function Chip({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
      {label}
    </span>
  );
}
