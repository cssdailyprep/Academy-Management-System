import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GraduationCap, UserRound, Video } from 'lucide-react';
import { fmtFee, normalize, pktClock, prettyDate } from '../lib/constants.js';
import { formatWeeklyHours, getTeacherWeeklyHours } from '../lib/syncEngine.js';
import { usePermissions } from '../lib/permissions.js';
import { Badge } from './ui.jsx';

/**
 * Hover quick-preview + click-to-open modal behaviour for people records
 * (students, demos, teachers). Hovering a name shows a small floating card
 * with the key facts (age, course, teacher, timing, payment…) so the full
 * detail modal does not need to be opened for a quick glance. Clicking the
 * name opens the full detail modal through `onOpen` (falls back to plain
 * text / native title when no handler or match is available).
 *
 * Usage:
 *   <EntityHover kind="student" name={name} studentId={id} data={data} onOpen={...}>
 *     {name}
 *   </EntityHover>
 * `data` is the full academy dataset; the record is resolved live by
 * id/name so previews always show current values.
 */

const KIND_META = {
  student: { label: 'Student', icon: GraduationCap },
  demo: { label: 'Demo', icon: Video },
  teacher: { label: 'Teacher', icon: UserRound },
};

function findByIdOrName(list, idOrName) {
  if (!idOrName || !Array.isArray(list)) return null;
  const byId = list.find((r) => r && r.id === idOrName);
  if (byId) return byId;
  const q = normalize(idOrName);
  if (!q) return null;
  return list.find((r) => r && normalize(r.name || r.person || r.studentName) === q) || null;
}

export function resolveEntity(data, kind, idOrName) {
  if (!data || !kind) return null;
  if (kind === 'student') return findByIdOrName(data.students, idOrName);
  if (kind === 'demo') return findByIdOrName(data.demos, idOrName);
  if (kind === 'teacher') return findByIdOrName(data.teachers, idOrName);
  return null;
}

function ageText(rec) {
  if (!rec) return '';
  const raw = String(rec.age ?? '').trim();
  if (!raw) return '';
  return /year|yr|old/i.test(raw) ? raw : `${raw} years old`;
}

function timeText(t) {
  const p = pktClock(t);
  return p ? `${p} PKT` : '';
}

/** Short fact rows shown in the hover preview card. */
export function entityPreviewRows(kind, rec, data, { hideCommercial = false } = {}) {
  if (!rec) return [];
  const rows = [];
  const push = (label, value) => {
    const v = String(value ?? '').trim();
    if (v && v !== '—') rows.push({ label, value: v });
  };

  if (kind === 'teacher') {
    push('Subjects', rec.subjects);
    push('Languages', rec.languages);
    const hoursLabel = formatWeeklyHours(getTeacherWeeklyHours(rec));
    push('Working hours', hoursLabel);
    push('Contact', rec.whatsapp || rec.contact);
    push('Zoom', rec.zoom);
    const students = (data?.students || []).filter(
      (s) => normalize(s.teacher) === normalize(rec.name) && s.status === 'Enrolled'
    );
    const slots = (data?.slots || []).filter(
      (sl) => normalize(sl.teacher) === normalize(rec.name) && ['Active', 'Review'].includes(sl.status)
    );
    if (students.length || slots.length) {
      push('Students', `${students.length} enrolled · ${slots.length} weekly classes`);
    }
    return rows;
  }

  // student / demo share most fields
  push('Age', ageText(rec));
  // Read-only viewers never see course or payment/fee details in previews.
  if (!hideCommercial) push('Course', rec.course);
  push('Teacher', rec.teacher || rec.backup1);
  if (kind === 'demo') {
    push('Teacher 2', rec.backup2);
    push('Preference', rec.teacherPreference);
    push(
      'Demo',
      [rec.date ? prettyDate(rec.date) : '', timeText(rec.time)].filter(Boolean).join(' · ')
    );
  } else if (!hideCommercial) {
    push('Plan', [rec.plan, rec.days].filter(Boolean).join(' · '));
    push('Class time', timeText(rec.time));
    push('Joined', rec.joined ? prettyDate(rec.joined) : '');
  }
  push('Phone', rec.whatsapp || rec.contact);
  if (!hideCommercial) {
    push('Payment', rec.payment ? (rec.fee ? `${rec.payment} · ${fmtFee(rec.fee)}` : rec.payment) : '');
  }
  return rows;
}

