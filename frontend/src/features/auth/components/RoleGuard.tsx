import { Navigate, Outlet } from 'react-router-dom';
import type { Role } from '../../../types';
import { useAuthContext } from '../AuthContext';

interface RoleGuardProps {
  role: Role;
  redirectTo?: string;
}

export default function RoleGuard({ role, redirectTo = '/' }: RoleGuardProps) {
  const { user } = useAuthContext();
  return user?.role === role ? <Outlet /> : <Navigate to={redirectTo} replace />;
}
