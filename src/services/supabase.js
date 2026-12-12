import { createClient } from '@supabase/supabase-js';

export function normalizeSupabaseUrl(rawUrl) {
  const cleaned = String(rawUrl || '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/\/+$/, '');
  if (!cleaned) return '';
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return `https://${cleaned}`;
}

const env = import.meta.env ?? globalThis.process?.env ?? {};
const supabaseUrl = normalizeSupabaseUrl(env.VITE_SUPABASE_URL);
const supabaseAnonKey = String(env.VITE_SUPABASE_ANON_KEY || '')
  .trim()
  .replace(/^['"]|['"]$/g, '');

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;