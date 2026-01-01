/*
  # Remove duplicate event signups and add unique constraint

  1. Changes
    - Remove duplicate event signups (keep only the first signup per user per event)
    - Add unique constraint on (event_id, user_id) in event_signups table
    - This prevents a user from signing up for the same event multiple times
  
  2. Security
    - Ensures data integrity at the database level
    - Prevents race conditions and duplicate registrations
*/

-- Remove duplicate signups, keeping only the oldest one for each user-event combination
DELETE FROM event_signups
WHERE id IN (
  SELECT id
  FROM (
    SELECT 
      id,
      ROW_NUMBER() OVER (
        PARTITION BY event_id, user_id 
        ORDER BY signed_up_at ASC, id ASC
      ) as rn
    FROM event_signups
    WHERE user_id IS NOT NULL
  ) t
  WHERE rn > 1
);

-- Add unique constraint to prevent future duplicates
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'event_signups_event_user_unique'
  ) THEN
    ALTER TABLE event_signups 
    ADD CONSTRAINT event_signups_event_user_unique 
    UNIQUE (event_id, user_id);
  END IF;
END $$;