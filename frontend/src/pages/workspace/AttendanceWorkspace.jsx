import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api.js';
import { useApiQuery } from '../../lib/queryClient.js';
import { useToast } from '../../components/ToastContext.jsx';

/** Today as YYYY-MM-DD in the user's own timezone. */
function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

const OPTIONS = [['present', 'Present'], ['late', 'Late'], ['absent', 'Absent']];

/** Mark attendance: choose a course and date, then set each student present, late or absent. */
export default function AttendanceWorkspace({ role }) {
  const queryClient = useQueryClient();
  const addToast = useToast();
  const [chosenCourseId, setChosenCourseId] = useState('');
  const [date, setDate] = useState(today);
  // Only unsaved changes live here; saved values come from the server.
  const [draft, setDraft] = useState({});
  const [saveError, setSaveError] = useState('');
  const [busy, setBusy] = useState(false);

  const coursesQuery = useApiQuery(['courses'], '/courses', { page: 1, pageSize: 100 });
  const courses = coursesQuery.data?.data ?? [];
  const courseId = chosenCourseId || courses[0]?.id || '';
  const sheetQuery = useApiQuery(
    ['courses', courseId, 'attendance'], `/courses/${courseId}/attendance`, { date },
    { enabled: Boolean(courseId && date) },
  );
  // While another date loads, the previous date's marks must not be shown or edited.
  const loading = coursesQuery.isPending || (Boolean(courseId && date) && (sheetQuery.isPending || sheetQuery.isPlaceholderData));
  const loadError = coursesQuery.error?.message || sheetQuery.error?.message || '';
  const rows = !loading && !loadError && date ? sheetQuery.data?.data ?? [] : [];
  const statusOf = (row) => draft[row.student.id] ?? row.status;
  const changes = rows.filter((row) => draft[row.student.id] && draft[row.student.id] !== row.status);
  const present = rows.filter((row) => statusOf(row) === 'present').length;
  const late = rows.filter((row) => statusOf(row) === 'late').length;
  const absent = rows.filter((row) => statusOf(row) === 'absent').length;

  function switchSheet(apply) {
    if (changes.length && !window.confirm('You have unsaved attendance. Leave without saving it?')) return;
    setDraft({}); setSaveError('');
    apply();
  }

  async function save() {
    setBusy(true); setSaveError('');
    try {
      const records = changes.map((row) => ({ student_id: row.student.id, status: draft[row.student.id] }));
      await apiFetch(`/courses/${courseId}/attendance`, { method: 'PUT', body: JSON.stringify({ date, records }) });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      await queryClient.invalidateQueries({ queryKey: ['courses', courseId, 'attendance'] });
      setDraft({});
      addToast('Attendance saved.');
    } catch (reason) { setSaveError(reason.message); } finally { setBusy(false); }
  }

  return <section className="classroom-section" aria-labelledby="attendance-heading">
    <div className="section-heading"><div>
      <p className="eyebrow">DAILY REGISTER</p>
      <h1 id="attendance-heading">Attendance</h1>
      <p className="section-subtitle">Choose a course and date, mark each student present, late or absent, then save.</p>
    </div></div>

    <div className="list-toolbar attendance-toolbar">
      <label className="filter-label">Course<select value={courseId} disabled={busy || !courses.length} onChange={(event) => { const { value } = event.target; switchSheet(() => setChosenCourseId(value)); }}>
        {!courses.length ? <option value="">No courses</option> : null}
        {courses.map((course) => <option key={course.id} value={course.id}>{course.code} · {course.title}</option>)}
      </select></label>
      <label className="filter-label">Date<input type="date" value={date} max={today()} disabled={busy} onChange={(event) => { const { value } = event.target; switchSheet(() => setDate(value)); }} /></label>
    </div>

    {loadError ? <div className="form-alert" role="alert">{loadError} <button className="inline-button" onClick={() => (coursesQuery.error ? coursesQuery : sheetQuery).refetch()}>Retry</button></div> : null}
    {loading ? <div className="data-state" role="status">Loading students…</div> : null}
    {!loading && !loadError && !courses.length ? <div className="empty-state"><h2>No courses yet</h2><p>{role === 'admin' ? 'Create a course and enroll students before marking attendance.' : 'Ask an administrator to assign a course to you.'}</p></div> : null}
    {!loading && !loadError && courses.length && !date ? <div className="empty-state"><h2>Choose a date</h2><p>The student list will appear here.</p></div> : null}
    {!loading && !loadError && courseId && date && !rows.length ? <div className="empty-state"><h2>No active students in this course</h2><p>Enroll students from the Courses page. Deactivated accounts are not listed.</p></div> : null}

    {rows.length ? <>
      <div className="attendance-summary">
        <p role="status"><strong>{present}</strong> present · <strong>{late}</strong> late · <strong>{absent}</strong> absent · <strong>{rows.length - present - late - absent}</strong> not marked</p>
        <button type="button" className="secondary-button" disabled={busy} onClick={() => setDraft(Object.fromEntries(rows.map((row) => [row.student.id, 'present'])))}>Mark all present</button>
      </div>
      <ul className="attendance-list">{rows.map((row) => {
        const { student, overall } = row;
        const status = statusOf(row);
        return <li className="attendance-row" key={student.id}>
          <div className="attendance-student"><strong>{student.full_name}</strong><small>{student.roll_no || 'No roll number'} · {overall.total ? `${overall.percentage}% overall (${overall.attended} of ${overall.total} days)` : 'No attendance yet'}</small></div>
          <div className="attendance-options" role="group" aria-label={`Attendance for ${student.full_name}`}>
            {OPTIONS.map(([option, label]) => <button type="button" key={option} className={`attendance-option is-${option}`} aria-pressed={status === option} disabled={busy} onClick={() => setDraft((value) => ({ ...value, [student.id]: option }))}>{label}</button>)}
          </div>
        </li>;
      })}</ul>
      {saveError ? <p className="form-alert" role="alert">{saveError}</p> : null}
      <div className="attendance-save">
        <span>{changes.length ? `${changes.length} unsaved ${changes.length === 1 ? 'change' : 'changes'}` : 'No unsaved changes'}</span>
        <button type="button" className="primary-button" disabled={busy || !changes.length} onClick={save}>{busy ? 'Saving…' : 'Save attendance'}</button>
      </div>
    </> : null}
  </section>;
}
