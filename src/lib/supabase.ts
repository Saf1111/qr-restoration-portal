import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface QREntry {
  id: string;
  qr_image_path: string | null;
  existing_qr_url: string | null;
  heading: string | null;
  page_no: string | null;
  content_type: 'audio' | 'youtube' | 'draft' | null;
  mp3_file_path: string | null;
  original_mp3_filename: string | null;
  youtube_url: string | null;
  updated: boolean;
  verified: boolean;
  has_error: boolean;
  error_note: string | null;
  created_at: string;
  updated_at: string;
}
