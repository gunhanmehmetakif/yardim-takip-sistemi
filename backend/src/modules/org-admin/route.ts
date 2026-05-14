import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import {
  listUsersHandler,
  createUserHandler,
  updateUserHandler,
  deleteUserHandler,
  getPermissionsHandler,
  updatePermissionsHandler,
} from './controller';

const router = Router();

router.use(authenticate, authorize(Role.ORG_ADMIN));

router.get('/users', listUsersHandler);
router.post('/users', createUserHandler);
router.patch('/users/:id', updateUserHandler);
router.delete('/users/:id', deleteUserHandler);
router.get('/users/:id/permissions', getPermissionsHandler);
router.put('/users/:id/permissions', updatePermissionsHandler);

export default router;
