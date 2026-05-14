import { useAuthContext } from '../auth/AuthContext';

export default function OrgAdminDashboardPage() {
  const { user } = useAuthContext();

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-bold">Kurum Yönetim Paneli</h1>
      <p className="text-sm text-muted-foreground">
        Hoşgeldiniz, <span className="font-medium text-foreground">{user?.name ?? user?.userCode}</span>.
        Sol menüden kullanıcılarınızı yönetebilirsiniz.
      </p>
    </div>
  );
}
