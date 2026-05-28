import { Router } from 'express';
import authRouter from '../modules/auth/route';
import usersRouter from '../modules/users/route';
import superAdminRouter from '../modules/super-admin/route';
import organizationsRouter from '../modules/organizations/route';
import orgAdminRouter from '../modules/org-admin/route';
import ihtiyacSahibiRouter from '../modules/ihtiyac-sahibi/route';
import yardimKalemiRouter from '../modules/yardim-kalemi/route';
import onBasvuruRouter from '../modules/on-basvuru/route';
import dashboardRouter from '../modules/dashboard/route';
import ihtiyaclarRouter from '../modules/ihtiyaclar/route';
import yardimlarRouter from '../modules/yardimlar/route';
import geoRouter from '../modules/geo/route';
import ziyaretlerRouter from '../modules/ziyaretler/route';

const router = Router();

router.use('/auth', authRouter);
router.use('/users', usersRouter);
router.use('/super-admin', superAdminRouter);
router.use('/super-admin/organizations', organizationsRouter);
router.use('/org', orgAdminRouter);
router.use('/ihtiyac-sahibi', ihtiyacSahibiRouter);
router.use('/yardim-kalemleri', yardimKalemiRouter);
router.use('/on-basvuru', onBasvuruRouter);
router.use('/dashboard', dashboardRouter);
router.use('/ihtiyaclar', ihtiyaclarRouter);
router.use('/yardimlar', yardimlarRouter);
router.use('/geo', geoRouter);
router.use('/ziyaretler', ziyaretlerRouter);

export default router;
