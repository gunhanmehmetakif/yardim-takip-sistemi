-- Permission seed: ihtiyaclar ve yardimlar sayfaları için mevcut kullanıcılara yetki ekle

-- ORG_ADMIN: ihtiyaclar — tam yetki
INSERT INTO "UserPermission" ("id", "userId", "page", "canView", "canCreate", "canEdit", "canDelete")
SELECT gen_random_uuid(), u."id", 'ihtiyaclar', true, true, true, true
FROM "User" u WHERE u."role" = 'ORG_ADMIN'
ON CONFLICT ("userId", "page") DO NOTHING;

-- ORG_ADMIN: yardimlar — tam yetki
INSERT INTO "UserPermission" ("id", "userId", "page", "canView", "canCreate", "canEdit", "canDelete")
SELECT gen_random_uuid(), u."id", 'yardimlar', true, true, true, true
FROM "User" u WHERE u."role" = 'ORG_ADMIN'
ON CONFLICT ("userId", "page") DO NOTHING;

-- ORG_USER: ihtiyaclar — görüntüleme + durum güncelleme
INSERT INTO "UserPermission" ("id", "userId", "page", "canView", "canCreate", "canEdit", "canDelete")
SELECT gen_random_uuid(), u."id", 'ihtiyaclar', true, false, true, false
FROM "User" u WHERE u."role" = 'ORG_USER'
ON CONFLICT ("userId", "page") DO NOTHING;

-- ORG_USER: yardimlar — sadece görüntüleme
INSERT INTO "UserPermission" ("id", "userId", "page", "canView", "canCreate", "canEdit", "canDelete")
SELECT gen_random_uuid(), u."id", 'yardimlar', true, false, false, false
FROM "User" u WHERE u."role" = 'ORG_USER'
ON CONFLICT ("userId", "page") DO NOTHING;
