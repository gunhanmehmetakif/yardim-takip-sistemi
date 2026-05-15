# CLAUDE.md

Bu dosya, Claude Code'un bu repoda çalışırken uyması gereken rehber kuralları içerir.

---

## Proje Amacı

Bu proje, yardım derneklerinin ihtiyaç sahibi kişilere yönelik yardım süreçlerini dijitalleştiren bir CRM sistemidir.

### Problem

Yardım kuruluşları ihtiyaç sahiplerinin bilgilerini ve yapılan yardımları kağıt üzerinde veya WhatsApp gibi mesajlaşma uygulamalarında tutmaktadır. Bu yöntem; veri kayıplarına, toplu raporlama yapılamamasına, kimin ne kadar yardım aldığının takip edilememesine yol açmaktadır.

### Çözüm

Merkezi bir dijital kayıt sistemi: her ihtiyaç sahibinin profili, yapılan yardımların geçmişi, kimin ne zaman ne aldığı sistematik biçimde tutulur. Yöneticiler toplam rapor alabilir, gönüllüler kendi bölgelerindeki kayıtları görebilir.

### Kullanıcılar

- **Dernek yöneticisi (ORG_ADMIN):** Tüm kayıtlara erişir, rapor alır, kullanıcı yönetir
- **Gönüllü / personel (ORG_USER):** Coğrafi kapsamındaki kayıtlarla çalışır
- **Platform yöneticisi (SUPER_ADMIN):** Birden fazla derneği yönetir

---

## Multi-Tenant Mimari

### Kullanıcı Hiyerarşisi

```
SUPER_ADMIN (platform sahibi) → giriş: userCode + şifre
  └─ Organization (kurum / dernek)
       ├─ ORG_ADMIN  → tüm kurumu görür, kullanıcı yönetir
       └─ ORG_USER   → coğrafi kapsam + sayfa yetkileri ile kısıtlı
```

### Rol Tablosu

| Rol | Kapsam | Organizasyon |
|---|---|---|
| SUPER_ADMIN | Sistem geneli | Yok (organizationId null) |
| ORG_ADMIN | Kurum geneli | Zorunlu |
| ORG_USER | Coğrafi (NATIONAL / CITY / DISTRICT) | Zorunlu |

### Giriş Sistemi

- Email YOK. Tüm kullanıcılar **6 haneli numerik userCode** ile giriş yapar.
- `POST /api/auth/setup` — ilk SUPER_ADMIN oluşturma (DB boşsa çalışır).
- `POST /api/auth/login` — `{ userCode, password }`.

### Coğrafi Kapsam (GeoScope)

- `NATIONAL` — tüm Türkiye
- `CITY` — belirli bir il
- `DISTRICT` — belirli bir ilçe

Backend'de `geoWhere(user)` utility kullan: `backend/src/utils/geoFilter.ts`.

---

## Development Commands

### Backend (`backend/`)

```bash
npm run dev                # Start dev server with ts-node-dev (hot reload)
npm run build              # Compile TypeScript to dist/
npm run start              # Run compiled production build
npm run prisma:generate    # Regenerate Prisma client after schema changes
npm run prisma:migrate     # Run pending migrations
npm run prisma:studio      # Open Prisma Studio GUI
```

### Frontend (`frontend/`)

```bash
npm run dev        # Vite dev server on port 5173
npm run build      # Type-check + Vite production build
npm run lint       # ESLint validation
npm run preview    # Preview production build
```

### Environment Setup

Copy `.env.example` to `.env` in both `backend/` and `frontend/` and fill in values.

