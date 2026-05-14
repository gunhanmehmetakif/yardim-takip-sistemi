import type { AuthPayload } from '../middlewares/auth';

export function geoWhere(user: AuthPayload): Record<string, unknown> {
  if (user.role === 'SUPER_ADMIN') return {};

  const base: Record<string, unknown> = { organizationId: user.organizationId };

  if (user.role === 'ORG_ADMIN') return base;

  if (user.scope === 'CITY') return { ...base, il: user.il };
  if (user.scope === 'DISTRICT') return { ...base, il: user.il, ilce: user.ilce };

  return base; // NATIONAL
}
