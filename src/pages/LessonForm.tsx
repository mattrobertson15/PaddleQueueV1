import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { format, addMinutes } from 'date-fns';
import toast from 'react-hot-toast';
import { AlertTriangle } from 'lucide-react';
import Button from '../components/Button';
import { Court, Lesson, Coach } from '../types';
import { getCourts } from '../services/courts';
import { getLesson, createLesson, updateLesson, deleteLesson } from '../services/lessons';
import { getReservations } from '../services/reservations';
import { getEvents } from '../services/events';
import { getLessons } from '../services/lessons';
import { checkConflicts, formatConflictMessage } from '../utils/conflicts';
import { getAllCalendarItems } from '../utils/calendarItems';
import { getEffectiveHours } from '../services/facilityHours';
import { getFacilityTimezone } from '../services/facilitySettings';
import { createTimezoneAwareDate, convertUTCToFacilityTime, parseDate } from '../utils/date';
import { getCoaches } from '../services/coaches';

export default function LessonForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  const [courts, setCourts] = useState<Court[]>([]);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(isEditing);
  const [timezone, setTimezone] = useState('America/New_York');

  const [title, setTitle] = useState('Private Lesson');
  const [coachName, setCoachName] = useState('');
  const [courtId, setCourtId] = useState('');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [startTime, setStartTime] = useState('09:00');
  const [duration, setDuration] = useState(60);
  const [price, setPrice] = useState('50.00');
  const [currency, setCurrency] = useState('USD');
  const [availabilityWarning, setAvailabilityWarning] = useState('');

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    checkCoachAvailability();
  }, [coachName, startDate, startTime, coaches]);

  function checkCoachAvailability() {
    if (!coachName || !startDate || !startTime || coaches.length === 0) {
      setAvailabilityWarning('');
      return;
    }

    const selectedCoach = coaches.find(c => c.name === coachName);
    if (!selectedCoach) {
      setAvailabilityWarning('');
      return;
    }

    const lessonDateTime = createTimezoneAwareDate(startDate, startTime, timezone);
    const dayOfWeek = lessonDateTime.getDay();
    const timeStr = startTime;

    const dayAvailability = selectedCoach.availability_hours.find(av => av.day === dayOfWeek);

    if (!dayAvailability || !dayAvailability.available) {
      setAvailabilityWarning(`Warning: This lesson is scheduled outside of ${selectedCoach.name}'s normal availability hours`);
      return;
    }

    if (timeStr < dayAvailability.startTime || timeStr >= dayAvailability.endTime) {
      setAvailabilityWarning(`Warning: This lesson is scheduled outside of ${selectedCoach.name}'s normal availability hours`);
      return;
    }

    setAvailabilityWarning('');
  }

  async function loadData() {
    try {
      const [courtsData, coachesData, tz] = await Promise.all([
        getCourts(),
        getCoaches(),
        getFacilityTimezone(),
      ]);
      setCourts(courtsData);
      setCoaches(coachesData);
      setTimezone(tz);

      if (id) {
        const lessonData = await getLesson(id);
        setLesson(lessonData);
        setTitle(lessonData.title);
        setCoachName(lessonData.coach_name);
        setCourtId(lessonData.court_id);

        const startUTC = parseDate(lessonData.start_at);
        const endUTC = parseDate(lessonData.end_at);
        const startInFacilityTZ = convertUTCToFacilityTime(startUTC, tz);
        const endInFacilityTZ = convertUTCToFacilityTime(endUTC, tz);

        setStartDate(format(startInFacilityTZ, 'yyyy-MM-dd'));
        setStartTime(format(startInFacilityTZ, 'HH:mm'));

        const durationMins = (endInFacilityTZ.getTime() - startInFacilityTZ.getTime()) / 60000;
        setDuration(durationMins);

        setPrice(lessonData.price.toString());
        setCurrency(lessonData.currency);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load lesson data');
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

    if (!coachName.trim()) {
      toast.error('Please enter coach name');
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

      const lessonStartHour = start.getHours() + start.getMinutes() / 60;
      const lessonEndHour = end.getHours() + end.getMinutes() / 60;
      const facilityOpenHour = parseInt(facilityHours.openTime.split(':')[0]) + parseInt(facilityHours.openTime.split(':')[1]) / 60;
      const facilityCloseHour = parseInt(facilityHours.closeTime.split(':')[0]) + parseInt(facilityHours.closeTime.split(':')[1]) / 60;

      if (lessonStartHour < facilityOpenHour || lessonEndHour > facilityCloseHour) {
        toast.error(`Lessons must be scheduled between ${facilityHours.openTime.substring(0, 5)} and ${facilityHours.closeTime.substring(0, 5)}`);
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
          id: lesson?.id,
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

      const lessonData = {
        title,
        coach_name: coachName,
        court_id: courtId,
        start_at: start.toISOString(),
        end_at: end.toISOString(),
        price: parseFloat(price),
        currency,
        status: 'active' as const,
      };

      if (isEditing && lesson) {
        await updateLesson(lesson.id, lessonData);
        toast.success('Lesson updated successfully');
      } else {
        await createLesson(lessonData);
        toast.success('Lesson created successfully');
      }

      navigate('/admin-dashboard');
    } catch (error) {
      console.error('Error saving lesson:', error);
      toast.error('Failed to save lesson');
    }
  };

  const handleDelete = async () => {
    if (!lesson || !confirm('Are you sure you want to cancel this lesson?')) return;

    try {
      await deleteLesson(lesson.id);
      toast.success('Lesson cancelled');
      navigate('/admin-dashboard');
    } catch (error) {
      console.error('Error deleting lesson:', error);
      toast.error('Failed to cancel lesson');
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
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditing ? 'Edit Lesson' : 'Create Lesson'}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">Lesson Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="e.g., Private Lesson, Semi-Private Session"
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Coach</label>
            <select
              value={coachName}
              onChange={(e) => setCoachName(e.target.value)}
              required
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="">Select a coach</option>
              {coaches.map(coach => (
                <option key={coach.id} value={coach.name}>
                  {coach.name}
                </option>
              ))}
            </select>
            {availabilityWarning && (
              <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start space-x-2">
                <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800">{availabilityWarning}</p>
              </div>
            )}
          </div>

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
            <label className="block text-sm font-medium text-gray-700">Duration (minutes)</label>
            <select
              value={duration}
              onChange={(e) => setDuration(parseInt(e.target.value))}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">60 minutes</option>
              <option value="90">90 minutes</option>
              <option value="120">120 minutes</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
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

          <div className="flex justify-between pt-6 border-t border-gray-200">
            <div>
              {isEditing && (
                <Button type="button" variant="danger" onClick={handleDelete}>
                  Cancel Lesson
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => navigate('/admin-dashboard')}>
                Back
              </Button>
              <Button type="submit">
                {isEditing ? 'Update Lesson' : 'Create Lesson'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
