import { Router } from 'express';
import { myRsvpsHandler } from '../controllers/rsvps.controller';
import { authenticate } from '../middleware/auth';

// Mounted at /api/users/me/rsvps
const router = Router();
router.get('/', authenticate, myRsvpsHandler);

export default router;
