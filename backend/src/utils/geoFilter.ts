import type { AuthPayload } from '../middlewares/auth';
import { AppError } from './AppError';

export function geoWhere(user: AuthPayload): Record<string, unknown> {
  if (user.role === 'SUPER_ADMIN') return {};

  const base: Record<string, unknown> = { organizationId: user.organizationId };

  if (user.role === 'ORG_ADMIN') return base;

  if (user.scope === 'CITY') return { ...base, il: user.il };
  if (user.scope === 'DISTRICT') return { ...base, il: user.il, ilce: user.ilce };

  return base; // NATIONAL
}

/**
 * Yazma (create/update) işlemlerinde kullanıcının yetki kapsamı dışındaki
 * konuma kayıt eklemesini engeller. SUPER_ADMIN ve ORG_ADMIN serbesttir.
 */
export function assertGeoScope(
  user: AuthPayload,
  input: { il?: string | null; ilce?: string | null },
): void {
  if (user.role === 'SUPER_ADMIN' || user.role === 'ORG_ADMIN') return;
  if (user.scope === 'NATIONAL' || !user.scope) return;

  if (user.scope === 'CITY') {
    if (input.il && input.il !== user.il) {
      throw new AppError(403, 'Yalnızca yetki kapsamınızdaki il için kayıt ekleyebilirsiniz');
    }
  } else if (user.scope === 'DISTRICT') {
    if (input.il && input.il !== user.il) {
      throw new AppError(403, 'Yalnızca yetki kapsamınızdaki il için kayıt ekleyebilirsiniz');
    }
    if (input.ilce && input.ilce !== user.ilce) {
      throw new AppError(403, 'Yalnızca yetki kapsamınızdaki ilçe için kayıt ekleyebilirsiniz');
    }
  }
}
