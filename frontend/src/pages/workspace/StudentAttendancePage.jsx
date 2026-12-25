import { useState } from 'react';
import { useApiQuery } from '../../lib/queryClient.js';
import Pagination from './Pagination.jsx';

const EMPTY = { courses: [], data: [], meta: { page: 1, pageSize: 20, total: 0 } };
const STATUS_CLASS = { present: 'is-active', late: 'status-open', absent: 'status-rejected' };
// Midnight local time keeps the calendar day the teacher chose.
const dayLabel = (date) => new Date(`${date}T00:00:00`).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** A student's own attendance: percentage per course, then each marked day. */
export default function StudentAttendancePage() {
  const [page, setPage] = useState(1);
  const query = useApiQuery(['me', 'attendance'], '/me/attendance', { page, pageSize: 20 });
  const { courses, data: records, meta } = query.data ?? EMPTY;
  const loading = query.isPending;
  const error = query.error?.message ?? '';

  return <section className="classroom-section" aria-labelledby="my-attendance-heading">
    <div className="section-heading"><div>
      <p className="eyebrow">YOUR ATTENDANCE</p>
      <h1 id="my-attendance-heading">Attendance</h1>
      <p className="section-subtitle">Percentages count only the days your teacher has marked. Late days count as attended.</p>
    </div></div>
    {error ? <div className="form-alert" role="alert">{error} <button className="inline-button" onClick={() => query.refetch()}>Retry</button></div> : null}
    {loading ? <div className="data-state" role="status">Loading attendance…</div> : null}
    {!loading && !error && !records.length ? <div className="empty-state"><h2>No attendance yet</h2><p>Your attendance will appear here after your teacher marks it.</p></div> : null}
    {!loading && records.length ? <>
      <ul className="attendance-list">{courses.map((course) => <li className="attendance-row" key={course.id}>
        <div className="attendance-student"><strong>{course.title}</strong><small>{course.code} · {course.attended} of {course.total} days attended{course.late ? `, ${course.late} late` : ''}</small></div>
        <strong className="attendance-percentage">{course.percentage}%</strong>
      </li>)}</ul>
      <div className="responsive-table"><table><thead><tr><th>Date</th><th>Course</th><th>Status</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}>
        <td data-label="Date"><strong>{dayLabel(record.date)}</strong></td>
        <td data-label="Course">{record.course?.title ?? '—'}<small>{record.course?.code ?? ''}</small></td>
        <td data-label="Status"><span className={`status-tag ${STATUS_CLASS[record.status]}`}>{record.status}</span></td>
      </tr>)}</tbody></table></div>
      <Pagination meta={meta} page={page} setPage={setPage} />
    </> : null}
  </section>;
}
