import prisma from '../config/prisma';

interface UserSnapshot {
  id: string;
  name: string | null;
  userCode: string;
  role: string;
  organizationId?: string | null;
}

export type ActivityAction = 'DELETE' | 'RESTORE' | 'ACTIVATE' | 'DEACTIVATE';

export async function logUserAction(
  actionType: ActivityAction,
  target: UserSnapshot,
  performer: UserSnapshot,
) {
  await prisma.userActivityLog.create({
    data: {
      actionType,
      targetUserId: target.id,
      targetName: target.name ?? target.userCode,
      targetUserCode: target.userCode,
      targetRole: target.role,
      performedById: performer.id,
      performedByName: performer.name ?? performer.userCode,
      performedByCode: performer.userCode,
      performedByRole: performer.role,
      organizationId: target.organizationId ?? performer.organizationId ?? null,
    },
  });
}
