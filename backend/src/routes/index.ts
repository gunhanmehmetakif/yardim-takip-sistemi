import { Router } from 'express';
import authRouter from '../modules/auth/route';
import usersRouter from '../modules/users/route';
import superAdminRouter from '../modules/super-admin/route';
import organizationsRouter from '../modules/organizations/route';
import orgAdminRouter from '../modules/org-admin/route';

const router = Router();

router.use('/auth', authRouter);
router.use('/users', usersRouter);
router.use('/super-admin', superAdminRouter);
router.use('/super-admin/organizations', organizationsRouter);
router.use('/org', orgAdminRouter);

export default router;
