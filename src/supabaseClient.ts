import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// 只有当两者都存在且 URL 看起来合法时才初始化
const isConfigured = supabaseUrl && 
                   supabaseAnonKey && 
                   supabaseUrl.startsWith('https://');

export const supabase = isConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

if (!isConfigured) {
  console.warn('Supabase is not configured correctly. Check your .env file.');
}
