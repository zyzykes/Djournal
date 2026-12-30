import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
// Demo mode is a dev-server-only convenience. Production builds always ignore
// it, even if VITE_DEMO_MODE were accidentally set in the hosting environment.
export const isDemoMode =
  !isSupabaseConfigured && import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE === 'true';

const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null;

const DEMO_KEY = 'djournal-demo-session';
const demoSession = {
  access_token: 'demo',
  user: { id: 'demo-user', email: 'preview@local' },
  demo: true,
};

const demoListeners = new Set();

export async function getInitialSession() {
  if (isDemoMode) {
    try {
      return sessionStorage.getItem(DEMO_KEY) ? demoSession : null;
    } catch {
      return null;
    }
  }
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data.session || null;
}

export function onAuthChange(callback) {
  if (isDemoMode) {
    demoListeners.add(callback);
    return () => demoListeners.delete(callback);
  }
  if (!supabase) return () => {};

  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}

export async function signIn(email, password) {
  if (!supabase) {
    return { session: null, error: { message: 'Authentication is not configured.' } };
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { session: data?.session || null, error };
}

export function signInDemo() {
  if (!isDemoMode) throw new Error('Demo mode is disabled.');
  try {
    sessionStorage.setItem(DEMO_KEY, '1');
  } catch {
    /* storage can be unavailable in hardened browsers */
  }
  demoListeners.forEach((listener) => listener(demoSession));
  return demoSession;
}

export async function signOut() {
  if (isDemoMode) {
    try {
      sessionStorage.removeItem(DEMO_KEY);
    } catch {
      /* ignore */
    }
    demoListeners.forEach((listener) => listener(null));
    return;
  }
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function refreshSession() {
  if (isDemoMode || !supabase) return null;
  const { data } = await supabase.auth.refreshSession();
  return data?.session || null;
}

export async function getAccessToken(forceRefresh = false) {
  if (isDemoMode) return 'demo';
  if (!supabase) return '';
  if (forceRefresh) await refreshSession();
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || '';
}
