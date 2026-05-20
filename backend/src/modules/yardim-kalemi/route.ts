import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { listHandler, createHandler, updateHandler, toggleHandler } from './controller';

const router = Router();

// Liste: ORG_ADMIN + ORG_USER (yardım eklerken kalem seçmesi için)
router.get('/', authenticate, authorize(Role.ORG_ADMIN, Role.ORG_USER), listHandler);

// Yönetim: sadece ORG_ADMIN
router.post('/', authenticate, authorize(Role.ORG_ADMIN), createHandler);
router.patch('/:id', authenticate, authorize(Role.ORG_ADMIN), updateHandler);
router.patch('/:id/toggle', authenticate, authorize(Role.ORG_ADMIN), toggleHandler);

export default router;
