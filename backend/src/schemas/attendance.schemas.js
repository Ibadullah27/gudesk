import { z } from 'zod';

const FURTHEST_TIMEZONE_MS = 14 * 60 * 60 * 1000;

// The server runs in UTC, so allow "today" in every timezone but nothing later.
const attendanceDate = z.iso.date('Choose a valid date.')
  .refine((value) => value >= '2000-01-01', 'Choose a valid date.')
  .refine(
    (value) => value <= new Date(Date.now() + FURTHEST_TIMEZONE_MS).toISOString().slice(0, 10),
    'Attendance cannot be marked for a future date.',
  );

export const attendanceQuerySchema = z.object({ date: attendanceDate });

export const saveAttendanceSchema = z.object({
  date: attendanceDate,
  records: z.array(z.object({
    student_id: z.string().uuid(),
    status: z.enum(['present', 'late', 'absent']),
  })).min(1).max(1000),
}).refine(
  ({ records }) => new Set(records.map(({ student_id }) => student_id)).size === records.length,
  { path: ['records'], message: 'Each student can only be listed once.' },
);

export const myAttendanceQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
