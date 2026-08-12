import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { rsvpStatusSchema } from '../validators/rsvps.validators';
import * as service from '../services/rsvps.service';

export const setRsvpHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const meetupId = Number(req.params.id);
  if (!Number.isInteger(meetupId)) throw ApiError.badRequest('Invalid meetup id.');

  const parsed = rsvpStatusSchema.safeParse(req.body);
  if (!parsed.success) throw ApiError.badRequest('status must be one of GOING, MAYBE, DECLINED.', 'VALIDATION_ERROR');

  const rsvp = await service.setRsvp(meetupId, req.user.userId, parsed.data.status);
  res.status(200).json({ success: true, data: rsvp });
});

export const withdrawRsvpHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const meetupId = Number(req.params.id);
  if (!Number.isInteger(meetupId)) throw ApiError.badRequest('Invalid meetup id.');

  await service.withdrawRsvp(meetupId, req.user.userId);
  res.status(204).send();
});

export const listAttendeesHandler = asyncHandler(async (req: Request, res: Response) => {
  const meetupId = Number(req.params.id);
  if (!Number.isInteger(meetupId)) throw ApiError.badRequest('Invalid meetup id.');
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const attendees = await service.getAttendees(meetupId, status);
  res.status(200).json({ success: true, data: attendees });
});

export const myRsvpsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const rsvps = await service.getMyRsvps(req.user.userId);
  res.status(200).json({ success: true, data: rsvps });
});
