import { useState, useEffect } from 'react';
import { Calendar, MapPin, Users, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import { useAuth } from '../contexts/AuthContext';
import { getUserReservations, getUserEventSignups, cancelEventSignup } from '../services/userBookings';
import { cancelReservation } from '../services/reservations';
import { Reservation, Event } from '../types';

export default function MyBookings() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'reservations' | 'events'>('reservations');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadBookings();
  }, [user]);

  async function loadBookings() {
    if (!user) return;

    try {
      setLoading(true);
      const [reservationsData, eventsData] = await Promise.all([
        getUserReservations(user.id),
        getUserEventSignups(user.id),
      ]);
      setReservations(reservationsData);
      setEvents(eventsData);
    } catch (error) {
      console.error('Error loading bookings:', error);
      toast.error('Failed to load your bookings');
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelReservation(reservationId: string) {
    if (!confirm('Are you sure you want to cancel this reservation?')) {
      return;
    }

    try {
      await cancelReservation(reservationId);
      toast.success('Reservation cancelled successfully');
      loadBookings();
    } catch (error) {
      console.error('Error cancelling reservation:', error);
      toast.error('Failed to cancel reservation');
    }
  }

  async function handleCancelEventSignup(eventId: string) {
    if (!user || !confirm('Are you sure you want to cancel your signup for this event?')) {
      return;
    }

    try {
      await cancelEventSignup(user.id, eventId);
      toast.success('Event signup cancelled successfully');
      loadBookings();
    } catch (error) {
      console.error('Error cancelling event signup:', error);
      toast.error('Failed to cancel event signup');
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        <div className="text-gray-500">Loading your bookings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Bookings</h1>
          <p className="text-gray-600 mt-1">
            Welcome back, {profile?.full_name}
            {profile?.membership_type === 'member' && (
              <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Member
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => navigate('/book-court')}>Book Court</Button>
          <Button onClick={() => navigate('/browse-events')} variant="secondary">
            Browse Events
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            <button
              onClick={() => setActiveTab('reservations')}
              className={`flex-1 py-4 px-6 text-center border-b-2 font-medium text-sm ${
                activeTab === 'reservations'
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Court Reservations ({reservations.length})
            </button>
            <button
              onClick={() => setActiveTab('events')}
              className={`flex-1 py-4 px-6 text-center border-b-2 font-medium text-sm ${
                activeTab === 'events'
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Event Signups ({events.length})
            </button>
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'reservations' && (
            <>
              {reservations.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Reservations</h3>
                  <p className="text-gray-500 mb-4">You haven't made any court reservations yet.</p>
                  <Button onClick={() => navigate('/book-court')}>Book Your First Court</Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {reservations.map((reservation) => (
                    <div key={reservation.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <MapPin className="h-5 w-5 text-gray-600" />
                            <h3 className="text-lg font-semibold text-gray-900">
                              {reservation.court?.name}
                            </h3>
                          </div>

                          <div className="space-y-1 text-sm text-gray-600">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4" />
                              <span>
                                {new Date(reservation.start_at).toLocaleDateString()} at{' '}
                                {new Date(reservation.start_at).toLocaleTimeString([], {
                                  hour: 'numeric',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>

                            {reservation.number_of_players && (
                              <div className="flex items-center gap-2">
                                <Users className="h-4 w-4" />
                                <span>{reservation.number_of_players} players</span>
                              </div>
                            )}

                            {reservation.notes && (
                              <div className="mt-2 text-gray-600">
                                <span className="font-medium">Notes:</span> {reservation.notes}
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          onClick={() => handleCancelReservation(reservation.id)}
                          className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Cancel reservation"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'events' && (
            <>
              {events.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Event Signups</h3>
                  <p className="text-gray-500 mb-4">You haven't signed up for any events yet.</p>
                  <Button onClick={() => navigate('/browse-events')}>Browse Events</Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {events.map((event) => (
                    <div key={event.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-lg font-semibold text-gray-900">{event.title}</h3>
                            {event.event_type && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                {event.event_type.name}
                              </span>
                            )}
                          </div>

                          {event.description && (
                            <p className="text-gray-600 mb-2">{event.description}</p>
                          )}

                          <div className="space-y-1 text-sm text-gray-600">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4" />
                              <span>
                                {new Date(event.start_at).toLocaleDateString()} at{' '}
                                {new Date(event.start_at).toLocaleTimeString([], {
                                  hour: 'numeric',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>

                            {event.courts && event.courts.length > 0 && (
                              <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4" />
                                <span>{event.courts.map(c => c.name).join(', ')}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          onClick={() => handleCancelEventSignup(event.id)}
                          className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Cancel signup"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
