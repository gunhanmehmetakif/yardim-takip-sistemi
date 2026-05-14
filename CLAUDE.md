# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Yeni Sayfa Eklenirken — Yetki Kontrol Listesi

Yeni bir sayfa/modül eklerken hangi CRUD eylemlerinin permission kontrolüne tabi olması gerektiğini kullanıcıya bildir:

- Listeleme/görüntüleme → `canView`
- Yeni kayıt ekleme → `canCreate`
- Düzenleme/güncelleme → `canEdit`
- Silme/pasifleştirme → `canDelete`

Backend'de `requirePermission(page, action)` middleware'i kullan (`backend/src/middlewares/permission.ts`).
Frontend'de `OrgUsersPage.tsx` içindeki `PAGES` dizisine yeni sayfayı ekle.

Örnek: "Bu sayfada şu işlemler yetki kontrolüne alınabilir: [liste]. Ekleyelim mi?"

## Multi-Tenant Mimari (2026-05-14 itibarıyla)

### Kullanıcı Hiyerarşisi
```
SUPER_ADMIN (platform sahibi) → giriş: userCode + şifre
  └─ Organization (kurum)
       ├─ ORG_ADMIN  → tüm kurumu görür, kullanıcı yönetir
       └─ ORG_USER   → coğrafi kapsam + sayfa yetkileri ile kısıtlı
```

### Giriş Sistemi
- Email YOK. Tüm kullanıcılar **6 haneli numerik userCode** ile giriş yapar.
- `POST /api/auth/setup` — ilk SUPER_ADMIN oluşturma (DB boşsa çalışır).
- `POST /api/auth/login` — `{ userCode, password }`.

### Coğrafi Kapsam (GeoScope)
- `NATIONAL` — tüm Türkiye
- `CITY` — belirli bir il
- `DISTRICT` — belirli bir ilçe

Backend'de `geoWhere(user)` utility kullan: `backend/src/utils/geoFilter.ts`.

### Kritik Dosyalar
| Dosya | Açıklama |
|---|---|
| `backend/src/utils/generateUserCode.ts` | 6 haneli benzersiz kod üretimi |
| `backend/src/utils/geoFilter.ts` | Coğrafi sorgu filtresi |
| `backend/src/middlewares/permission.ts` | Sayfa bazlı yetki middleware |
| `backend/src/modules/organizations/` | Kurum CRUD (SUPER_ADMIN) |
| `backend/src/modules/org-admin/` | Kullanıcı yönetimi (ORG_ADMIN) |
| `frontend/src/data/turkeyGeo.ts` | 81 il + ilçe statik listesi |

## Commands

```bash
npm start          # Launch the Electron app
npm run dev        # Launch with --dev flag (enables dev mode checks)
npm run dist       # Build Windows installer (.exe) via electron-builder
npm run release    # Build + publish release (electron-updater)
```

No test runner or linter is configured yet.

## Architecture

**Dağcı Doğal** is a Windows desktop app (Electron) that runs an embedded local-network server for a store management system. Customers connect to it via browser over the local network.

### Process Boundaries

```
Electron Main (src/main.js)
  └─ spawns → Express + Socket.io server (src/server/index.js)
  └─ creates → BrowserWindow (src/renderer/index.html)
                └─ calls → preload.js contextBridge API
                           └─ IPC → main: "get-server-info"
```

- **Main process** manages: window lifecycle, system tray, single-instance lock, Windows auto-launch, network IP detection, config persistence (`config.json` in `app.getPath('userData')`).
- **Preload** (`src/preload.js`) exposes only `electronAPI.getServerInfo()` to the renderer via `contextBridge`. Context isolation is on, nodeIntegration is off.
- **Renderer** (`src/renderer/index.html`) is plain HTML/JS — no framework. Displays the server URL for the user to share with customers.

### Server Layer (`src/server/`)

- Express serves `GET /` (status page) and `GET /api/*` (modüller: customers, urunler, siparisler, aramalar, surec, vb.).
- Socket.io handles real-time communication with clients. Event format: `<resource>:<action>` (e.g. `kategoriler:created`).
- Server binds to `0.0.0.0`, auto-increments port on conflict (default 3000, tries up to +10).
- `stopServer()` calls `persist()` on the database before shutting down.

### Database (`src/server/database.js`)

- **better-sqlite3** (native SQLite, synchronous API, disk-persisted).
- DB file: `dagcidogal.db` in `app.getPath('userData')`.
- Native `.node` file is unpacked via `electron-builder.yml` (`asarUnpack: "**/*.node"`).
- PRAGMA: WAL mode + foreign keys enabled.
- Migration runner (`src/server/migrations/runner.js`) tracks executed migrations in `_migrations` table. Add new migrations as `NNN_description.js` — they run in filename order, once only. **Never edit an existing migration file.**

