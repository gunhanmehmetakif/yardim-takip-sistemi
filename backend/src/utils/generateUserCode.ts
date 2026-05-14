import prisma from '../config/prisma';

export async function generateUserCode(): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const code = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
    const existing = await prisma.user.findUnique({ where: { userCode: code } });
    if (!existing) return code;
  }
  throw new Error('Benzersiz kullanıcı kodu üretilemedi');
}
