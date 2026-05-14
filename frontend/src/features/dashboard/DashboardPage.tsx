import { useAuth } from '../auth/hooks/useAuth';

const METRIC_CARDS = [
  { label: 'Toplam Kullanıcı', value: '—' },
  { label: 'Aktif Oturum', value: '—' },
  { label: 'Bu Ay Kayıt', value: '—' },
];

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Hoş geldin{user?.name ? `, ${user.name}` : ''} 👋
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          İşte projenize genel bir bakış.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {METRIC_CARDS.map(({ label, value }) => (
          <div
            key={label}
            className="rounded-lg border bg-card p-5 shadow-sm"
          >
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-3xl font-bold">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
