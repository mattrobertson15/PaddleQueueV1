import { CalendarItem, Event, Lesson, Reservation } from '../types';
import { parseDate, convertUTCToFacilityTime } from './date';

export function reservationToCalendarItem(reservation: Reservation, timezone?: string): CalendarItem {
  const startUTC = parseDate(reservation.start_at);
  const endUTC = parseDate(reservation.end_at);

  return {
    id: reservation.id,
    type: 'reservation',
    title: `Reservation - ${reservation.user_display_name}`,
    start: timezone ? convertUTCToFacilityTime(startUTC, timezone) : startUTC,
    end: timezone ? convertUTCToFacilityTime(endUTC, timezone) : endUTC,
    courtIds: [reservation.court_id],
    data: reservation,
  };
}

export function eventToCalendarItem(event: Event, timezone?: string): CalendarItem {
  const startUTC = parseDate(event.start_at);
  const endUTC = parseDate(event.end_at);

  return {
    id: event.id,
    type: 'event',
    title: event.title,
    start: timezone ? convertUTCToFacilityTime(startUTC, timezone) : startUTC,
    end: timezone ? convertUTCToFacilityTime(endUTC, timezone) : endUTC,
    courtIds: event.courts?.map(c => c.id) || [],
    data: event,
  };
}

export function lessonToCalendarItem(lesson: Lesson, timezone?: string): CalendarItem {
  const startUTC = parseDate(lesson.start_at);
  const endUTC = parseDate(lesson.end_at);

  return {
    id: lesson.id,
    type: 'lesson',
    title: `${lesson.title} - ${lesson.coach_name}`,
    start: timezone ? convertUTCToFacilityTime(startUTC, timezone) : startUTC,
    end: timezone ? convertUTCToFacilityTime(endUTC, timezone) : endUTC,
    courtIds: [lesson.court_id],
    data: lesson,
  };
}

export function getAllCalendarItems(
  reservations: Reservation[],
  events: Event[],
  lessons: Lesson[],
  timezone?: string
): CalendarItem[] {
  return [
    ...reservations.map(r => reservationToCalendarItem(r, timezone)),
    ...events.map(e => eventToCalendarItem(e, timezone)),
    ...lessons.map(l => lessonToCalendarItem(l, timezone)),
  ].sort((a, b) => a.start.getTime() - b.start.getTime());
}
