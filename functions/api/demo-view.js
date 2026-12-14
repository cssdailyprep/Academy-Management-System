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

export async function onRequestGet({ env }) {
  const { supabaseUrl, anonKey, serviceRoleKey } = resolveSupabaseEnv(env);
  if (!supabaseUrl || (!anonKey && !serviceRoleKey)) {
    return jsonResponse(
      {
        error:
          'Demo view link service is not configured yet. Please ask the administrator to connect the academy workspace first.',
      },
      503
    );
  }

  // Preferred: service-role key (server-only secret) reads the shared state
  // directly. Fallback: the anon key, which only works when an "anon can read"
  // RLS policy exists (see supabase/demo-view-policy.sql) - try it only when
  // no service-role key is set, so production never accidentally depends on it.
  const key = serviceRoleKey || anonKey;
  const headers = { apikey: key, Authorization: `Bearer ${key}` };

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
    // If the anon fallback was rejected by RLS, say so plainly instead of
    // leaking row-level-security details.
    return jsonResponse(
      {
        error:
          'Demo view is not available yet. Please ask the administrator to enable the view-only demo link (see SETUP.md).',
      },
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
