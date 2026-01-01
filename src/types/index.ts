export interface Location {
  id: string;
  name: string;
  created_at: string;
}

export interface Court {
  id: string;
  location_id: string;
  name: string;
  indoor_outdoor: 'Indoor' | 'Outdoor';
  created_at: string;
  location?: Location;
}

export interface EventType {
  id: string;
  name: string;
  default_duration_mins: number;
  default_capacity: number;
  default_price: number;
  default_member_price: number | null;
  currency: string;
  description: string | null;
  created_at: string;
}

export interface Reservation {
  id: string;
  court_id: string;
  user_id?: string;
  user_display_name: string;
  start_at: string;
  end_at: string;
  status: 'active' | 'cancelled';
  member_or_guest?: string;
  member_name?: string;
  guest_name?: string;
  number_of_players?: number;
  notes?: string;
  price?: number;
  currency?: string;
  payment_type?: string;
  created_at: string;
  court?: Court;
}

export interface RecurrenceRule {
  frequency: 'daily' | 'weekly';
  interval: number;
  daysOfWeek?: number[];
  endDate?: string;
  occurrences?: number;
}

export interface Event {
  id: string;
  type_id: string | null;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string;
  capacity: number;
  price: number;
  member_price: number | null;
  currency: string;
  is_free: boolean;
  recurrence_rule: RecurrenceRule | null;
  parent_event_id: string | null;
  status: 'active' | 'cancelled';
  created_at: string;
  event_type?: EventType;
  courts?: Court[];
  signups?: EventSignup[];
}

export interface EventCourt {
  id: string;
  event_id: string;
  court_id: string;
  created_at: string;
}

export interface EventSignup {
  id: string;
  event_id: string;
  user_id?: string;
  user_display_name: string;
  signed_up_at: string;
}

export interface Lesson {
  id: string;
  title: string;
  coach_name: string;
  court_id: string;
  start_at: string;
  end_at: string;
  price: number;
  currency: string;
  status: 'active' | 'cancelled';
  created_at: string;
  court?: Court;
}

export type BookingType = 'reservation' | 'event' | 'lesson';

export interface CalendarItem {
  id: string;
  type: BookingType;
  title: string;
  start: Date;
  end: Date;
  courtIds: string[];
  data: Reservation | Event | Lesson;
}

export interface ConflictCheck {
  hasConflict: boolean;
  conflicts: Array<{
    courtId: string;
    courtName: string;
    item: CalendarItem;
  }>;
}

export interface FacilityHours {
  id: string;
  day_of_week: number | null;
  specific_date: string | null;
  open_time: string | null;
  close_time: string | null;
  is_closed: boolean;
  created_at: string;
  updated_at: string;
}

export interface EffectiveHours {
  openTime: string;
  closeTime: string;
  isClosed: boolean;
}

export interface FacilitySettings {
  id: string;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface CoachAvailability {
  day: number;
  available: boolean;
  startTime: string;
  endTime: string;
}

export interface Coach {
  id: string;
  name: string;
  availability_hours: CoachAvailability[];
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  phone: string | null;
  profile_photo_url: string | null;
  dupr_rating: number | null;
  membership_type: 'member' | 'guest' | 'trial';
  membership_expires_at: string | null;
  is_staff: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookingPayment {
  id: string;
  user_id: string;
  reservation_id: string | null;
  event_id: string | null;
  amount: number;
  currency: string;
  payment_method: 'cash' | 'card' | 'online' | 'comp';
  payment_status: 'pending' | 'completed' | 'refunded' | 'failed';
  transaction_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
