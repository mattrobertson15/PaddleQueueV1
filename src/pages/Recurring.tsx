import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Repeat, Calendar, MapPin, Users, DollarSign, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { getRecurringEvents, deleteRecurringSeries } from '../services/events';
import { getFacilityTimezone } from '../services/facilitySettings';
import { parseDate, convertUTCToFacilityTime } from '../utils/date';
import { Event } from '../types';

export default function Recurring() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [timezone, setTimezone] = useState<string>('');

  useEffect(() => {
    loadEvents();
  }, []);

  async function loadEvents() {
    try {
      setLoading(true);
      const [data, tz] = await Promise.all([
        getRecurringEvents(),
        getFacilityTimezone(),
      ]);
      setEvents(data);
      setTimezone(tz);
    } catch (error) {
      console.error('Error loading recurring events:', error);
      toast.error('Failed to load recurring events');
    } finally {
      setLoading(false);
    }
  }

  const handleCancelEvent = async (event: Event) => {
    if (!confirm('Are you sure you want to cancel all occurrences of this recurring event? This will remove all instances from the calendar.')) {
      return;
    }

    try {
      await deleteRecurringSeries(event.id);
      toast.success('All event occurrences cancelled successfully');
      setSelectedEvent(null);
      loadEvents();
    } catch (error) {
      console.error('Error cancelling event series:', error);
      toast.error('Failed to cancel event series');
    }
  };

  const formatRecurrenceRule = (rule: Event['recurrence_rule']) => {
    if (!rule) return '';

    let text = `Repeats ${rule.frequency}`;
    if (rule.interval > 1) {
      text += ` every ${rule.interval} ${rule.frequency === 'weekly' ? 'weeks' : 'days'}`;
    }

    if (rule.daysOfWeek && rule.daysOfWeek.length > 0) {
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const days = rule.daysOfWeek.map(d => dayNames[d]).join(', ');
      text += ` on ${days}`;
    }

    if (rule.endDate) {
      text += ` until ${new Date(rule.endDate).toLocaleDateString()}`;
    } else if (rule.occurrences) {
      text += ` for ${rule.occurrences} occurrences`;
    }

    return text;
  };

  const formatDateTime = (dateStr: string) => {
    const utcDate = parseDate(dateStr);
    const localDate = timezone ? convertUTCToFacilityTime(utcDate, timezone) : utcDate;
    return {
      date: localDate.toLocaleDateString(),
      time: localDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    };
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        <div className="text-gray-500">Loading recurring events...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Recurring Events</h1>
      </div>

      {events.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Repeat className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Recurring Events</h3>
          <p className="text-gray-500">Create an event with a recurrence pattern to see it here.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {events.map((event) => {
            const startDateTime = formatDateTime(event.start_at);

            return (
              <button
                key={event.id}
                onClick={() => setSelectedEvent(event)}
                className="bg-white rounded-lg shadow p-6 hover:shadow-md transition-shadow text-left w-full"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Repeat className="h-5 w-5 text-green-600" />
                      <h3 className="text-lg font-semibold text-gray-900">{event.title}</h3>
                    </div>

                    {event.description && (
                      <p className="text-gray-600 mb-3">{event.description}</p>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2 text-gray-700">
                        <Calendar className="h-4 w-4" />
                        <span>Starts {startDateTime.date} at {startDateTime.time}</span>
                      </div>

                      <div className="flex items-center gap-2 text-gray-700">
                        <Clock className="h-4 w-4" />
                        <span>{formatRecurrenceRule(event.recurrence_rule)}</span>
                      </div>

                      {event.courts && event.courts.length > 0 && (
                        <div className="flex items-center gap-2 text-gray-700">
                          <MapPin className="h-4 w-4" />
                          <span>{event.courts.map(c => c.name).join(', ')}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-gray-700">
                        <Users className="h-4 w-4" />
                        <span>Capacity: {event.capacity}</span>
                      </div>

                      {!event.is_free && (
                        <div className="flex items-center gap-2 text-gray-700">
                          <DollarSign className="h-4 w-4" />
                          <span>
                            {event.currency} {event.price}
                            {event.member_price && ` / ${event.member_price} (member)`}
                          </span>
                        </div>
                      )}

                      {event.event_type && (
                        <div className="text-gray-700">
                          <span className="font-medium">Type:</span> {event.event_type.name}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selectedEvent && (
        <Modal
          isOpen={!!selectedEvent}
          onClose={() => setSelectedEvent(null)}
          title={selectedEvent.title}
        >
          <div className="space-y-4">
            {selectedEvent.description && (
              <div>
                <div className="text-sm font-medium text-gray-700">Description</div>
                <div className="mt-1 text-gray-900">{selectedEvent.description}</div>
              </div>
            )}

            <div>
              <div className="text-sm font-medium text-gray-700">Start Time</div>
              <div className="mt-1">
                {(() => {
                  const utcDate = parseDate(selectedEvent.start_at);
                  const localDate = timezone ? convertUTCToFacilityTime(utcDate, timezone) : utcDate;
                  return localDate.toLocaleString();
                })()}
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-700">End Time</div>
              <div className="mt-1">
                {(() => {
                  const utcDate = parseDate(selectedEvent.end_at);
                  const localDate = timezone ? convertUTCToFacilityTime(utcDate, timezone) : utcDate;
                  return localDate.toLocaleString();
                })()}
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-700">Recurrence Pattern</div>
              <div className="mt-1">{formatRecurrenceRule(selectedEvent.recurrence_rule)}</div>
            </div>

            {selectedEvent.courts && selectedEvent.courts.length > 0 && (
              <div>
                <div className="text-sm font-medium text-gray-700">Courts</div>
                <div className="mt-1">
                  {selectedEvent.courts.map(court => (
                    <div key={court.id}>
                      {court.name}
                      {court.location && ` - ${court.location.name}`}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="text-sm font-medium text-gray-700">Capacity</div>
              <div className="mt-1">{selectedEvent.capacity} participants</div>
            </div>

            {selectedEvent.signups && selectedEvent.signups.length > 0 && (
              <div>
                <div className="text-sm font-medium text-gray-700">Current Signups</div>
                <div className="mt-1">{selectedEvent.signups.length} / {selectedEvent.capacity}</div>
              </div>
            )}

            {!selectedEvent.is_free && (
              <div>
                <div className="text-sm font-medium text-gray-700">Price</div>
                <div className="mt-1">
                  {selectedEvent.currency} {selectedEvent.price}
                  {selectedEvent.member_price && ` / ${selectedEvent.member_price} (member)`}
                </div>
              </div>
            )}

            {selectedEvent.event_type && (
              <div>
                <div className="text-sm font-medium text-gray-700">Event Type</div>
                <div className="mt-1">{selectedEvent.event_type.name}</div>
              </div>
            )}

            <div className="flex gap-2 pt-4">
              <Button onClick={() => navigate(`/admin-dashboard/events/${selectedEvent.id}`)}>
                Edit Event
              </Button>
              <Button variant="secondary" onClick={() => handleCancelEvent(selectedEvent)}>
                Cancel All
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
