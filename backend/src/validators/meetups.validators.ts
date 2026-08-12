import { z } from 'zod';

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;

const baseMeetupSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(5000),
  categoryId: z.number().int().positive().nullable().optional(),
  eventDate: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date'),
  startTime: z.string().regex(timeRegex, 'Invalid start time'),
  endTime: z.string().regex(timeRegex, 'Invalid end time'),
  locationName: z.string().trim().min(2).max(150),
  address: z.string().trim().min(2).max(255),
  capacity: z.number().int().min(0).max(100000),
});

export const createMeetupSchema = baseMeetupSchema.refine((data) => data.endTime > data.startTime, {
  message: 'End time must be after start time',
  path: ['endTime'],
});

export const updateMeetupSchema = baseMeetupSchema.partial().refine(
  (data) => !(data.startTime && data.endTime) || data.endTime > data.startTime,
  { message: 'End time must be after start time', path: ['endTime'] }
);

export const listMeetupsQuerySchema = z.object({
  search: z.string().trim().max(150).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  upcoming: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});
