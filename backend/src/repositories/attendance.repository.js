import { supabaseAdmin } from '../lib/supabase.js';

export const attendanceRepository = {
  findCourse(id) {
    return supabaseAdmin.from('courses').select('id,code,title,teacher_id').eq('id', id).maybeSingle();
  },
  listRoster(courseId) {
    return supabaseAdmin.from('enrollments')
      .select('student:profiles!enrollments_student_id_fkey(id,full_name,roll_no,is_active)')
      .eq('course_id', courseId);
  },
  listForDate(courseId, date) {
    return supabaseAdmin.from('attendance').select('student_id,status')
      .eq('course_id', courseId).eq('attendance_date', date);
  },
  listCourseTotals(courseId) {
    return supabaseAdmin.from('attendance_totals').select('student_id,present,late,total').eq('course_id', courseId);
  },
  save(rows) {
    return supabaseAdmin.from('attendance')
      .upsert(rows, { onConflict: 'course_id,student_id,attendance_date' }).select('student_id');
  },
  listStudentTotals(studentId) {
    return supabaseAdmin.from('attendance_totals').select('course_id,present,late,total').eq('student_id', studentId);
  },
  listCourses(ids) {
    if (!ids.length) return Promise.resolve({ data: [], error: null });
    return supabaseAdmin.from('courses').select('id,code,title').in('id', ids).order('title');
  },
  listStudentRecords(studentId, { page, pageSize }) {
    return supabaseAdmin.from('attendance')
      .select('id,course_id,attendance_date,status', { count: 'exact' })
      .eq('student_id', studentId)
      .order('attendance_date', { ascending: false }).order('id')
      .range((page - 1) * pageSize, page * pageSize - 1);
  },
};
