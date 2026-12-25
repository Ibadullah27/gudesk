import { useState } from 'react';
import { useApiQuery } from '../../lib/queryClient.js';
import AttendanceCalendar from './AttendanceCalendar.jsx';

const percent = (value) => (value == null ? '—' : `${value}%`);

/** One student's classes, marks and attendance for a calendar year. */
export default function StudentRecord({ studentId, onBack }) {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [courseId, setCourseId] = useState('');
  const query = useApiQuery(['students', studentId, 'record'], `/students/${studentId}/record`, { year });
  const record = query.data?.data;
  const error = query.error?.message ?? '';
  const loadingYear = query.isPlaceholderData;

  const back = <button type="button" className="inline-button record-back" onClick={onBack}>← All students</button>;
  if (error) return <section className="classroom-section">{back}<div className="form-alert" role="alert">{error} <button className="inline-button" onClick={() => query.refetch()}>Retry</button></div></section>;
  if (!record) return <section className="classroom-section">{back}<div className="data-state" role="status">Loading student record…</div></section>;

  const { student, courses, overall } = record;
  const visibleCourses = courses.filter((course) => course.can_view);
  const days = loadingYear ? [] : record.attendance.filter((row) => !courseId || row.course_id === courseId);
  const count = (status) => days.filter((row) => row.status === status).length;

  return <section className="classroom-section" aria-labelledby="record-heading">
    {back}
    <div className="section-heading"><div>
      <p className="eyebrow">STUDENT RECORD</p>
      <h1 id="record-heading">{student.full_name}</h1>
      <p className="section-subtitle">{student.roll_no || 'No roll number'} · {student.email}{student.is_active ? '' : ' · Inactive account'}</p>
    </div></div>

    <dl className="record-stats">
      <div><dt>Classes</dt><dd>{courses.length}</dd></div>
      <div><dt>Attendance, all years</dt><dd>{percent(overall.attendance.percentage)}</dd><dd className="record-note">{overall.attendance.total ? `${overall.attendance.attended} of ${overall.attendance.total} attended, ${overall.attendance.late} late` : 'Not marked yet'}</dd></div>
      <div><dt>Marks</dt><dd>{percent(overall.marks.percentage)}</dd><dd className="record-note">{overall.marks.graded_count ? `${overall.marks.obtained} of ${overall.marks.possible} points` : 'No graded work'}</dd></div>
    </dl>

    <section className="record-block" aria-labelledby="record-classes">
      <h2 id="record-classes">Classes and marks</h2>
      {!courses.length ? <div className="empty-state"><h2>Not enrolled in any class</h2><p>Enroll this student from the Courses page.</p></div> : null}
      <div className="marks-course-list">{courses.map((course) => <article className="marks-course-card" key={course.id}>
        <header><div><span className="course-code">{course.code}</span><h2>{course.title}</h2><p className="record-note">{course.teacher ? `Teacher: ${course.teacher}` : 'No teacher'}{course.can_view ? ` · Attendance: ${percent(course.attendance.percentage)}` : ''}</p></div>
          {course.can_view ? <strong className="marks-course-total">{percent(course.marks.percentage)}<small>{course.marks.graded_count ? `${course.marks.obtained} / ${course.marks.possible} points` : 'No graded work'}</small></strong> : null}</header>
        {!course.can_view ? <p className="record-note record-private">Only this class’s teacher and administrators can see its marks and attendance.</p>
          : !course.items.length ? <p className="record-note record-private">No assignments or published quizzes yet.</p>
            : <div className="student-marks-list">{course.items.map((item) => <div className="student-mark-row" key={`${item.kind}-${item.id}`}><div><strong>{item.title}</strong><small>{item.kind}{item.is_late ? ' · submitted late' : ''}</small>{item.feedback ? <p>{item.feedback}</p> : null}</div><span className={`status-tag ${item.status === 'graded' ? 'is-active' : ''}`}>{item.status === 'graded' ? `${item.obtained} / ${item.total}` : item.status.replaceAll('_', ' ')}</span></div>)}</div>}
      </article>)}</div>
    </section>

    <section className="record-block" aria-labelledby="record-attendance">
      <h2 id="record-attendance">Attendance in {year}</h2>
      <div className="record-controls">
        <label className="filter-label">Class<select value={courseId} onChange={(event) => setCourseId(event.target.value)}>
          <option value="">All classes</option>
          {visibleCourses.map((course) => <option key={course.id} value={course.id}>{course.code} · {course.title}</option>)}
        </select></label>
        <div className="record-year" role="group" aria-label="Year">
          <button type="button" className="secondary-button" disabled={year <= 2000} onClick={() => setYear(year - 1)}>{year - 1}</button>
          <button type="button" className="secondary-button" disabled={year >= thisYear} onClick={() => setYear(year + 1)}>{year + 1}</button>
        </div>
      </div>
      <p className="record-legend" role="status">{loadingYear ? 'Loading…' : <><span className="legend-mark is-present">P</span>{count('present')} present <span className="legend-mark is-late">L</span>{count('late')} late <span className="legend-mark is-absent">A</span>{count('absent')} absent</>}</p>
      {!courseId && visibleCourses.length > 1 ? <p className="record-note">On days with several classes, the calendar shows absent first, then late.</p> : null}
      <AttendanceCalendar year={year} records={days} />
    </section>
  </section>;
}
