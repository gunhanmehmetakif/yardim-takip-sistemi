import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import {
  getOrgHandler,
  listOrgsHandler,
  createOrgHandler,
  updateOrgHandler,
  deleteOrgHandler,
  createOrgAdminHandler,
  listOrgUsersHandler,
} from './controller';

const router = Router();

router.use(authenticate, authorize(Role.SUPER_ADMIN));

router.get('/', listOrgsHandler);
router.get('/:id', getOrgHandler);
router.post('/', createOrgHandler);
router.patch('/:id', updateOrgHandler);
router.delete('/:id', deleteOrgHandler);
router.get('/:id/users', listOrgUsersHandler);
router.post('/:id/admins', createOrgAdminHandler);

export default router;
