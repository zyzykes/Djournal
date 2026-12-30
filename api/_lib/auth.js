import { createClient } from '@supabase/supabase-js';

let authClient = null;

function getAuthClient() {
  if (authClient) return authClient;
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key =
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  authClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return authClient;
}

function getAllowedEmails() {
  return (process.env.ALLOWED_EMAIL || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Validates the Supabase access token on the Authorization header and checks
 * that the authenticated account is on the private allow-list.
 * Every data endpoint calls this before touching Google Sheets.
 */
export async function requireUser(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || '';
  const token = String(header).replace(/^Bearer\s+/i, '').trim();

  if (!token) {
    return { error: { status: 401, message: 'Missing session token.' } };
  }

  const client = getAuthClient();
  if (!client) {
    return { error: { status: 503, message: 'Authentication is not configured.' } };
  }

  const allowed = getAllowedEmails();
  if (!allowed.length) {
    return { error: { status: 503, message: 'Allowed account is not configured.' } };
  }

  const { data, error } = await client.auth.getUser(token);
  const user = data?.user;
  if (error || !user) {
    return { error: { status: 401, message: 'Invalid or expired session.' } };
  }

  const email = String(user.email || '').toLowerCase();
  if (!email || !allowed.includes(email)) {
    return { error: { status: 403, message: 'This account is not allowed to open this yearbook.' } };
  }

  return { user };
}
