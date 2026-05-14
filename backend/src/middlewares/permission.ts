import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import prisma from '../config/prisma';
import { AppError } from '../utils/AppError';

type PermAction = 'canView' | 'canCreate' | 'canEdit' | 'canDelete';

export function requirePermission(page: string, action: PermAction) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, 'Kimlik doğrulama gerekli'));

    // SUPER_ADMIN ve ORG_ADMIN her zaman geçer
    if (req.user.role === Role.SUPER_ADMIN || req.user.role === Role.ORG_ADMIN) {
      return next();
    }

    const perm = await prisma.userPermission.findUnique({
      where: { userId_page: { userId: req.user.sub, page } },
    });

    if (!perm || !perm[action]) {
      return next(new AppError(403, 'Bu işlem için yetkiniz yok'));
    }

    next();
  };
}