export function EntityHover({
  kind,
  name,
  studentId,
  teacherId,
  demoId,
  data,
  onOpen,
  className = '',
  children,
  as = 'span',
}) {
  const lookupKey = studentId || teacherId || demoId || name;
  const record = resolveEntity(data, kind, lookupKey);
  const displayName = String(name || record?.name || record?.person || '').trim();

  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, flip: false });
  const anchorRef = useRef(null);
  const timerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const { can, canEdit } = usePermissions();
  const canStudents = can ? can('students') : canEdit;
  const canFinanceHover = can ? can('finance') : canEdit;
  const hideCommercial = !canStudents || !canFinanceHover || !canEdit;

  const clearTimers = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    timerRef.current = null;
    closeTimerRef.current = null;
  };

  const place = useCallback(() => {
    const el = anchorRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const cardW = Math.min(280, window.innerWidth - 24);
    let left = rect.left;
    if (left + cardW > window.innerWidth - 12) left = Math.max(12, window.innerWidth - cardW - 12);
    const flip = rect.bottom + 220 > window.innerHeight;
    setPos({ top: flip ? rect.top : rect.bottom, left, flip });
  }, []);

  const scheduleOpen = () => {
    clearTimers();
    closeTimerRef.current = null;
    timerRef.current = setTimeout(() => {
      place();
      setOpen(true);
    }, 450);
  };

  const scheduleClose = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    closeTimerRef.current = setTimeout(() => setOpen(false), 180);
  };

  const cancelClose = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  };

  useEffect(() => {
    if (!open) return undefined;
    const reposition = () => place();
    const hide = () => setOpen(false);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', reposition);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', reposition);
    };
  }, [open, place]);

  useEffect(() => clearTimers, []);

  const Tag = as === 'button' ? 'button' : 'span';
  const meta = KIND_META[kind] || KIND_META.student;
  const Icon = meta.icon;
  const rows = entityPreviewRows(kind, record, data, { hideCommercial });
  const status = record?.status || (kind === 'demo' ? 'Scheduled' : '');
  const canOpen = Boolean(onOpen && record);
  const isTouchOnly = typeof window !== 'undefined' && window.matchMedia?.('(hover: none)').matches;

  const handleClick = (e) => {
    if (!canOpen) return;
    e.stopPropagation();
    clearTimers();
    setOpen(false);
    onOpen(record);
  };

  if (!displayName) return null;
  if (!record && !canOpen) {
    return (
      <span className={`inline ${className}`} title={displayName}>
        {children ?? displayName}
      </span>
    );
  }

  return (
    <>
      <Tag
        ref={anchorRef}
        type={Tag === 'button' ? 'button' : undefined}
        className={`inline max-w-full ${canOpen ? 'cursor-pointer text-brand underline-offset-2 transition hover:text-brand-2 hover:underline' : ''} ${className}`}
        title={record ? undefined : displayName}
        aria-label={canOpen ? `Open ${meta.label.toLowerCase()} details for ${displayName}` : displayName}
        onMouseEnter={record && !isTouchOnly ? scheduleOpen : undefined}
        onMouseLeave={record && !isTouchOnly ? scheduleClose : undefined}
        onFocus={record ? scheduleOpen : undefined}
        onBlur={scheduleClose}
        onClick={canOpen ? handleClick : undefined}
      >
        {children ?? displayName}
      </Tag>
      {open &&
        record &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed z-[90] w-[280px] max-w-[calc(100vw-24px)] rounded-xl border border-line bg-white p-3 shadow-2xl"
            style={
              pos.flip
                ? { left: pos.left, bottom: `calc(100dvh - ${pos.top}px + 8px)` }
                : { left: pos.left, top: `${pos.top + 8}px` }
            }
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
            role="tooltip"
          >
            <div className="flex items-start gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-mint text-brand">
                <Icon size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block break-words font-display text-sm font-bold text-ink">{displayName}</b>
                <span className="block text-[11px] text-muted">{meta.label}</span>
              </span>
              {status && (
                <Badge status={status} className="shrink-0 px-1.5 py-0 text-[10px]">
                  {status}
                </Badge>
              )}
            </div>
            {rows.length > 0 ? (
              <div className="mt-2.5 space-y-1 border-t border-line pt-2.5">
                {rows.map((r) => (
                  <div key={r.label} className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="shrink-0 text-muted">{r.label}</span>
                    <span className="min-w-0 flex-1 break-words text-right font-medium text-ink">
                      {r.value}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2.5 border-t border-line pt-2.5 text-xs text-muted">No extra details saved yet.</p>
            )}
            {canOpen && (
              <p className="mt-2.5 flex items-center gap-1.5 border-t border-line pt-2 text-[11px] font-semibold text-brand">
                Click name to open full details
              </p>
            )}
            <span className="pointer-events-none absolute -left-px -right-px top-0 h-0.5 rounded-full bg-brand/70" />
          </div>,
          document.body
        )}
    </>
  );
}
