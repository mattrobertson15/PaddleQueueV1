import { RRule, Frequency } from 'rrule';
import { RecurrenceRule } from '../types';
import { createTimezoneAwareDate } from './date';
import { format } from 'date-fns';

/**
 * Converts JavaScript day-of-week (0=Sunday, 1=Monday, ..., 6=Saturday)
 * to RRule day-of-week (0=Monday, 1=Tuesday, ..., 6=Sunday)
 */
export function jsToRRuleDay(jsDay: number): number {
  return jsDay === 0 ? 6 : jsDay - 1;
}

/**
 * Converts RRule day-of-week (0=Monday, 1=Tuesday, ..., 6=Sunday)
 * to JavaScript day-of-week (0=Sunday, 1=Monday, ..., 6=Saturday)
 */
export function rruleToJsDay(rruleDay: number): number {
  return rruleDay === 6 ? 0 : rruleDay + 1;
}

export function generateRecurringDates(
  startDate: Date,
  _endDate: Date,
  rule: RecurrenceRule,
  timezone: string
): Date[] {
  const freq = rule.frequency === 'daily' ? Frequency.DAILY : Frequency.WEEKLY;

  // Extract the time-of-day from the original start date in the facility timezone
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

  const parts = formatter.formatToParts(startDate);
  const year = parts.find(p => p.type === 'year')?.value || '';
  const month = parts.find(p => p.type === 'month')?.value || '';
  const day = parts.find(p => p.type === 'day')?.value || '';
  const timeOfDay = parts.find(p => p.type === 'hour')?.value + ':' + parts.find(p => p.type === 'minute')?.value;

  // Create dtstart using UTC to avoid timezone interpretation issues
  // Use the facility date/time but construct as UTC for RRule
  const dtstartUTC = new Date(`${year}-${month}-${day}T${timeOfDay}:00Z`);

  const rruleOptions: any = {
    freq,
    interval: rule.interval,
    dtstart: dtstartUTC,
  };

  if (rule.daysOfWeek && rule.daysOfWeek.length > 0 && rule.frequency === 'weekly') {
    rruleOptions.byweekday = rule.daysOfWeek.map(jsToRRuleDay);
  }

  if (rule.endDate) {
    const endDateTime = new Date(rule.endDate);
    // Get the end date in facility timezone
    const endParts = formatter.formatToParts(endDateTime);
    const endYear = endParts.find(p => p.type === 'year')?.value || '';
    const endMonth = endParts.find(p => p.type === 'month')?.value || '';
    const endDay = endParts.find(p => p.type === 'day')?.value || '';
    const untilUTC = new Date(`${endYear}-${endMonth}-${endDay}T23:59:59Z`);
    rruleOptions.until = untilUTC;
  } else if (rule.occurrences) {
    rruleOptions.count = rule.occurrences;
  } else {
    rruleOptions.count = 52;
  }

  const rrule = new RRule(rruleOptions);
  const utcDates = rrule.all();

  // Convert each UTC date back to a proper timezone-aware date
  return utcDates.map(utcDate => {
    const dateStr = format(utcDate, 'yyyy-MM-dd');
    return createTimezoneAwareDate(dateStr, timeOfDay, timezone);
  });
}

export function expandRecurringEvent<T extends { start_at: string; end_at: string }>(
  event: T,
  rule: RecurrenceRule,
  timezone: string
): T[] {
  const startDate = new Date(event.start_at);
  const endDate = new Date(event.end_at);
  const duration = endDate.getTime() - startDate.getTime();

  const dates = generateRecurringDates(startDate, endDate, rule, timezone);

  return dates.map(date => ({
    ...event,
    start_at: date.toISOString(),
    end_at: new Date(date.getTime() + duration).toISOString(),
  }));
}
