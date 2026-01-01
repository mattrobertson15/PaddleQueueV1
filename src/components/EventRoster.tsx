import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { getEventRoster, EventRosterMember } from '../services/events';
import Modal from './Modal';
import Button from './Button';

interface EventRosterProps {
  eventId: string;
  eventTitle: string;
  trigger?: React.ReactNode;
  onClose?: () => void;
}

export default function EventRoster({ eventId, eventTitle, trigger, onClose }: EventRosterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [roster, setRoster] = useState<EventRosterMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadRoster();
    }
  }, [isOpen, eventId]);

  const loadRoster = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEventRoster(eventId);
      setRoster(data);
    } catch (err) {
      setError('Failed to load roster');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    onClose?.();
  };

  return (
    <>
      {trigger ? (
        <div onClick={() => setIsOpen(true)}>{trigger}</div>
      ) : (
        <Button
          variant="secondary"
          onClick={() => setIsOpen(true)}
          icon={Users}
        >
          Show Roster
        </Button>
      )}

      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title={`${eventTitle} - Roster`}
        size="lg"
      >
        <div className="space-y-4">
          {loading && (
            <div className="text-center py-8 text-gray-500">
              Loading roster...
            </div>
          )}

          {error && (
            <div className="text-center py-8 text-red-600">
              {error}
            </div>
          )}

          {!loading && !error && roster.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No members signed up yet
            </div>
          )}

          {!loading && !error && roster.length > 0 && (
            <>
              <div className="text-sm text-gray-600 font-medium mb-4">
                {roster.length} {roster.length === 1 ? 'member' : 'members'} signed up
              </div>
              <div className="max-h-[500px] overflow-y-auto space-y-3 pr-2">
                {roster.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    {member.profile?.profile_photo_url ? (
                      <img
                        src={member.profile.profile_photo_url}
                        alt={member.user_display_name}
                        className="w-16 h-16 rounded-full object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
                        <Users className="w-8 h-8 text-gray-600" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-900 text-lg">
                        {member.user_display_name}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {member.profile?.dupr_rating ? (
                          <span className="font-medium">DUPR: {member.profile.dupr_rating.toFixed(2)}</span>
                        ) : (
                          <span className="text-gray-400">No DUPR rating</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="flex justify-end pt-4 border-t border-gray-200">
            <Button variant="secondary" onClick={handleClose}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
