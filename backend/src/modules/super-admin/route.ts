import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';
import {
  listUsersHandler,
  updateUserHandler,
  deleteUserHandler,
  toggleActivationHandler,
} from './controller';

const router = Router();

router.use(authenticate, authorize(Role.SUPER_ADMIN));

router.get('/users', listUsersHandler);
router.patch('/users/:id', updateUserHandler);
router.delete('/users/:id', deleteUserHandler);
router.patch('/users/:id/activate', toggleActivationHandler);

export default router;
