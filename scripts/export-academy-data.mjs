// One-off export: login to Supabase and dump Teachers/Students/Demos/Zoom as JSON.
// Credentials are read from env vars EXPORT_EMAIL / EXPORT_PASSWORD (never hardcoded).
// Usage (PowerShell):
//   $env:EXPORT_EMAIL='you@example.com'; $env:EXPORT_PASSWORD='...'; node scripts/export-academy-data.mjs
import fs from 'node:fs';
import path from 'node:path';

function readEnvLocal() {
  const p = path.resolve(process.cwd(), '.env.local');
  const text = fs.readFileSync(p, 'utf8');
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return out;
}

const envLocal = readEnvLocal();
const SUPABASE_URL = (process.env.VITE_SUPABASE_URL || envLocal.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || envLocal.VITE_SUPABASE_ANON_KEY || '';
const EMAIL = process.env.EXPORT_EMAIL || '';
const PASSWORD = process.env.EXPORT_PASSWORD || '';

if (!SUPABASE_URL || !ANON_KEY) {
  console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in .env.local');
  process.exit(1);
}

async function login() {
  if (!EMAIL || !PASSWORD) return ANON_KEY;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) {
    throw new Error(`Login failed (${res.status}): ${JSON.stringify(body).slice(0, 400)}`);
  }
  console.log(`Login OK as ${body.user?.email || EMAIL}`);
  return body.access_token;
}

function unionKeys(rows) {
  const s = new Set();
  for (const r of rows || []) if (r && typeof r === 'object') Object.keys(r).forEach((k) => s.add(k));
  return [...s].sort();
}

const token = await login();
const res = await fetch(`${SUPABASE_URL}/rest/v1/academy_state?select=id,updated_at,payload&id=eq.main`, {
  headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` },
});
const text = await res.text();
if (!res.ok) {
  throw new Error(`academy_state fetch failed (${res.status}): ${text.slice(0, 800)}`);
}
const rows = JSON.parse(text);
const row = rows[0];
if (!row?.payload) throw new Error('academy_state row / payload not found: ' + text.slice(0, 500));

const payload = row.payload;
const teachers = payload.teachers || [];
const students = payload.students || [];
const demos = payload.demos || [];
const zoom = payload.zoom || [];

const out = {
  teachers,
  students,
  demos,
  zoom,
  _meta: {
    exportedAt: new Date().toISOString(),
    source: SUPABASE_URL,
    academy_state_id: row.id,
    academy_state_updated_at: row.updated_at,
    payload_version: payload.version ?? null,
    payload_keys: Object.keys(payload),
    counts: {
      teachers: teachers.length,
      students: students.length,
      demos: demos.length,
      zoom: zoom.length,
    },
    fieldsPresent: {
      teachers: unionKeys(teachers),
      students: unionKeys(students),
      demos: unionKeys(demos),
      zoom: unionKeys(zoom),
    },
    note: 'teachers/students/demos/zoom above are the exact records from academy_state payload (no field dropped). _full_academy_state_payload below is the complete payload for seeding any other DB with identical structure.',
  },
  _full_academy_state_payload: payload,
};

const outDir = path.resolve(process.cwd(), 'exports');
fs.mkdirSync(outDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const file = path.join(outDir, `academy-export-${stamp}.json`);
fs.writeFileSync(file, JSON.stringify(out, null, 2), 'utf8');

console.log(`Wrote ${file}`);
console.log(`teachers=${teachers.length} students=${students.length} demos=${demos.length} zoom=${zoom.length}`);
console.log('payload_keys=' + Object.keys(payload).join(','));
for (const [k, v] of Object.entries(out._meta.fieldsPresent)) {
  console.log(`${k} fields (${v.length}): ${v.join(', ')}`);
}
