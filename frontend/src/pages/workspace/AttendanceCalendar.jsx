const LABELS = { present: 'Present', late: 'Late', absent: 'Absent' };
// With several classes on one day, the day shows the most serious status.
const SEVERITY = { present: 1, late: 2, absent: 3 };
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function monthDays(year, month) {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
}

/** Twelve small months. Marked days carry a letter as well as a colour. */
export default function AttendanceCalendar({ year, records }) {
  const statusByDate = new Map();
  for (const { date, status } of records) {
    if ((SEVERITY[statusByDate.get(date)] ?? 0) < SEVERITY[status]) statusByDate.set(date, status);
  }
  return <div className="year-calendar">{Array.from({ length: 12 }, (_, month) => {
    const name = new Date(year, month, 1).toLocaleDateString([], { month: 'long' });
    return <section className="calendar-month" key={month} aria-label={`${name} ${year}`}>
      <h3>{name}</h3>
      <div className="calendar-grid">
        {WEEKDAYS.map((day) => <span className="calendar-weekday" key={day} aria-hidden="true">{day[0]}</span>)}
        {monthDays(year, month).map((day, index) => {
          if (!day) return <span key={`blank-${index}`} aria-hidden="true" />;
          const status = statusByDate.get(`${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
          return status
            ? <span className={`calendar-day is-${status}`} key={day} title={`${day} ${name}: ${LABELS[status]}`}>{day}<small aria-hidden="true">{LABELS[status][0]}</small><span className="sr-only"> {name}: {LABELS[status]}</span></span>
            : <span className="calendar-day" key={day} aria-hidden="true">{day}</span>;
        })}
      </div>
    </section>;
  })}</div>;
}
