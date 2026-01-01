import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay } from 'date-fns';
import { CalendarItem as CalendarItemType } from '../../types';

interface MonthViewProps {
  date: Date;
  items: CalendarItemType[];
  onItemClick: (item: CalendarItemType) => void;
}

export default function MonthView({ date, items, onItemClick }: MonthViewProps) {
  const monthStart = startOfMonth(date);
  const monthEnd = endOfMonth(date);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

  const days: Date[] = [];
  let currentDay = calendarStart;
  while (currentDay <= calendarEnd) {
    days.push(currentDay);
    currentDay = addDays(currentDay, 1);
  }

  const getItemsForDay = (day: Date) => {
    return items.filter(item => isSameDay(item.start, day));
  };

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="grid grid-cols-7 divide-x divide-gray-200">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="bg-gray-50 p-4 text-center text-sm font-semibold text-gray-700">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 divide-x divide-y divide-gray-200">
        {days.map(day => {
          const dayItems = getItemsForDay(day);
          const isCurrentMonth = isSameMonth(day, date);
          const isToday = isSameDay(day, new Date());

          return (
            <div
              key={day.toISOString()}
              className={`min-h-[120px] p-2 ${!isCurrentMonth ? 'bg-gray-50' : ''}`}
            >
              <div className={`text-sm font-medium mb-1 ${isToday ? 'text-green-600 font-bold' : isCurrentMonth ? 'text-gray-900' : 'text-gray-400'}`}>
                {format(day, 'd')}
              </div>
              <div className="space-y-1">
                {dayItems.slice(0, 3).map(item => {
                  const typeColors = {
                    reservation: 'bg-blue-100 text-blue-800',
                    event: 'bg-green-100 text-green-800',
                    lesson: 'bg-purple-100 text-purple-800',
                  };

                  return (
                    <button
                      key={item.id}
                      onClick={() => onItemClick(item)}
                      className={`w-full text-left px-2 py-1 rounded text-xs truncate hover:shadow-sm transition-shadow ${typeColors[item.type]}`}
                    >
                      {item.title}
                    </button>
                  );
                })}
                {dayItems.length > 3 && (
                  <div className="text-xs text-gray-500 px-2">+{dayItems.length - 3} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
