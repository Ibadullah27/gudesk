-- Adds "late" as an attendance status. Late students attended, so percentages count them.
alter table public.attendance drop constraint attendance_status_check;
alter table public.attendance add constraint attendance_status_check check (status in ('present', 'late', 'absent'));

create or replace view public.attendance_totals with (security_invoker = true) as
select course_id, student_id,
       count(*) filter (where status = 'present')::int as present,
       count(*)::int as total,
       count(*) filter (where status = 'late')::int as late
from public.attendance
group by course_id, student_id;
