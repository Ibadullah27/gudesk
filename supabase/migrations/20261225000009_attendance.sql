-- Daily attendance per course. One row per student per course per date.
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  attendance_date date not null,
  status text not null check (status in ('present', 'absent')),
  marked_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, student_id, attendance_date)
);
create index attendance_course_date_idx on public.attendance (course_id, attendance_date);
create index attendance_student_date_idx on public.attendance (student_id, attendance_date desc);
create index attendance_marked_by_idx on public.attendance (marked_by);

alter table public.attendance enable row level security;
-- Browsers can only read. All writes go through the API, which checks the course and roster.
revoke all on public.attendance from anon, authenticated;
grant select on public.attendance to authenticated;
grant select, insert, update, delete on public.attendance to service_role;
create policy attendance_select on public.attendance for select to authenticated
using (
  public.is_admin()
  or public.teaches_course(course_id)
  or (public.current_role() = 'student' and student_id = (select auth.uid()))
);

create view public.attendance_totals with (security_invoker = true) as
select course_id, student_id,
       count(*) filter (where status = 'present')::int as present,
       count(*)::int as total
from public.attendance
group by course_id, student_id;
revoke all on public.attendance_totals from anon, authenticated;
grant select on public.attendance_totals to authenticated, service_role;
