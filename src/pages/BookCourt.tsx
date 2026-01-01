import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../components/Button';
import { useAuth } from '../contexts/AuthContext';
import { getCourts } from '../services/courts';
import { getLocations } from '../services/locations';
import { createUserReservation } from '../services/userBookings';
import { checkConflicts } from '../utils/conflicts';
import { getReservations } from '../services/reservations';
import { getEvents } from '../services/events';
import { getLessons } from '../services/lessons';
import { getAllCalendarItems } from '../utils/calendarItems';
import { Court, Location } from '../types';

export default function BookCourt() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [locations, setLocations] = useState<Location[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedCourt, setSelectedCourt] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('09:00');
  const [duration, setDuration] = useState(60);
  const [numberOfPlayers, setNumberOfPlayers] = useState(4);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadData();
  }, [user]);

  useEffect(() => {
    if (selectedLocation) {
      loadCourts();
    }
  }, [selectedLocation]);

  async function loadData() {
    try {
      const locationsData = await getLocations();
      setLocations(locationsData);
      if (locationsData.length > 0) {
        setSelectedLocation(locationsData[0].id);
      }
    } catch (error) {
      console.error('Error loading locations:', error);
      toast.error('Failed to load locations');
    }
  }

  async function loadCourts() {
    try {
      const courtsData = await getCourts(selectedLocation);
      setCourts(courtsData);
      if (courtsData.length > 0) {
        setSelectedCourt(courtsData[0].id);
      }
    } catch (error) {
      console.error('Error loading courts:', error);
      toast.error('Failed to load courts');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!user || !profile) {
      toast.error('Please log in to book a court');
      return;
    }

    if (profile.is_staff) {
      toast.error('Staff accounts cannot book courts as consumers. Please use the staff dashboard to create reservations for members.');
      return;
    }

    if (!selectedCourt || !selectedDate || !startTime) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      setLoading(true);

      const startDateTime = new Date(`${selectedDate}T${startTime}:00Z`);
      const endDateTime = new Date(startDateTime.getTime() + duration * 60000);

      const startISO = startDateTime.toISOString();
      const endISO = endDateTime.toISOString();

      const [reservations, events, lessons] = await Promise.all([
        getReservations(startISO, endISO, selectedCourt),
        getEvents(startISO, endISO),
        getLessons(startISO, endISO, selectedCourt),
      ]);

      const allItems = getAllCalendarItems(reservations, events, lessons);

      const conflict = checkConflicts(
        {
          start: startDateTime,
          end: endDateTime,
          courtIds: [selectedCourt],
        },
        allItems,
        courts
      );

      if (conflict.hasConflict) {
        toast.error('This time slot conflicts with an existing booking');
        return;
      }

      await createUserReservation(
        user.id,
        selectedCourt,
        startISO,
        endISO,
        {
          userDisplayName: profile.full_name,
          numberOfPlayers,
          notes,
          price: 0,
          currency: 'USD',
          paymentType: 'pending',
        }
      );

      toast.success('Court booked successfully!');
      navigate('/my-bookings');
    } catch (error: any) {
      console.error('Error booking court:', error);
      toast.error(error.message || 'Failed to book court');
    } finally {
      setLoading(false);
    }
  }

  const timeSlots = [];
  for (let hour = 6; hour < 23; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      timeSlots.push(time);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Book a Court</h1>
        <p className="text-gray-600 mt-1">Reserve your court time</p>
      </div>

      {profile?.is_staff && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
          <div className="flex">
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                You are viewing this page as staff in read-only mode. Staff accounts cannot book courts through the consumer interface. Please use the staff dashboard to create reservations for members.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-2">
                Location
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <select
                  id="location"
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  disabled={loading}
                >
                  {locations.map(location => (
                    <option key={location.id} value={location.id}>
                      {location.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="court" className="block text-sm font-medium text-gray-700 mb-2">
                Court
              </label>
              <select
                id="court"
                value={selectedCourt}
                onChange={(e) => setSelectedCourt(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={loading}
              >
                {courts.map(court => (
                  <option key={court.id} value={court.id}>
                    {court.name} ({court.indoor_outdoor})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">
                Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  id="date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label htmlFor="startTime" className="block text-sm font-medium text-gray-700 mb-2">
                Start Time
              </label>
              <select
                id="startTime"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={loading}
              >
                {timeSlots.map(time => (
                  <option key={time} value={time}>
                    {new Date(`2000-01-01T${time}`).toLocaleTimeString([], {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-2">
                Duration (minutes)
              </label>
              <select
                id="duration"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={loading}
              >
                <option value={30}>30 minutes</option>
                <option value={60}>1 hour</option>
                <option value={90}>1.5 hours</option>
                <option value={120}>2 hours</option>
              </select>
            </div>

            <div>
              <label htmlFor="players" className="block text-sm font-medium text-gray-700 mb-2">
                Number of Players
              </label>
              <input
                id="players"
                type="number"
                min="1"
                max="8"
                value={numberOfPlayers}
                onChange={(e) => setNumberOfPlayers(Number(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
              Notes (optional)
            </label>
            <textarea
              id="notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="Any special requests or notes..."
              disabled={loading}
            />
          </div>

          <div className="flex gap-4">
            <Button type="submit" disabled={loading || profile?.is_staff} className="flex-1">
              {loading ? 'Booking...' : profile?.is_staff ? 'Booking Disabled for Staff' : 'Book Court'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/my-bookings')}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
