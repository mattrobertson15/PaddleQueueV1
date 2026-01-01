import { useState, useEffect } from 'react';
import { Clock, Plus, Trash2, Globe, ChevronDown, ChevronUp, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../components/Button';
import { FacilityHours, Court, Location } from '../types';
import {
  getStandardHours,
  getOneTimeOverrides,
  updateStandardHours,
  createOneTimeOverride,
  deleteOneTimeOverride,
  updateOneTimeOverride
} from '../services/facilityHours';
import { getFacilityTimezone, updateFacilityTimezone } from '../services/facilitySettings';
import { getLocations } from '../services/locations';
import { getCourts, createCourt, deleteCourt } from '../services/courts';
import { format } from 'date-fns';

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const US_TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' }
];

interface StandardHoursState {
  [key: number]: {
    openTime: string;
    closeTime: string;
    isClosed: boolean;
  };
}

interface OneTimeOverride {
  id: string;
  specificDate: string;
  openTime: string;
  closeTime: string;
  isClosed: boolean;
}

export default function Admin() {
  const [standardHours, setStandardHours] = useState<StandardHoursState>({});
  const [oneTimeOverrides, setOneTimeOverrides] = useState<OneTimeOverride[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddOverride, setShowAddOverride] = useState(false);
  const [timezone, setTimezone] = useState('America/New_York');
  const [savingTimezone, setSavingTimezone] = useState(false);
  const [newOverride, setNewOverride] = useState({
    specificDate: '',
    openTime: '06:00',
    closeTime: '20:00',
    isClosed: false
  });
  const [expandedCards, setExpandedCards] = useState({
    timezone: false,
    standardHours: false,
    overrides: false,
    courts: false
  });
  const [locations, setLocations] = useState<Location[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  const [showAddCourt, setShowAddCourt] = useState(false);
  const [newCourt, setNewCourt] = useState({
    locationId: '',
    courtNumber: 1,
    indoorOutdoor: 'Indoor' as 'Indoor' | 'Outdoor'
  });

  const toggleCard = (card: 'timezone' | 'standardHours' | 'overrides' | 'courts') => {
    setExpandedCards(prev => ({ ...prev, [card]: !prev[card] }));
  };

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [standard, overrides, tz, locationsData, courtsData] = await Promise.all([
        getStandardHours(),
        getOneTimeOverrides(),
        getFacilityTimezone(),
        getLocations(),
        getCourts()
      ]);

      setTimezone(tz);
      setLocations(locationsData);
      setCourts(courtsData);

      if (locationsData.length > 0 && !newCourt.locationId) {
        setNewCourt(prev => ({ ...prev, locationId: locationsData[0].id }));
      }

      const hoursState: StandardHoursState = {};
      standard.forEach((hours: FacilityHours) => {
        if (hours.day_of_week !== null) {
          hoursState[hours.day_of_week] = {
            openTime: hours.open_time || '06:00',
            closeTime: hours.close_time || '20:00',
            isClosed: hours.is_closed
          };
        }
      });

      for (let i = 0; i < 7; i++) {
        if (!hoursState[i]) {
          hoursState[i] = {
            openTime: '06:00',
            closeTime: '20:00',
            isClosed: false
          };
        }
      }

      setStandardHours(hoursState);
      setOneTimeOverrides(
        overrides.map((o: FacilityHours) => ({
          id: o.id,
          specificDate: o.specific_date || '',
          openTime: o.open_time || '06:00',
          closeTime: o.close_time || '20:00',
          isClosed: o.is_closed
        }))
      );
    } catch (error) {
      toast.error('Failed to load facility hours');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveTimezone() {
    setSavingTimezone(true);
    try {
      await updateFacilityTimezone(timezone);
      toast.success('Timezone updated successfully');
    } catch (error) {
      toast.error('Failed to update timezone');
      console.error(error);
    } finally {
      setSavingTimezone(false);
    }
  }

  async function handleSaveStandardHours() {
    setSaving(true);
    try {
      await Promise.all(
        Object.entries(standardHours).map(([day, hours]) =>
          updateStandardHours(
            parseInt(day),
            hours.openTime,
            hours.closeTime,
            hours.isClosed
          )
        )
      );
      toast.success('Standard hours updated successfully');
    } catch (error) {
      toast.error('Failed to update standard hours');
      console.error(error);
    } finally {
      setSaving(false);
    }
  }

  function updateStandardHour(day: number, field: 'openTime' | 'closeTime' | 'isClosed', value: string | boolean) {
    setStandardHours(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }));
  }

  async function handleAddOverride() {
    if (!newOverride.specificDate) {
      toast.error('Please select a date');
      return;
    }

    if (!newOverride.isClosed && newOverride.openTime >= newOverride.closeTime) {
      toast.error('Close time must be after open time');
      return;
    }

    try {
      await createOneTimeOverride(
        newOverride.specificDate,
        newOverride.openTime,
        newOverride.closeTime,
        newOverride.isClosed
      );
      toast.success('Date override added successfully');
      setShowAddOverride(false);
      setNewOverride({
        specificDate: '',
        openTime: '06:00',
        closeTime: '20:00',
        isClosed: false
      });
      loadData();
    } catch (error) {
      toast.error('Failed to add date override');
      console.error(error);
    }
  }

  async function handleDeleteOverride(id: string) {
    if (!confirm('Are you sure you want to delete this date override?')) {
      return;
    }

    try {
      await deleteOneTimeOverride(id);
      toast.success('Date override deleted successfully');
      loadData();
    } catch (error) {
      toast.error('Failed to delete date override');
      console.error(error);
    }
  }

  async function handleUpdateOverride(override: OneTimeOverride) {
    if (!override.isClosed && override.openTime >= override.closeTime) {
      toast.error('Close time must be after open time');
      return;
    }

    try {
      await updateOneTimeOverride(
        override.id,
        override.openTime,
        override.closeTime,
        override.isClosed
      );
      toast.success('Date override updated successfully');
    } catch (error) {
      toast.error('Failed to update date override');
      console.error(error);
    }
  }

  function updateOverride(id: string, field: 'openTime' | 'closeTime' | 'isClosed', value: string | boolean) {
    setOneTimeOverrides(prev =>
      prev.map(o => (o.id === id ? { ...o, [field]: value } : o))
    );
  }

  function getNextCourtNumber(): number {
    if (courts.length === 0) return 1;
    const courtNumbers = courts
      .map(c => parseInt(c.name.replace(/\D/g, ''), 10))
      .filter(n => !isNaN(n));
    return courtNumbers.length > 0 ? Math.max(...courtNumbers) + 1 : 1;
  }

  async function handleAddCourt() {
    if (!newCourt.locationId) {
      toast.error('Please select a location');
      return;
    }

    try {
      const courtName = `Court ${newCourt.courtNumber}`;
      await createCourt(newCourt.locationId, courtName, newCourt.indoorOutdoor);
      toast.success('Court added successfully');
      setShowAddCourt(false);
      loadData();
      const nextNumber = getNextCourtNumber();
      setNewCourt({
        locationId: newCourt.locationId,
        courtNumber: nextNumber + 1,
        indoorOutdoor: 'Indoor'
      });
    } catch (error) {
      toast.error('Failed to add court');
      console.error(error);
    }
  }

  async function handleDeleteCourt(courtId: string, courtName: string) {
    if (!confirm(`Are you sure you want to delete ${courtName}? This will affect all associated reservations, events, and lessons.`)) {
      return;
    }

    try {
      await deleteCourt(courtId);
      toast.success('Court deleted successfully');
      loadData();
    } catch (error) {
      toast.error('Failed to delete court');
      console.error(error);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Settings</h1>
          <p className="mt-2 text-gray-600">Manage facility hours and settings</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div
          className="flex items-center justify-between p-6 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
          onClick={() => toggleCard('timezone')}
        >
          <div className="flex items-center space-x-2">
            <Globe className="h-6 w-6 text-green-600" />
            <h2 className="text-xl font-semibold text-gray-900">Facility Timezone</h2>
          </div>
          {expandedCards.timezone ? (
            <ChevronUp className="h-5 w-5 text-gray-400" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-400" />
          )}
        </div>

        {expandedCards.timezone && (
          <div className="p-6 space-y-6">
            <div className="max-w-md">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select the timezone for your facility
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {US_TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-sm text-gray-500">
                This timezone will be used for all bookings and calendar displays
              </p>
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSaveTimezone} disabled={savingTimezone}>
                {savingTimezone ? 'Saving...' : 'Save Timezone'}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div
          className="flex items-center justify-between p-6 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
          onClick={() => toggleCard('standardHours')}
        >
          <div className="flex items-center space-x-2">
            <Clock className="h-6 w-6 text-green-600" />
            <h2 className="text-xl font-semibold text-gray-900">Standard Weekly Hours</h2>
          </div>
          {expandedCards.standardHours ? (
            <ChevronUp className="h-5 w-5 text-gray-400" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-400" />
          )}
        </div>

        {expandedCards.standardHours && (
          <div className="p-6 space-y-6">
            <div className="space-y-4">
              {DAYS_OF_WEEK.map((dayName, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-4 bg-gray-50 rounded-lg">
                  <div className="md:col-span-2">
                    <label className="font-medium text-gray-700">{dayName}</label>
                  </div>
                  <div className="md:col-span-3">
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={standardHours[index]?.isClosed || false}
                        onChange={(e) => updateStandardHour(index, 'isClosed', e.target.checked)}
                        className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                      />
                      <span className="text-sm text-gray-700">Closed</span>
                    </label>
                  </div>
                  {!standardHours[index]?.isClosed && (
                    <>
                      <div className="md:col-span-3">
                        <label className="block text-sm text-gray-600 mb-1">Open</label>
                        <input
                          type="time"
                          value={standardHours[index]?.openTime || '06:00'}
                          onChange={(e) => updateStandardHour(index, 'openTime', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                        />
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-sm text-gray-600 mb-1">Close</label>
                        <input
                          type="time"
                          value={standardHours[index]?.closeTime || '20:00'}
                          onChange={(e) => updateStandardHour(index, 'closeTime', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                        />
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSaveStandardHours} disabled={saving}>
                {saving ? 'Saving...' : 'Save Standard Hours'}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div
          className="flex items-center justify-between p-6 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
          onClick={() => toggleCard('overrides')}
        >
          <div className="flex items-center space-x-2">
            <Clock className="h-6 w-6 text-green-600" />
            <h2 className="text-xl font-semibold text-gray-900">One-Time Schedule Overrides</h2>
          </div>
          {expandedCards.overrides ? (
            <ChevronUp className="h-5 w-5 text-gray-400" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-400" />
          )}
        </div>

        {expandedCards.overrides && (
          <div className="p-6 space-y-6">
            <div className="flex justify-end">
              <Button onClick={() => setShowAddOverride(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Date Override
              </Button>
            </div>

            {showAddOverride && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-4">
                <h3 className="font-medium text-gray-900">Add New Date Override</h3>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-3">
                    <label className="block text-sm text-gray-700 mb-1">Date</label>
                    <input
                      type="date"
                      value={newOverride.specificDate}
                      onChange={(e) => setNewOverride({ ...newOverride, specificDate: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={newOverride.isClosed}
                        onChange={(e) => setNewOverride({ ...newOverride, isClosed: e.target.checked })}
                        className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                      />
                      <span className="text-sm text-gray-700">Closed</span>
                    </label>
                  </div>
                  {!newOverride.isClosed && (
                    <>
                      <div className="md:col-span-2">
                        <label className="block text-sm text-gray-700 mb-1">Open</label>
                        <input
                          type="time"
                          value={newOverride.openTime}
                          onChange={(e) => setNewOverride({ ...newOverride, openTime: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm text-gray-700 mb-1">Close</label>
                        <input
                          type="time"
                          value={newOverride.closeTime}
                          onChange={(e) => setNewOverride({ ...newOverride, closeTime: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                        />
                      </div>
                    </>
                  )}
                  <div className="md:col-span-3 flex space-x-2">
                    <Button onClick={handleAddOverride}>Add</Button>
                    <Button variant="secondary" onClick={() => setShowAddOverride(false)}>Cancel</Button>
                  </div>
                </div>
              </div>
            )}

            {oneTimeOverrides.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No date overrides configured. Add overrides for holidays or special dates.
              </div>
            ) : (
              <div className="space-y-3">
                {oneTimeOverrides.map((override) => (
                  <div key={override.id} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-4 bg-gray-50 rounded-lg">
                    <div className="md:col-span-3">
                      <label className="font-medium text-gray-700">
                        {format(new Date(override.specificDate), 'MMMM d, yyyy')}
                      </label>
                    </div>
                    <div className="md:col-span-2">
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={override.isClosed}
                          onChange={(e) => {
                            updateOverride(override.id, 'isClosed', e.target.checked);
                            handleUpdateOverride({ ...override, isClosed: e.target.checked });
                          }}
                          className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                        />
                        <span className="text-sm text-gray-700">Closed</span>
                      </label>
                    </div>
                    {!override.isClosed && (
                      <>
                        <div className="md:col-span-2">
                          <input
                            type="time"
                            value={override.openTime}
                            onChange={(e) => updateOverride(override.id, 'openTime', e.target.value)}
                            onBlur={() => handleUpdateOverride(override)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <input
                            type="time"
                            value={override.closeTime}
                            onChange={(e) => updateOverride(override.id, 'closeTime', e.target.value)}
                            onBlur={() => handleUpdateOverride(override)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                          />
                        </div>
                      </>
                    )}
                    <div className="md:col-span-3 flex justify-end">
                      <button
                        onClick={() => handleDeleteOverride(override.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete override"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div
          className="flex items-center justify-between p-6 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
          onClick={() => toggleCard('courts')}
        >
          <div className="flex items-center space-x-2">
            <MapPin className="h-6 w-6 text-green-600" />
            <h2 className="text-xl font-semibold text-gray-900">Courts</h2>
          </div>
          {expandedCards.courts ? (
            <ChevronUp className="h-5 w-5 text-gray-400" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-400" />
          )}
        </div>

        {expandedCards.courts && (
          <div className="p-6 space-y-6">
            <div className="flex justify-end">
              <Button onClick={() => {
                const nextNumber = getNextCourtNumber();
                setNewCourt(prev => ({ ...prev, courtNumber: nextNumber }));
                setShowAddCourt(true);
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Add Court
              </Button>
            </div>

            {showAddCourt && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-4">
                <h3 className="font-medium text-gray-900">Add New Court</h3>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-3">
                    <label className="block text-sm text-gray-700 mb-1">Location</label>
                    <select
                      value={newCourt.locationId}
                      onChange={(e) => setNewCourt({ ...newCourt, locationId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      {locations.map((location) => (
                        <option key={location.id} value={location.id}>
                          {location.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm text-gray-700 mb-1">Court Number</label>
                    <input
                      type="number"
                      min="1"
                      value={newCourt.courtNumber}
                      onChange={(e) => setNewCourt({ ...newCourt, courtNumber: parseInt(e.target.value, 10) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-sm text-gray-700 mb-1">Type</label>
                    <select
                      value={newCourt.indoorOutdoor}
                      onChange={(e) => setNewCourt({ ...newCourt, indoorOutdoor: e.target.value as 'Indoor' | 'Outdoor' })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="Indoor">Indoor</option>
                      <option value="Outdoor">Outdoor</option>
                    </select>
                  </div>
                  <div className="md:col-span-4 flex space-x-2">
                    <Button onClick={handleAddCourt}>Add</Button>
                    <Button variant="secondary" onClick={() => setShowAddCourt(false)}>Cancel</Button>
                  </div>
                </div>
              </div>
            )}

            {courts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No courts configured. Add courts to enable reservations and events.
              </div>
            ) : (
              <div className="space-y-3">
                {courts.map((court) => (
                  <div key={court.id} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-4 bg-gray-50 rounded-lg">
                    <div className="md:col-span-3">
                      <label className="font-medium text-gray-700">{court.name}</label>
                    </div>
                    <div className="md:col-span-3">
                      <span className="text-sm text-gray-600">{court.location?.name || 'Unknown Location'}</span>
                    </div>
                    <div className="md:col-span-3">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                        court.indoor_outdoor === 'Indoor'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {court.indoor_outdoor}
                      </span>
                    </div>
                    <div className="md:col-span-3 flex justify-end">
                      <button
                        onClick={() => handleDeleteCourt(court.id, court.name)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete court"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
