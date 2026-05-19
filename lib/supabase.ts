import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase env vars. Set EXPO_PUBLIC_SUPABASE_URL and ' +
    'EXPO_PUBLIC_SUPABASE_ANON_KEY in .env.local (locally) and in ' +
    'Vercel project settings (production).',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Persist session across reloads using browser storage on web.
    // On native we'll need to swap this for AsyncStorage in a later pass.
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true, // needed for magic-link callbacks on web
    // Use implicit (hash-based) flow for magic links — more reliable than
    // PKCE when the user might click the link in a different browser/tab
    // than the one that requested it.
    flowType: 'implicit',
  },
});

// Expose to window for ad-hoc debugging in the browser console.
if (typeof window !== 'undefined') {
  (window as any).supabase = supabase;
}
