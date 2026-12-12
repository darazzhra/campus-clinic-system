import { createClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(input) {
  let cleaned = (input || '').trim().replace(/^['"]|['"]$/g, '');
  if (!cleaned) return '';

  // Jika user copy URL dari dashboard (supabase.com/dashboard/project/xxxx)
  const dashMatch = cleaned.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dashMatch) {
    return `https://${dashMatch[1]}.supabase.co`;
  }

  // Ambil domain utama saja (hapus /rest/v1 atau path tambahan di belakang)
  try {
    return new URL(cleaned).origin;
  } catch {
    return cleaned.replace(/\/+$/, '');
  }
}

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '')
  .trim()
  .replace(/^['"]|['"]$/g, '');

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;