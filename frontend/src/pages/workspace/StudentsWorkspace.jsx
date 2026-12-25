import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { EMPTY_PAGE, useApiQuery } from '../../lib/queryClient.js';
import Pagination from './Pagination.jsx';
import StudentRecord from './StudentRecord.jsx';

/** Student list at /{role}/students, and one student's record at /{role}/students/{id}. */
export default function StudentsWorkspace({ role }) {
  const navigate = useNavigate();
  const studentId = useLocation().pathname.split('/')[3];
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const query = useApiQuery(['students'], '/students', { page, pageSize: 20, search: searchQuery }, { enabled: !studentId });

  if (studentId) return <StudentRecord key={studentId} studentId={studentId} onBack={() => navigate(`/${role}/students`)} />;

  const { data: students, meta } = query.data ?? EMPTY_PAGE;
  const loading = query.isPending;
  const error = query.error?.message ?? '';
  return <section className="classroom-section" aria-labelledby="students-heading">
    <div className="section-heading"><div>
      <p className="eyebrow">STUDENT RECORDS</p>
      <h1 id="students-heading">Students</h1>
      <p className="section-subtitle">{role === 'admin' ? 'Open a student to see their classes, marks and attendance.' : 'Students in your classes. Open one to see their classes, marks and attendance.'}</p>
    </div><span className="count-pill">{meta.total} {meta.total === 1 ? 'student' : 'students'}</span></div>
    <div className="list-toolbar"><form className="search-bar" role="search" onSubmit={(event) => { event.preventDefault(); setPage(1); setSearchQuery(search.trim()); }}><label className="sr-only" htmlFor="student-search">Search students</label><input id="student-search" placeholder="Search name or roll number" value={search} onChange={(event) => setSearch(event.target.value)} /><button className="secondary-button">Search</button></form></div>
    {error ? <div className="form-alert" role="alert">{error} <button className="inline-button" onClick={() => query.refetch()}>Retry</button></div> : null}
    {loading ? <div className="data-state" role="status">Loading students…</div> : null}
    {!loading && !error && !students.length ? <div className="empty-state"><h2>No students found</h2><p>{searchQuery ? 'Try a different name or roll number.' : 'Students appear here after they are enrolled in a class.'}</p></div> : null}
    {!loading && students.length ? <div className="responsive-table"><table><thead><tr><th>Student</th><th>Roll number</th><th>Action</th></tr></thead><tbody>{students.map((student) => <tr key={student.id}>
      <td data-label="Student"><strong>{student.full_name}</strong>{student.is_active ? null : <small>Inactive account</small>}</td>
      <td data-label="Roll number">{student.roll_no || '—'}</td>
      <td data-label="Action"><button className="inline-button record-open" aria-label={`View record for ${student.full_name}`} onClick={() => navigate(`/${role}/students/${student.id}`)}>View record</button></td>
    </tr>)}</tbody></table></div> : null}
    <Pagination meta={meta} page={page} setPage={setPage} />
  </section>;
}
