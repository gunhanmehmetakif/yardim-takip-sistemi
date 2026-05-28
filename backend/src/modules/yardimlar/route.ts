import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { requirePermission } from '../../middlewares/permission';
import { listHandler } from './controller';

const router = Router();

router.use(authenticate, authorize(Role.ORG_ADMIN, Role.ORG_USER));

router.get('/', requirePermission('yardimlar', 'canView'), listHandler);

export default router;
