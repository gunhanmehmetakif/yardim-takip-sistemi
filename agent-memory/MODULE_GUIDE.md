# Backend Module Guide

Bu belge, projeye yeni bir backend modülü (yeni endpoint grubu + DB tablosu) eklerken tek referans kaynağıdır. Kod yazmaya başlamadan önce baştan sona oku.

> **KRİTİK — permission seed adımını atlama.**
> Geçmiş oturumlarda migration içindeki permission seed atlandı. Sonuç: modülün sidebar linki ve tüm aksiyon butonları her kullanıcı için görünmez oldu çünkü `/auth/me` o sayfa için hiç permission döndürmedi. Düzeltmek için ek migration gerekti. Tekrarlama.

---

## Adım Sırası

Sırayla çalıştır. Atlama, sıra değiştirme veya birleştirme yapma.

1. **Kullanıcı onayı al** — yeni modül her zaman DB şeması değişikliği içerir. `CLAUDE.md § Zorunlu Kurallar` gereği herhangi bir dosya yazmadan önce kullanıcının açık onayı gerekir.
2. `prisma/schema.prisma` dosyasına yeni model(ler)i ekle.
3. `npx prisma migrate dev --name <migration-adi>` çalıştır.
4. `npx prisma generate` çalıştır.
5. **Permission seed migration'ını yaz** — ayrı bir seed script veya migration sonrası Prisma ile.
6. `backend/src/modules/<feature>/` altında dört dosyayı oluştur: `route.ts`, `controller.ts`, `service.ts`, `schema.ts`.
7. `backend/src/routes/index.ts` dosyasına route'u kaydet.
8. Sunucuyu yeniden başlat ve doğrulama listesini çalıştır.
9. `agent-memory/CHANGELOG.md` güncelle.

---

## 1. Prisma Schema

Dosya: `prisma/schema.prisma`

```prisma
model ResourceAdi {
  id             String   @id @default(cuid())
  organizationId String
  alanAdi        String

  // Enum kullanımı
  durum          Durum    @default(AKTIF)

  // Timestamps
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  // İlişkiler
  organization   Organization @relation(fields: [organizationId], references: [id])

  // Unique constraint — örn. TC kurum içinde benzersiz
  @@unique([tc_kimlik, organizationId])

  // İndeks
  @@index([organizationId])
}

enum Durum {
  AKTIF
  PASIF
  BEKLEMEDE
}
```

**Kolon kuralları:**

| Durum | Prisma yazımı |
|---|---|
| Primary key | `@id @default(cuid())` |
| Timestamps | `@default(now())` / `@updatedAt` |
| Nullable alan | `String?` (soru işareti) |
| FK zorunlu | `String` + `@relation(...)` |
| Kurum içi unique | `@@unique([alan, organizationId])` |
| Soft-delete | `isActive Boolean @default(true)` |
| Para / miktar | `Decimal` (Float değil) |

Schema değiştirildikten sonra her zaman `prisma:generate` ve `prisma:migrate` çalıştır.

---

## 2. Permission Seed

Her modülün yetki ihtiyacı farklıdır — seed yazılmadan önce aşağıdaki tabloyu modüle göre doldur ve kullanıcıya göster, onay al:

### Adım 1 — Modüle özel yetki kararını belirle

Yeni modül eklenirken Claude şu tabloyu doldurur ve kullanıcıya sorar:

```
Sayfa: <resource>

| Yetki     | ORG_ADMIN | ORG_USER |
|-----------|-----------|----------|
| canView   |     ?     |    ?     |
| canCreate |     ?     |    ?     |
| canEdit   |     ?     |    ?     |
| canDelete |     ?     |    ?     |

Bu yetki dağılımını onaylıyor musun?
```

Kullanıcı onaylamadan seed yazma.

### Adım 2 — Seed script'i onaylanan yetkilerle yaz

`backend/src/modules/<feature>/seed.ts`:

