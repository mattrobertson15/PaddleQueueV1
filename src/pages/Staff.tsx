import { useState, useEffect } from 'react';
import { Briefcase, Plus, Trash2, Edit2, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../components/Button';
import { Coach, CoachAvailability } from '../types';
import { getCoaches, createCoach, updateCoach, deleteCoach } from '../services/coaches';

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function Staff() {
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddCoach, setShowAddCoach] = useState(false);
  const [editingCoach, setEditingCoach] = useState<string | null>(null);
  const [expandedCards, setExpandedCards] = useState({
    coaches: false
  });
  const [newCoach, setNewCoach] = useState({
    name: '',
    availability: initializeAvailability()
  });
  const [editCoach, setEditCoach] = useState({
    name: '',
    availability: initializeAvailability()
  });

  function initializeAvailability(): CoachAvailability[] {
    return DAYS_OF_WEEK.map((_, index) => ({
      day: index,
      available: index >= 1 && index <= 5,
      startTime: '09:00',
      endTime: '17:00'
    }));
  }

  const toggleCard = (card: 'coaches') => {
    setExpandedCards(prev => ({ ...prev, [card]: !prev[card] }));
  };

  useEffect(() => {
    loadCoaches();
  }, []);

  async function loadCoaches() {
    try {
      const data = await getCoaches();
      setCoaches(data);
    } catch (error) {
      toast.error('Failed to load coaches');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  function updateNewCoachAvailability(
    day: number,
    field: 'available' | 'startTime' | 'endTime',
    value: boolean | string
  ) {
    setNewCoach(prev => ({
      ...prev,
      availability: prev.availability.map(av =>
        av.day === day ? { ...av, [field]: value } : av
      )
    }));
  }

  function updateEditCoachAvailability(
    day: number,
    field: 'available' | 'startTime' | 'endTime',
    value: boolean | string
  ) {
    setEditCoach(prev => ({
      ...prev,
      availability: prev.availability.map(av =>
        av.day === day ? { ...av, [field]: value } : av
      )
    }));
  }

  async function handleAddCoach() {
    if (!newCoach.name.trim()) {
      toast.error('Please enter a coach name');
      return;
    }

    for (const av of newCoach.availability) {
      if (av.available && av.startTime >= av.endTime) {
        toast.error(`Invalid time range for ${DAYS_OF_WEEK[av.day]}`);
        return;
      }
    }

    try {
      await createCoach(newCoach.name.trim(), newCoach.availability);
      toast.success('Coach added successfully');
      setShowAddCoach(false);
      setNewCoach({
        name: '',
        availability: initializeAvailability()
      });
      loadCoaches();
    } catch (error) {
      toast.error('Failed to add coach');
      console.error(error);
    }
  }

  function handleStartEdit(coach: Coach) {
    setEditingCoach(coach.id);
    setEditCoach({
      name: coach.name,
      availability: coach.availability_hours
    });
  }

  function handleCancelEdit() {
    setEditingCoach(null);
    setEditCoach({
      name: '',
      availability: initializeAvailability()
    });
  }

  async function handleSaveEdit(coachId: string) {
    if (!editCoach.name.trim()) {
      toast.error('Please enter a coach name');
      return;
    }

    for (const av of editCoach.availability) {
      if (av.available && av.startTime >= av.endTime) {
        toast.error(`Invalid time range for ${DAYS_OF_WEEK[av.day]}`);
        return;
      }
    }

    try {
      await updateCoach(coachId, editCoach.name.trim(), editCoach.availability);
      toast.success('Coach updated successfully');
      setEditingCoach(null);
      loadCoaches();
    } catch (error) {
      toast.error('Failed to update coach');
      console.error(error);
    }
  }

  async function handleDeleteCoach(coachId: string, coachName: string) {
    if (!confirm(`Are you sure you want to delete ${coachName}? This coach will no longer appear in the lesson booking form.`)) {
      return;
    }

    try {
      await deleteCoach(coachId);
      toast.success('Coach deleted successfully');
      loadCoaches();
    } catch (error) {
      toast.error('Failed to delete coach');
      console.error(error);
    }
  }

  function getAvailabilitySummary(availability: CoachAvailability[]): string {
    const availableDays = availability.filter(av => av.available);
    if (availableDays.length === 0) return 'Not available';

    const firstDay = availableDays[0];
    const allSameHours = availableDays.every(
      av => av.startTime === firstDay.startTime && av.endTime === firstDay.endTime
    );

    if (allSameHours) {
      const dayNames = availableDays.map(av => DAYS_OF_WEEK[av.day].slice(0, 3));
      if (dayNames.length === 7) {
        return `Every day ${firstDay.startTime}-${firstDay.endTime}`;
      }
      return `${dayNames.join(', ')} ${firstDay.startTime}-${firstDay.endTime}`;
    }

    return `${availableDays.length} days per week`;
  }

  function renderAvailabilityForm(
    availability: CoachAvailability[],
    updateFunction: (day: number, field: 'available' | 'startTime' | 'endTime', value: boolean | string) => void
  ) {
    return (
      <div className="space-y-3">
        {DAYS_OF_WEEK.map((dayName, index) => {
          const dayAvailability = availability[index];
          return (
            <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-3 bg-white border border-gray-200 rounded-lg">
              <div className="md:col-span-2">
                <label className="font-medium text-gray-700">{dayName}</label>
              </div>
              <div className="md:col-span-3">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={dayAvailability?.available || false}
                    onChange={(e) => updateFunction(index, 'available', e.target.checked)}
                    className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                  />
                  <span className="text-sm text-gray-700">Available</span>
                </label>
              </div>
              {dayAvailability?.available ? (
                <>
                  <div className="md:col-span-3">
                    <label className="block text-sm text-gray-600 mb-1">Start Time</label>
                    <input
                      type="time"
                      value={dayAvailability.startTime}
                      onChange={(e) => updateFunction(index, 'startTime', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-sm text-gray-600 mb-1">End Time</label>
                    <input
                      type="time"
                      value={dayAvailability.endTime}
                      onChange={(e) => updateFunction(index, 'endTime', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                </>
              ) : (
                <div className="md:col-span-6">
                  <span className="text-sm text-gray-500">Not available</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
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
          <h1 className="text-3xl font-bold text-gray-900">Staff Management</h1>
          <p className="mt-2 text-gray-600">Manage coaches and their availability</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div
          className="flex items-center justify-between p-6 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
          onClick={() => toggleCard('coaches')}
        >
          <div className="flex items-center space-x-2">
            <Briefcase className="h-6 w-6 text-green-600" />
            <h2 className="text-xl font-semibold text-gray-900">Coaches</h2>
          </div>
          {expandedCards.coaches ? (
            <ChevronUp className="h-5 w-5 text-gray-400" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-400" />
          )}
        </div>

        {expandedCards.coaches && (
          <div className="p-6 space-y-6">
            <div className="flex justify-end">
              <Button onClick={() => setShowAddCoach(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Coach
              </Button>
            </div>

            {showAddCoach && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-4">
                <h3 className="font-medium text-gray-900">Add New Coach</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Coach Name
                    </label>
                    <input
                      type="text"
                      value={newCoach.name}
                      onChange={(e) => setNewCoach({ ...newCoach, name: e.target.value })}
                      placeholder="Enter coach name"
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Weekly Availability
                    </label>
                    {renderAvailabilityForm(newCoach.availability, updateNewCoachAvailability)}
                  </div>
                  <div className="flex space-x-2">
                    <Button onClick={handleAddCoach}>Add Coach</Button>
                    <Button variant="secondary" onClick={() => setShowAddCoach(false)}>Cancel</Button>
                  </div>
                </div>
              </div>
            )}

            {coaches.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No coaches added yet. Add coaches to enable lesson booking.
              </div>
            ) : (
              <div className="space-y-3">
                {coaches.map((coach) => (
                  <div key={coach.id} className="p-4 bg-gray-50 rounded-lg">
                    {editingCoach === coach.id ? (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Coach Name
                          </label>
                          <input
                            type="text"
                            value={editCoach.name}
                            onChange={(e) => setEditCoach({ ...editCoach, name: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Weekly Availability
                          </label>
                          {renderAvailabilityForm(editCoach.availability, updateEditCoachAvailability)}
                        </div>
                        <div className="flex space-x-2">
                          <Button onClick={() => handleSaveEdit(coach.id)}>Save Changes</Button>
                          <Button variant="secondary" onClick={handleCancelEdit}>Cancel</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-gray-900">{coach.name}</h3>
                          <p className="text-sm text-gray-600 mt-1">
                            {getAvailabilitySummary(coach.availability_hours)}
                          </p>
                        </div>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleStartEdit(coach)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit coach"
                          >
                            <Edit2 className="h-5 w-5" />
                          </button>
                          <button
                            onClick={() => handleDeleteCoach(coach.id, coach.name)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete coach"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                    )}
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
