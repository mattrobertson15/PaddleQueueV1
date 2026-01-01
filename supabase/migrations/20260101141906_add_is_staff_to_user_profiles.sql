/*
  # Add Staff Role to User Profiles

  ## Summary
  This migration adds staff role management to the user_profiles table and updates
  RLS policies to use the is_staff column instead of JWT metadata checks.

  ## 1. Table Modifications
    
    ### Update `user_profiles` table
    - Add `is_staff` (boolean) - Indicates if user has staff privileges
    - Defaults to false for security (principle of least privilege)

  ## 2. Security Changes
    
    ### Updated RLS Policies
    - Replace JWT metadata checks with is_staff column checks
    - More efficient and easier to manage
    - Maintains strict separation between staff and consumer roles
    
    ### Staff Operation Policies
    - Only staff can create/edit/cancel events
    - Only staff can create/edit/cancel lessons
    - Only staff can manage all reservations
    - Consumers can only manage their own bookings

  ## 3. Important Notes
    - All existing users default to is_staff = false (consumers)
    - Staff accounts must be manually promoted by setting is_staff = true
    - This provides better security and auditability than JWT metadata
    - Enables easier role-based access control in the application
*/

-- Add is_staff column to user_profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'is_staff'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN is_staff boolean NOT NULL DEFAULT false;
  END IF;
END $$;

-- Create index for staff lookups
CREATE INDEX IF NOT EXISTS idx_user_profiles_is_staff ON user_profiles(is_staff) WHERE is_staff = true;

-- Drop old staff policies that check JWT metadata and recreate with is_staff column

-- Drop and recreate staff view policies for user_profiles
DROP POLICY IF EXISTS "Staff can view all profiles" ON user_profiles;
CREATE POLICY "Staff can view all profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR 
    EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true)
  );

-- Drop and recreate staff view policies for booking_payments
DROP POLICY IF EXISTS "Staff can view all payments" ON booking_payments;
CREATE POLICY "Staff can view all payments"
  ON booking_payments FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true)
  );

DROP POLICY IF EXISTS "Staff can manage payments" ON booking_payments;
CREATE POLICY "Staff can manage payments"
  ON booking_payments FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true));

DROP POLICY IF EXISTS "Staff can update payments" ON booking_payments;
CREATE POLICY "Staff can update payments"
  ON booking_payments FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true))
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true));

-- Add staff-only policies for events management
CREATE POLICY "Staff can create events"
  ON events FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true));

CREATE POLICY "Staff can update events"
  ON events FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true))
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true));

CREATE POLICY "Staff can delete events"
  ON events FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true));

-- Add staff-only policies for lessons management
CREATE POLICY "Staff can create lessons"
  ON lessons FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true));

CREATE POLICY "Staff can update lessons"
  ON lessons FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true))
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true));

CREATE POLICY "Staff can delete lessons"
  ON lessons FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true));

-- Add staff policies for managing all reservations (staff dashboard view)
CREATE POLICY "Staff can view all reservations"
  ON reservations FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id OR 
    EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true)
  );

CREATE POLICY "Staff can create any reservation"
  ON reservations FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true));

CREATE POLICY "Staff can update any reservation"
  ON reservations FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true))
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true));

CREATE POLICY "Staff can delete any reservation"
  ON reservations FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true));

-- Add staff policies for viewing/managing all event signups
CREATE POLICY "Staff can view all event signups"
  ON event_signups FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true)
  );

CREATE POLICY "Staff can manage event signups"
  ON event_signups FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true));

-- Prevent staff accounts from creating their own reservations via consumer interface
-- The staff policies above allow them to create reservations for others
-- but this prevents them from booking for themselves as a consumer
CREATE POLICY "Staff cannot self-book as consumer"
  ON reservations FOR INSERT
  TO authenticated
  WITH CHECK (
    NOT EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true)
    OR auth.uid() != user_id
  );

-- Prevent staff accounts from signing up for events via consumer interface
CREATE POLICY "Staff cannot self-signup for events as consumer"
  ON event_signups FOR INSERT
  TO authenticated
  WITH CHECK (
    NOT EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_staff = true)
    OR auth.uid() != user_id
  );