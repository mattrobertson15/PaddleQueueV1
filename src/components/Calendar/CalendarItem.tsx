import { CalendarItem as CalendarItemType } from '../../types';

interface CalendarItemProps {
  item: CalendarItemType;
  onClick: () => void;
}

export default function CalendarItem({ item, onClick }: CalendarItemProps) {
  const typeColors = {
    reservation: 'bg-blue-100 border-blue-300 text-blue-900',
    event: 'bg-green-100 border-green-300 text-green-900',
    lesson: 'bg-purple-100 border-purple-300 text-purple-900',
  };

  const startTime = item.start.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-2 rounded border-l-4 hover:shadow-md transition-shadow ${typeColors[item.type]}`}
    >
      <div className="font-medium text-sm truncate">{item.title}</div>
      <div className="text-xs opacity-75">{startTime}</div>
    </button>
  );
}
