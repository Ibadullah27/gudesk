import { useState } from 'react';
import { EMPTY_PAGE, useApiQuery } from '../../lib/queryClient.js';
import CourseGradebookDialog from './CourseGradebookDialog.jsx';
import Pagination from './Pagination.jsx';

/** Admin view of every course gradebook (/admin/marks). Read only: teachers do the grading. */
export default function AdminMarksPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [gradebookCourse, setGradebookCourse] = useState(null);
  const coursesQuery = useApiQuery(['courses'], '/courses', { page, pageSize: 20, search: searchQuery });
  const { data: courses, meta } = coursesQuery.data ?? EMPTY_PAGE;
  const loading = coursesQuery.isPending;
  const error = coursesQuery.error?.message ?? '';

  function runSearch(event) {
    event.preventDefault();
    setPage(1); setSearchQuery(search.trim());
  }

  return <section className="classroom-section" aria-labelledby="admin-marks-heading">
    <div className="section-heading">
      <div>
        <p className="eyebrow">ACADEMIC RECORDS</p>
        <h1 id="admin-marks-heading">Marks</h1>
        <p className="section-subtitle">Open a course to see each student’s assignment and quiz marks. Only the course teacher can change marks.</p>
      </div>
      <span className="count-pill">{meta.total} {meta.total === 1 ? 'course' : 'courses'}</span>
    </div>
    <div className="list-toolbar"><form className="search-bar" onSubmit={runSearch}><label className="sr-only" htmlFor="marks-course-search">Search courses</label><input id="marks-course-search" placeholder="Search course title or code" value={search} onChange={(event) => setSearch(event.target.value)} /><button className="secondary-button">Search</button></form></div>
    {error ? <div className="form-alert" role="alert">{error} <button className="inline-button" onClick={() => coursesQuery.refetch()}>Retry</button></div> : null}
    {loading ? <div className="data-state" role="status">Loading courses…</div> : null}
    {!loading && !error && !courses.length ? <div className="empty-state"><h2>No courses found</h2><p>{searchQuery ? 'Try a different course title or code.' : 'Marks will appear here after you create a course.'}</p></div> : null}
    {!loading && courses.length ? <div className="responsive-table"><table><thead><tr><th>Course</th><th>Teacher</th><th>Action</th></tr></thead><tbody>{courses.map((course) => <tr key={course.id}>
      <td data-label="Course"><strong>{course.title}</strong><small>{course.code}</small></td>
      <td data-label="Teacher">{course.teacher?.full_name || '—'}<small>{course.teacher?.email || ''}</small></td>
      <td data-label="Action"><div className="row-actions"><button className="inline-button" aria-label={`View marks for ${course.title}`} onClick={() => setGradebookCourse(course)}>View marks</button></div></td>
    </tr>)}</tbody></table></div> : null}
    <Pagination meta={meta} page={page} setPage={setPage} />
    {gradebookCourse ? <CourseGradebookDialog key={gradebookCourse.id} course={gradebookCourse} onClose={() => setGradebookCourse(null)} /> : null}
  </section>;
}
