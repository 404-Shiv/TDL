export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m ?? 1) - 1, (d ?? 1) + deltaDays);
  return toLocalDateKey(dt);
}

export function isValidDateKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function formatReadableDate(dateKey: string): string {
  const today = toLocalDateKey();
  if (dateKey === today) return 'Today';
  if (dateKey === addDaysToKey(today, 1)) return 'Tomorrow';
  if (dateKey === addDaysToKey(today, -1)) return 'Yesterday';

  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m ?? 1) - 1, d ?? 1);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function getMonthLabel(year: number, monthIndex: number): string {
  const dt = new Date(year, monthIndex, 1);
  return dt.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

/**
 * Returns 35 or 42 cells (Sunday-start) for a month calendar grid.
 */
export function getMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dt = new Date(year, monthIndex, 1 - startWeekday + i);
    cells.push({
      dateKey: toLocalDateKey(dt),
      dayNumber: dt.getDate(),
      inCurrentMonth: dt.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function getLast7Days(todayKey: string = toLocalDateKey()): { dateKey: string; shortLabel: string }[] {
  const days: { dateKey: string; shortLabel: string }[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const key = addDaysToKey(todayKey, offset);
    const [y, m, d] = key.split('-').map(Number);
    const dt = new Date(y, (m ?? 1) - 1, d ?? 1);
    const shortLabel = dt.toLocaleDateString(undefined, { weekday: 'narrow' });
    days.push({ dateKey: key, shortLabel });
  }
  return days;
}

export function getPrevious7Days(todayKey: string = toLocalDateKey()): string[] {
  const keys: string[] = [];
  for (let offset = -13; offset <= -7; offset++) {
    keys.push(addDaysToKey(todayKey, offset));
  }
  return keys;
}
