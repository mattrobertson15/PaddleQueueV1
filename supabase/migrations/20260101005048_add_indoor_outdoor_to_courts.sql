/*
  # Add Indoor/Outdoor field to courts table

  1. Changes
    - Add `indoor_outdoor` column to `courts` table
      - Type: text with CHECK constraint ('Indoor' or 'Outdoor')
      - Default: 'Indoor'
    - Update existing courts to have 'Indoor' type if null

  2. Notes
    - This allows courts to be categorized as either Indoor or Outdoor
    - Existing courts will default to 'Indoor' type
*/

-- Add indoor_outdoor column to courts table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'courts' AND column_name = 'indoor_outdoor'
  ) THEN
    ALTER TABLE courts ADD COLUMN indoor_outdoor text DEFAULT 'Indoor';
    
    -- Add check constraint to ensure only 'Indoor' or 'Outdoor' values
    ALTER TABLE courts ADD CONSTRAINT courts_indoor_outdoor_check 
      CHECK (indoor_outdoor IN ('Indoor', 'Outdoor'));
  END IF;
END $$;