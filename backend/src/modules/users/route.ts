import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { getMeHandler, updateProfileHandler, changePasswordHandler } from './controller';

const router = Router();

router.use(authenticate);

router.get('/me', getMeHandler);
router.patch('/me', updateProfileHandler);
router.patch('/me/password', changePasswordHandler);

export default router;
