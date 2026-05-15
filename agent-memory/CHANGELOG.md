# Changelog

| Tarih      | Açıklama |
|------------|----------|
| 2026-05-14 | Super admin salt görüntüleme: kullanıcı silme/düzenleme/aktif-pasif yapma yetkisi kaldırıldı; "Silinenler" sekmesi UsersPage ve OrgUsersPage içine tab olarak taşındı; sidebar'dan "Arşiv" nav item kaldırıldı |
| 2026-05-14 | Arşiv + Audit Log sistemi: UserActivityLog DB tablosu, arşiv sayfaları (org-admin + super-admin), işlem geçmişi sayfaları, userCode mangling kaldırıldı, silme/geri alma/aktif-pasif işlemleri loglanıyor |
| 2026-05-14 | Karanlık/açık tema sistemi eklendi: ThemeContext, ThemeProvider, ThemeToggle bileşeni; toggle MainLayout ve OrgAdminLayout sidebar'larına eklendi; DashboardPage SCOPE_COLOR badge'leri dark: varyantlarıyla düzeltildi; Tailwind v4 class-based dark mode konfigürasyonu eklendi |
