// Date helpers for the admin calendar (ISO YYYY-MM-DD strings, monday-first).

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isValidISODate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  return toISODate(parseISODate(str)) === str;
}

// Shifts the month by delta, keeping the day-of-month (clamped to the month).
export function shiftMonth(date, delta) {
  const first = new Date(date.getFullYear(), date.getMonth() + delta, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const day = Math.min(date.getDate(), last);
  return new Date(first.getFullYear(), first.getMonth(), day);
}

// 42 calendar cells (6 weeks) starting on the Monday before the 1st.
export function monthGrid(date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7; // 0 = Monday ... 6 = Sunday
  const start = new Date(year, month, 1 - lead);
  const cells = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    cells.push({ date: d, iso: toISODate(d), inMonth: d.getMonth() === month });
  }
  return cells;
}

export function formatHour(h) {
  return `${String(h).padStart(2, '0')}:00`;
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
