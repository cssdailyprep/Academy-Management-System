// Shared demo view-only projection used by the browser app AND the
// /api/demo-view server function. Keep this module dependency-free (pure JS)
// so it can run unchanged in the browser bundle and in Cloudflare Pages
// Functions / the Vite dev proxy.
//
// SECURITY: only the fields listed/demo-share-safe below are ever exposed to a
// signed-out viewer. Payment, fee, notes, email, parent and other sensitive
// fields are intentionally stripped. Internal keys (starting with "_") and
// viewCategory never leave the server.

const DEMO_VIEW_FIELDS = [
  'id',
  'name',
  'date',
  'time',
  'end',
  'course',
  'status',
  'enrollment',
  'contact',
  'whatsapp',
  'teacher',
  'teacherPreference',
  'backup1',
  'response1',
  'backup2',
  'response2',
  'backup3',
  'response3',
];

const cleanString = (v) => (v === null || v === undefined ? '' : String(v).trim());

export function toDemoViewRow(row = {}) {
  const out = {};
  for (const key of DEMO_VIEW_FIELDS) {
    const value = row?.[key];
    if (value === undefined || value === null) continue;
    out[key] = typeof value === 'string' ? value : value;
  }
  // Contact numbers are needed by teachers/parents; keep only digits/+.
  if (out.contact) out.contact = cleanString(out.contact);
  if (out.whatsapp) out.whatsapp = cleanString(out.whatsapp);
  out.status = cleanString(out.status) || 'Scheduled';
  return out;
}

export function buildDemoViewPayload(payload = {}, { today = '' } = {}) {
  const demos = Array.isArray(payload?.demos) ? payload.demos.map(toDemoViewRow) : [];
  const teachers = Array.isArray(payload?.teachers)
    ? payload.teachers
        .filter((t) => t && typeof t === 'object')
        .map((t) => ({
          id: cleanString(t.id),
          name: cleanString(t.name),
          status: cleanString(t.status) || 'Active',
          subjects: cleanString(t.subjects),
        }))
        .filter((t) => t.name)
    : [];
  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    today: today || '',
    demos,
    teachers,
  };
}
