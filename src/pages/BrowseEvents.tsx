import { useState, useEffect } from 'react';
import { Calendar, Users, DollarSign, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import Modal from '../components/Modal';
import EventRoster from '../components/EventRoster';
import { useAuth } from '../contexts/AuthContext';
import { getEvents } from '../services/events';
import { signUpForEvent } from '../services/userBookings';
import { Event } from '../types';

export default function BrowseEvents() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  useEffect(() => {
    loadEvents();
  }, []);

  async function loadEvents() {
    try {
      setLoading(true);
      const now = new Date().toISOString();
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + 3);

      const data = await getEvents(now, endDate.toISOString());
      const activeEvents = data.filter(e => e.status === 'active');
      setEvents(activeEvents);
    } catch (error) {
      console.error('Error loading events:', error);
      toast.error('Failed to load events');
    } finally {
      setLoading(false);
    }
  }

  async function handleSignUp(event: Event) {
    if (!user) {
      toast.error('Please log in to sign up for events');
      navigate('/login');
      return;
    }

    if (!profile) {
      toast.error('Please complete your profile');
      return;
    }

    if (profile.is_staff) {
      toast.error('Staff accounts cannot sign up for events as consumers. Please use the staff dashboard to manage events.');
      return;
    }

    try {
      await signUpForEvent(user.id, event.id, profile.full_name);
      toast.success('Successfully signed up for event!');
      setSelectedEvent(null);
      loadEvents();
    } catch (error: any) {
      console.error('Error signing up:', error);
      toast.error(error.message || 'Failed to sign up for event');
    }
  }

  const getSpacesLeft = (event: Event) => {
    const signupsCount = event.signups?.length || 0;
    return event.capacity - signupsCount;
  };

  const isEventFull = (event: Event) => getSpacesLeft(event) <= 0;

  const isUserSignedUp = (event: Event) => {
    if (!user) return false;
    return event.signups?.some(signup => signup.user_id === user.id) || false;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        <div className="text-gray-500">Loading events...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Browse Events</h1>
          <p className="text-gray-600 mt-1">Find and join upcoming events</p>
        </div>
      </div>

      {profile?.is_staff && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
          <div className="flex">
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                You are viewing this page as staff in read-only mode. Staff accounts cannot sign up for events through the consumer interface. Please use the staff dashboard to manage events.
              </p>
            </div>
          </div>
        </div>
      )}

      {events.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Upcoming Events</h3>
          <p className="text-gray-500">Check back later for new events.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {events.map((event) => {
            const spacesLeft = getSpacesLeft(event);
            const isFull = isEventFull(event);
            const price = profile?.membership_type === 'member' && event.member_price
              ? event.member_price
              : event.price;

            return (
              <div
                key={event.id}
                className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{event.title}</h3>
                    {event.event_type && (
                      <span className="inline-block px-3 py-1 bg-green-100 text-green-800 text-sm font-medium rounded-full">
                        {event.event_type.name}
                      </span>
                    )}
                  </div>
                  {isFull && (
                    <span className="inline-block px-3 py-1 bg-red-100 text-red-800 text-sm font-medium rounded-full">
                      Full
                    </span>
                  )}
                </div>

                {event.description && (
                  <p className="text-gray-600 mb-4">{event.description}</p>
                )}

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-gray-700">
                    <Calendar className="h-4 w-4" />
                    <span className="text-sm">
                      {new Date(event.start_at).toLocaleDateString()} at{' '}
                      {new Date(event.start_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-gray-700">
                    <Users className="h-4 w-4" />
                    <span className="text-sm">
                      {spacesLeft} {spacesLeft === 1 ? 'spot' : 'spots'} left
                    </span>
                  </div>

                  {event.courts && event.courts.length > 0 && (
                    <div className="flex items-center gap-2 text-gray-700">
                      <MapPin className="h-4 w-4" />
                      <span className="text-sm">{event.courts.map(c => c.name).join(', ')}</span>
                    </div>
                  )}

                  {!event.is_free && (
                    <div className="flex items-center gap-2 text-gray-700">
                      <DollarSign className="h-4 w-4" />
                      <span className="text-sm">
                        {event.currency} {price}
                      </span>
                    </div>
                  )}
                </div>

                <Button
                  onClick={() => setSelectedEvent(event)}
                  disabled={isFull}
                  className="w-full"
                >
                  {isFull ? 'Event Full' : 'View Details'}
                </Button>
              </div>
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
              <div className="text-sm font-medium text-gray-700">Date & Time</div>
              <div className="mt-1">
                {new Date(selectedEvent.start_at).toLocaleString()}
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-700">Duration</div>
              <div className="mt-1">
                {Math.round((new Date(selectedEvent.end_at).getTime() - new Date(selectedEvent.start_at).getTime()) / 60000)} minutes
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-700">Capacity</div>
              <div className="mt-1">
                {selectedEvent.signups?.length || 0} / {selectedEvent.capacity} participants
              </div>
            </div>

            {selectedEvent.courts && selectedEvent.courts.length > 0 && (
              <div>
                <div className="text-sm font-medium text-gray-700">Courts</div>
                <div className="mt-1">
                  {selectedEvent.courts.map(court => court.name).join(', ')}
                </div>
              </div>
            )}

            {!selectedEvent.is_free && (
              <div>
                <div className="text-sm font-medium text-gray-700">Price</div>
                <div className="mt-1">
                  {selectedEvent.currency} {selectedEvent.price}
                  {selectedEvent.member_price && (
                    <span className="text-sm text-gray-600">
                      {' '}/ {selectedEvent.member_price} (member)
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-4">
              {(selectedEvent.signups?.length || 0) > 0 && (
                <EventRoster
                  eventId={selectedEvent.id}
                  eventTitle={selectedEvent.title}
                  isStaffView={profile?.is_staff || false}
                />
              )}

              <div className="flex gap-2">
                {isUserSignedUp(selectedEvent) ? (
                  <button
                    disabled
                    className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg font-medium cursor-not-allowed opacity-75"
                  >
                    Booked
                  </button>
                ) : (
                  <Button
                    onClick={() => handleSignUp(selectedEvent)}
                    disabled={isEventFull(selectedEvent) || profile?.is_staff}
                    className="flex-1"
                  >
                    {isEventFull(selectedEvent) ? 'Event Full' : profile?.is_staff ? 'Sign Up Disabled for Staff' : 'Sign Up'}
                  </Button>
                )}
                <Button variant="secondary" onClick={() => setSelectedEvent(null)} className="flex-1">
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