```ts
import { prisma } from '../../lib/prisma';

// Her modül için bu tablo onaydan sonra doldurulur — sabit kodlama yapma
const PERMISSIONS = {
  ORG_ADMIN: { canView: true, canCreate: true, canEdit: true, canDelete: true },
  ORG_USER:  { canView: true, canCreate: false, canEdit: false, canDelete: false },
  // Örnek alternatifler:
  // Sadece görüntüleme modülü → ORG_USER: { canView: true, canCreate: false, canEdit: false, canDelete: false }
  // Herkes ekleyebilir       → ORG_USER: { canView: true, canCreate: true,  canEdit: false, canDelete: false }
  // Sadece ORG_ADMIN erişir  → ORG_USER: { canView: false, canCreate: false, canEdit: false, canDelete: false }
};

async function seedPermissions() {
  const users = await prisma.user.findMany({
    where: {
      role: { in: ['ORG_ADMIN', 'ORG_USER'] },
      isActive: true,
    },
    select: { id: true, role: true },
  });

  const permissions = users
    .filter((u) => u.role in PERMISSIONS)
    .map((user) => ({
      userId: user.id,
      page: '<resource>',
      ...PERMISSIONS[user.role as keyof typeof PERMISSIONS],
    }));

  await prisma.userPermission.createMany({
    data: permissions,
    skipDuplicates: true,  // idempotent — iki kez çalışsa sorun olmaz
  });

  console.log(`Permission seed tamamlandı: ${permissions.length} kayıt`);
}

seedPermissions()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

Çalıştır: `npx ts-node src/modules/<feature>/seed.ts`

### Yaygın yetki kalıpları

| Modül tipi | ORG_ADMIN | ORG_USER |
|---|---|---|
| Hassas veri (kişisel bilgi, finans) | Tam yetki | Sadece view |
| Operasyonel kayıt (başvuru, randevu) | Tam yetki | view + create |
| Ortak çalışma (not, görev) | Tam yetki | view + create + edit |
| Yönetim ekranı (ayarlar, tanımlar) | Tam yetki | Erişim yok |

> Şüphe durumunda kısıtlı başla — sonradan yetki vermek, verilen yetkiyi geri almaktan her zaman daha kolaydır.

---

## 3. Modül Dosya Yapısı

```
backend/src/modules/<feature>/
  ├── route.ts        — Express router
  ├── controller.ts   — Request/response (iş mantığı yok)
  ├── service.ts      — Tüm DB çağrıları burada
  └── schema.ts       — Zod validasyon şemaları
```

---

## 4. Schema (Zod)

Dosya: `backend/src/modules/<feature>/schema.ts`

```ts
import { z } from 'zod';

export const createSchema = z.object({
  alanAdi: z.string().min(1, 'Alan adı gerekli').max(100),
  durum: z.enum(['AKTIF', 'PASIF', 'BEKLEMEDE']).optional(),
});

export const updateSchema = createSchema.partial();

