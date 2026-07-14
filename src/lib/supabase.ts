import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let validUrl = 'https://placeholder-url.supabase.co';
if (supabaseUrl && supabaseUrl.startsWith('http')) {
  validUrl = supabaseUrl;
} else if (supabaseUrl) {
  console.warn('VITE_SUPABASE_URL must start with http:// or https://. Using placeholder.');
}

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Missing Supabase environment variables. Check .env file.');
}

export const supabase = createClient(
  validUrl,
  supabaseAnonKey || 'placeholder-anon-key'
);
