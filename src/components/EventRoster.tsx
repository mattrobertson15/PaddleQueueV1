import { useEffect, useState } from 'react';
import { Users, X, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getEventRoster,
  EventRosterMember,
  searchMembers,
  addMemberToEvent,
  addGuestToEvent,
  removeSignupFromEvent
} from '../services/events';
import { UserProfile } from '../types';
import Modal from './Modal';
import Button from './Button';
import ConfirmDialog from './ConfirmDialog';

interface EventRosterProps {
  eventId: string;
  eventTitle: string;
  trigger?: React.ReactNode;
  onClose?: () => void;
  isStaffView?: boolean;
}

export default function EventRoster({ eventId, eventTitle, trigger, onClose, isStaffView = false }: EventRosterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [roster, setRoster] = useState<EventRosterMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [memberType, setMemberType] = useState<'member' | 'guest' | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [guestName, setGuestName] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<EventRosterMember | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadRoster();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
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

  useEffect(() => {
    if (searchTerm.length > 1) {
      const timeoutId = setTimeout(async () => {
        setIsSearching(true);
        try {
          const results = await searchMembers(searchTerm);
          setSearchResults(results);
        } catch (err) {
          console.error('Error searching members:', err);
        } finally {
          setIsSearching(false);
        }
      }, 300);

      return () => clearTimeout(timeoutId);
    } else {
      setSearchResults([]);
    }
  }, [searchTerm]);

  const handleOpenAddMember = () => {
    setIsAddMemberModalOpen(true);
    setMemberType(null);
    setSearchTerm('');
    setSearchResults([]);
    setGuestName('');
  };

  const handleCloseAddMember = () => {
    setIsAddMemberModalOpen(false);
    setMemberType(null);
    setSearchTerm('');
    setSearchResults([]);
    setGuestName('');
  };

  const handleAddMember = async (userId: string, userName: string) => {
    setIsAdding(true);
    try {
      await addMemberToEvent(eventId, userId, userName);
      toast.success(`${userName} added to event`);
      await loadRoster();
      handleCloseAddMember();
    } catch (err: any) {
      toast.error(err.message || 'Failed to add member');
    } finally {
      setIsAdding(false);
    }
  };

  const handleAddGuest = async () => {
    if (!guestName.trim()) {
      toast.error('Please enter a guest name');
      return;
    }

    setIsAdding(true);
    try {
      await addGuestToEvent(eventId, guestName);
      toast.success(`${guestName} added to event`);
      await loadRoster();
      handleCloseAddMember();
    } catch (err: any) {
      toast.error(err.message || 'Failed to add guest');
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveClick = (member: EventRosterMember) => {
    setMemberToRemove(member);
    setShowConfirmDialog(true);
  };

  const handleConfirmRemove = async () => {
    if (!memberToRemove) return;

    try {
      await removeSignupFromEvent(memberToRemove.id);
      toast.success(`${memberToRemove.user_display_name} removed from event`);
      await loadRoster();
    } catch (err) {
      toast.error('Failed to remove member');
    } finally {
      setMemberToRemove(null);
    }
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

{isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
            onClick={handleClose}
          />

          <div className="relative z-10 bg-white rounded-lg shadow-xl w-[92vw] max-w-[420px] max-h-[85vh] overflow-hidden flex flex-col">
            <div className="px-6 py-6 flex-shrink-0">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">{eventTitle} - Roster</h3>
                <button
                  onClick={handleClose}
                  className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 px-6 overflow-y-auto scrollbar-hide">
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
                  <div className="text-sm text-gray-600 font-medium pb-4">
                    {roster.length} {roster.length === 1 ? 'member' : 'members'} signed up
                  </div>

                  <div className="space-y-3">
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

                        {isStaffView && (
                          <button
                            onClick={() => handleRemoveClick(member)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-full transition-colors flex-shrink-0"
                            title="Remove member"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="px-6 py-6 flex-shrink-0">
              <div className="flex justify-between items-center">
                {isStaffView && (
                  <Button variant="primary" onClick={handleOpenAddMember} icon={UserPlus}>
                    Add Member
                  </Button>
                )}
                <Button variant="secondary" onClick={handleClose} className={isStaffView ? '' : 'ml-auto'}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={isAddMemberModalOpen}
        onClose={handleCloseAddMember}
        title="Add Member to Event"
        size="md"
      >
        <div className="space-y-6">
          {!memberType && (
            <div className="space-y-4">
              <p className="text-gray-700">Select member type:</p>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => setMemberType('member')}
                  className="p-6 border-2 border-gray-300 rounded-lg hover:border-green-600 hover:bg-green-50 transition-colors"
                >
                  <Users className="w-8 h-8 mx-auto mb-2 text-gray-600" />
                  <div className="font-semibold text-gray-900">Member</div>
                  <div className="text-sm text-gray-500 mt-1">Search for existing member</div>
                </button>
                <button
                  onClick={() => setMemberType('guest')}
                  className="p-6 border-2 border-gray-300 rounded-lg hover:border-green-600 hover:bg-green-50 transition-colors"
                >
                  <UserPlus className="w-8 h-8 mx-auto mb-2 text-gray-600" />
                  <div className="font-semibold text-gray-900">Guest</div>
                  <div className="text-sm text-gray-500 mt-1">Add a guest player</div>
                </button>
              </div>
            </div>
          )}

          {memberType === 'member' && (
            <div className="space-y-4">
              <button
                onClick={() => setMemberType(null)}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                ← Back
              </button>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Search Members
                </label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Start typing a name..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              {isSearching && (
                <div className="text-center py-4 text-gray-500">
                  Searching...
                </div>
              )}

              {!isSearching && searchResults.length > 0 && (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {searchResults.map((member) => (
                    <button
                      key={member.id}
                      onClick={() => handleAddMember(member.id, member.full_name)}
                      disabled={isAdding}
                      className="w-full flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors text-left disabled:opacity-50"
                    >
                      {member.profile_photo_url ? (
                        <img
                          src={member.profile_photo_url}
                          alt={member.full_name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-gray-300 flex items-center justify-center">
                          <Users className="w-6 h-6 text-gray-600" />
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{member.full_name}</div>
                        <div className="text-sm text-gray-600">
                          {member.dupr_rating ? (
                            <span>DUPR: {member.dupr_rating.toFixed(2)}</span>
                          ) : (
                            <span>No rating</span>
                          )}
                          {' • '}
                          <span className="capitalize">{member.membership_type}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {!isSearching && searchTerm.length > 1 && searchResults.length === 0 && (
                <div className="text-center py-4 text-gray-500">
                  No members found
                </div>
              )}
            </div>
          )}

          {memberType === 'guest' && (
            <div className="space-y-4">
              <button
                onClick={() => setMemberType(null)}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                ← Back
              </button>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Guest Name
                </label>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Enter guest name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  autoFocus
                />
              </div>
              <div className="flex justify-end space-x-3">
                <Button variant="secondary" onClick={handleCloseAddMember}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleAddGuest}
                  disabled={isAdding || !guestName.trim()}
                >
                  {isAdding ? 'Adding...' : 'Add Guest'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={showConfirmDialog}
        onClose={() => {
          setShowConfirmDialog(false);
          setMemberToRemove(null);
        }}
        onConfirm={handleConfirmRemove}
        title="Remove Member"
        message={`Are you sure you want to remove ${memberToRemove?.user_display_name} from this event?`}
        confirmText="Yes, Remove"
        cancelText="Cancel"
      />
    </>
  );
}
