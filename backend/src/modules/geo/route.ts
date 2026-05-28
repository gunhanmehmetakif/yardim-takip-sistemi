import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { yerlesimlerHandler } from './controller';

const router = Router();

router.use(authenticate);

router.get('/yerlesimler', yerlesimlerHandler);

export default router;
