// Convert a Date object to nanoseconds since epoch (bigint)
export function dateToNanoseconds(date: Date): bigint {
  return BigInt(date.getTime()) * BigInt(1_000_000);
}

// Convert nanoseconds since epoch (bigint) to Date
export function nanosecondsToDate(ns: bigint): Date {
  return new Date(Number(ns / BigInt(1_000_000)));
}

// Format a Date as HH:MM (24h)
export function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// Format a Date as readable date string
export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}

// Format a Date as short date
export function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

// Parse "HH:MM" string to hours as float
export function timeStringToHours(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h + m / 60;
}

// Convert "HH:MM" string to a Date on a given base date
export function timeStringToDate(timeStr: string, baseDate: Date): Date {
  const [h, m] = timeStr.split(':').map(Number);
  const d = new Date(baseDate);
  d.setHours(h, m, 0, 0);
  return d;
}

// Convert nanoseconds bigint to "HH:MM" string (time of day)
export function nanosecondsToTimeString(ns: bigint): string {
  const date = nanosecondsToDate(ns);
  return formatTime(date);
}

// Validate time is within 7:00 AM - 7:00 PM
export function isValidTimeRange(timeStr: string): boolean {
  const hours = timeStringToHours(timeStr);
  return hours >= 7 && hours <= 19;
}

// Validate first half leave: swipe-in must be before 1:00 PM
export function isValidFirstHalfLeave(swipeInStr: string): boolean {
  const hours = timeStringToHours(swipeInStr);
  return hours < 13;
}

// Validate second half leave: swipe-out must be after 12:30 PM
export function isValidSecondHalfLeave(swipeOutStr: string): boolean {
  const hours = timeStringToHours(swipeOutStr);
  return hours > 12.5;
}

// Calculate hours between two time strings
export function calculateHours(swipeIn: string, swipeOut: string): number {
  return timeStringToHours(swipeOut) - timeStringToHours(swipeIn);
}

// Check if core hours are met (9:30 AM - 4:00 PM)
export function checkCoreHours(swipeIn: string, swipeOut: string): boolean {
  const inHours = timeStringToHours(swipeIn);
  const outHours = timeStringToHours(swipeOut);
  return inHours <= 9.5 && outHours >= 16;
}

// Get Monday of the week for a given date
export function getWeekMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Get all weekdays (Mon-Fri) for a given week start (Monday)
export function getWeekDays(monday: Date): Date[] {
  return Array.from({ length: 5 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return d;
  });
}

// Format week range string
export function formatWeekRange(monday: Date): string {
  const friday = new Date(monday);
  friday.setDate(friday.getDate() + 4);
  const opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short' };
  return `${monday.toLocaleDateString('en-GB', opts)} – ${friday.toLocaleDateString('en-GB', opts)}`;
}

// Format month/year
export function formatMonthYear(year: number, month: number): string {
  const d = new Date(year, month - 1, 1);
  return d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

// Convert month/year to backend month bigint
// Backend uses: (record.date / (1000000000 * 60 * 60 * 24 * 30)).toNat()
export function getBackendMonth(year: number, month: number): bigint {
  // Use the 1st of the month to compute the approximate month index
  const date = new Date(year, month - 1, 1);
  const ns = BigInt(date.getTime()) * BigInt(1_000_000);
  const divisor = BigInt(1_000_000_000) * BigInt(60) * BigInt(60) * BigInt(24) * BigInt(30);
  return ns / divisor;
}

// Get date-only timestamp (midnight UTC) as nanoseconds
export function getDateMidnightNs(date: Date): bigint {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return dateToNanoseconds(d);
}

// Format hours as "Xh Ym"
export function formatHours(hours: number): string {
  if (hours <= 0) return '0h 0m';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}h ${m}m`;
}

// Get day name
export function getDayName(date: Date): string {
  return date.toLocaleDateString('en-GB', { weekday: 'long' });
}
