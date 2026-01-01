import { format, addDays, startOfWeek, isSameDay } from 'date-fns';
import { CalendarItem as CalendarItemType } from '../../types';
import CalendarItem from './CalendarItem';

interface WeekViewProps {
  date: Date;
  items: CalendarItemType[];
  onItemClick: (item: CalendarItemType) => void;
}

export default function WeekView({ date, items, onItemClick }: WeekViewProps) {
  const weekStart = startOfWeek(date, { weekStartsOn: 0 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getItemsForDay = (day: Date) => {
    return items.filter(item => isSameDay(item.start, day));
  };

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="grid grid-cols-7 divide-x divide-gray-200">
        {days.map(day => {
          const dayItems = getItemsForDay(day);
          const isToday = isSameDay(day, new Date());

          return (
            <div key={day.toISOString()} className="min-h-[400px]">
              <div className={`p-4 text-center border-b border-gray-200 ${isToday ? 'bg-green-50' : 'bg-gray-50'}`}>
                <div className="text-sm font-medium text-gray-700">{format(day, 'EEE')}</div>
                <div className={`text-2xl font-bold ${isToday ? 'text-green-600' : 'text-gray-900'}`}>
                  {format(day, 'd')}
                </div>
              </div>
              <div className="p-2 space-y-1">
                {dayItems.map(item => (
                  <CalendarItem key={item.id} item={item} onClick={() => onItemClick(item)} />
                ))}
                {dayItems.length === 0 && (
                  <div className="text-center text-sm text-gray-400 py-8">No bookings</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
