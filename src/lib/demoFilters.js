import { shiftDate, todayISO } from './constants.js';

export const DEMO_DATE_FILTERS = [
  { value: 'Today', label: 'Today' },
  { value: 'Tomorrow', label: 'Tomorrow' },
  { value: 'Upcoming', label: 'Upcoming' },
];

const FILTER_VALUES = new Set(['', 'All', ...DEMO_DATE_FILTERS.map((f) => f.value)]);

/** Normalize a URL filter value; returns '' for "no date filter". */
export function normalizeDemoDateFilter(value) {
  const raw = String(value || '').trim();
  const match = DEMO_DATE_FILTERS.find((f) => f.value.toLowerCase() === raw.toLowerCase());
  return match ? match.value : '';
}

export function isDemoDateFilter(value) {
  return DEMO_DATE_FILTERS.some((f) => f.value === value);
}

/**
 * Does this demo row belong to the selected instant date filter (PKT dates)?
 * - Today: date == today
 * - Tomorrow: date == today + 1
 * - Upcoming: date > today (tomorrow onwards, including cancelled demos so
 *   teachers can still see a cancelled upcoming demo is off)
 * Rows without a date never match a date filter.
 */
export function demoMatchesDateFilter(row, dateFilter, today = todayISO()) {
  const filter = normalizeDemoDateFilter(dateFilter);
  if (!filter) return true;
  const date = String(row?.date || '').trim();
  if (!date) return false;
  if (filter === 'Today') return date === today;
  if (filter === 'Tomorrow') return date === shiftDate(today, 1);
  return date > today; // Upcoming
}

/** Counts for the instant filter pills, following the status filter rules. */
export function countDemosByDateFilter(rows = [], statusFilter = 'All', today = todayISO()) {
  const counts = { All: 0, Today: 0, Tomorrow: 0, Upcoming: 0 };
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row !== 'object') continue;
    if (!demoMatchesStatusFilter(row, statusFilter)) continue;
    counts.All += 1;
    if (demoMatchesDateFilter(row, 'Today', today)) counts.Today += 1;
    if (demoMatchesDateFilter(row, 'Tomorrow', today)) counts.Tomorrow += 1;
    if (demoMatchesDateFilter(row, 'Upcoming', today)) counts.Upcoming += 1;
  }
  return counts;
}

/** Existing demo status-tab rule (Pending/Past/Enrolled/Cancelled). */
export function demoMatchesStatusFilter(row, statusFilter = 'All') {
  if (!statusFilter || statusFilter === 'All') return true;
  const cat =
    row?.viewCategory ||
    (row?.status === 'Cancelled'
      ? 'Cancelled'
      : row?.enrollment === 'Enrolled'
        ? 'Enrolled'
        : row?.status === 'Scheduled'
          ? 'Pending'
          : 'Past');
  return String(cat).toLowerCase() === String(statusFilter).toLowerCase();
}

/** Absolute shareable link for the Demos page with the current filters in the hash. */
export function buildDemoShareLink({
  origin = '',
  pathname = '/',
  statusFilter = 'All',
  dateFilter = '',
  query = '',
} = {}) {
  const base = `${String(origin || '').replace(/\/$/, '')}${pathname || '/'}`;
  const params = new URLSearchParams();
  if (statusFilter && statusFilter !== 'All') params.set('status', statusFilter);
  const cleanDate = normalizeDemoDateFilter(dateFilter);
  if (cleanDate) params.set('when', cleanDate.toLowerCase());
  const cleanQuery = String(query || '').trim();
  if (cleanQuery) params.set('q', cleanQuery);
  const qs = params.toString();
  return `${base}#demos${qs ? `?${qs}` : ''}`;
}

/** Parse `#demos?status=Pending&when=today&q=...` (also accepts query-style links). */
export function parseDemoHash(hash = '') {
  const raw = String(hash || '').replace(/^#/, '');
  const [pagePart, queryPart = ''] = raw.split('?');
  const page = pagePart.trim().toLowerCase();
  if (page !== 'demos' && page !== 'demo') {
    return { isDemoLink: false, statusFilter: 'All', dateFilter: '', query: '' };
  }
  const params = new URLSearchParams(queryPart);
  const statusRaw = params.get('status') || '';
  const statusFilter = ['Pending', 'Past', 'Enrolled', 'Cancelled'].find(
    (s) => s.toLowerCase() === statusRaw.toLowerCase()
  ) || 'All';
  return {
    isDemoLink: true,
    statusFilter,
    dateFilter: normalizeDemoDateFilter(params.get('when') || params.get('date') || ''),
    query: String(params.get('q') || params.get('query') || '').slice(0, 120),
  };
}

/** True when the current URL is a demo view link (hash or ?when=... search). */
export function readDemoLinkFromLocation(loc) {
  if (!loc) return { isDemoLink: false, statusFilter: 'All', dateFilter: '', query: '' };
  const fromHash = parseDemoHash(loc.hash || '');
  if (fromHash.isDemoLink) return fromHash;
  try {
    const params = new URLSearchParams(loc.search || '');
    const when = params.get('when') || params.get('date') || '';
    if (when && FILTER_VALUES.has(normalizeDemoDateFilter(when) || when)) {
      return {
        isDemoLink: true,
        statusFilter: 'All',
        dateFilter: normalizeDemoDateFilter(when),
        query: String(params.get('q') || '').slice(0, 120),
      };
    }
  } catch {
    // Ignore malformed search strings
  }
  return fromHash;
}