### Network IP Detection

Main process prefers `192.168.x.x` > `10.x.x.x`, skips VPN/virtual adapters, falls back to `127.0.0.1`. IP + port stored in `config.json`, returned via `get-server-info` IPC handler.

### Distribution

- `electron-builder.yml` targets Windows x64, NSIS installer.
- `build/installer.nsh` adds/removes Windows Firewall rules for TCP 3000 on install/uninstall.
- `npm run dist` → produces installer in `dist/`.

---

## Proje Referansı

### Modüller

| Route prefix | Model dosyası | DB tablosu(ları) | Notlar |
|---|---|---|---|
| `/api/auth` | `user.js` | `users`, `permissions` | JWT, bcrypt, rate-limit 20/15min |
| `/api/customers` | `customers.js` | `customers`, `musteri_adresler`, `musteri_notlar`, `musteri_dokumanlar`, `customer_interactions`, `musteri_log` | Soft-delete (`deleted_at`) |
| `/api/urunler` | `urunler.js` | `urunler` | Fiyat integer (kuruş), Excel import |
| `/api/sira` | `sira.js` | `sira`, `sira_log` | Günlük sira_no sıfırlanır |
| `/api/aramalar` | `aramalar.js` | `aramalar`, `aramalar_log` | |
| `/api/siparis` | `siparis.js` | `siparis`, `siparis_urun`, `siparis_log` | |
| `/api` (cross-resource) | `musteri-surec.js` | `musteri_surec`, `surec_adim`, `surec_adim_urun`, `surec_log` | Path: `/surec/:customerId`, `/surec/:id/detay` |
| `/api/surec-arsiv` | `surec-arsiv.js` | `surec_arsiv`, `surec_arsiv_adim`, `surec_arsiv_adim_urun` | Arşiv → yeni süreç kopyalama |

**Route kaydı:** `src/server/routes/index.js`

### DB Kuralları

- **Fiyatlar:** `INTEGER` (kuruş cinsinden). TL gösterimi: `fiyat / 100`
- **Tarihler:** Unix timestamp (saniye). `Math.floor(Date.now() / 1000)`
- **Soft-delete:** Sadece `customers` tablosu (`deleted_at IS NULL` → aktif)
- **Audit trail:** Tüm işlemler log tablolarına yazılır (`sira_log`, `aramalar_log`, `siparis_log`, `surec_log`, `musteri_log`)
- **Migration no:** Mevcut en yükseği kontrol et (`035_...`), bir artır. **Mevcut dosyayı asla düzenleme.**
- **Permission sayfaları:** `customers`, `urunler`, `sira`, `siparis`, `surec`, `aramalar`, `surec-arsiv`

### IPC Handlers (`src/main.js`)

| Channel | Döndürür |
|---|---|
| `get-app-version` | Versiyon string |
| `get-server-info` | `{ip, port}` |
| `admin:users:list/create/update/delete` | Kullanıcı CRUD |
| `admin:users:get-permissions` / `set-permissions` | Yetki yönetimi |
| `admin:logs:history` | Son 500 log |
| `admin:settings:get` / `set` | Port/IP/autoLaunch |
| `update:check` / `install` / `status` | electron-updater |

**Renderer'a gönderilen events:** `log:entry`, `update:checking`, `update:not-available`, `update:available`, `update:progress`, `update:ready`, `update:error`

### Socket.io Events

Format: `<resource>:<action>` — örnek: `customers:created`, `sira:added`
**Kural:** `emit()` her zaman DB yazma işleminden **sonra** çağrılır.

### Önemli Dosyalar

| Dosya | Ne Yapar |
|---|---|
| `src/server/database.js` | SQLite init, `getDatabase()` — her fonksiyonda çağır, modül seviyesinde değil |
| `src/server/socket-server.js` | `emit(event, data)` global helper |
| `src/server/middleware/auth.js` | `requireAuth`, `signToken()` |
| `src/server/middleware/permission.js` | `requirePermission(page, action)` |
| `src/server/migrations/runner.js` | Migration otomasyonu |
| `src/renderer/index.html` + `app.js` | Web UI (plain HTML/JS, framework yok) |

---

## Zorunlu Kurallar

### Onay Gerektiren Değişiklikler

Bu değişiklikleri **kullanıcı onayı almadan asla yapma:**
- DB şeması değişikliği (tablo, kolon, index, trigger)
- Auth / session mantığı değişikliği
- Nginx yapılandırması
- Multi-tenant yapıyı etkileyen her şey

