import { Router } from 'express';
import authRoutes from './auth.routes';
import meetupsRoutes from './meetups.routes';
import categoriesRoutes from './categories.routes';
import myRsvpsRoutes from './rsvps.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/meetups', meetupsRoutes);
router.use('/categories', categoriesRoutes);
router.use('/users/me/rsvps', myRsvpsRoutes);

export default router;
