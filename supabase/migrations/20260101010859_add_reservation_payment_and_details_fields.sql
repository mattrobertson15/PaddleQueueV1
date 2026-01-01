/*
  # Add Payment and Details Fields to Reservations Table

  1. New Columns
    - `member_or_guest` (text) - Indicates whether the reservation is for a 'member' or 'guest'
    - `member_name` (text) - Name of the member (if member_or_guest = 'member')
    - `guest_name` (text) - Name of the guest (if member_or_guest = 'guest')
    - `number_of_players` (integer) - Number of players for the reservation
    - `notes` (text) - Additional notes or details about the reservation
    - `price` (numeric) - Price of the reservation
    - `currency` (text) - Currency code (USD, CAD, EUR, GBP, etc.)
    - `payment_type` (text) - Payment type: 'paid' or 'credits'

  2. Changes
    - All new columns are nullable to maintain backwards compatibility
    - Default values set where appropriate
    
  3. Security
    - No RLS changes needed as existing policies cover these new fields
*/

-- Add new columns to reservations table
DO $$
BEGIN
  -- Add member_or_guest column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'reservations' AND column_name = 'member_or_guest'
  ) THEN
    ALTER TABLE reservations ADD COLUMN member_or_guest text DEFAULT 'guest';
  END IF;

  -- Add member_name column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'reservations' AND column_name = 'member_name'
  ) THEN
    ALTER TABLE reservations ADD COLUMN member_name text;
  END IF;

  -- Add guest_name column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'reservations' AND column_name = 'guest_name'
  ) THEN
    ALTER TABLE reservations ADD COLUMN guest_name text;
  END IF;

  -- Add number_of_players column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'reservations' AND column_name = 'number_of_players'
  ) THEN
    ALTER TABLE reservations ADD COLUMN number_of_players integer DEFAULT 4;
  END IF;

  -- Add notes column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'reservations' AND column_name = 'notes'
  ) THEN
    ALTER TABLE reservations ADD COLUMN notes text;
  END IF;

  -- Add price column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'reservations' AND column_name = 'price'
  ) THEN
    ALTER TABLE reservations ADD COLUMN price numeric(10, 2) DEFAULT 0;
  END IF;

  -- Add currency column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'reservations' AND column_name = 'currency'
  ) THEN
    ALTER TABLE reservations ADD COLUMN currency text DEFAULT 'USD';
  END IF;

  -- Add payment_type column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'reservations' AND column_name = 'payment_type'
  ) THEN
    ALTER TABLE reservations ADD COLUMN payment_type text DEFAULT 'paid';
  END IF;
END $$;