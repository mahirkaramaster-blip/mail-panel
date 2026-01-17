import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          username: string;
          created_at: string;
        };
        Insert: {
          id: string;
          username: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          created_at?: string;
        };
      };
      api_settings: {
        Row: {
          id: string;
          user_id: string;
          access_key_id: string;
          access_key_secret: string;
          region: string;
          api_endpoint: string;
          default_sender_email: string;
          default_sender_name: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          access_key_id: string;
          access_key_secret: string;
          region: string;
          api_endpoint: string;
          default_sender_email: string;
          default_sender_name: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          access_key_id?: string;
          access_key_secret?: string;
          region?: string;
          api_endpoint?: string;
          default_sender_email?: string;
          default_sender_name?: string;
          updated_at?: string;
        };
      };
      campaigns: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          subject: string;
          sender_name: string;
          sender_email: string;
          html_content: string;
          rate_limit: number;
          status: 'draft' | 'active' | 'paused' | 'completed';
          total_recipients: number;
          sent_count: number;
          failed_count: number;
          created_at: string;
          started_at: string | null;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          subject: string;
          sender_name: string;
          sender_email: string;
          html_content: string;
          rate_limit?: number;
          status?: 'draft' | 'active' | 'paused' | 'completed';
          total_recipients?: number;
          sent_count?: number;
          failed_count?: number;
          created_at?: string;
          started_at?: string | null;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          subject?: string;
          sender_name?: string;
          sender_email?: string;
          html_content?: string;
          rate_limit?: number;
          status?: 'draft' | 'active' | 'paused' | 'completed';
          total_recipients?: number;
          sent_count?: number;
          failed_count?: number;
          created_at?: string;
          started_at?: string | null;
          completed_at?: string | null;
        };
      };
      email_recipients: {
        Row: {
          id: string;
          campaign_id: string;
          email: string;
          status: 'pending' | 'sending' | 'sent' | 'failed';
          error_message: string | null;
          sent_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          campaign_id: string;
          email: string;
          status?: 'pending' | 'sending' | 'sent' | 'failed';
          error_message?: string | null;
          sent_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          campaign_id?: string;
          email?: string;
          status?: 'pending' | 'sending' | 'sent' | 'failed';
          error_message?: string | null;
          sent_at?: string | null;
          created_at?: string;
        };
      };
      email_logs: {
        Row: {
          id: string;
          campaign_id: string;
          recipient_email: string;
          status: 'sent' | 'failed';
          api_response: any;
          created_at: string;
        };
        Insert: {
          id?: string;
          campaign_id: string;
          recipient_email: string;
          status: 'sent' | 'failed';
          api_response?: any;
          created_at?: string;
        };
        Update: {
          id?: string;
          campaign_id?: string;
          recipient_email?: string;
          status?: 'sent' | 'failed';
          api_response?: any;
          created_at?: string;
        };
      };
    };
  };
};
