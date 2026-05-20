import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { requirePermission } from '../../middlewares/permission';
import {
  listHandler,
  createHandler,
  getHandler,
  reddetHandler,
  kabulEtHandler,
  deleteHandler,
} from './controller';

const router = Router();

router.use(authenticate, authorize(Role.ORG_ADMIN, Role.ORG_USER));

router.get('/', requirePermission('on-basvuru', 'canView'), listHandler);
router.post('/', requirePermission('on-basvuru', 'canCreate'), createHandler);
router.get('/:id', requirePermission('on-basvuru', 'canView'), getHandler);
router.patch('/:id/reddet', requirePermission('on-basvuru', 'canEdit'), reddetHandler);
router.post('/:id/kabul', requirePermission('on-basvuru', 'canEdit'), kabulEtHandler);
router.delete('/:id', requirePermission('on-basvuru', 'canDelete'), deleteHandler);

export default router;
