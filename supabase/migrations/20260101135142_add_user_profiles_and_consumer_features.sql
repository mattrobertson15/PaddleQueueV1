/*
  # Add User Profiles and Consumer Features

  ## Summary
  This migration prepares the database for consumer-facing features by adding user profiles,
  linking bookings to authenticated users, and adding payment tracking.

  ## 1. New Tables
    
    ### `user_profiles`
    Stores additional user information beyond what Supabase auth provides
    - `id` (uuid, primary key) - Links to auth.users.id
    - `full_name` (text) - User's full name
    - `phone` (text, nullable) - Contact phone number
    - `membership_type` (text) - 'member', 'guest', 'trial'
    - `membership_expires_at` (timestamptz, nullable) - Membership expiration date
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)

    ### `booking_payments`
    Tracks payments for reservations and events
    - `id` (uuid, primary key)
    - `user_id` (uuid, foreign key) - References auth.users
    - `reservation_id` (uuid, nullable, foreign key) - References reservations
    - `event_id` (uuid, nullable, foreign key) - References events (for event signups)
    - `amount` (numeric) - Payment amount
    - `currency` (text) - Currency code (USD, etc.)
    - `payment_method` (text) - 'cash', 'card', 'online', 'comp'
    - `payment_status` (text) - 'pending', 'completed', 'refunded', 'failed'
    - `transaction_id` (text, nullable) - External payment processor transaction ID
    - `notes` (text, nullable)
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)

  ## 2. Table Modifications

    ### Update `reservations` table
    - Add `user_id` column to link to auth.users
    - Keep `user_display_name` for backward compatibility and non-authenticated bookings

    ### Update `event_signups` table
    - Add `user_id` column to link to auth.users
    - Keep `user_display_name` for backward compatibility

  ## 3. Security (RLS Policies)

    ### user_profiles
    - Users can read their own profile
    - Users can update their own profile
    - Users can create their own profile on signup
    - Staff (authenticated) can read all profiles

    ### booking_payments
    - Users can view their own payment history
    - Staff can view and manage all payments

    ### Updated reservations policies
    - Authenticated users can create reservations for themselves
    - Users can view their own reservations
    - Users can cancel their own reservations

    ### Updated event_signups policies
    - Authenticated users can sign up for events
    - Users can view their own signups
    - Users can cancel their own signups

  ## 4. Important Notes
    - Maintains backward compatibility with existing text-based user_display_name fields
    - Payment tracking allows for future payment gateway integration
    - Membership types enable different pricing tiers
    - All policies follow principle of least privilege
*/

-- Create user_profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  membership_type text NOT NULL DEFAULT 'guest',
  membership_expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_membership_type CHECK (membership_type IN ('member', 'guest', 'trial'))
);

-- Create booking_payments table
CREATE TABLE IF NOT EXISTS booking_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  reservation_id uuid REFERENCES reservations(id) ON DELETE CASCADE,
  event_id uuid REFERENCES events(id) ON DELETE CASCADE,
  amount numeric NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  payment_method text NOT NULL DEFAULT 'cash',
  payment_status text NOT NULL DEFAULT 'pending',
  transaction_id text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_payment_method CHECK (payment_method IN ('cash', 'card', 'online', 'comp')),
  CONSTRAINT valid_payment_status CHECK (payment_status IN ('pending', 'completed', 'refunded', 'failed')),
  CONSTRAINT booking_reference CHECK (
    (reservation_id IS NOT NULL AND event_id IS NULL) OR 
    (reservation_id IS NULL AND event_id IS NOT NULL)
  )
);

-- Add user_id to reservations table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'reservations' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE reservations ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Add user_id to event_signups table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'event_signups' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE event_signups ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Enable RLS on new tables
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_payments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_profiles
CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Staff can view all profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING ((SELECT auth.jwt()->>'role') = 'staff' OR (SELECT (auth.jwt()->'app_metadata'->>'is_staff')::boolean) = true);

CREATE POLICY "Users can create own profile"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- RLS Policies for booking_payments
CREATE POLICY "Users can view own payments"
  ON booking_payments FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Staff can view all payments"
  ON booking_payments FOR SELECT
  TO authenticated
  USING ((SELECT auth.jwt()->>'role') = 'staff' OR (SELECT (auth.jwt()->'app_metadata'->>'is_staff')::boolean) = true);

CREATE POLICY "Staff can manage payments"
  ON booking_payments FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.jwt()->>'role') = 'staff' OR (SELECT (auth.jwt()->'app_metadata'->>'is_staff')::boolean) = true);

CREATE POLICY "Staff can update payments"
  ON booking_payments FOR UPDATE
  TO authenticated
  USING ((SELECT auth.jwt()->>'role') = 'staff' OR (SELECT (auth.jwt()->'app_metadata'->>'is_staff')::boolean) = true)
  WITH CHECK ((SELECT auth.jwt()->>'role') = 'staff' OR (SELECT (auth.jwt()->'app_metadata'->>'is_staff')::boolean) = true);

-- Update reservations policies for consumer access
CREATE POLICY "Users can create own reservations"
  ON reservations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own reservations"
  ON reservations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own reservations"
  ON reservations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own reservations"
  ON reservations FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Update event_signups policies for consumer access
CREATE POLICY "Users can sign up for events"
  ON event_signups FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own event signups"
  ON event_signups FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can cancel own event signups"
  ON event_signups FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_membership ON user_profiles(membership_type, membership_expires_at);
CREATE INDEX IF NOT EXISTS idx_reservations_user ON reservations(user_id);
CREATE INDEX IF NOT EXISTS idx_event_signups_user ON event_signups(user_id);
CREATE INDEX IF NOT EXISTS idx_booking_payments_user ON booking_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_booking_payments_reservation ON booking_payments(reservation_id);
CREATE INDEX IF NOT EXISTS idx_booking_payments_event ON booking_payments(event_id);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_booking_payments_updated_at
  BEFORE UPDATE ON booking_payments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
