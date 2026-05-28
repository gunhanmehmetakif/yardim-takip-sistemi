import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { requirePermission } from '../../middlewares/permission';
import {
  listHandler,
  createHandler,
  getHandler,
  updateHandler,
  changeDurumHandler,
  addHaneBireyiHandler,
  updateHaneBireyiHandler,
  deleteHaneBireyiHandler,
  listIhtiyaclarHandler,
  addIhtiyacHandler,
  changeIhtiyacDurumHandler,
  deleteIhtiyacHandler,
  listYardimlarHandler,
  addYardimHandler,
  deleteYardimHandler,
  listNotlarHandler,
  addNotHandler,
  deleteNotHandler,
} from './controller';

const router = Router();

router.use(authenticate, authorize(Role.ORG_ADMIN, Role.ORG_USER));

// İhtiyaç sahibi CRUD
router.get('/', requirePermission('ihtiyac-sahibi', 'canView'), listHandler);
router.post('/', requirePermission('ihtiyac-sahibi', 'canCreate'), createHandler);
router.get('/:id', requirePermission('ihtiyac-sahibi', 'canView'), getHandler);
router.patch('/:id', requirePermission('ihtiyac-sahibi', 'canEdit'), updateHandler);
router.patch('/:id/durum', requirePermission('ihtiyac-sahibi', 'canEdit'), changeDurumHandler);

// Hane bireyleri
router.post('/:id/hane', requirePermission('ihtiyac-sahibi', 'canCreate'), addHaneBireyiHandler);
router.patch('/:id/hane/:bid', requirePermission('ihtiyac-sahibi', 'canEdit'), updateHaneBireyiHandler);
router.delete('/:id/hane/:bid', requirePermission('ihtiyac-sahibi', 'canDelete'), deleteHaneBireyiHandler);

// İhtiyaçlar
router.get('/:id/ihtiyaclar', requirePermission('ihtiyac-sahibi', 'canView'), listIhtiyaclarHandler);
router.post('/:id/ihtiyaclar', requirePermission('ihtiyac-sahibi', 'canCreate'), addIhtiyacHandler);
router.patch('/:id/ihtiyaclar/:iid/durum', requirePermission('ihtiyac-sahibi', 'canEdit'), changeIhtiyacDurumHandler);
router.delete('/:id/ihtiyaclar/:iid', requirePermission('ihtiyac-sahibi', 'canDelete'), deleteIhtiyacHandler);

// Yardımlar
router.get('/:id/yardimlar', requirePermission('ihtiyac-sahibi', 'canView'), listYardimlarHandler);
router.post('/:id/yardimlar', requirePermission('ihtiyac-sahibi', 'canCreate'), addYardimHandler);
router.delete('/:id/yardimlar/:yid', requirePermission('ihtiyac-sahibi', 'canDelete'), deleteYardimHandler);

// Notlar
router.get('/:id/notlar', requirePermission('ihtiyac-sahibi', 'canView'), listNotlarHandler);
router.post('/:id/notlar', requirePermission('ihtiyac-sahibi', 'canCreate'), addNotHandler);
router.delete('/:id/notlar/:nid', requirePermission('ihtiyac-sahibi', 'canDelete'), deleteNotHandler);

export default router;
