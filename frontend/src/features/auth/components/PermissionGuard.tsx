import { Navigate, Outlet } from 'react-router-dom';
import { useAuthContext } from '../AuthContext';

interface PermissionGuardProps {
  page: string;
  redirectTo?: string;
}

export default function PermissionGuard({ page, redirectTo = '/' }: PermissionGuardProps) {
  const { user } = useAuthContext();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'ORG_USER') return <Outlet />;
  const perm = user.permissions?.find((p) => p.page === page);
  if (!perm?.canView) return <Navigate to={redirectTo} replace />;
  return <Outlet />;
}
