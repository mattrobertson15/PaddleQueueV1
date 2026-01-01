import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../components/Button';
import Modal from '../components/Modal';
import EventRoster from '../components/EventRoster';
import { useAuth } from '../contexts/AuthContext';
import DayView from '../components/Calendar/DayView';
import WeekView from '../components/Calendar/WeekView';
import MonthView from '../components/Calendar/MonthView';
import { getLocations } from '../services/locations';
import { getCourts } from '../services/courts';
import { getReservations, cancelReservation } from '../services/reservations';
import { getEvents, deleteEvent } from '../services/events';
import { getLessons, deleteLesson } from '../services/lessons';
import { getFacilityTimezone } from '../services/facilitySettings';
import { Location, Court, CalendarItem, BookingType, Event } from '../types';
import { getDateRangeForView, navigateDate, formatDateRange, toISOString } from '../utils/date';
import { getAllCalendarItems } from '../utils/calendarItems';

type ViewType = 'day' | 'week' | 'month';

export default function Dashboard() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<ViewType>('week');
  const [locations, setLocations] = useState<Location[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [selectedCourt, setSelectedCourt] = useState<string>('');
  const [selectedType, setSelectedType] = useState<BookingType | ''>('');
  const [selectedItem, setSelectedItem] = useState<CalendarItem | null>(null);

  useEffect(() => {
    loadData();
  }, [currentDate, view, selectedLocation, selectedCourt]);

  async function loadData() {
    try {
      setLoading(true);

      const [locationsData, courtsData, tz] = await Promise.all([
        getLocations(),
        getCourts(selectedLocation || undefined),
        getFacilityTimezone(),
      ]);

      setLocations(locationsData);
      setCourts(courtsData);

      const dateRange = getDateRangeForView(currentDate, view);
      const startISO = toISOString(dateRange.start);
      const endISO = toISOString(dateRange.end);

      const [reservations, events, lessons] = await Promise.all([
        getReservations(startISO, endISO, selectedCourt || undefined),
        getEvents(startISO, endISO),
        getLessons(startISO, endISO, selectedCourt || undefined),
      ]);

      const allItems = getAllCalendarItems(reservations, events, lessons, tz);
      setItems(allItems);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load calendar data');
    } finally {
      setLoading(false);
    }
  }

  const filteredItems = items.filter(item => {
    if (selectedType && item.type !== selectedType) return false;
    if (selectedCourt && !item.courtIds.includes(selectedCourt)) return false;
    return true;
  });

  const filteredCourts = selectedCourt
    ? courts.filter(c => c.id === selectedCourt)
    : courts;

  const handlePrevious = () => {
    setCurrentDate(navigateDate(currentDate, 'prev', view));
  };

  const handleNext = () => {
    setCurrentDate(navigateDate(currentDate, 'next', view));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleItemClick = (item: CalendarItem) => {
    setSelectedItem(item);
  };

  const handleCreateEvent = () => {
    navigate('/admin-dashboard/events/new');
  };

  const handleCreateLesson = () => {
    navigate('/admin-dashboard/lessons/new');
  };

  const handleCreateReservation = () => {
    navigate('/admin-dashboard/reservations/new');
  };

  const handleCancelItem = async (item: CalendarItem) => {
    if (!confirm(`Are you sure you want to cancel this ${item.type}?`)) {
      return;
    }

    try {
      if (item.type === 'reservation') {
        await cancelReservation(item.id);
        toast.success('Reservation cancelled successfully');
      } else if (item.type === 'event') {
        await deleteEvent(item.id);
        toast.success('Event cancelled successfully');
      } else if (item.type === 'lesson') {
        await deleteLesson(item.id);
        toast.success('Lesson cancelled successfully');
      }
      setSelectedItem(null);
      loadData();
    } catch (error) {
      console.error('Error cancelling item:', error);
      toast.error(`Failed to cancel ${item.type}`);
    }
  };

  const dateRange = getDateRangeForView(currentDate, view);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Schedule</h1>
          <p className="text-sm text-gray-600 mt-1">
            {formatDateRange(dateRange.start, dateRange.end, view)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleCreateEvent}>
            <Plus className="h-4 w-4 mr-2" />
            New Event
          </Button>
          <Button onClick={handleCreateLesson} variant="secondary">
            <Plus className="h-4 w-4 mr-2" />
            New Lesson
          </Button>
          <Button onClick={handleCreateReservation} variant="secondary">
            <Plus className="h-4 w-4 mr-2" />
            New Reservation
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handlePrevious}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="secondary" size="sm" onClick={handleToday}>
              Today
            </Button>
            <Button variant="secondary" size="sm" onClick={handleNext}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setView('day')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                view === 'day'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Day
            </button>
            <button
              onClick={() => setView('week')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                view === 'week'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Week
            </button>
            <button
              onClick={() => setView('month')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                view === 'month'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Month
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <select
            value={selectedLocation}
            onChange={(e) => {
              setSelectedLocation(e.target.value);
              setSelectedCourt('');
            }}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="">All Locations</option>
            {locations.map(location => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </select>

          <select
            value={selectedCourt}
            onChange={(e) => setSelectedCourt(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="">All Courts</option>
            {courts.map(court => (
              <option key={court.id} value={court.id}>
                {court.name}
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as BookingType | '')}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="">All Types</option>
            <option value="reservation">Reservations</option>
            <option value="event">Events</option>
            <option value="lesson">Lessons</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="text-gray-500">Loading...</div>
        </div>
      ) : (
        <>
          {view === 'day' && (
            <DayView
              date={currentDate}
              items={filteredItems}
              courts={filteredCourts}
              onItemClick={handleItemClick}
            />
          )}
          {view === 'week' && (
            <WeekView
              date={currentDate}
              items={filteredItems}
              onItemClick={handleItemClick}
            />
          )}
          {view === 'month' && (
            <MonthView
              date={currentDate}
              items={filteredItems}
              onItemClick={handleItemClick}
            />
          )}
        </>
      )}

      {selectedItem && (
        <Modal
          isOpen={!!selectedItem}
          onClose={() => setSelectedItem(null)}
          title={selectedItem.title}
        >
          <div className="space-y-4">
            <div>
              <div className="text-sm font-medium text-gray-700">Type</div>
              <div className="mt-1 capitalize">{selectedItem.type}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-700">Time</div>
              <div className="mt-1">
                {selectedItem.start.toLocaleString()} - {selectedItem.end.toLocaleTimeString()}
              </div>
            </div>
            {selectedItem.type === 'reservation' && (
              <>
                {selectedItem.data.member_or_guest && (
                  <div>
                    <div className="text-sm font-medium text-gray-700">Type</div>
                    <div className="mt-1 capitalize">{selectedItem.data.member_or_guest}</div>
                  </div>
                )}
                {selectedItem.data.number_of_players && (
                  <div>
                    <div className="text-sm font-medium text-gray-700">Players</div>
                    <div className="mt-1">{selectedItem.data.number_of_players}</div>
                  </div>
                )}
                {selectedItem.data.notes && (
                  <div>
                    <div className="text-sm font-medium text-gray-700">Notes</div>
                    <div className="mt-1">{selectedItem.data.notes}</div>
                  </div>
                )}
                {selectedItem.data.price !== undefined && (
                  <div>
                    <div className="text-sm font-medium text-gray-700">Price</div>
                    <div className="mt-1">
                      {selectedItem.data.currency} {selectedItem.data.price.toFixed(2)}
                      {selectedItem.data.payment_type && (
                        <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {selectedItem.data.payment_type}
                        </span>
                      )}
                    </div>
                  </div>
                )}
                <div className="flex gap-2">
                  <Button onClick={() => navigate(`/admin-dashboard/reservations/${selectedItem.id}`)}>
                    Edit Reservation
                  </Button>
                  <Button variant="secondary" onClick={() => handleCancelItem(selectedItem)}>
                    Cancel Reservation
                  </Button>
                </div>
              </>
            )}
            {selectedItem.type === 'event' && (
              <>
                {selectedItem.data.capacity !== undefined && (
                  <div>
                    <div className="text-sm font-medium text-gray-700">Capacity</div>
                    <div className="mt-1">
                      {(selectedItem.data as Event).signups?.length || 0} / {selectedItem.data.capacity} participants
                    </div>
                  </div>
                )}
                {((selectedItem.data as Event).signups?.length || 0) > 0 && (
                  <div>
                    <EventRoster
                      eventId={selectedItem.id}
                      eventTitle={selectedItem.title}
                      isStaffView={profile?.is_staff || false}
                    />
                  </div>
                )}
                <div className="flex gap-2 pt-4">
                  <Button onClick={() => navigate(`/admin-dashboard/events/${selectedItem.id}`)}>
                    Edit Event
                  </Button>
                  <Button variant="secondary" onClick={() => handleCancelItem(selectedItem)}>
                    Cancel Event
                  </Button>
                </div>
              </>
            )}
            {selectedItem.type === 'lesson' && (
              <div className="flex gap-2">
                <Button onClick={() => navigate(`/admin-dashboard/lessons/${selectedItem.id}`)}>
                  Edit Lesson
                </Button>
                <Button variant="secondary" onClick={() => handleCancelItem(selectedItem)}>
                  Cancel Lesson
                </Button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
