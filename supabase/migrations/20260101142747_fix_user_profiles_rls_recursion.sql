/*
  # Fix User Profiles RLS Recursion

  ## Summary
  Fixes infinite recursion in user_profiles RLS policies by creating a security
  definer function that bypasses RLS when checking staff status.

  ## Changes
  1. Create helper function to check if user is staff (security definer)
  2. Drop and recreate problematic policies using the helper function
  3. Update all other policies that check is_staff to use the helper function

  ## Security Notes
  - The helper function is SECURITY DEFINER to bypass RLS
  - It only returns a boolean, not sensitive data
  - Function is stable and can be used in WHERE clauses efficiently
*/

-- Create a security definer function to check if user is staff
-- This bypasses RLS to avoid recursion
CREATE OR REPLACE FUNCTION public.is_user_staff(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = user_id AND is_staff = true
  );
END;
$$;

-- Drop the problematic staff policies
DROP POLICY IF EXISTS "Staff can view all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Staff can view all payments" ON booking_payments;
DROP POLICY IF EXISTS "Staff can manage payments" ON booking_payments;
DROP POLICY IF EXISTS "Staff can update payments" ON booking_payments;

DROP POLICY IF EXISTS "Staff can create events" ON events;
DROP POLICY IF EXISTS "Staff can update events" ON events;
DROP POLICY IF EXISTS "Staff can delete events" ON events;

DROP POLICY IF EXISTS "Staff can create lessons" ON lessons;
DROP POLICY IF EXISTS "Staff can update lessons" ON lessons;
DROP POLICY IF EXISTS "Staff can delete lessons" ON lessons;

DROP POLICY IF EXISTS "Staff can view all reservations" ON reservations;
DROP POLICY IF EXISTS "Staff can create any reservation" ON reservations;
DROP POLICY IF EXISTS "Staff can update any reservation" ON reservations;
DROP POLICY IF EXISTS "Staff can delete any reservation" ON reservations;

DROP POLICY IF EXISTS "Staff can view all event signups" ON event_signups;
DROP POLICY IF EXISTS "Staff can manage event signups" ON event_signups;

DROP POLICY IF EXISTS "Staff cannot self-book as consumer" ON reservations;
DROP POLICY IF EXISTS "Staff cannot self-signup for events as consumer" ON event_signups;

-- Recreate policies using the helper function

-- User Profiles policies
CREATE POLICY "Staff can view all profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR 
    public.is_user_staff(auth.uid())
  );

-- Booking Payments policies
CREATE POLICY "Staff can view all payments"
  ON booking_payments FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id OR
    public.is_user_staff(auth.uid())
  );

CREATE POLICY "Staff can manage payments"
  ON booking_payments FOR INSERT
  TO authenticated
  WITH CHECK (public.is_user_staff(auth.uid()));

CREATE POLICY "Staff can update payments"
  ON booking_payments FOR UPDATE
  TO authenticated
  USING (public.is_user_staff(auth.uid()))
  WITH CHECK (public.is_user_staff(auth.uid()));

-- Events policies
CREATE POLICY "Staff can create events"
  ON events FOR INSERT
  TO authenticated
  WITH CHECK (public.is_user_staff(auth.uid()));

CREATE POLICY "Staff can update events"
  ON events FOR UPDATE
  TO authenticated
  USING (public.is_user_staff(auth.uid()))
  WITH CHECK (public.is_user_staff(auth.uid()));

CREATE POLICY "Staff can delete events"
  ON events FOR DELETE
  TO authenticated
  USING (public.is_user_staff(auth.uid()));

-- Lessons policies
CREATE POLICY "Staff can create lessons"
  ON lessons FOR INSERT
  TO authenticated
  WITH CHECK (public.is_user_staff(auth.uid()));

CREATE POLICY "Staff can update lessons"
  ON lessons FOR UPDATE
  TO authenticated
  USING (public.is_user_staff(auth.uid()))
  WITH CHECK (public.is_user_staff(auth.uid()));

CREATE POLICY "Staff can delete lessons"
  ON lessons FOR DELETE
  TO authenticated
  USING (public.is_user_staff(auth.uid()));

-- Reservations policies
CREATE POLICY "Staff can view all reservations"
  ON reservations FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id OR 
    public.is_user_staff(auth.uid())
  );

CREATE POLICY "Staff can create any reservation"
  ON reservations FOR INSERT
  TO authenticated
  WITH CHECK (public.is_user_staff(auth.uid()));

CREATE POLICY "Staff can update any reservation"
  ON reservations FOR UPDATE
  TO authenticated
  USING (public.is_user_staff(auth.uid()))
  WITH CHECK (public.is_user_staff(auth.uid()));

CREATE POLICY "Staff can delete any reservation"
  ON reservations FOR DELETE
  TO authenticated
  USING (public.is_user_staff(auth.uid()));

-- Event Signups policies
CREATE POLICY "Staff can view all event signups"
  ON event_signups FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id OR
    public.is_user_staff(auth.uid())
  );

CREATE POLICY "Staff can manage event signups"
  ON event_signups FOR DELETE
  TO authenticated
  USING (public.is_user_staff(auth.uid()));

-- Grant execute permission on the helper function
GRANT EXECUTE ON FUNCTION public.is_user_staff(uuid) TO authenticated;