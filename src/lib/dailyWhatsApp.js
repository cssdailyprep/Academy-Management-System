// Plain-text daily academy summary for WhatsApp (no links), reused by the
// Overview "Daily Summary" WhatsApp button. Mirrors the data already shown
// on the dashboard: today's demos/classes, pending attendance, overdue
// tasks, and fee follow-ups awaiting payment.

import { normalize, pktClock, prettyDate } from './constants.js';

export function buildDailyWhatsAppSummary(data, today, labels = {}) {
  const demos = (data?.demos || []).filter((d) => d.date === today && d.status !== 'Cancelled');
  const sessions = (data?.sessions || []).filter(
    (s) => s.date === today && s.type !== 'Demo' && !s.cancelled
  );
  const pendingAttendance = sessions.filter((s) => !s.studentMark || !s.teacherMark);
  const overdueTasks = (data?.tasks || []).filter(
    (t) => t.status !== 'Done' && t.dueDate && t.dueDate < today
  );
  const feePending = (data?.students || []).filter(
    (s) =>
      (s.status === 'Enrolled' || s.status === 'Follow-up') &&
      s.payment &&
      !['Paid', 'Free'].includes(s.payment)
  );

  const timeOf = (r) => pktClock(r.time) || r.time || '';

  const lines = [
    `*SYB Hedayat — Daily Summary (${prettyDate(today)} PKT)*`,
    '',
    `*Aaj ke Demos (${demos.length})*`,
    ...(demos.length
      ? demos.map((d) => `- ${d.name}${d.teacher ? ` · ${d.teacher}` : ' · Teacher pending'}${timeOf(d) ? ` · ${timeOf(d)}` : ''}`)
      : ['- Koi demo nahi hai aaj']),
    '',
    `*Aaj ki Classes (${sessions.length})*`,
    ...(sessions.length
      ? sessions.slice(0, 12).map((s) => {
          const who = s.name || s.studentName || s.student || 'Student';
          const st = s.studentMark ? `${s.studentMark}` : 'Pending mark';
          return `- ${who}${timeOf(s) ? ` · ${timeOf(s)}` : ''} · ${st}`;
        })
      : ['- Koi class nahi hai aaj']),
    '',
    `*Attendance pending: ${pendingAttendance.length}*`,
    `*Overdue tasks: ${overdueTasks.length}*`,
    ...(overdueTasks.length
      ? overdueTasks.slice(0, 6).map((t) => `- ${t.title || t.name || 'Task'} (due ${prettyDate(t.dueDate)})`)
      : []),
    '',
    `*Fee pending students: ${feePending.length}*`,
    ...(feePending.length
      ? feePending.slice(0, 8).map((s) => `- ${s.name} · ${s.plan || s.fee || 'plan pending'} · ${s.payment}`)
      : []),
  ];

  if (labels.footer) lines.push('', labels.footer);
  return lines.join('\n');
}

export function normalizePhoneDigits(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) digits = `92${digits.slice(1)}`;
  return digits;
}

export function findDuplicatePhoneOwner(data, phone, excludeId = '') {
  const digits = normalizePhoneDigits(phone);
  if (digits.length < 7) return null;
  const same = (v) => normalizePhoneDigits(v) === digits;
  const collections = [
    ['students', (r) => r.whatsapp || r.phone || r.contact],
    ['demos', (r) => r.whatsapp || r.phone || r.contact],
    ['leads', (r) => r.whatsapp || r.phone || r.contact],
    ['intake', (r) => r.whatsapp || r.phone || r.contact],
    ['teachers', (r) => r.whatsapp || r.phone || r.contact],
  ];
  for (const [key, pick] of collections) {
    for (const r of data?.[key] || []) {
      if (excludeId && r.id === excludeId) continue;
      if (same(pick(r))) {
        return {
          collection: key,
          id: r.id,
          name: r.name || r.person || r.title || 'Existing record',
          status: r.status || '',
        };
      }
    }
  }
  void normalize;
  return null;
}
