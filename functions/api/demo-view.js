import { buildDemoViewPayload } from '../../src/lib/demoView.js';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

function resolveSupabaseEnv(env = {}) {
  const supabaseUrl = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const anonKey = String(
    env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || ''
  ).trim();
  const serviceRoleKey = String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { supabaseUrl, anonKey, serviceRoleKey };
}

function pktToday() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

// Login-only access: this endpoint no longer serves demo data to
// signed-out visitors. It only responds to a valid Supabase session whose
// user is an Active academy member — the same rule as the app itself.
async function requireActiveMember(request, env) {
  const { supabaseUrl, anonKey, serviceRoleKey } = resolveSupabaseEnv(env);
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return null;
  const token = String(request.headers.get('authorization') || '')
    .replace(/^Bearer\s+/i, '')
    .trim();
  if (!token) return null;
  try {
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
    });
    if (!userRes.ok) return null;
    const user = await userRes.json().catch(() => null);
    if (!user?.id) return null;
    const memberRes = await fetch(
      `${supabaseUrl}/rest/v1/academy_members?user_id=eq.${encodeURIComponent(
        user.id
      )}&select=role,status`,
      { headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` } }
    );
    const rows = memberRes.ok ? await memberRes.json().catch(() => []) : [];
    const member = Array.isArray(rows) ? rows[0] : null;
    if (!member || String(member.status || '') !== 'Active') return null;
    return user;
  } catch {
    return null;
  }
}

export async function onRequestGet({ request, env }) {
  const member = await requireActiveMember(request, env);
  if (!member) {
    return jsonResponse(
      { error: 'Sign in with an authorized academy account to view demos.' },
      401
    );
  }

  const { supabaseUrl, serviceRoleKey } = resolveSupabaseEnv(env);
  const headers = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
  };

  let res;
  try {
    res = await fetch(
      `${supabaseUrl}/rest/v1/academy_state?select=payload&id=eq.main`,
      { headers }
    );
  } catch {
    return jsonResponse({ error: 'Could not reach the academy workspace. Please try again.' }, 502);
  }

  if (!res.ok) {
    return jsonResponse(
      { error: 'Demo data could not be loaded. Please try again.' },
      res.status === 401 || res.status === 403 ? 503 : res.status
    );
  }

  const rows = await res.json().catch(() => []);
  const payload = Array.isArray(rows) ? rows[0]?.payload : null;
  if (!payload || typeof payload !== 'object') {
    return jsonResponse({ error: 'No academy demo data found yet.' }, 404);
  }

  // Only demos + minimal teacher names ever leave the server (demoView.js).
  return jsonResponse(buildDemoViewPayload(payload, { today: pktToday() }));
}
