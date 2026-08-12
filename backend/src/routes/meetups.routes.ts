import { Router } from 'express';
import {
  listMeetupsHandler, getMeetupHandler, listMyMeetupsHandler,
  createMeetupHandler, updateMeetupHandler, deleteMeetupHandler,
} from '../controllers/meetups.controller';
import { setRsvpHandler, withdrawRsvpHandler, listAttendeesHandler } from '../controllers/rsvps.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', listMeetupsHandler);
router.get('/mine', authenticate, listMyMeetupsHandler);
router.get('/:id', getMeetupHandler);
router.post('/', authenticate, createMeetupHandler);
router.put('/:id', authenticate, updateMeetupHandler);
router.delete('/:id', authenticate, deleteMeetupHandler);

router.get('/:id/rsvps', listAttendeesHandler);
router.post('/:id/rsvp', authenticate, setRsvpHandler);
router.put('/:id/rsvp', authenticate, setRsvpHandler);
router.delete('/:id/rsvp', authenticate, withdrawRsvpHandler);

export default router;
