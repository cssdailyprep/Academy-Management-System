// Apply Supabase database migrations automatically — no manual SQL Editor
// step. Sends SQL through the Supabase Management API
// (POST /v1/projects/{ref}/database/query) using a personal access token.
//
// Token sources (first match wins):
//   1. SUPABASE_ACCESS_TOKEN env var
//   2. SUPABASE_MANAGEMENT_TOKEN env var
//   3. .env.local  SUPABASE_ACCESS_TOKEN=...  (or SUPABASE_MANAGEMENT_TOKEN=)
//
// Project ref sources:
//   1. SUPABASE_PROJECT_REF env var
//   2. Derived from VITE_SUPABASE_URL in .env.local (https://<ref>.supabase.co)
//
// Usage:
//   npm run db:apply            apply every file in supabase/migrations/ (in order)
//   npm run db:apply -- --check probe only (tables + policies), apply nothing
//   npm run db:apply -- --dry   list migration files without applying
//
// All migrations are idempotent (create-if-not-exists / drop-policy-if-exists),
// so re-running is always safe. This script is also invoked by the GitHub
// Actions workflow on every push (see .github/workflows/deploy.yml).

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const CHECK_ONLY = args.includes('--check');
const DRY_RUN = args.includes('--dry');

function readEnvLocal() {
  const path = join(root, '.env.local');
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return out;
}

const envLocal = readEnvLocal();
const pick = (...names) => {
  for (const name of names) {
    const v = process.env[name] || envLocal[name];
    if (v && String(v).trim()) return String(v).trim();
  }
  return '';
};

const token = pick('SUPABASE_ACCESS_TOKEN', 'SUPABASE_MANAGEMENT_TOKEN');
const supabaseUrl = pick('VITE_SUPABASE_URL', 'SUPABASE_URL');
const refFromUrl = supabaseUrl
  ? (supabaseUrl.replace(/^https?:\/\//, '').split('.')[0] || '')
  : '';
const projectRef = pick('SUPABASE_PROJECT_REF') || refFromUrl;
const apiBase = 'https://api.supabase.com/v1';

async function mgmt(path, init = {}) {
  const res = await fetch(`${apiBase}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: token,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, ok: res.ok, json };
}

async function runQuery(sql) {
  return mgmt(`/projects/${projectRef}/database/query`, {
    method: 'POST',
    body: JSON.stringify({ query: sql }),
  });
}

function listMigrations() {
  const dir = join(root, 'supabase', 'migrations');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => ({ file: f, path: join(dir, f) }));
}

async function applyMigrations() {
  const files = listMigrations();
  if (!files.length) {
    console.log('No migration files in supabase/migrations/. Nothing to apply.');
    return true;
  }
  if (DRY_RUN) {
    console.log(`Would apply ${files.length} migration(s) to project ${projectRef}:`);
    for (const f of files) console.log(`  - supabase/migrations/${f.file}`);
    return true;
  }
  let allOk = true;
  for (const { file, path } of files) {
    const sql = readFileSync(path, 'utf8');
    process.stdout.write(`Applying ${file} … `);
    const res = await runQuery(sql);
    if (res.ok) {
      console.log('OK');
    } else {
      allOk = false;
      console.log('FAILED');
      console.error(`  HTTP ${res.status}:`, JSON.stringify(res.json)?.slice(0, 600));
    }
  }
  return allOk;
}

async function checkDatabase() {
  const res = await runQuery(`
    select
      (select count(*) from information_schema.tables
        where table_schema = 'public'
          and table_name in ('academy_state','academy_members','zoom_settings','zoom_events')) as tables_present,
      (select count(*) from pg_policies
        where schemaname = 'public'
          and tablename in ('academy_state','academy_members','zoom_events')) as rls_policies,
      (select count(*) from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and p.proname in ('academy_member_is_active','academy_member_can_write','academy_member_is_admin')) as helper_fns,
      (select coalesce(bool_or(policyname like '%Academy team can read shared state%'), false)
         from pg_policies where schemaname = 'public' and tablename = 'academy_state') as read_policy_present;
  `);
  if (!res.ok) {
    console.error('Check query failed:', res.status, JSON.stringify(res.json)?.slice(0, 600));
    return false;
  }
  const row = Array.isArray(res.json) ? res.json[0] : res.json;
  console.log('Live database status:', row);
  const ok =
    Number(row?.tables_present) === 4 &&
    Number(row?.helper_fns) === 3 &&
    Number(row?.rls_policies) >= 5;
  console.log(
    ok
      ? 'Database is fully synced (tables + helpers + RLS present).'
      : 'Database is NOT fully synced yet — run: npm run db:apply'
  );
  return ok;
}

async function main() {
  if (!token || !projectRef) {
    console.error(
      [
        '',
        'Supabase access token / project ref not configured — cannot auto-apply.',
        'Add ONE of these to .env.local (both are also fine as shell env vars):',
        '  SUPABASE_ACCESS_TOKEN=sbp_...        (Supabase Dashboard > Account > Access Tokens)',
        '  SUPABASE_PROJECT_REF=<ref>           (optional; auto-derived from VITE_SUPABASE_URL)',
        '',
        'In CI (GitHub Actions) set the same values as repository secrets:',
        '  SUPABASE_ACCESS_TOKEN, and optionally SUPABASE_PROJECT_REF.',
        '',
      ].join('\n')
    );
    process.exit(2);
  }

  // Verify the token + project first.
  const proj = await mgmt(`/projects/${projectRef}`);
  if (!proj.ok) {
    console.error(
      `Cannot reach Supabase project ${projectRef} (HTTP ${proj.status}). ` +
        'Check SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_REF.'
    );
    process.exit(2);
  }

  if (CHECK_ONLY) {
    const ok = await checkDatabase();
    process.exit(ok ? 0 : 1);
  }

  const ok = await applyMigrations();
  if (!ok) process.exit(1);
  console.log('\nVerifying live database…');
  await checkDatabase();
}

main().catch((err) => {
  console.error('db:apply failed:', err?.message || err);
  process.exit(1);
});