export const listQuerySchema = z.object({
  search: z.string().optional(),
  durum: z.enum(['AKTIF', 'PASIF', 'BEKLEMEDE']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateInput = z.infer<typeof createSchema>;
export type UpdateInput = z.infer<typeof updateSchema>;
export type ListQuery  = z.infer<typeof listQuerySchema>;
```

---

## 5. Service

Dosya: `backend/src/modules/<feature>/service.ts`

```ts
import { prisma } from '../../lib/prisma';
import { geoWhere } from '../../utils/geoFilter';
import { AppError } from '../../utils/AppError';
import type { User } from '@prisma/client';
import type { CreateInput, UpdateInput, ListQuery } from './schema';

export async function list(user: User, query: ListQuery) {
  const { search, durum, page, limit } = query;
  const skip = (page - 1) * limit;

  const where = {
    organizationId: user.organizationId!,   // cross-tenant sızmasını engelle
    ...geoWhere(user),                       // coğrafi kapsam filtresi
    ...(durum && { durum }),
    ...(search && {
      alanAdi: { contains: search, mode: 'insensitive' as const },
    }),
  };

  const [items, total] = await prisma.$transaction([
    prisma.resourceAdi.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
    prisma.resourceAdi.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function getById(user: User, id: string) {
  const row = await prisma.resourceAdi.findFirst({
    where: { id, organizationId: user.organizationId! },
    include: { /* ilişkili tablolar */ },
  });
  if (!row) throw new AppError('Kayıt bulunamadı', 404);
  return row;
}

export async function create(user: User, data: CreateInput) {
  // Unique kontrol örneği (TC kimlik gibi)
  const existing = await prisma.resourceAdi.findFirst({
    where: { alanAdi: data.alanAdi, organizationId: user.organizationId! },
  });
  if (existing) throw new AppError('Bu kayıt zaten mevcut', 409);

  return prisma.resourceAdi.create({
    data: { ...data, organizationId: user.organizationId! },
  });
}

export async function update(user: User, id: string, data: UpdateInput) {
  await getById(user, id); // 404 kontrolü
  return prisma.resourceAdi.update({ where: { id }, data });
}

export async function remove(user: User, id: string) {
  await getById(user, id); // 404 kontrolü
  // Soft-delete:
  return prisma.resourceAdi.update({ where: { id }, data: { isActive: false } });
  // Hard-delete gerekirse: prisma.resourceAdi.delete({ where: { id } })
}
```

**Kurallar:**
- Her sorguda `organizationId: user.organizationId!` zorunlu — cross-tenant veri sızdırma engeli.
- `geoWhere(user)` her liste sorgusunda çalışmalı.
- İş mantığı hatalarını `AppError` ile fırlat — global `errorHandler` yakalar.
- `$transaction` ile count + list aynı anda çek.

---

## 6. Controller

Dosya: `backend/src/modules/<feature>/controller.ts`

```ts
import type { Request, Response } from 'express';
import * as service from './service';
import { createSchema, updateSchema, listQuerySchema } from './schema';

export async function listHandler(req: Request, res: Response) {
  const query = listQuerySchema.parse(req.query);
  const result = await service.list(req.user!, query);
  res.json(result);
}

export async function getByIdHandler(req: Request, res: Response) {
  const row = await service.getById(req.user!, req.params.id);
  res.json(row);
}

export async function createHandler(req: Request, res: Response) {
  const data = createSchema.parse(req.body);
  const row = await service.create(req.user!, data);
  res.status(201).json(row);
}

export async function updateHandler(req: Request, res: Response) {
  const data = updateSchema.parse(req.body);
  const row = await service.update(req.user!, req.params.id, data);
  res.json(row);
}

export async function removeHandler(req: Request, res: Response) {
  await service.remove(req.user!, req.params.id);
  res.json({ ok: true });
}
```

Controller'da iş mantığı olmamalı — sadece parse + service çağrısı + response.

---

## 7. Route

Dosya: `backend/src/modules/<feature>/route.ts`

```ts
import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { authorize } from '../../middlewares/authorize';
import { requirePermission } from '../../middlewares/permission';
import * as controller from './controller';

const router = Router();

router.use(authenticate);
router.use(authorize('ORG_ADMIN', 'ORG_USER')); // bu modüle erişebilecek roller

// Statik path'ler dinamik /:id'den ÖNCE tanımlanmalı
// router.get('/stats', ...)  ← /:id'den önce

router.get('/',     requirePermission('<resource>', 'view'),   controller.listHandler);
router.get('/:id',  requirePermission('<resource>', 'view'),   controller.getByIdHandler);
router.post('/',    requirePermission('<resource>', 'create'),  controller.createHandler);
router.put('/:id',  requirePermission('<resource>', 'edit'),   controller.updateHandler);
router.delete('/:id', requirePermission('<resource>', 'delete'), controller.removeHandler);

export default router;
```

---

## 8. Route Kaydı

Dosya: `backend/src/routes/index.ts`

```ts
import resourceRouter from '../modules/<feature>/route';

router.use('/<resource>', resourceRouter);
```

---

## 9. HTTP Durum Kodları

| Durum | Kod |
|---|---|
| Başarılı create | 201 |
| Başarılı list / detay / update | 200 |
| Başarılı delete | 200 + `{ ok: true }` |
| Eksik/geçersiz alan | 400 (Zod otomatik fırlatır) |
| Bulunamadı | 404 |
| Unique kısıtlama ihlali | 409 |
| Beklenmeyen hata | global errorHandler'a bırak (500) |

---

## 10. Sık Yapılan Hatalar

| Hata | Sonuç | Çözüm |
|---|---|---|
| Permission seed atlandı | Sidebar linki görünmez, butonlar kaybolur | Seed script'i çalıştır |
| Statik route `/:id`'den sonra tanımlandı | `GET /stats` erişilemiyor, `:id` yakalar | Statik path'leri her zaman önce yaz |
| `organizationId` filtresi eksik | Cross-tenant veri sızması | Her sorguda zorunlu tut |
| `geoWhere` atlandı | ORG_USER başka bölge verisini görür | Liste sorgularında zorunlu tut |
| Schema değiştikten sonra generate atlandı | Prisma client eski şemayı kullanır | Her migration sonrası `prisma:generate` çalıştır |
| AppError yerine throw Error | Global handler JSON dönmez, 500 formatı bozulur | Her zaman `AppError` kullan |

---

## 11. Doğrulama Listesi

Modülü ekledikten ve sunucuyu yeniden başlattıktan sonra:

- [ ] `npx prisma migrate status` — migration uygulandı
- [ ] `GET /api/<resource>` → 200, `{ items: [], total: 0 }`
- [ ] Permission seed: DB'de `UserPermission` tablosunda yeni sayfaya ait kayıtlar var
- [ ] `POST /api/<resource>` geçerli body ile → 201
- [ ] `DELETE /api/<resource>/:id` → `{ ok: true }`
- [ ] Farklı organizasyondan kullanıcıyla istek → 404 (cross-tenant sızması yok)
- [ ] GeoScope kısıtlı kullanıcı (CITY/DISTRICT) kendi dışındaki kaydı göremiyor
- [ ] `agent-memory/CHANGELOG.md` güncellendi