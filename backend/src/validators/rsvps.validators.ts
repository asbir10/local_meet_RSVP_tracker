import { z } from 'zod';

export const rsvpStatusSchema = z.object({
  status: z.enum(['GOING', 'MAYBE', 'DECLINED']),
});
