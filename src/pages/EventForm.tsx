import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { format, addMinutes } from 'date-fns';
import toast from 'react-hot-toast';
import Button from '../components/Button';
import { EventType, Court, RecurrenceRule, Event } from '../types';
import { getEventTypes } from '../services/eventTypes';
import { getCourts } from '../services/courts';
import { getEvent, createEvent, updateEvent, deleteEvent } from '../services/events';
import { getReservations } from '../services/reservations';
import { getEvents } from '../services/events';
import { getLessons } from '../services/lessons';
import { checkConflicts, formatConflictMessage } from '../utils/conflicts';
import { getAllCalendarItems } from '../utils/calendarItems';
import { getEffectiveHours } from '../services/facilityHours';
import { generateRecurringDates, rruleToJsDay } from '../utils/recurrence';
import { getFacilityTimezone } from '../services/facilitySettings';
import { createTimezoneAwareDate, convertUTCToFacilityTime, parseDate } from '../utils/date';

export default function EventForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(isEditing);
  const [timezone, setTimezone] = useState('America/New_York');

  const [selectedTypeId, setSelectedTypeId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [startTime, setStartTime] = useState('09:00');
  const [duration, setDuration] = useState(120);
  const [capacity, setCapacity] = useState(16);
  const [isFree, setIsFree] = useState(false);
  const [price, setPrice] = useState('10.00');
  const [memberPrice, setMemberPrice] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [selectedCourtIds, setSelectedCourtIds] = useState<string[]>([]);
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('weekly');
  const [interval, setInterval] = useState(1);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([]);
  const [endType, setEndType] = useState<'date' | 'occurrences'>('date');
  const [endDate, setEndDate] = useState('');
  const [occurrences, setOccurrences] = useState(10);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const [eventTypesData, courtsData, tz] = await Promise.all([
        getEventTypes(),
        getCourts(),
        getFacilityTimezone(),
      ]);

      setEventTypes(eventTypesData);
      setCourts(courtsData);
      setTimezone(tz);

      if (id) {
        const eventData = await getEvent(id);
        setEvent(eventData);
        setSelectedTypeId(eventData.type_id || '');
        setTitle(eventData.title);
        setDescription(eventData.description || '');

        const startUTC = parseDate(eventData.start_at);
        const endUTC = parseDate(eventData.end_at);
        const startInFacilityTZ = convertUTCToFacilityTime(startUTC, tz);
        const endInFacilityTZ = convertUTCToFacilityTime(endUTC, tz);

        setStartDate(format(startInFacilityTZ, 'yyyy-MM-dd'));
        setStartTime(format(startInFacilityTZ, 'HH:mm'));

        const durationMins = (endInFacilityTZ.getTime() - startInFacilityTZ.getTime()) / 60000;
        setDuration(durationMins);

        setCapacity(eventData.capacity);
        setIsFree(eventData.is_free);
        setPrice(eventData.price.toString());
        setMemberPrice(eventData.member_price?.toString() || '');
        setCurrency(eventData.currency);
        setSelectedCourtIds(eventData.courts?.map(c => c.id) || []);

        if (eventData.recurrence_rule) {
          setIsRecurring(true);
          setFrequency(eventData.recurrence_rule.frequency);
          setInterval(eventData.recurrence_rule.interval);
          setDaysOfWeek(eventData.recurrence_rule.daysOfWeek?.map(rruleToJsDay) || []);
          if (eventData.recurrence_rule.endDate) {
            setEndType('date');
            setEndDate(format(new Date(eventData.recurrence_rule.endDate), 'yyyy-MM-dd'));
          } else if (eventData.recurrence_rule.occurrences) {
            setEndType('occurrences');
            setOccurrences(eventData.recurrence_rule.occurrences);
          }
        }
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load event data');
    } finally {
      setLoading(false);
    }
  }

  const handleTypeChange = (typeId: string) => {
    setSelectedTypeId(typeId);
    const eventType = eventTypes.find(t => t.id === typeId);
    if (eventType) {
      setTitle(eventType.name);
      setDescription(eventType.description || '');
      setDuration(eventType.default_duration_mins);
      setCapacity(eventType.default_capacity);
      setPrice(eventType.default_price.toString());
      setMemberPrice(eventType.default_member_price?.toString() || '');
      setCurrency(eventType.currency);
      setIsFree(eventType.default_price === 0);
    }
  };

  const toggleCourt = (courtId: string) => {
    setSelectedCourtIds(prev =>
      prev.includes(courtId) ? prev.filter(id => id !== courtId) : [...prev, courtId]
    );
  };

  const toggleDayOfWeek = (day: number) => {
    setDaysOfWeek(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedCourtIds.length === 0) {
      toast.error('Please select at least one court');
      return;
    }

    const start = createTimezoneAwareDate(startDate, startTime, timezone);
    const end = addMinutes(start, duration);

    const recurrenceRule: RecurrenceRule | null = isRecurring
      ? {
          frequency,
          interval,
          daysOfWeek: frequency === 'weekly' ? daysOfWeek : undefined,
          endDate: endType === 'date' ? endDate : undefined,
          occurrences: endType === 'occurrences' ? occurrences : undefined,
        }
      : null;

    let datesToCheck: Date[] = [start];

    if (recurrenceRule) {
      datesToCheck = generateRecurringDates(start, end, recurrenceRule, timezone);
    }

    const dateRangeStart = datesToCheck[0].toISOString();
    const dateRangeEnd = datesToCheck[datesToCheck.length - 1].toISOString();

    try {
      const [reservations, events, lessons] = await Promise.all([
        getReservations(dateRangeStart, dateRangeEnd),
        getEvents(dateRangeStart, dateRangeEnd),
        getLessons(dateRangeStart, dateRangeEnd),
      ]);

      const existingItems = getAllCalendarItems(reservations, events, lessons, timezone);

      for (const occurrenceStart of datesToCheck) {
        const occurrenceEnd = addMinutes(occurrenceStart, duration);

        const facilityHours = await getEffectiveHours(occurrenceStart);
        if (facilityHours.isClosed) {
          toast.error(`The facility is closed on ${format(occurrenceStart, 'MMM d, yyyy')}`);
          return;
        }

        const eventStartHour = occurrenceStart.getHours() + occurrenceStart.getMinutes() / 60;
        const eventEndHour = occurrenceEnd.getHours() + occurrenceEnd.getMinutes() / 60;
        const facilityOpenHour = parseInt(facilityHours.openTime.split(':')[0]) + parseInt(facilityHours.openTime.split(':')[1]) / 60;
        const facilityCloseHour = parseInt(facilityHours.closeTime.split(':')[0]) + parseInt(facilityHours.closeTime.split(':')[1]) / 60;

        if (eventStartHour < facilityOpenHour || eventEndHour > facilityCloseHour) {
          toast.error(`Event on ${format(occurrenceStart, 'MMM d, yyyy')} must be scheduled between ${facilityHours.openTime.substring(0, 5)} and ${facilityHours.closeTime.substring(0, 5)}`);
          return;
        }

        const conflictCheck = checkConflicts(
          {
            id: event?.id,
            start: occurrenceStart,
            end: occurrenceEnd,
            courtIds: selectedCourtIds,
          },
          existingItems,
          courts
        );

        if (conflictCheck.hasConflict) {
          toast.error(`Conflict on ${format(occurrenceStart, 'MMM d, yyyy')}:\n${formatConflictMessage(conflictCheck.conflicts)}`);
          return;
        }
      }

      const eventData = {
        type_id: selectedTypeId || null,
        title,
        description: description || null,
        start_at: start.toISOString(),
        end_at: end.toISOString(),
        capacity,
        price: isFree ? 0 : parseFloat(price),
        member_price: isFree || !memberPrice ? null : parseFloat(memberPrice),
        currency,
        is_free: isFree,
        recurrence_rule: recurrenceRule,
        parent_event_id: null,
        status: 'active' as const,
      };

      if (isEditing && event) {
        await updateEvent(event.id, eventData, selectedCourtIds);
        toast.success('Event updated successfully');
      } else {
        await createEvent(eventData, selectedCourtIds);
        toast.success('Event created successfully');
      }

      navigate('/admin-dashboard');
    } catch (error) {
      console.error('Error saving event:', error);
      toast.error('Failed to save event');
    }
  };

  const handleDelete = async () => {
    if (!event || !confirm('Are you sure you want to cancel this event?')) return;

    try {
      await deleteEvent(event.id);
      toast.success('Event cancelled');
      navigate('/admin-dashboard');
    } catch (error) {
      console.error('Error deleting event:', error);
      toast.error('Failed to cancel event');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditing ? 'Edit Event' : 'Create Event'}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">Event Type Template</label>
            <select
              value={selectedTypeId}
              onChange={(e) => handleTypeChange(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="">None</option>
              {eventTypes.map(type => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Duration (minutes)</label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(parseInt(e.target.value))}
                required
                min="15"
                step="15"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Capacity</label>
              <input
                type="number"
                value={capacity}
                onChange={(e) => setCapacity(parseInt(e.target.value))}
                required
                min="1"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={isFree}
                onChange={(e) => setIsFree(e.target.checked)}
                className="rounded text-green-600 focus:ring-green-500"
              />
              <span className="ml-2 text-sm font-medium text-gray-700">Free Event</span>
            </label>
          </div>

          {!isFree && (
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Price</label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  min="0"
                  step="0.01"
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Member Price</label>
                <input
                  type="number"
                  value={memberPrice}
                  onChange={(e) => setMemberPrice(e.target.value)}
                  min="0"
                  step="0.01"
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option value="USD">USD</option>
                  <option value="CAD">CAD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Courts</label>
            <div className="grid grid-cols-2 gap-2">
              {courts.map(court => (
                <label key={court.id} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedCourtIds.includes(court.id)}
                    onChange={() => toggleCourt(court.id)}
                    className="rounded text-green-600 focus:ring-green-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    {court.name} ({court.location?.name})
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="rounded text-green-600 focus:ring-green-500"
              />
              <span className="ml-2 text-sm font-medium text-gray-700">Recurring Event</span>
            </label>
          </div>

          {isRecurring && (
            <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Frequency</label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as 'daily' | 'weekly')}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Every {interval} {frequency === 'daily' ? 'day(s)' : 'week(s)'}
                  </label>
                  <input
                    type="number"
                    value={interval}
                    onChange={(e) => setInterval(parseInt(e.target.value))}
                    min="1"
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>

              {frequency === 'weekly' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Days of Week</label>
                  <div className="flex gap-2">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDayOfWeek(index)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium ${
                          daysOfWeek.includes(index)
                            ? 'bg-green-600 text-white'
                            : 'bg-white text-gray-700 border border-gray-300'
                        }`}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Ends</label>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      checked={endType === 'date'}
                      onChange={() => setEndType('date')}
                      className="text-green-600 focus:ring-green-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">On date</span>
                    {endType === 'date' && (
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="ml-2 px-3 py-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    )}
                  </label>

                  <label className="flex items-center">
                    <input
                      type="radio"
                      checked={endType === 'occurrences'}
                      onChange={() => setEndType('occurrences')}
                      className="text-green-600 focus:ring-green-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">After</span>
                    {endType === 'occurrences' && (
                      <input
                        type="number"
                        value={occurrences}
                        onChange={(e) => setOccurrences(parseInt(e.target.value))}
                        min="1"
                        className="ml-2 w-20 px-3 py-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    )}
                    <span className="ml-2 text-sm text-gray-700">occurrences</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-between pt-6 border-t border-gray-200">
            <div>
              {isEditing && (
                <Button type="button" variant="danger" onClick={handleDelete}>
                  Cancel Event
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => navigate('/admin-dashboard')}>
                Back
              </Button>
              <Button type="submit">
                {isEditing ? 'Update Event' : 'Create Event'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
