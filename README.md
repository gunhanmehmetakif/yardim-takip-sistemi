# SaaS Boilerplate

Full-stack SaaS başlangıç şablonu. Yeni bir projeye uyarlamak için aşağıdaki adımları izleyin.

## Stack

| Katman | Teknoloji |
|---|---|
| Frontend | React 19 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui |
| Backend | Node.js + Express + TypeScript + Prisma |
| Veritabanı | PostgreSQL |
| Auth | JWT (access 15dk + refresh 7gün, rotation ile) |

## Hızlı Başlangıç

### 1. Repoyu Klonla ve Bağımlılıkları Kur

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Backend Ortam Değişkenlerini Ayarla

```bash
cp backend/.env.example backend/.env
```

`backend/.env` dosyasını düzenle:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/DB_NAME"
JWT_SECRET="guclu-bir-secret-buraya"
JWT_REFRESH_SECRET="baska-bir-guclu-secret"
PORT=4000
```

### 3. Frontend Ortam Değişkenlerini Ayarla

```bash
cp frontend/.env.example frontend/.env
```

`frontend/.env` dosyasını düzenle:

```env
VITE_API_URL=http://localhost:4000/api
```

### 4. Veritabanı Migrasyonunu Çalıştır

```bash
cd backend
npx prisma migrate dev
```

### 5. İlk Super Admin Kullanıcısını Oluştur

Migrasyon sonrası Prisma Studio ile veya aşağıdaki komutla bir kullanıcı kaydedip rolünü `SUPER_ADMIN` yapın:

```bash
cd backend
npx prisma studio
```

### 6. Geliştirme Sunucularını Başlat

```bash
# Backend (terminal 1)
cd backend
npm run dev

# Frontend (terminal 2)
cd frontend
npm run dev
```

Frontend: http://localhost:5173  
Backend: http://localhost:4000

---

## Yeni Projeye Uyarlama

1. `backend/.env` ve `frontend/.env` dosyalarındaki değerleri projeye özel ayarla.
2. `frontend/src/components/shared/layouts/MainLayout.tsx` içindeki `"SaaS App"` marka adını değiştir.
3. `frontend/src/features/dashboard/DashboardPage.tsx` içindeki metrik kartlarını projeye özel verilerle doldur.
4. Yeni bir özellik eklemek için:
   - **Backend:** `backend/src/modules/<modül>/` altına `controller.ts`, `service.ts`, `route.ts`, `schema.ts` ekle.
   - **Frontend:** `frontend/src/features/<özellik>/` altına geliştir.
5. Yeni shadcn/ui component eklemek için: `cd frontend && npx shadcn@latest add <component>`.

---

## Klasör Yapısı

```
├── backend/
│   ├── prisma/schema.prisma     # DB şeması (tek kaynak)
│   └── src/
│       ├── modules/             # Her özellik kendi modülünde
│       │   ├── auth/
│       │   ├── users/
│       │   └── super-admin/
│       ├── middlewares/         # auth, errorHandler, rateLimiter
│       └── routes/index.ts      # Merkezi route kaydı
│
└── frontend/
    └── src/
        ├── features/            # Her özellik kendi klasöründe
        │   ├── auth/
        │   ├── dashboard/
        │   ├── settings/
        │   └── super-admin/
        ├── components/shared/   # Uygulama geneli componentler
        └── services/api.ts      # Axios instance (token interceptor)
```

## API Endpointleri

| Method | Endpoint | Auth | Açıklama |
|---|---|---|---|
| POST | `/api/auth/register` | — | Kayıt |
| POST | `/api/auth/login` | — | Giriş |
| POST | `/api/auth/refresh` | — | Token yenile |
| POST | `/api/auth/logout` | ✓ | Çıkış |
| GET | `/api/users/me` | ✓ | Kendi profili |
| PATCH | `/api/users/me` | ✓ | Profil güncelle |
| PATCH | `/api/users/me/password` | ✓ | Şifre değiştir |
| GET | `/api/super-admin/users` | SUPER_ADMIN | Kullanıcı listesi |
| PATCH | `/api/super-admin/users/:id` | SUPER_ADMIN | Kullanıcı düzenle |
| DELETE | `/api/super-admin/users/:id` | SUPER_ADMIN | Kullanıcı sil |
| PATCH | `/api/super-admin/users/:id/activate` | SUPER_ADMIN | Aktif/pasif toggle |
