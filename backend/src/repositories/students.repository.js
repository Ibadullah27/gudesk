import { supabaseAdmin } from '../lib/supabase.js';

const PAGE = 1000;
const safeSearch = (value) => value.replace(/[%,().*]/g, '');

export const studentsRepository = {
  listTaughtCourseIds(teacherId) {
    return supabaseAdmin.from('courses').select('id').eq('teacher_id', teacherId);
  },
  /** `courseIds` limits the list to students enrolled in those courses; null lists everyone. */
  list({ page, pageSize, search }, courseIds) {
    const columns = 'id,full_name,roll_no,is_active';
    let query = supabaseAdmin.from('profiles')
      .select(courseIds ? `${columns},enrollments!enrollments_student_id_fkey!inner(course_id)` : columns, { count: 'exact' })
      .eq('role', 'student');
    if (courseIds) query = query.in('enrollments.course_id', courseIds);
    if (search) {
      const term = safeSearch(search);
      query = query.or(`full_name.ilike.%${term}%,roll_no.ilike.%${term}%`);
    }
    return query.order('full_name').order('id').range((page - 1) * pageSize, page * pageSize - 1);
  },
  findStudent(id) {
    return supabaseAdmin.from('profiles').select('id,full_name,email,roll_no,is_active').eq('id', id).eq('role', 'student').maybeSingle();
  },
  listEnrolledCourses(studentId) {
    return supabaseAdmin.from('enrollments')
      .select('course:courses!enrollments_course_id_fkey(id,code,title,teacher_id,teacher:profiles!courses_teacher_id_fkey(full_name))')
      .eq('student_id', studentId);
  },
  listAssignments(courseIds) {
    return supabaseAdmin.from('assignments').select('id,course_id,title,total_marks,due_at').in('course_id', courseIds).order('due_at');
  },
  listPublishedQuizzes(courseIds) {
    return supabaseAdmin.from('quizzes').select('id,course_id,title').in('course_id', courseIds).eq('is_published', true).order('opens_at');
  },
  listAttendanceTotals(studentId, courseIds) {
    return supabaseAdmin.from('attendance_totals').select('course_id,present,late,total').eq('student_id', studentId).in('course_id', courseIds);
  },
  /** A full year across several courses can pass the API's 1,000 row limit, so read it in pages. */
  async listAttendanceForYear(studentId, courseIds, year) {
    const rows = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabaseAdmin.from('attendance').select('id,course_id,attendance_date,status')
        .eq('student_id', studentId).in('course_id', courseIds)
        .gte('attendance_date', `${year}-01-01`).lte('attendance_date', `${year}-12-31`)
        .order('attendance_date').order('id').range(from, from + PAGE - 1);
      if (error) return { data: null, error };
      rows.push(...data);
      if (data.length < PAGE) return { data: rows, error: null };
    }
  },
};
