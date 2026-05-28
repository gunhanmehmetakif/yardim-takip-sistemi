import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { generateUserCode } from '../../utils/generateUserCode';
import type { LoginInput, SetupInput } from './schema';
import type { AuthPayload } from '../../middlewares/auth';

function signAccessToken(payload: Omit<AuthPayload, never>): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

function signRefreshToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

function parseDurationMs(duration: string): number {
  const match = duration.match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const value = parseInt(match[1], 10);
  const units: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return value * units[match[2]];
}

function refreshExpiresAt(): Date {
  return new Date(Date.now() + parseDurationMs(env.JWT_REFRESH_EXPIRES_IN));
}

const userSelect = {
  id: true,
  userCode: true,
  name: true,
  role: true,
  isActive: true,
  createdAt: true,
  organizationId: true,
  organization: { select: { id: true, name: true, slug: true } },
  scope: true,
  il: true,
  ilce: true,
  permissions: {
    select: { page: true, canView: true, canCreate: true, canEdit: true, canDelete: true },
  },
};

export async function setup(input: SetupInput) {
  const count = await prisma.user.count();
  if (count > 0) throw new AppError(403, 'Kurulum zaten tamamlandı');

  const userCode = await generateUserCode();
  const hashed = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: { userCode, password: hashed, name: input.name, role: 'SUPER_ADMIN' },
    select: userSelect,
  });

  return { userCode: user.userCode, message: 'SUPER_ADMIN oluşturuldu. Kodunuzu saklayın.' };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { userCode: input.userCode },
    select: { ...userSelect, password: true },
  });
  if (!user || !user.isActive) throw new AppError(401, 'Geçersiz kullanıcı kodu veya şifre');

  const valid = await bcrypt.compare(input.password, user.password);
  if (!valid) throw new AppError(401, 'Geçersiz kullanıcı kodu veya şifre');

  const payload: AuthPayload = {
    sub: user.id,
    role: user.role,
    organizationId: user.organizationId ?? undefined,
    scope: user.scope,
    il: user.il ?? undefined,
    ilce: user.ilce ?? undefined,
  };

  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(user.id);

  await prisma.refreshToken.create({
    data: { token: refreshToken, userId: user.id, expiresAt: refreshExpiresAt() },
  });

  const { password: _, ...safeUser } = user;
  return { accessToken, refreshToken, user: safeUser };
}

export async function refresh(token: string) {
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(token, env.JWT_REFRESH_SECRET) as jwt.JwtPayload;
  } catch {
    throw new AppError(401, 'Geçersiz veya süresi dolmuş refresh token');
  }

  const stored = await prisma.refreshToken.findUnique({ where: { token } });
  if (!stored || stored.expiresAt < new Date()) {
    throw new AppError(401, 'Refresh token bulunamadı veya süresi doldu');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub as string },
    select: userSelect,
  });
  if (!user || !user.isActive) throw new AppError(401, 'Kullanıcı bulunamadı veya pasif');

  const { count } = await prisma.refreshToken.deleteMany({ where: { token } });
  if (count === 0) throw new AppError(401, 'Refresh token zaten kullanılmış');

  const newRefreshToken = signRefreshToken(user.id);
  await prisma.refreshToken.create({
    data: { token: newRefreshToken, userId: user.id, expiresAt: refreshExpiresAt() },
  });

  const accessPayload: AuthPayload = {
    sub: user.id,
    role: user.role,
    organizationId: user.organizationId ?? undefined,
    scope: user.scope,
    il: user.il ?? undefined,
    ilce: user.ilce ?? undefined,
  };

  const accessToken = signAccessToken(accessPayload);
  return { accessToken, refreshToken: newRefreshToken };
}

export async function logout(token: string) {
  await prisma.refreshToken.deleteMany({ where: { token } });
}