### Değişiklik Öncesi Zorunlu Adımlar

1. Değişikliği özetle: "Şunu yapmak istiyorum, şu dosyaları etkiler"
2. Riski belirt: "Bu şu sorunu yaratabilir"
3. Kullanıcı onayını bekle
4. Onaydan sonra uygula

### Sorgulama Tablosu

Kullanıcı bir şey istediğinde, uygulamadan önce değerlendir:

| Durum | Yapılacak |
|-------|-----------|
| DB şemasını etkiliyor | ONAY AL |
| Auth/session mantığını etkiliyor | ONAY AL |
| KVKK audit log kapsamını daraltıyor | UYAR + ONAY AL |
| Multi-tenant yapıyı bozabilir | UYAR + ONAY AL |
| Güvenliği düşürüyor | "Bu şu riski taşıyor: [X]. Devam edelim mi?" de |
| Mevcut özelliği kırıyor | UYAR + ONAY AL |

### Kurumsal Uyumluluk

Sisteme yeni bir özellik eklenirken **kurumsal standartlara uygunluk** kontrol edilmeli ve kullanıcıya bildirilmelidir:
- Özellik erişim logları tutulacak mı?
- Audit trail (kim ne zaman ne yaptı) kapsamı dahilinde mi?
- KVKK açısından veri işleme gerektirir mi?

Eksik görülüyorsa: "Bu özellik için [X] logu / audit kaydı kurumsal uyumluluk açısından gerekebilir. Ekleyelim mi?" de.

### Canlı Sistem Uyarısı

**Uygulama şu anda yayında ve aktif kullanımda.** Yapılan her değişiklikte şunu değerlendir:

- Değişiklik canlı sistemi etkileyecekse (veri kaybı riski, servis kesintisi, migration): **önce kullanıcıyı uyar.**
- "Bu güncelleme çalışan uygulamayı şu şekilde etkiler: [X]. Devam edelim mi?" de.
- Kullanıcı onayı olmadan canlıyı etkileyecek kritik değişiklik yapma.

### Yasak Davranışlar

- "Küçük düzeltme" diye geçiştirip kritik değişiklik yapma
- Birden fazla kritik dosyayı aynı anda değiştirme
- Sorunu gizleme veya geçiştirme — her zaman şeffaf ol
- Kullanıcı "yap" dese bile güvenlik riskini bir kez daha özetle

---

## Release Protokolü

Kullanıcı **"vx.xx.xx sürümünü çıkar"** dediğinde **sırayla şunları yap:**

### 1. Sürüm Notlarını Belirle

`agent-memory/CHANGELOG.md` dosyasını oku. Son release'den bu yana eklenen satırları tespit et.

Bu satırları **kullanıcıya göster** ve onay iste:

> "v1.2.4 için şu güncelleme notlarını öneririm:
> - Özellik A
> - Özellik B
> - Fix C
>
> Bunları onaylıyor musun, eklemek/çıkarmak istediğin bir şey var mı?"

Kullanıcı onaylayana kadar bir sonraki adıma **geçme.**

### 2. release-notes.json Güncelle

`src/release-notes.json` dosyasına onaylanan notlarla yeni versiyon bloğunu **en üste** ekle:

```json
{
  "1.2.4": [
    "Özellik A",
    "Fix C"
  ],
  "1.2.3": [ ... ]
}
```

### 3. Web Build Al

```bash
cd web && npm run build
```

### 4. Paketi Yayınla

`package.json` versiyonunu güncelle, ardından `npm run release` çalıştır.

---

## Modül Ekleme

Yeni bir backend modülü eklerken (yeni endpoint grubu + DB tablosu) **önce `agent-memory/MODULE_GUIDE.md` dosyasını oku.**

Bu rehber şunları içerir:
- Migration → model → route → register adım sırası
- Kopyalanabilir şablonlar (migration, model, route)
- En sık yapılan hatalar — özellikle **permission seed**

> Geçmişte permission seed atlandığı için modüller Sidebar'da görünmedi ve düzeltmek için ek migration gerekti. Rehberi atlama.

**Onay zinciri:** Yeni modül eklemek her zaman DB şeması değişikliği içerir. `## Zorunlu Kurallar` gereği önce kullanıcı onayı al, sonra MODULE_GUIDE'ı uygula.

---

## Bitişte Zorunlu

Web değişikliklerinde sonra build almayı unutma.

Her değişiklikten sonra `agent-memory/CHANGELOG.md` dosyasını güncelle:

```
| YYYY-MM-DD | [Kısa açıklama] |
```

Eğer mimari veya önemli bir karar alındıysa `agent-memory/DECISIONS.md` dosyasını da güncelle.
