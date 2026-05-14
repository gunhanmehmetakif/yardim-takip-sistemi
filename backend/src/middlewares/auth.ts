import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role, GeoScope } from '@prisma/client';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

export interface AuthPayload {
  sub: string;
  role: Role;
  organizationId?: string;
  scope?: GeoScope;
  il?: string;
  ilce?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new AppError(401, 'Kimlik doğrulama gerekli'));
  }

  const token = header.slice(7);
  try {
    req.user = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    next();
  } catch {
    next(new AppError(401, 'Geçersiz veya süresi dolmuş token'));
  }
}

export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, 'Kimlik doğrulama gerekli'));
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'Bu işlem için yetkiniz yok'));
    }
    next();
  };
}
