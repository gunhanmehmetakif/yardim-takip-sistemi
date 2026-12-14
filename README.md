# Yardım Takip Sistemi

Yardım derneklerinin ihtiyaç sahiplerini, ön başvuruları, verilen yardımları ve saha ziyaretlerini tek yerde tutması için çok kurumlu bir web uygulaması.

![React 19](https://img.shields.io/badge/React-19-61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-blue) ![Express](https://img.shields.io/badge/Express-4-black) ![Prisma](https://img.shields.io/badge/Prisma-5-2D3748) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1) ![Lisans MIT](https://img.shields.io/badge/Lisans-MIT-green)

![Yardım Takip Sistemi](docs/vitrin/kapak.png)

## Ne işe yarar

Dernek yöneticisi kurumun bütün kayıtlarını görür, gönüllüleri ekler ve her birine il ya da ilçe düzeyinde çalışma alanı verir. Gönüllü yalnız kendi bölgesindeki ön başvuruları ve ihtiyaç sahiplerini görür. Bunlardan kendine bir ziyaret listesi çıkarır, sahada götürdüğü yardımı tek dokunuşla "verildi" olarak işaretler. Platform yöneticisi birden çok derneği aynı kurulumdan yönetir; her derneğin verisi ayrı tutulur.

## Özellikler

- Çok kurumlu yapı ve üç rol: platform yöneticisi, dernek yöneticisi, gönüllü
- Altı haneli kullanıcı kodu ve şifreyle giriş, yenilenen JWT oturumu
- Coğrafi yetki: gönüllü yalnız kendi il, ilçe ve mahalle/köy kayıtlarını görür ve kapsamı dışına kayıt açamaz
- Ön başvuru, adım adım kabul sihirbazı ve kabulde ihtiyaç sahibi kaydına dönüştürme
- İhtiyaç sahibi profili: hane bireyleri, gelir, konut ve çalışma durumu, notlar, öncelik (acil, normal, düşük)
- İhtiyaç ve yardım kayıtları: yardım girilince aynı kalemdeki bekleyen ihtiyaç kendiliğinden karşılanır
- Kişiye özel ziyaret listesi; aynı başvuruyu birden çok gönüllü planladıysa ilk karar verenin işlemi geçerli olur
- Sayfa bazlı yetki (görme, ekleme, düzenleme, silme), kullanıcı etkinlik kaydı, arşivlenen kullanıcılar
- Türkiye il, ilçe ve 50 binden fazla mahalle/köy listesiyle aranabilir seçim
- Açık ve koyu tema; telefonda açılır menü ve tek sütun düzen

## Ekran görüntüleri

Görüntülerdeki dernek, kişi, kimlik numarası ve telefonların hepsi uydurmadır.

![Dernek yönetimi: özet, ihtiyaç sahipleri, kişi ayrıntısı, kullanıcılar](docs/vitrin/yonetim.png)

![Sahada, telefonda: gönüllünün ziyaret listesi ve ana sayfası](docs/vitrin/saha.png)

<details>
<summary>Bütün ekran görüntüleri (16)</summary>

| | |
|---|---|
| ![Giriş](docs/screenshots/01-giris.png) Giriş | ![Yönetici özeti](docs/screenshots/02-yonetici-ozet.png) Yönetici özeti |
| ![İhtiyaç sahipleri](docs/screenshots/03-ihtiyac-sahipleri.png) İhtiyaç sahipleri | ![Kişi ayrıntısı](docs/screenshots/04-ihtiyac-sahibi-detay.png) Kişi ayrıntısı |
| ![İhtiyaçlar](docs/screenshots/05-ihtiyaclar.png) İhtiyaçlar | ![Yardımlar](docs/screenshots/06-yardimlar.png) Yardımlar |
| ![Ön başvurular](docs/screenshots/07-on-basvurular.png) Ön başvurular | ![Kullanıcılar](docs/screenshots/08-kullanicilar.png) Kullanıcılar |
| ![Gönüllü ana sayfası](docs/screenshots/09-gonullu-ana-sayfa.png) Gönüllü ana sayfası | ![Ziyaretler](docs/screenshots/10-ziyaretler.png) Ziyaretler |
| ![Ön başvuru ayrıntısı](docs/screenshots/11-on-basvuru-detay.png) Ön başvuru ayrıntısı | ![Platform: kurumlar](docs/screenshots/16-platform-kurumlar.png) Platform yöneticisi: kurumlar |
| ![Koyu tema özet](docs/screenshots/14-koyu-ozet.png) Koyu tema | ![Koyu tema liste](docs/screenshots/15-koyu-ihtiyac-sahipleri.png) Koyu tema |
| ![Telefon ziyaretler](docs/screenshots/12-mobil-ziyaretler.png) Telefon: ziyaretler | ![Telefon ana sayfa](docs/screenshots/13-mobil-ana-sayfa.png) Telefon: ana sayfa |

</details>

## Teknolojiler

| Katman | Teknoloji |
|---|---|
| Arayüz | React 19, Vite, TypeScript, Tailwind CSS 4, shadcn/ui, TanStack Query |
| Sunucu | Node.js, Express 4, TypeScript, Zod |
| Veritabanı | PostgreSQL, Prisma 5 |
| Oturum | JWT (kısa ömürlü erişim + yenileme anahtarı), bcrypt |

Uygulama, [saas-sablonu](https://github.com/gunhanmehmetakif/saas-sablonu) başlangıç şablonunun üstüne kuruldu: giriş, roller ve yönetim paneli şablondan gelir, dernek modülleri onun üzerine yazıldı.

## Kurulum

Gereksinimler: Node.js 20 veya üstü, PostgreSQL 14 veya üstü (ya da Docker).

**1. Veritabanı (Docker ile)**

```bash
docker run -d --name yts-db -e POSTGRES_USER=yts -e POSTGRES_PASSWORD=yts -e POSTGRES_DB=yts -p 5432:5432 postgres:16-alpine
```

**2. Sunucu**

```bash
cd backend
cp .env.example .env
# .env: DATABASE_URL=postgresql://yts:yts@localhost:5432/yts
#       JWT_SECRET ve JWT_REFRESH_SECRET için uzun, rastgele ve birbirinden farklı değerler
npm install
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

Sunucu `http://localhost:3000` adresinde çalışır, `GET /health` ile kontrol edilir.

**3. Arayüz**

```bash
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:3000/api
npm install
npm run dev
```

Arayüz `http://localhost:5173` adresinde açılır.

**4. İlk hesap**

Veritabanı boşken ilk platform yöneticisi şu istekle açılır; yanıtta altı haneli kullanıcı kodu döner:

```bash
curl -X POST http://localhost:3000/api/auth/setup \
  -H "Content-Type: application/json" \
  -d '{"name":"Platform Yöneticisi","password":"Sifre1234"}'
```

Bu kodla giriş yapıp "Kurumlar" sayfasından derneği ve dernek yöneticisini açın. Dernek yöneticisi gönüllüleri, bölgelerini ve sayfa yetkilerini kendi panelinden verir.

## Komutlar

| Klasör | Komut | İş |
|---|---|---|
| backend | `npm run dev` | Geliştirme sunucusu (değişiklikte yeniden başlar) |
| backend | `npm run build` / `npm start` | Derleme ve derlenmiş sürümü çalıştırma |
| backend | `npm run prisma:migrate` | Veritabanı şemasını uygulama |
| backend | `npm run prisma:studio` | Veritabanını tarayıcıda inceleme |
| frontend | `npm run dev` | Geliştirme sunucusu |
| frontend | `npm run build` | Tip kontrolü ve üretim derlemesi (`dist/`) |
| frontend | `npm run lint` | ESLint |

## Proje yapısı

```
backend/
  prisma/              şema ve migration'lar
  src/modules/         auth, organizations, org-admin, super-admin, ihtiyac-sahibi,
                       on-basvuru, ihtiyaclar, yardimlar, yardim-kalemi, ziyaretler, geo, dashboard
  src/middlewares/     kimlik doğrulama, rol ve sayfa yetkisi
frontend/
  src/features/        her modülün sayfaları ve servisleri
  src/data/            il ve ilçe listesi
data/turkey-geo/       il, ilçe ve mahalle/köy JSON dosyaları
scripts/               coğrafi veri dosyalarını yeniden üreten betikler
```

Uygulama, aynı yazarın Express + React SaaS başlangıç şablonu üzerine kuruldu; kimlik doğrulama, kurum ve kullanıcı yönetimi oradan gelir, dernek modülleri bu projede yazıldı.

## Yayına alma

- `backend`: `npm run build` sonrası `npm start`; `NODE_ENV=production`, gerçek `JWT_SECRET`, `JWT_REFRESH_SECRET` ve `CORS_ORIGIN` değerleri verilmeli, migration'lar `npx prisma migrate deploy` ile uygulanmalı.
- `frontend`: `VITE_API_URL` yayındaki API adresine ayarlanıp `npm run build`; `dist/` herhangi bir statik sunucudan yayınlanır.
- Sunucuda IP başına 15 dakikada 100 istek sınırı vardır (`backend/src/app.ts`). Aynı ağdan çalışan çok sayıda gönüllü için bu değeri artırmak gerekebilir.

## Kişisel veriler hakkında

Bu bir örnek projedir, hukuki görüş değildir. Uygulama kimlik numarası, telefon, adres, gelir ve engellilik gibi bilgileri tutabilir; engellilik bilgisi KVKK'ya göre özel nitelikli kişisel veridir. Gerçek kullanımda aydınlatma metni, saklama ve imha süreleri, erişim yetkileri ve veri güvenliği tedbirleri uygulamayı kullanan kurumun sorumluluğundadır.

Coğrafi veri, kamuya açık idari birim listelerinden (il, ilçe, mahalle ve köy adları) derlenmiştir.

## Lisans

[MIT](LICENSE)
