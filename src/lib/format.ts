const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Reads "2027-03-01", "2027.03.01" or a full timestamp as a calendar date. */
function parts(value?: string | null) {
  const match = value?.match(/^(\d{4})[-.](\d{2})(?:[-.](\d{2}))?/);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: match[3] ? Number(match[3]) : null };
}

/** "1 Mar 2027", or "Mar 2027" when the day isn't known. */
export function formatDate(value?: string | null) {
  const date = parts(value);
  if (!date) return '';
  return [date.day, MONTHS[date.month - 1], date.year].filter(Boolean).join(' ');
}

/** Whole days from today until a date; negative once it has passed. */
export function daysUntil(value?: string | null, now = new Date()) {
  const date = parts(value);
  if (!date?.day) return null;
  const then = Date.UTC(date.year, date.month - 1, date.day);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((then - today) / 86_400_000);
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** "in 12 days", "today", "3 days ago". */
export function relativeDays(days: number) {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return days > 0 ? `in ${plural(days, 'day')}` : `${plural(-days, 'day')} ago`;
}

export function timeAgo(timestamp?: string | number | null, now = Date.now()) {
  const then = new Date(timestamp ?? NaN).getTime();
  if (Number.isNaN(then)) return null;
  const minutes = Math.max(0, Math.round((now - then) / 60_000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${plural(Math.round(hours / 24), 'day')} ago`;
}

/** "BLUE" -> "Blue", "HYBRID ELECTRIC" -> "Hybrid electric". */
export const sentenceCase = (value?: string | null) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : '';

/** For makes and models, which arrive in capitals. Short ones such as BMW stay that way. */
export const titleCase = (value?: string | null) =>
  (value ?? '')
    .split(' ')
    .map((word) =>
      word.length <= 3 && /^[A-Z]+$/.test(word)
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join(' ');

export const formatNumber = (value: number | string) =>
  String(Math.round(Number(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** "AB12CDE" as it is spaced on a plate. Older and private plates vary, so stay as typed. */
export const spacePlate = (registration: string) =>
  registration.replace(/^([A-Z]{2}\d{2})([A-Z]{3})$/, '$1 $2');

export const cleanPlate = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');
