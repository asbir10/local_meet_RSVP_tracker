import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { createMeetupSchema, updateMeetupSchema, listMeetupsQuerySchema } from '../validators/meetups.validators';
import * as service from '../services/meetups.service';

export const listMeetupsHandler = asyncHandler(async (req: Request, res: Response) => {
  const parsed = listMeetupsQuerySchema.safeParse(req.query);
  if (!parsed.success) throw ApiError.badRequest('Invalid query parameters.', 'VALIDATION_ERROR');
  const { search, categoryId, upcoming, page, limit } = parsed.data;
  const result = await service.listMeetups({ search, categoryId, upcomingOnly: upcoming, page, limit });
  res.status(200).json({ success: true, data: result.data, pagination: result.pagination });
});

export const getMeetupHandler = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw ApiError.badRequest('Invalid meetup id.');
  const meetup = await service.getMeetup(id);
  res.status(200).json({ success: true, data: meetup });
});

export const listMyMeetupsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const meetups = await service.listMyMeetups(req.user.userId);
  res.status(200).json({ success: true, data: meetups });
});

export const createMeetupHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const parsed = createMeetupSchema.safeParse(req.body);
  if (!parsed.success) {
    throw ApiError.unprocessable(parsed.error.errors[0]?.message ?? 'Invalid meetup data.', 'VALIDATION_ERROR');
  }
  const meetup = await service.createMeetup(req.user.userId, {
    ...parsed.data,
    categoryId: parsed.data.categoryId ?? null,
  });
  res.status(201).json({ success: true, data: meetup });
});

// Ownership is re-verified inside the service layer against the DB row,
// never against anything the client sent — see meetups.service.ts.
export const updateMeetupHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw ApiError.badRequest('Invalid meetup id.');

  const parsed = updateMeetupSchema.safeParse(req.body);
  if (!parsed.success) {
    throw ApiError.unprocessable(parsed.error.errors[0]?.message ?? 'Invalid meetup data.', 'VALIDATION_ERROR');
  }

  const meetup = await service.updateMeetup(id, req.user.userId, parsed.data);
  res.status(200).json({ success: true, data: meetup });
});

export const deleteMeetupHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw ApiError.badRequest('Invalid meetup id.');

  const result = await service.cancelOrDeleteMeetup(id, req.user.userId);
  res.status(200).json({ success: true, data: result });
});
