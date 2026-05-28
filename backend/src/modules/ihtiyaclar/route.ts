import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { requirePermission } from '../../middlewares/permission';
import { listHandler, kalemOzetiHandler, changeDurumHandler } from './controller';

const router = Router();

router.use(authenticate, authorize(Role.ORG_ADMIN, Role.ORG_USER));

router.get('/', requirePermission('ihtiyaclar', 'canView'), listHandler);
// Statik /ozet path'i dinamik /:id'den ÖNCE tanımlanmalı
router.get('/ozet', requirePermission('ihtiyaclar', 'canView'), kalemOzetiHandler);
router.patch('/:id/durum', requirePermission('ihtiyaclar', 'canEdit'), changeDurumHandler);

export default router;
