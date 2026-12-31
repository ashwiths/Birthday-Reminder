export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const WEEKDAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"];

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getNextLeapYear(fromYear) {
  let candidate = fromYear;
  while (!isLeapYear(candidate)) {
    candidate += 1;
  }
  return candidate;
}

export function getDaysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getMonthFirstWeekday(year, monthIndex) {
  return new Date(year, monthIndex, 1).getDay();
}

export function getTomorrow() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return {
    year: next.getFullYear(),
    month: next.getMonth() + 1,
    day: next.getDate(),
  };
}

function compareYmd(y1, m1, d1, y2, m2, d2) {
  if (y1 !== y2) return y1 - y2;
  if (m1 !== m2) return m1 - m2;
  return d1 - d2;
}

export function isDateSelectable(year, month, day, tomorrow) {
  return compareYmd(year, month, day, tomorrow.year, tomorrow.month, tomorrow.day) >= 0;
}

export function isMonthPast(year, monthIndex, tomorrow) {
  const lastDay = getDaysInMonth(year, monthIndex);
  return compareYmd(year, monthIndex + 1, lastDay, tomorrow.year, tomorrow.month, tomorrow.day) < 0;
}

export function toDateKey(month, day) {
  return `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function formatBirthdayLabel(month, day) {
  const monthName = MONTH_NAMES[month - 1] || "";
  return monthName ? `${monthName} ${day}` : "";
}

/**
 * Generates a fixed 42-slot (6 weeks x 7 days) array for a month so all
 * 12 calendar cards maintain identical height across grid rows.
 */
export function getMonthCells(year, monthIndex) {
  const firstWeekday = getMonthFirstWeekday(year, monthIndex);
  const totalDays = getDaysInMonth(year, monthIndex);
  const month = monthIndex + 1;

  const cells = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push({ day: null, month, key: `empty-start-${month}-${i}` });
  }
  for (let day = 1; day <= totalDays; day += 1) {
    cells.push({ day, month, key: toDateKey(month, day) });
  }
  while (cells.length < 42) {
    cells.push({ day: null, month, key: `empty-end-${month}-${cells.length}` });
  }
  return cells;
}

export function parseInitialDate(searchParams, locationState) {
  const rawMonth =
    Number(locationState?.month ?? searchParams.get("month"));
  const rawDay =
    Number(locationState?.day ?? searchParams.get("day"));

  if (!Number.isInteger(rawMonth) || rawMonth < 1 || rawMonth > 12) {
    return null;
  }
  // Use a leap year (2028) for upper-bound validation so Feb 29 is always valid.
  const maxDay = getDaysInMonth(2028, rawMonth - 1);
  if (!Number.isInteger(rawDay) || rawDay < 1 || rawDay > maxDay) {
    return null;
  }
  return { month: rawMonth, day: rawDay };
}
