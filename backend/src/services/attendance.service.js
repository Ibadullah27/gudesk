import { AppError } from '../errors/AppError.js';
import { attendanceRepository } from '../repositories/attendance.repository.js';

function unwrap({ data, error }) {
  if (error) throw new AppError(500, 'DATABASE_ERROR', 'The attendance request could not be completed.');
  return data;
}

/** Late students attended the class, so they count towards the percentage. */
export function withPercentage({ present = 0, late = 0, total = 0 } = {}) {
  const attended = present + late;
  return { present, late, attended, total, percentage: total ? Math.round((attended / total) * 100) : null };
}

class AttendanceService {
  async assertCourseManager(courseId, profile) {
    const course = unwrap(await attendanceRepository.findCourse(courseId));
    if (!course) throw new AppError(404, 'COURSE_NOT_FOUND', 'The course was not found.');
    const canManage = profile.role === 'admin' || (profile.role === 'teacher' && course.teacher_id === profile.id);
    if (!canManage) throw new AppError(403, 'FORBIDDEN', 'You can only manage attendance in your own courses.');
    return course;
  }

  async sheet(courseId, date, profile) {
    const course = await this.assertCourseManager(courseId, profile);
    const [roster, records, totals] = (await Promise.all([
      attendanceRepository.listRoster(courseId),
      attendanceRepository.listForDate(courseId, date),
      attendanceRepository.listCourseTotals(courseId),
    ])).map(unwrap);
    const statusById = new Map(records.map((row) => [row.student_id, row.status]));
    const totalsById = new Map(totals.map((row) => [row.student_id, row]));
    const data = roster.map(({ student }) => student)
      // Deactivated students stay visible only on dates they were already marked.
      .filter((student) => student && (student.is_active || statusById.has(student.id)))
      .sort((a, b) => a.full_name.localeCompare(b.full_name))
      .map(({ id, full_name, roll_no }) => ({
        student: { id, full_name, roll_no },
        status: statusById.get(id) ?? null,
        overall: withPercentage(totalsById.get(id)),
      }));
    return { course: { id: course.id, code: course.code, title: course.title }, date, data };
  }

  async save(courseId, { date, records }, profile) {
    await this.assertCourseManager(courseId, profile);
    const roster = unwrap(await attendanceRepository.listRoster(courseId));
    const enrolledIds = new Set(roster.map(({ student }) => student?.id).filter(Boolean));
    if (records.some(({ student_id }) => !enrolledIds.has(student_id))) {
      throw new AppError(422, 'INVALID_STUDENT', 'A student on this list is no longer enrolled. Reload the page and try again.');
    }
    const saved = unwrap(await attendanceRepository.save(records.map(({ student_id, status }) => ({
      course_id: courseId, student_id, attendance_date: date, status, marked_by: profile.id, updated_at: new Date().toISOString(),
    }))));
    return { date, saved: saved.length };
  }

  async mine(profile, filters) {
    const [totals, recordsResult] = await Promise.all([
      attendanceRepository.listStudentTotals(profile.id).then(unwrap),
      attendanceRepository.listStudentRecords(profile.id, filters),
    ]);
    const records = unwrap(recordsResult);
    const courses = unwrap(await attendanceRepository.listCourses(totals.map(({ course_id }) => course_id)));
    const totalsById = new Map(totals.map((row) => [row.course_id, row]));
    const courseById = new Map(courses.map((course) => [course.id, course]));
    return {
      courses: courses.map((course) => ({ ...course, ...withPercentage(totalsById.get(course.id)) })),
      data: records.map(({ id, course_id, attendance_date, status }) => ({ id, date: attendance_date, status, course: courseById.get(course_id) ?? null })),
      meta: { ...filters, total: recordsResult.count ?? 0 },
    };
  }
}

export const attendanceService = new AttendanceService();
