import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  addDays,
  addWeeks,
  addMonths,
  format,
  parseISO,
} from 'date-fns';

export function getDateRangeForView(
  date: Date,
  view: 'day' | 'week' | 'month'
): { start: Date; end: Date } {
  switch (view) {
    case 'day':
      return {
        start: startOfDay(date),
        end: endOfDay(date),
      };
    case 'week':
      return {
        start: startOfWeek(date, { weekStartsOn: 0 }),
        end: endOfWeek(date, { weekStartsOn: 0 }),
      };
    case 'month':
      return {
        start: startOfMonth(date),
        end: endOfMonth(date),
      };
  }
}

export function navigateDate(
  date: Date,
  direction: 'prev' | 'next',
  view: 'day' | 'week' | 'month'
): Date {
  const multiplier = direction === 'next' ? 1 : -1;

  switch (view) {
    case 'day':
      return addDays(date, multiplier);
    case 'week':
      return addWeeks(date, multiplier);
    case 'month':
      return addMonths(date, multiplier);
  }
}

export function formatDateRange(start: Date, end: Date, view: 'day' | 'week' | 'month'): string {
  switch (view) {
    case 'day':
      return format(start, 'EEEE, MMMM d, yyyy');
    case 'week':
      return `${format(start, 'MMM d')} - ${format(end, 'MMM d, yyyy')}`;
    case 'month':
      return format(start, 'MMMM yyyy');
  }
}

export function toISOString(date: Date): string {
  return date.toISOString();
}

export function parseDate(dateString: string): Date {
  return parseISO(dateString);
}

export function createTimezoneAwareDate(
  dateString: string,
  timeString: string,
  timezone: string
): Date {
  const utcDate = new Date(`${dateString}T${timeString}:00Z`);

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  const parts = formatter.formatToParts(utcDate);
  const year = parts.find(p => p.type === 'year')?.value || '';
  const month = parts.find(p => p.type === 'month')?.value || '';
  const day = parts.find(p => p.type === 'day')?.value || '';
  const hour = parts.find(p => p.type === 'hour')?.value || '';
  const minute = parts.find(p => p.type === 'minute')?.value || '';
  const second = parts.find(p => p.type === 'second')?.value || '';

  const facilityTimeStr = `${year}-${month}-${day}T${hour}:${minute}:${second}`;
  const desiredTimeStr = `${dateString}T${timeString}:00`;

  const facilityTimeMs = new Date(facilityTimeStr + 'Z').getTime();
  const desiredTimeMs = new Date(desiredTimeStr + 'Z').getTime();
  const offsetMs = desiredTimeMs - facilityTimeMs;

  return new Date(utcDate.getTime() + offsetMs);
}

export function convertUTCToFacilityTime(utcDate: Date, timezone: string): Date {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  const parts = formatter.formatToParts(utcDate);
  const year = parseInt(parts.find(p => p.type === 'year')?.value || '0');
  const month = parseInt(parts.find(p => p.type === 'month')?.value || '0');
  const day = parseInt(parts.find(p => p.type === 'day')?.value || '0');
  const hour = parseInt(parts.find(p => p.type === 'hour')?.value || '0');
  const minute = parseInt(parts.find(p => p.type === 'minute')?.value || '0');
  const second = parseInt(parts.find(p => p.type === 'second')?.value || '0');

  return new Date(year, month - 1, day, hour, minute, second);
}

export function formatInFacilityTimezone(date: Date, timezone: string, formatStr: string = 'PPpp'): string {
  const facilityDate = convertUTCToFacilityTime(date, timezone);
  return format(facilityDate, formatStr);
}
