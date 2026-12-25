import { z } from 'zod';

export const listStudentsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).default(''),
});
export const studentIdSchema = z.object({ id: z.string().uuid() });
export const studentRecordQuerySchema = z.object({ year: z.coerce.number().int().min(2000).max(2100) });
