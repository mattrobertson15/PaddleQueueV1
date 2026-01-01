import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { format, addMinutes } from 'date-fns';
import toast from 'react-hot-toast';
import Button from '../components/Button';
import { Court, Reservation } from '../types';
import { getCourts } from '../services/courts';
import { getReservation, createReservation, updateReservation, deleteReservation } from '../services/reservations';
import { getReservations } from '../services/reservations';
import { getEvents } from '../services/events';
import { getLessons } from '../services/lessons';
import { checkConflicts, formatConflictMessage } from '../utils/conflicts';
import { getAllCalendarItems } from '../utils/calendarItems';
import { getEffectiveHours } from '../services/facilityHours';
import { getFacilityTimezone } from '../services/facilitySettings';
import { createTimezoneAwareDate, convertUTCToFacilityTime, parseDate } from '../utils/date';

export default function ReservationForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  const [courts, setCourts] = useState<Court[]>([]);
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState(isEditing);
  const [timezone, setTimezone] = useState('America/New_York');

  const [memberOrGuest, setMemberOrGuest] = useState<'member' | 'guest'>('guest');
  const [memberName, setMemberName] = useState('');
  const [guestName, setGuestName] = useState('');
  const [courtId, setCourtId] = useState('');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [startTime, setStartTime] = useState('09:00');
  const [duration, setDuration] = useState(60);
  const [numberOfPlayers, setNumberOfPlayers] = useState(4);
  const [notes, setNotes] = useState('');
  const [price, setPrice] = useState('0.00');
  const [currency, setCurrency] = useState('USD');
  const [paymentType, setPaymentType] = useState<'paid' | 'credits'>('paid');

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const [courtsData, tz] = await Promise.all([
        getCourts(),
        getFacilityTimezone(),
      ]);
      setCourts(courtsData);
      setTimezone(tz);

      if (id) {
        const reservationData = await getReservation(id);
        setReservation(reservationData);

        setMemberOrGuest((reservationData.member_or_guest as 'member' | 'guest') || 'guest');
        setMemberName(reservationData.member_name || '');
        setGuestName(reservationData.guest_name || '');
        setCourtId(reservationData.court_id);

        const startUTC = parseDate(reservationData.start_at);
        const endUTC = parseDate(reservationData.end_at);
        const startInFacilityTZ = convertUTCToFacilityTime(startUTC, tz);
        const endInFacilityTZ = convertUTCToFacilityTime(endUTC, tz);

        setStartDate(format(startInFacilityTZ, 'yyyy-MM-dd'));
        setStartTime(format(startInFacilityTZ, 'HH:mm'));

        const durationMins = (endInFacilityTZ.getTime() - startInFacilityTZ.getTime()) / 60000;
        setDuration(durationMins);

        setNumberOfPlayers(reservationData.number_of_players || 4);
        setNotes(reservationData.notes || '');
        setPrice(reservationData.price?.toString() || '0.00');
        setCurrency(reservationData.currency || 'USD');
        setPaymentType((reservationData.payment_type as 'paid' | 'credits') || 'paid');
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load reservation data');
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!courtId) {
      toast.error('Please select a court');
      return;
    }

    const userName = memberOrGuest === 'member' ? memberName : guestName;
    if (!userName.trim()) {
      toast.error(`Please enter ${memberOrGuest} name`);
      return;
    }

    if (numberOfPlayers <= 0) {
      toast.error('Number of players must be greater than 0');
      return;
    }

    const start = createTimezoneAwareDate(startDate, startTime, timezone);
    const end = addMinutes(start, duration);

    try {
      const facilityHours = await getEffectiveHours(start);
      if (facilityHours.isClosed) {
        toast.error('The facility is closed on this date');
        return;
      }

      const reservationStartHour = start.getHours() + start.getMinutes() / 60;
      const reservationEndHour = end.getHours() + end.getMinutes() / 60;
      const facilityOpenHour = parseInt(facilityHours.openTime.split(':')[0]) + parseInt(facilityHours.openTime.split(':')[1]) / 60;
      const facilityCloseHour = parseInt(facilityHours.closeTime.split(':')[0]) + parseInt(facilityHours.closeTime.split(':')[1]) / 60;

      if (reservationStartHour < facilityOpenHour || reservationEndHour > facilityCloseHour) {
        toast.error(`Reservations must be scheduled between ${facilityHours.openTime.substring(0, 5)} and ${facilityHours.closeTime.substring(0, 5)}`);
        return;
      }

      const [reservations, events, lessons] = await Promise.all([
        getReservations(start.toISOString(), end.toISOString()),
        getEvents(start.toISOString(), end.toISOString()),
        getLessons(start.toISOString(), end.toISOString()),
      ]);

      const existingItems = getAllCalendarItems(reservations, events, lessons, timezone);

      const conflictCheck = checkConflicts(
        {
          id: reservation?.id,
          start,
          end,
          courtIds: [courtId],
        },
        existingItems,
        courts
      );

      if (conflictCheck.hasConflict) {
        toast.error(formatConflictMessage(conflictCheck.conflicts));
        return;
      }

      const reservationData = {
        court_id: courtId,
        user_display_name: userName,
        start_at: start.toISOString(),
        end_at: end.toISOString(),
        member_or_guest: memberOrGuest,
        member_name: memberOrGuest === 'member' ? memberName : undefined,
        guest_name: memberOrGuest === 'guest' ? guestName : undefined,
        number_of_players: numberOfPlayers,
        notes: notes.trim() || undefined,
        price: parseFloat(price),
        currency,
        payment_type: paymentType,
        status: 'active' as const,
      };

      if (isEditing && reservation) {
        await updateReservation(reservation.id, reservationData);
        toast.success('Reservation updated successfully');
      } else {
        await createReservation(reservationData);
        toast.success('Reservation created successfully');
      }

      navigate('/admin-dashboard');
    } catch (error) {
      console.error('Error saving reservation:', error);
      toast.error('Failed to save reservation');
    }
  };

  const handleDelete = async () => {
    if (!reservation || !confirm('Are you sure you want to cancel this reservation?')) return;

    try {
      await deleteReservation(reservation.id);
      toast.success('Reservation cancelled');
      navigate('/admin-dashboard');
    } catch (error) {
      console.error('Error deleting reservation:', error);
      toast.error('Failed to cancel reservation');
    }
  };

  const calculateEndTime = () => {
    const start = new Date(`2000-01-01T${startTime}`);
    const end = addMinutes(start, duration);
    return format(end, 'HH:mm');
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditing ? 'Edit Reservation' : 'Create Reservation'}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Reservation Type</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMemberOrGuest('member')}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                  memberOrGuest === 'member'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Member
              </button>
              <button
                type="button"
                onClick={() => setMemberOrGuest('guest')}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                  memberOrGuest === 'guest'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Guest
              </button>
            </div>
          </div>

          {memberOrGuest === 'member' ? (
            <div>
              <label className="block text-sm font-medium text-gray-700">Member Name</label>
              <input
                type="text"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                required
                placeholder="Search for member..."
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
              <p className="mt-1 text-sm text-gray-500">Member database integration coming soon</p>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700">Guest Name</label>
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                required
                placeholder="Enter guest name"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700">Court</label>
            <select
              value={courtId}
              onChange={(e) => setCourtId(e.target.value)}
              required
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="">Select a court</option>
              {courts.map(court => (
                <option key={court.id} value={court.id}>
                  {court.name} ({court.location?.name})
                </option>
              ))}
            </select>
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

          <div>
            <label className="block text-sm font-medium text-gray-700">Duration</label>
            <select
              value={duration}
              onChange={(e) => setDuration(parseInt(e.target.value))}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="30">30 minutes</option>
              <option value="60">60 minutes</option>
              <option value="90">90 minutes</option>
              <option value="120">120 minutes</option>
            </select>
            <p className="mt-1 text-sm text-gray-500">End time: {calculateEndTime()}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Number of Players</label>
            <input
              type="number"
              value={numberOfPlayers}
              onChange={(e) => setNumberOfPlayers(parseInt(e.target.value))}
              required
              min="1"
              max="20"
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes or details..."
              rows={3}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Payment Information</h3>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Payment Type</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentType('paid')}
                  className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                    paymentType === 'paid'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Paid
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentType('credits')}
                  className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                    paymentType === 'credits'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Credits
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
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

            <p className="mt-2 text-sm text-gray-500">Checkout integration coming soon</p>
          </div>

          <div className="flex justify-between pt-6 border-t border-gray-200">
            <div>
              {isEditing && (
                <Button type="button" variant="danger" onClick={handleDelete}>
                  Cancel Reservation
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => navigate('/admin-dashboard')}>
                Back
              </Button>
              <Button type="submit">
                {isEditing ? 'Update Reservation' : 'Create Reservation'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
