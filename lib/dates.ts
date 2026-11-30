/**
 * Date helpers shared by the learning store and the screens.
 * Every key is the *local* calendar day (`YYYY-MM-DD`), so a study session
 * counted at 00:10 belongs to the new day for the user as well.
 */

export const WEEKDAY_LABELS = ["월", "화", "수", "목", "금", "토", "일"] as const;
const WEEKDAY_LONG = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"] as const;
const MAX_DAY_LOOKBACK = 3650;

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function fromDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) return null;
  return new Date(year, month, day);
}

export function isDateKey(key: string): boolean {
  return fromDateKey(key) !== null;
}

export function formatDisplayDate(date: Date): string {
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

export function formatWeekday(date: Date): string {
  return WEEKDAY_LONG[date.getDay()] ?? "오늘";
}

/** Monday-first week containing `date`. */
export function getWeekDates(date: Date): Date[] {
  const offsetFromMonday = (date.getDay() + 6) % 7;
  const monday = addDays(startOfDay(date), -offsetFromMonday);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

/** Consecutive days with at least one completed card, ending today (or yesterday). */
export function countDayStreak(hasActivity: (key: string) => boolean, date: Date): number {
  let cursor = startOfDay(date);
  if (!hasActivity(toDateKey(cursor))) {
    cursor = addDays(cursor, -1);
  }
  let streak = 0;
  for (let index = 0; index < MAX_DAY_LOOKBACK; index += 1) {
    if (!hasActivity(toDateKey(cursor))) break;
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
