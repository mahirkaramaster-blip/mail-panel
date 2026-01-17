/*
  # Mail Panel Database Schema

  ## New Tables
  
  ### `users`
  - `id` (uuid, primary key) - User ID linked to auth.users
  - `username` (text, unique) - Username for login
  - `created_at` (timestamptz) - Account creation timestamp
  
  ### `api_settings`
  - `id` (uuid, primary key) - Settings ID
  - `user_id` (uuid, foreign key) - Reference to users table
  - `access_key_id` (text) - Alibaba Cloud AccessKey ID
  - `access_key_secret` (text) - Alibaba Cloud AccessKey Secret
  - `region` (text) - API Region (e.g., ap-southeast-1)
  - `api_endpoint` (text) - DirectMail API endpoint URL
  - `default_sender_email` (text) - Verified sender email address
  - `default_sender_name` (text) - Default sender name
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### `campaigns`
  - `id` (uuid, primary key) - Campaign ID
  - `user_id` (uuid, foreign key) - Reference to users table
  - `name` (text) - Campaign name
  - `subject` (text) - Email subject line
  - `sender_name` (text) - Sender name for this campaign
  - `sender_email` (text) - Sender email for this campaign
  - `html_content` (text) - Email HTML content
  - `rate_limit` (integer) - Emails per minute limit
  - `status` (text) - Campaign status: 'draft', 'active', 'paused', 'completed'
  - `total_recipients` (integer) - Total number of recipients
  - `sent_count` (integer) - Number of emails sent
  - `failed_count` (integer) - Number of failed sends
  - `created_at` (timestamptz) - Campaign creation timestamp
  - `started_at` (timestamptz) - Campaign start timestamp
  - `completed_at` (timestamptz) - Campaign completion timestamp
  
  ### `email_recipients`
  - `id` (uuid, primary key) - Recipient ID
  - `campaign_id` (uuid, foreign key) - Reference to campaigns table
  - `email` (text) - Recipient email address
  - `status` (text) - Send status: 'pending', 'sending', 'sent', 'failed'
  - `error_message` (text) - Error message if failed
  - `sent_at` (timestamptz) - Timestamp when email was sent
  - `created_at` (timestamptz) - Record creation timestamp
  
  ### `email_logs`
  - `id` (uuid, primary key) - Log ID
  - `campaign_id` (uuid, foreign key) - Reference to campaigns table
  - `recipient_email` (text) - Recipient email
  - `status` (text) - Log status: 'sent', 'failed'
  - `api_response` (jsonb) - API response data
  - `created_at` (timestamptz) - Log timestamp

  ## Security
  - Enable RLS on all tables
  - Add policies for authenticated user access only
  - Users can only access their own data
*/

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own data"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own data"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Create api_settings table
CREATE TABLE IF NOT EXISTS api_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  access_key_id text NOT NULL,
  access_key_secret text NOT NULL,
  region text NOT NULL,
  api_endpoint text NOT NULL,
  default_sender_email text NOT NULL,
  default_sender_name text NOT NULL,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE api_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own API settings"
  ON api_settings FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own API settings"
  ON api_settings FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own API settings"
  ON api_settings FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Create campaigns table
CREATE TABLE IF NOT EXISTS campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  subject text NOT NULL,
  sender_name text NOT NULL,
  sender_email text NOT NULL,
  html_content text NOT NULL,
  rate_limit integer DEFAULT 60,
  status text DEFAULT 'draft',
  total_recipients integer DEFAULT 0,
  sent_count integer DEFAULT 0,
  failed_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  started_at timestamptz,
  completed_at timestamptz
);

ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own campaigns"
  ON campaigns FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own campaigns"
  ON campaigns FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own campaigns"
  ON campaigns FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own campaigns"
  ON campaigns FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Create email_recipients table
CREATE TABLE IF NOT EXISTS email_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES campaigns(id) ON DELETE CASCADE NOT NULL,
  email text NOT NULL,
  status text DEFAULT 'pending',
  error_message text,
  sent_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_recipients_campaign_id ON email_recipients(campaign_id);
CREATE INDEX IF NOT EXISTS idx_email_recipients_status ON email_recipients(status);

ALTER TABLE email_recipients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own campaign recipients"
  ON email_recipients FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM campaigns
      WHERE campaigns.id = email_recipients.campaign_id
      AND campaigns.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own campaign recipients"
  ON email_recipients FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM campaigns
      WHERE campaigns.id = email_recipients.campaign_id
      AND campaigns.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own campaign recipients"
  ON email_recipients FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM campaigns
      WHERE campaigns.id = email_recipients.campaign_id
      AND campaigns.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM campaigns
      WHERE campaigns.id = email_recipients.campaign_id
      AND campaigns.user_id = auth.uid()
    )
  );

-- Create email_logs table
CREATE TABLE IF NOT EXISTS email_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES campaigns(id) ON DELETE CASCADE NOT NULL,
  recipient_email text NOT NULL,
  status text NOT NULL,
  api_response jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_logs_campaign_id ON email_logs(campaign_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_created_at ON email_logs(created_at DESC);

ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own campaign logs"
  ON email_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM campaigns
      WHERE campaigns.id = email_logs.campaign_id
      AND campaigns.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own campaign logs"
  ON email_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM campaigns
      WHERE campaigns.id = email_logs.campaign_id
      AND campaigns.user_id = auth.uid()
    )
  );