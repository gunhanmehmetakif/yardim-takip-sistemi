import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { requirePermission } from '../../middlewares/permission';
import {
  listAktifHandler,
  listGecmisHandler,
  secilebilirOnBasvuruHandler,
  secilebilirIhtiyaclarHandler,
  ekleOnBasvuruHandler,
  ekleIhtiyacHandler,
  iptalHandler,
  kalemVerildiHandler,
  tumunuVerildiHandler,
  reddetHandler,
  kabulHandler,
} from './controller';

const router = Router();

router.use(authenticate, authorize(Role.ORG_ADMIN, Role.ORG_USER));

// Statik path'ler dinamik /:id'den ÖNCE
router.get('/aktif', requirePermission('ziyaretler', 'canView'), listAktifHandler);
router.get('/gecmis', requirePermission('ziyaretler', 'canView'), listGecmisHandler);
router.get('/secilebilir/on-basvuru', requirePermission('ziyaretler', 'canView'), secilebilirOnBasvuruHandler);
router.get('/secilebilir/ihtiyaclar', requirePermission('ziyaretler', 'canView'), secilebilirIhtiyaclarHandler);

router.post('/ekle/on-basvuru', requirePermission('ziyaretler', 'canCreate'), ekleOnBasvuruHandler);
router.post('/ekle/ihtiyac', requirePermission('ziyaretler', 'canCreate'), ekleIhtiyacHandler);

router.patch('/:id/iptal', requirePermission('ziyaretler', 'canEdit'), iptalHandler);
router.patch('/:id/tumunu-verildi', requirePermission('ziyaretler', 'canEdit'), tumunuVerildiHandler);
router.patch('/:id/kalem/:kalemId/verildi', requirePermission('ziyaretler', 'canEdit'), kalemVerildiHandler);
router.patch('/:id/reddet', requirePermission('ziyaretler', 'canEdit'), reddetHandler);
router.post('/:id/kabul', requirePermission('ziyaretler', 'canEdit'), kabulHandler);

export default router;