Key backend vars: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN`
Key frontend var: `VITE_API_URL`

---

## Architecture

### Monorepo Structure

- `backend/` — Express + TypeScript + Prisma
- `frontend/` — React 19 + Vite + Tailwind CSS 4

### Backend Architecture

Modüler yapı: her özellik `backend/src/modules/<feature>/` altında dört dosyayla yaşar:

- `route.ts` — Express router tanımı
- `controller.ts` — Yalnızca request/response işleme
- `service.ts` — İş mantığı (tüm DB çağrıları burada)
- `schema.ts` — Zod input validasyon şemaları

Tüm modül router'ları `backend/src/routes/index.ts` üzerinden monte edilir.

**Middleware sırası:**
1. `authenticate` — JWT doğrular, `req.user` ekler
2. `authorize(...roles)` — Rol bazlı erişim (SUPER_ADMIN / ORG_ADMIN / ORG_USER)
3. `requirePermission(page, action)` — Sayfa bazlı ince taneli CRUD yetkileri

**Hata yönetimi:** `utils/AppError.ts`'den `AppError` fırlat; merkezi `errorHandler.ts` middleware'i Zod ve Prisma hatalarıyla birlikte yakalar ve tutarlı JSON yanıtı döner.

### Frontend Architecture

**Entry point:** `main.tsx` → `Providers` (QueryClient + AuthProvider + ToastProvider + ThemeProvider) → `router.tsx`

**Özellik bazlı yapı:** `frontend/src/features/<feature>/` — her özellik kendi sayfalarına ve hook'larına sahiptir.

**Routing** — `app/router.tsx`'te üç layout grubu:
- `/` routes → `MainLayout` (ORG_USER)
- `/org-admin/*` routes → `OrgAdminLayout` (ORG_ADMIN)
- `/super-admin/*` routes → `SuperAdminLayout` (SUPER_ADMIN)

**API katmanı:** `services/api.ts`'te tek Axios instance — request interceptor (access token bellekten eklenir) + response interceptor (401'de refresh token ile otomatik yenileme, sonra orijinal isteği tekrar atar).

**Sunucu durumu:** Tüm API verisi için TanStack React Query. Auth state React Context (`features/auth/AuthContext`).

**Path alias:** `@` → `frontend/src/` — `@/components/...` şeklinde kullan.

### Database (Prisma + PostgreSQL)

Temel modeller: `Organization`, `User`, `RefreshToken`, `UserPermission`.

- Kullanıcılar `isActive` flag ile soft-delete edilir, asla hard-delete yapılmaz.
- `UserPermission`: sayfa bazlı CRUD flag'leri saklar (`canView`, `canCreate`, `canEdit`, `canDelete`).
- Organizasyon devre dışı bırakıldığında tüm refresh token'ları cascade silinir (oturum sonlandırma).
- İçinde kullanıcı bulunan organizasyon silinemez (service katmanında uygulanır).

`prisma/schema.prisma` düzenlendikten sonra her zaman `prisma:generate` ve `prisma:migrate` çalıştır.

### Authentication

JWT dual-token stratejisi: 15 dakikalık access token (bellekte) + 7 günlük refresh token (localStorage + DB). Çıkış veya token rotasyonunda sunucu DB kaydını siler.

### Kritik Dosyalar

| Dosya | Açıklama |
|---|---|
| `backend/src/utils/geoFilter.ts` | Coğrafi sorgu filtresi |
| `backend/src/middlewares/permission.ts` | Sayfa bazlı yetki middleware |
| `backend/src/modules/organizations/` | Kurum CRUD (SUPER_ADMIN) |
| `backend/src/modules/org-admin/` | Kullanıcı yönetimi (ORG_ADMIN) |
| `frontend/src/data/turkeyGeo.ts` | 81 il + ilçe statik listesi |

---

## Yeni Sayfa Eklenirken — Yetki Kontrol Listesi

Yeni bir sayfa/modül eklerken hangi CRUD eylemlerinin permission kontrolüne tabi olması gerektiğini kullanıcıya bildir:

- Listeleme/görüntüleme → `canView`
- Yeni kayıt ekleme → `canCreate`
- Düzenleme/güncelleme → `canEdit`
- Silme/pasifleştirme → `canDelete`

Backend'de `requirePermission(page, action)` middleware'i kullan.
Frontend'de ilgili layout'un `PAGES` dizisine yeni sayfayı ekle.

Örnek: "Bu sayfada şu işlemler yetki kontrolüne alınabilir: [liste]. Ekleyelim mi?"

---

## Zorunlu Kurallar

### Onay Gerektiren Değişiklikler

Bu değişiklikleri **kullanıcı onayı almadan asla yapma:**

- DB şeması değişikliği (Prisma schema + migration)
- Auth / session mantığı değişikliği
- Multi-tenant yapıyı etkileyen her şey

### Değişiklik Öncesi Zorunlu Adımlar

1. Değişikliği özetle: "Şunu yapmak istiyorum, şu dosyaları etkiler"
2. Riski belirt: "Bu şu sorunu yaratabilir"
3. Kullanıcı onayını bekle
4. Onaydan sonra uygula

### Sorgulama Tablosu

| Durum | Yapılacak |
|---|---|
| DB şemasını / Prisma migration'ı etkiliyor | ONAY AL |
| Auth/session mantığını etkiliyor | ONAY AL |
| KVKK audit log kapsamını daraltıyor | UYAR + ONAY AL |
| Multi-tenant yapıyı bozabilir | UYAR + ONAY AL |
| Güvenliği düşürüyor | "Bu şu riski taşıyor: [X]. Devam edelim mi?" de |
| Mevcut özelliği kırıyor | UYAR + ONAY AL |

### Kurumsal Uyumluluk

Sisteme yeni bir özellik eklenirken kontrol et ve kullanıcıya bildir:

- Özellik erişim logları tutulacak mı?
- Audit trail (kim ne zaman ne yaptı) kapsamı dahilinde mi?
- KVKK açısından veri işleme gerektirir mi?

Eksik görülüyorsa: "Bu özellik için [X] logu / audit kaydı kurumsal uyumluluk açısından gerekebilir. Ekleyelim mi?" de.

### Canlı Sistem Uyarısı

**Uygulama şu anda yayında ve aktif kullanımda.** Yapılan her değişiklikte:

- Değişiklik canlı sistemi etkileyecekse (veri kaybı riski, servis kesintisi, migration): **önce kullanıcıyı uyar.**
- "Bu güncelleme çalışan uygulamayı şu şekilde etkiler: [X]. Devam edelim mi?" de.
- Kullanıcı onayı olmadan canlıyı etkileyecek kritik değişiklik yapma.

### Yasak Davranışlar

- "Küçük düzeltme" diye geçiştirip kritik değişiklik yapma
- Birden fazla kritik dosyayı aynı anda değiştirme
- Sorunu gizleme veya geçiştirme — her zaman şeffaf ol
- Kullanıcı "yap" dese bile güvenlik riskini bir kez daha özetle

---

## Modül Ekleme

Yeni bir backend modülü eklerken **önce `agent-memory/MODULE_GUIDE.md` dosyasını oku.**

Bu rehber şunları içerir:

- Migration → model → route → register adım sırası
- Kopyalanabilir şablonlar (route, controller, service, schema)
- En sık yapılan hatalar — özellikle **permission seed**

> Geçmişte permission seed atlandığı için modüller Sidebar'da görünmedi ve düzeltmek için ek migration gerekti. Rehberi atlama.

**Onay zinciri:** Yeni modül eklemek her zaman DB şeması değişikliği içerir. `## Zorunlu Kurallar` gereği önce kullanıcı onayı al, sonra MODULE_GUIDE'ı uygula.

---

## Release Protokolü

Kullanıcı **"vx.xx.xx sürümünü çıkar"** dediğinde **sırayla şunları yap:**

### 1. Sürüm Notlarını Belirle

`agent-memory/CHANGELOG.md` dosyasını oku. Son release'den bu yana eklenen satırları tespit et. Kullanıcıya göster ve onay iste. Onay gelmeden bir sonraki adıma geçme.

### 2. release-notes.json Güncelle

`src/release-notes.json` dosyasına onaylanan notlarla yeni versiyon bloğunu **en üste** ekle.

### 3. Build Al

```bash
cd frontend && npm run build
```

### 4. Paketi Yayınla

`package.json` versiyonunu güncelle, ardından deploy/release komutunu çalıştır.

---

## Bitişte Zorunlu

Frontend değişikliklerinden sonra build almayı unutma.

Her değişiklikten sonra `agent-memory/CHANGELOG.md` dosyasını güncelle:

```
| YYYY-MM-DD | [Kısa açıklama] |
```

Eğer mimari veya önemli bir karar alındıysa `agent-memory/DECISIONS.md` dosyasını da güncelle.