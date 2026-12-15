// Shareable game & practice links sent to students (for example Wordwall
// games). Single source for the Student Links page and the SYB Agent.
//
// Storage: `data.studentLinks` in the shared academy payload, so links saved
// on one device appear on every device. When that key has never been saved
// (undefined), the starter links below are shown instead; once staff add,
// edit, or remove a link the effective list is saved as-is — including an
// intentionally empty list, which is never replaced by the starters again.

import { genId, normalize, todayISO } from './constants.js';

export const DEFAULT_STUDENT_LINKS = [
  {
    id: 'wordwall-39409582',
    title: 'Practice Game 1',
    url: 'https://wordwall.net/resource/39409582',
    category: 'Games',
    notes: 'Wordwall practice game for students',
    isDefault: true,
  },
  {
    id: 'wordwall-39409606',
    title: 'Practice Game 2',
    url: 'https://wordwall.net/resource/39409606',
    category: 'Games',
    notes: 'Wordwall practice game for students',
    isDefault: true,
  },
  {
    id: 'wordwall-3776521',
    title: 'Practice Game 3',
    url: 'https://wordwall.net/resource/3776521',
    category: 'Games',
    notes: 'Wordwall practice game for students',
    isDefault: true,
  },
];

export const STUDENT_LINK_CATEGORIES = ['Games', 'Practice', 'Quiz', 'Reading', 'Quran', 'Other'];

const cleanText = (value) =>
  String(value || '')
    .replace(/\s+/g, ' ')
    .trim();

/** Adds https:// when a pasted link forgets it, and tidies whitespace. */
export function normalizeStudentLinkUrl(raw) {
  let url = String(raw || '').trim().replace(/\s+/g, '');
  if (!url) return '';
  if (url.startsWith('//')) url = `https:${url}`;
  else if (/^www\./i.test(url)) url = `https://${url}`;
  else if (!/^[a-z][a-z0-9+.-]*:/i.test(url) && url.includes('.')) url = `https://${url}`;
  return url;
}

export function isValidStudentLinkUrl(raw) {
  const url = normalizeStudentLinkUrl(raw);
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol) && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

const urlKey = (url) =>
  normalizeStudentLinkUrl(url)
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '');

function fallbackIdFromUrl(url) {
  const slug = urlKey(url).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return slug ? `link-${slug}` : genId('link');
}

function titleFromUrl(url) {
  try {
    return new URL(normalizeStudentLinkUrl(url)).hostname.replace(/^www\./, '');
  } catch {
    return 'Student link';
  }
}

/** Cleans a saved or imported list: valid links only, deduped by URL. */
export function normalizeStudentLinks(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const url = normalizeStudentLinkUrl(item.url || item.link || '');
    if (!isValidStudentLinkUrl(url)) continue;
    const key = urlKey(url);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: String(item.id || '').trim() || fallbackIdFromUrl(url),
      title: cleanText(item.title) || titleFromUrl(url),
      url,
      category: cleanText(item.category) || 'Games',
      notes: cleanText(item.notes),
      createdAt: String(item.createdAt || ''),
      isDefault: Boolean(item.isDefault),
    });
  }
  return out;
}

/** The links to show: the saved list when staff have saved one, else starters. */
export function getEffectiveStudentLinks(data = {}) {
  if (Array.isArray(data?.studentLinks)) return normalizeStudentLinks(data.studentLinks);
  return DEFAULT_STUDENT_LINKS.map((link) => ({ ...link }));
}

export function findStudentLink(data = {}, hint = {}) {
  const links = getEffectiveStudentLinks(data);
  const byId = String(hint.id || hint.linkId || '').trim();
  if (byId) {
    const found = links.find((link) => link.id === byId);
    if (found) return found;
  }
  const url = normalizeStudentLinkUrl(hint.url || hint.link || '');
  if (url) {
    const found = links.find((link) => urlKey(link.url) === urlKey(url));
    if (found) return found;
  }
  const title = cleanText(hint.title || hint.name || '');
  if (title) {
    const exact = links.find((link) => normalize(link.title) === normalize(title));
    if (exact) return exact;
    const partial = links.find((link) => normalize(link.title).includes(normalize(title)));
    if (partial) return partial;
  }
  return null;
}

/**
 * Adds or updates a link inside the academy data.
 * Input: { title, url, category, notes, _existingId / id to edit }.
 * Returns { ok, data, link } or { ok: false, error } — never mutates `data`.
 */
export function upsertStudentLink(data = {}, input = {}) {
  const links = getEffectiveStudentLinks(data);
  const title = cleanText(input.title);
  const url = normalizeStudentLinkUrl(input.url || input.link || '');
  if (!title) {
    return { ok: false, error: 'Please give this link a short title students will recognize.' };
  }
  if (!isValidStudentLinkUrl(url)) {
    return {
      ok: false,
      error: 'Please paste a valid link (for example https://wordwall.net/resource/…).',
    };
  }
  const existingId = String(input._existingId || input.id || '').trim();
  const existing = existingId ? links.find((link) => link.id === existingId) : null;
  const duplicate = links.find(
    (link) => urlKey(link.url) === urlKey(url) && (!existing || link.id !== existing.id)
  );
  if (duplicate) {
    return {
      ok: false,
      error: `"${duplicate.title}" already uses this link. Edit that link instead, or paste a different one.`,
    };
  }
  const fields = {
    title,
    url,
    category: cleanText(input.category) || 'Games',
    notes: cleanText(input.notes),
  };
  let link;
  let next;
  if (existing) {
    link = { ...existing, ...fields, isDefault: false };
    next = links.map((item) => (item.id === existing.id ? link : item));
  } else {
    link = { id: genId('link'), ...fields, createdAt: todayISO(), isDefault: false };
    next = [...links, link];
  }
  return { ok: true, data: { ...data, studentLinks: next }, link };
}

/** Removes a link by id, exact title, or URL. Returns the new academy data. */
export function deleteStudentLink(data = {}, idOrTitleOrUrl = '') {
  const links = getEffectiveStudentLinks(data);
  const found =
    links.find((link) => link.id === String(idOrTitleOrUrl || '').trim()) ||
    findStudentLink(data, {
      title: idOrTitleOrUrl,
      url: typeof idOrTitleOrUrl === 'string' && idOrTitleOrUrl.includes('.') ? idOrTitleOrUrl : '',
    });
  if (!found) {
    return {
      ok: false,
      error: 'Could not find that student link. It may have already been removed.',
    };
  }
  const next = links.filter((link) => link.id !== found.id);
  return {
    ok: true,
    data: { ...data, studentLinks: next },
    removed: found,
    removedTitle: found.title,
  };
}

/** Ready-to-paste WhatsApp text for sending one link to a student. */
export function buildStudentLinkShareText(link, { studentName = '' } = {}) {
  const url = normalizeStudentLinkUrl(link?.url || '');
  if (!link || !url) return '';
  const title = cleanText(link.title);
  const name = cleanText(studentName).replace(/[*_`~]/g, '');
  if (name) {
    return `Assalamu Alaikum ${name}!\nHere is a practice game for you${title ? ` — ${title}` : ''}:\n${url}`;
  }
  return title ? `${title}:\n${url}` : url;
}
