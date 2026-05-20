import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import { statsHandler } from './controller';

const router = Router();

router.get('/stats', authenticate, authorize(Role.ORG_ADMIN, Role.ORG_USER), statsHandler);

export default router;
