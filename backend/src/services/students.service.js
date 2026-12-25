import { AppError } from '../errors/AppError.js';
import { gradesRepository } from '../repositories/grades.repository.js';
import { studentsRepository } from '../repositories/students.repository.js';
import { withPercentage } from './attendance.service.js';
import { assessmentRow } from './grades.service.js';

function unwrap({ data, error }) {
  if (error) throw new AppError(500, 'DATABASE_ERROR', 'The student records could not be loaded.');
  return data;
}

function markSummary(items) {
  const graded = items.filter(({ status }) => status === 'graded');
  const obtained = graded.reduce((sum, item) => sum + item.obtained, 0);
  const possible = graded.reduce((sum, item) => sum + item.total, 0);
  return { obtained, possible, percentage: possible ? Math.round((obtained / possible) * 10000) / 100 : null, graded_count: graded.length };
}

class StudentsService {
  async list(filters, profile) {
    const meta = { page: filters.page, pageSize: filters.pageSize, total: 0 };
    let courseIds = null;
    if (profile.role !== 'admin') {
      courseIds = unwrap(await studentsRepository.listTaughtCourseIds(profile.id)).map(({ id }) => id);
      if (!courseIds.length) return { data: [], meta };
    }
    const result = await studentsRepository.list(filters, courseIds);
    const data = unwrap(result).map(({ id, full_name, roll_no, is_active }) => ({ id, full_name, roll_no, is_active }));
    return { data, meta: { ...meta, total: result.count ?? 0 } };
  }

  /** Teachers see every class the student is in, but marks and attendance only for their own classes. */
  async record(studentId, year, profile) {
    const [student, enrollments] = (await Promise.all([
      studentsRepository.findStudent(studentId), studentsRepository.listEnrolledCourses(studentId),
    ])).map(unwrap);
    const courses = enrollments.map(({ course }) => course).filter(Boolean).sort((a, b) => a.title.localeCompare(b.title));
    const canView = (course) => profile.role === 'admin' || course.teacher_id === profile.id;
    const ids = courses.filter(canView).map(({ id }) => id);
    // The same answer for "missing" and "not yours", so teachers cannot probe for other students.
    if (!student || (profile.role !== 'admin' && !ids.length)) {
      throw new AppError(404, 'STUDENT_NOT_FOUND', 'This student was not found in your classes.');
    }
    const [assignments, quizzes, totals, attendance] = ids.length ? (await Promise.all([
      studentsRepository.listAssignments(ids), studentsRepository.listPublishedQuizzes(ids),
      studentsRepository.listAttendanceTotals(studentId, ids), studentsRepository.listAttendanceForYear(studentId, ids, year),
    ])).map(unwrap) : [[], [], [], []];
    const [questions, submissions, attempts] = (await Promise.all([
      gradesRepository.listQuizQuestionMarks(quizzes.map(({ id }) => id)),
      gradesRepository.listSubmissions(assignments.map(({ id }) => id), [studentId]),
      gradesRepository.listAttempts(quizzes.map(({ id }) => id), [studentId]),
    ])).map(unwrap);
    const quizTotals = new Map();
    for (const { quiz_id, marks } of questions) quizTotals.set(quiz_id, (quizTotals.get(quiz_id) ?? 0) + Number(marks));
    const submissionById = new Map(submissions.map((row) => [row.assignment_id, row]));
    const attemptById = new Map(attempts.map((row) => [row.quiz_id, row]));
    const totalsById = new Map(totals.map((row) => [row.course_id, row]));

    const visibleItems = [];
    const courseRecords = courses.map((course) => {
      const base = { id: course.id, code: course.code, title: course.title, teacher: course.teacher?.full_name ?? null };
      if (!canView(course)) return { ...base, can_view: false };
      const items = [
        ...assignments.filter((row) => row.course_id === course.id).map((row) => assessmentRow(row, submissionById.get(row.id), 'assignment')),
        ...quizzes.filter((row) => row.course_id === course.id).map((row) => assessmentRow({ ...row, total_marks: quizTotals.get(row.id) ?? 0 }, attemptById.get(row.id), 'quiz')),
      ];
      visibleItems.push(...items);
      return { ...base, can_view: true, items, marks: markSummary(items), attendance: withPercentage(totalsById.get(course.id)) };
    });
    const sum = (key) => totals.reduce((total, row) => total + row[key], 0);
    return {
      student,
      courses: courseRecords,
      overall: { marks: markSummary(visibleItems), attendance: withPercentage({ present: sum('present'), late: sum('late'), total: sum('total') }) },
      year,
      attendance: attendance.map(({ course_id, attendance_date, status }) => ({ course_id, date: attendance_date, status })),
    };
  }
}

export const studentsService = new StudentsService();
