import { CalendarItem, ConflictCheck, Court } from '../types';

export function checkTimeOverlap(
  start1: Date,
  end1: Date,
  start2: Date,
  end2: Date
): boolean {
  return start1 < end2 && start2 < end1;
}

export function checkConflicts(
  newItem: {
    start: Date;
    end: Date;
    courtIds: string[];
    id?: string;
  },
  existingItems: CalendarItem[],
  courts: Court[]
): ConflictCheck {
  const conflicts: Array<{
    courtId: string;
    courtName: string;
    item: CalendarItem;
  }> = [];

  for (const courtId of newItem.courtIds) {
    const court = courts.find(c => c.id === courtId);
    if (!court) continue;

    for (const item of existingItems) {
      if (newItem.id && item.id === newItem.id) {
        continue;
      }

      if (item.courtIds.includes(courtId)) {
        if (checkTimeOverlap(newItem.start, newItem.end, item.start, item.end)) {
          conflicts.push({
            courtId,
            courtName: court.name,
            item,
          });
        }
      }
    }
  }

  return {
    hasConflict: conflicts.length > 0,
    conflicts,
  };
}

export function formatConflictMessage(conflicts: ConflictCheck['conflicts']): string {
  if (conflicts.length === 0) return '';

  const messages = conflicts.map(({ courtName, item }) => {
    const type = item.type.charAt(0).toUpperCase() + item.type.slice(1);
    return `${courtName}: ${type} "${item.title}" at ${item.start.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit'
    })}`;
  });

  return `Scheduling conflict detected:\n${messages.join('\n')}`;
}
