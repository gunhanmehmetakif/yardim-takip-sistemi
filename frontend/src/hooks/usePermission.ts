import { useAuthContext } from '../features/auth/AuthContext';

export interface PermissionResult {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

const FULL_ACCESS: PermissionResult = { canView: true, canCreate: true, canEdit: true, canDelete: true };
const NO_ACCESS: PermissionResult = { canView: false, canCreate: false, canEdit: false, canDelete: false };

export function usePermission(page: string): PermissionResult {
  const { user } = useAuthContext();
  if (!user) return NO_ACCESS;
  if (user.role !== 'ORG_USER') return FULL_ACCESS;
  const perm = user.permissions?.find((p) => p.page === page);
  if (!perm) return NO_ACCESS;
  return { canView: perm.canView, canCreate: perm.canCreate, canEdit: perm.canEdit, canDelete: perm.canDelete };
}
