import { format } from 'date-fns';
import { useState, useEffect } from 'react';
import { CalendarItem as CalendarItemType, Court } from '../../types';
import CalendarItem from './CalendarItem';
import { getEffectiveHours, getHoursRange } from '../../services/facilityHours';

interface DayViewProps {
  date: Date;
  items: CalendarItemType[];
  courts: Court[];
  onItemClick: (item: CalendarItemType) => void;
}

export default function DayView({ date, items, courts, onItemClick }: DayViewProps) {
  const [hours, setHours] = useState<number[]>([]);
  const [isClosed, setIsClosed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHours() {
      try {
        const effectiveHours = await getEffectiveHours(date);
        setIsClosed(effectiveHours.isClosed);
        if (!effectiveHours.isClosed) {
          const hoursArray = getHoursRange(effectiveHours.openTime, effectiveHours.closeTime);
          setHours(hoursArray);
        }
      } catch (error) {
        console.error('Failed to load facility hours:', error);
        setHours(Array.from({ length: 14 }, (_, i) => i + 6));
      } finally {
        setLoading(false);
      }
    }
    loadHours();
  }, [date]);

  const getItemsForCourtAndHour = (courtId: string, hour: number) => {
    return items.filter(item => {
      if (!item.courtIds.includes(courtId)) return false;
      const itemHour = item.start.getHours();
      return itemHour === hour && format(item.start, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd');
    });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-8">
        <div className="text-center text-gray-500">Loading facility hours...</div>
      </div>
    );
  }

  if (isClosed) {
    return (
      <div className="bg-white rounded-lg shadow p-8">
        <div className="text-center">
          <p className="text-xl font-semibold text-gray-900 mb-2">Facility Closed</p>
          <p className="text-gray-600">The facility is closed on {format(date, 'MMMM d, yyyy')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="overflow-x-auto">
        <div
          className="grid divide-x divide-gray-200"
          style={{
            gridTemplateColumns: `80px repeat(${courts.length}, minmax(150px, 1fr))`
          }}
        >
          <div className="bg-gray-50 p-4 font-semibold text-sm text-gray-700 sticky left-0 z-10">Time</div>
          {courts.map(court => (
            <div key={court.id} className="bg-gray-50 p-4 font-semibold text-sm text-gray-700">
              {court.name}
            </div>
          ))}

          {hours.map(hour => (
            <>
              <div key={`time-${hour}`} className="p-4 text-sm text-gray-600 border-t border-gray-200 bg-gray-50 sticky left-0 z-10">
                {format(new Date().setHours(hour, 0), 'h:mm a')}
              </div>
              {courts.map(court => {
                const courtItems = getItemsForCourtAndHour(court.id, hour);
                return (
                  <div key={`${hour}-${court.id}`} className="p-2 border-t border-gray-200 min-h-[80px] bg-white">
                    <div className="space-y-1">
                      {courtItems.map(item => (
                        <CalendarItem key={item.id} item={item} onClick={() => onItemClick(item)} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </>
          ))}
        </div>
      </div>
    </div>
  );
}
