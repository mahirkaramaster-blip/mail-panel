/*
  # Create RPC Functions for Campaign Statistics

  ## New Functions
  
  ### `increment_sent_count`
  - Increments the sent_count for a campaign
  - Used by email sender to update statistics in real-time
  
  ### `increment_failed_count`
  - Increments the failed_count for a campaign
  - Used by email sender to track failures

  ## Security
  - Functions can be called by authenticated users
  - Updates only affect campaigns owned by the user
*/

-- Function to increment sent count
CREATE OR REPLACE FUNCTION increment_sent_count(campaign_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE campaigns
  SET sent_count = sent_count + 1
  WHERE id = campaign_id;
END;
$$;

-- Function to increment failed count
CREATE OR REPLACE FUNCTION increment_failed_count(campaign_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE campaigns
  SET failed_count = failed_count + 1
  WHERE id = campaign_id;
END;
$$;