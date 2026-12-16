import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, AlertTriangle, Check, Copy, Info, LoaderCircle, Undo2, X } from 'lucide-react';
import { gmtClock, pktClock, statusBadgeClass } from '../lib/constants.js';

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...props
}) {
  const variants = {
    primary: 'border border-brand bg-brand text-white shadow-xs hover:bg-brand-2',
    secondary: 'border border-line bg-white text-ink hover:border-brand/30 hover:bg-pale',
    soft: 'border border-brand/15 bg-mint text-brand hover:bg-mint/80',
    ghost: 'border border-transparent bg-transparent text-muted hover:bg-pale hover:text-ink',
    danger: 'border border-danger/25 bg-danger/10 text-danger hover:bg-danger/15',
  };
  const sizes = {
    sm: 'min-h-8 px-2.5 py-1.5 text-xs rounded-lg gap-1.5 leading-snug',
    md: 'min-h-9 px-3.5 py-2 text-xs rounded-lg gap-1.5 leading-snug',
    lg: 'min-h-10 px-4 py-2 text-sm rounded-xl gap-2 leading-snug',
  };
  return (
    <button
      type="button"
      className={`inline-flex max-w-full items-center justify-center whitespace-normal break-words text-center font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 ${
        variants[variant] || variants.secondary
      } ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Badge({ status, children, className = '' }) {
  const label = children ?? status ?? '—';
  return (
    <span
      className={`inline-flex max-w-full items-center break-words rounded-md px-2 py-0.5 text-left text-[11px] font-semibold leading-snug ${statusBadgeClass(
        status || label
      )} ${className}`}
    >
      {label}
    </span>
  );
}

export function Card({ className = '', children }) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-line bg-white shadow-[0_2px_12px_rgba(23,77,63,0.04)] ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({ title, sub, action, className = '' }) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3.5 sm:px-5 ${className}`}
    >
      <div className="min-w-0">
        <h2 className="font-display text-sm font-bold tracking-tight text-ink">{title}</h2>
        {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, sub, action }) {
  return (
    <div className="mb-5 flex min-w-0 flex-col gap-3 sm:mb-6 2xl:flex-row 2xl:items-start 2xl:justify-between">
      <div className="min-w-0 flex-1">
        {eyebrow && (
          <div className="break-words text-[11px] font-bold uppercase tracking-widest text-muted">
            {eyebrow}
          </div>
        )}
        <h1 className="mt-1 break-words font-display text-2xl font-extrabold tracking-tight text-ink sm:text-[26px]">
          {title}
        </h1>
        {sub && <p className="mt-1 max-w-3xl break-words text-xs leading-relaxed text-muted sm:text-[13px]">{sub}</p>}
      </div>
      {action && <div className="flex w-full min-w-0 flex-wrap items-center justify-start gap-2 2xl:w-auto 2xl:justify-end">{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, delta, icon: Icon, tint = 'mint', onClick }) {
  const tints = {
    mint: 'bg-mint text-brand',
    gold: 'bg-[#f8f1e6] text-gold',
    blue: 'bg-[#edf2f2] text-brand-2',
    rose: 'bg-danger/10 text-danger',
  };
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex flex-col rounded-xl border border-line bg-white p-3.5 text-left shadow-[0_2px_10px_rgba(23,77,63,0.04)] transition sm:p-4 ${
        onClick ? 'hover:border-brand/30 hover:shadow-sm' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted">{label}</span>
        {Icon && (
          <div className={`grid size-8 shrink-0 place-items-center rounded-lg ${tints[tint] || tints.mint}`}>
            <Icon size={17} />
          </div>
        )}
      </div>
      <b className="mt-2 font-display text-2xl font-extrabold leading-none tracking-tight text-ink sm:text-[28px]">
        {value}
      </b>
      <small className="mt-1.5 block break-words text-[11px] leading-snug text-muted">{delta}</small>
    </Tag>
  );
}

export function TimeTag({ t, empty = '—', compact = false }) {
  const p = pktClock(t);
  if (!p) return <span className="text-muted">{empty}</span>;
  const g = gmtClock(t);
  return (
    <span className="inline-flex max-w-full flex-col leading-tight">
      <span className="max-w-full break-words font-medium text-ink">
        {p} <em className="text-[10px] not-italic text-muted">PKT</em>
      </span>
      {!compact && (
        <small className="max-w-full break-words text-[10px] text-muted">
          {g.label} GMT{g.prevDay ? ' · prev day' : ''}
        </small>
      )}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, sub, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 grid size-11 place-items-center rounded-xl border border-line bg-pale text-muted">
          <Icon size={20} />
        </div>
      )}
      <b className="font-display text-sm font-bold text-ink">{title}</b>
      {sub && <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

let bodyLockCount = 0;
let modalStack = [];
let savedScrollY = 0;
let savedHtmlStyles = { overflow: '', overscrollBehavior: '' };
let savedBodyStyles = {
  overflow: '',
  position: '',
  top: '',
  left: '',
  right: '',
  width: '',
  overscrollBehavior: '',
};
let openModalCount = 0;

/**
 * Reference-counted mobile-safe body scroll lock. Locks both html and body with
 * fixed positioning so iOS/Android touch scrolling inside drawers or sidebars
 * never bleeds through to the page behind, restoring exact scroll position.
 */
export function useBodyScrollLock(active = true) {
  useEffect(() => {
    if (!active || typeof document === 'undefined' || typeof window === 'undefined') return undefined;
    const docEl = document.documentElement;
    const body = document.body;
    if (bodyLockCount === 0) {
      savedScrollY = window.scrollY || window.pageYOffset || 0;
      savedHtmlStyles = {
        overflow: docEl.style.overflow,
        overscrollBehavior: docEl.style.overscrollBehavior,
      };
      savedBodyStyles = {
        overflow: body.style.overflow,
        position: body.style.position,
        top: body.style.top,
        left: body.style.left,
        right: body.style.right,
        width: body.style.width,
        overscrollBehavior: body.style.overscrollBehavior,
      };
      docEl.style.overflow = 'hidden';
      docEl.style.overscrollBehavior = 'none';
      body.style.overflow = 'hidden';
      body.style.position = 'fixed';
      body.style.top = `-${savedScrollY}px`;
      body.style.left = '0';
      body.style.right = '0';
      body.style.width = '100%';
      body.style.overscrollBehavior = 'none';
    }
    bodyLockCount += 1;
    return () => {
      bodyLockCount = Math.max(0, bodyLockCount - 1);
      if (bodyLockCount === 0) {
        docEl.style.overflow = savedHtmlStyles.overflow;
        docEl.style.overscrollBehavior = savedHtmlStyles.overscrollBehavior;
        body.style.overflow = savedBodyStyles.overflow;
        body.style.position = savedBodyStyles.position;
        body.style.top = savedBodyStyles.top;
        body.style.left = savedBodyStyles.left;
        body.style.right = savedBodyStyles.right;
        body.style.width = savedBodyStyles.width;
        body.style.overscrollBehavior = savedBodyStyles.overscrollBehavior;
        window.scrollTo(0, savedScrollY);
      }
    };
  }, [active]);
}

export function ModalShell({ eyebrow, title, sub, onClose, maxWidth = 'max-w-[580px]', children, footer }) {
  const dialogId = React.useId();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  useBodyScrollLock(true);

  useEffect(() => {
    const token = Symbol('modal');
    modalStack = [...modalStack, token];
    openModalCount += 1;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (modalStack[modalStack.length - 1] !== token) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
        return;
      }
      if (e.key !== 'Tab') return;
      const focusable = dialogRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      const items = Array.from(focusable || []).filter((item) => item.offsetParent !== null);
      if (!items.length) {
        e.preventDefault();
        dialogRef.current?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      modalStack = modalStack.filter((item) => item !== token);
      openModalCount = Math.max(0, openModalCount - 1);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex touch-none items-end justify-center overflow-hidden bg-ink/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={onClose}
    >
      <div
        className={`flex max-h-[92dvh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-2xl border border-line bg-white shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl`}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${dialogId}-title`}
        tabIndex={-1}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            {eyebrow && (
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted">
                {eyebrow}
              </span>
            )}
            <h2 id={`${dialogId}-title`} className="mt-0.5 break-words font-display text-lg font-bold tracking-tight text-ink">
              {title}
            </h2>
            {sub && <p className="mt-0.5 break-words text-xs text-muted">{sub}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            ref={closeRef}
            className="grid size-8 shrink-0 place-items-center rounded-lg border-0 bg-transparent text-muted transition hover:bg-pale hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">{children}</div>
        {footer && (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line bg-pale/50 px-4 py-3 sm:px-5 sm:py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Full-height viewport-bounded slide-over drawer. When `lockOnlyBelowXl` is
 * true, body scroll lock and Escape handling stay inactive at >= xl so a
 * desktop sticky side panel never blocks main page scrolling.
 */
export function SlideOverDrawer({
  open = true,
  onClose,
  breakpointClass = '',
  lockOnlyBelowXl = false,
  widthClass = 'max-w-[380px]',
  zIndexClass = 'z-40',
  children,
}) {
  const [isBelowXl, setIsBelowXl] = useState(() =>
    typeof window === 'undefined' ? true : !window.matchMedia('(min-width: 1280px)').matches
  );

  useEffect(() => {
    if (!lockOnlyBelowXl || typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 1280px)');
    const update = () => setIsBelowXl(!mq.matches);
    update();
    if (mq.addEventListener) mq.addEventListener('change', update);
    else mq.addListener(update);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', update);
      else mq.removeListener(update);
    };
  }, [lockOnlyBelowXl]);

  const isOverlayActive = open && (!lockOnlyBelowXl || isBelowXl);
  useBodyScrollLock(isOverlayActive);

  useEffect(() => {
    if (!isOverlayActive) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && openModalCount === 0) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOverlayActive, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex touch-none justify-end overflow-hidden bg-ink/35 backdrop-blur-[1px] ${breakpointClass}`}
      onMouseDown={onClose}
    >
      <div
        className={`flex h-full max-h-[100dvh] w-full ${widthClass} flex-col overflow-hidden bg-white shadow-2xl`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export function CopyChip({ value, label, className = '' }) {
  const [copied, setCopied] = useState(false);
  const text = String(value || '').trim();
  if (!text) return <span className="text-muted">—</span>;
  const copy = async (e) => {
    e.stopPropagation();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // clipboard unavailable — the full value stays visible and selectable
    }
  };
  return (
    <span className={`inline-flex min-w-0 max-w-full items-start gap-1 ${className}`} title={label || text}>
      <span className="min-w-0 flex-1 break-all font-medium tabular-nums">{label || text}</span>
      <button
        type="button"
        onClick={copy}
        title={`Copy ${text}`}
        aria-label={`Copy ${text}`}
        className={`grid size-5 shrink-0 place-items-center rounded border transition ${
          copied
            ? 'border-brand/30 bg-mint text-brand'
            : 'border-transparent text-muted hover:border-line hover:bg-pale hover:text-brand'
        }`}
      >
        {copied ? <Check size={11} /> : <Copy size={11} />}
        {copied && <span className="sr-only">Copied</span>}
      </button>
    </span>
  );
}

export function SortControl({ options = [], sort, onChange, compact = false, className = '' }) {
  if (!options.length) return null;
  const activeDir = sort?.dir === 'desc' ? 'desc' : 'asc';
  const dirLabel =
    activeDir === 'asc'
      ? 'Sorted ascending — click to reverse'
      : 'Sorted descending — click to reverse';

  return (
    <div
      className={`inline-flex max-w-full items-center overflow-hidden rounded-lg border border-line bg-white text-ink ${
        compact ? 'h-7' : 'h-8'
      } ${className}`}
    >
      <ArrowUpDown
        size={compact ? 12 : 13}
        className="ml-2 shrink-0 text-muted"
        aria-hidden="true"
      />
      <select
        aria-label="Sort by"
        value={sort?.key || ''}
        onChange={(e) => {
          const nextKey = e.target.value;
          const opt = options.find((o) => o.key === nextKey);
          onChange?.({ key: nextKey, dir: opt?.defaultDir || 'asc' });
        }}
        className={`h-full min-w-0 cursor-pointer border-0 bg-transparent pl-1.5 pr-2 font-medium text-ink outline-0 ${
          compact ? 'text-[11px]' : 'text-xs'
        }`}
      >
        {options.map((opt) => (
          <option key={opt.key} value={opt.key}>
            {opt.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        title={dirLabel}
        aria-label={dirLabel}
        onClick={() =>
          onChange?.({
            key: sort?.key || options[0]?.key || '',
            dir: activeDir === 'asc' ? 'desc' : 'asc',
          })
        }
        className={`grid h-full shrink-0 place-items-center border-l border-line text-brand transition hover:bg-mint/60 ${
          compact ? 'w-6' : 'w-7'
        }`}
      >
        {activeDir === 'asc' ? (
          <ArrowUp size={compact ? 12 : 13} />
        ) : (
          <ArrowDown size={compact ? 12 : 13} />
        )}
      </button>
    </div>
  );
}

export function SortableTh({
  label,
  sortKey,
  sort,
  onSort,
  defaultDir = 'asc',
  align = 'left',
  className = '',
}) {
  const active = sort?.key === sortKey;
  const ariaSort = active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none';

  return (
    <th aria-sort={ariaSort} className={`min-w-0 align-middle ${className}`}>
      <button
        type="button"
        onClick={() => onSort?.(sortKey, defaultDir)}
        className={`group inline-flex max-w-full items-center gap-1 text-left normal-case tracking-normal transition hover:text-brand ${
          active ? 'text-brand' : ''
        } ${align === 'right' ? 'justify-end' : ''}`}
      >
        <span className="min-w-0 break-words font-bold">{label}</span>
        {active ? (
          sort.dir === 'asc' ? (
            <ArrowUp size={12} className="shrink-0 text-brand" />
          ) : (
            <ArrowDown size={12} className="shrink-0 text-brand" />
          )
        ) : (
          <ArrowUpDown size={11} className="shrink-0 opacity-40 transition group-hover:opacity-80" />
        )}
      </button>
    </th>
  );
}

const TOAST_STYLES = {
  success: { wrap: 'border-brand/30 bg-brand text-white', icon: Check, iconCls: 'text-mint' },
  error: { wrap: 'border-danger/40 bg-danger text-white', icon: AlertTriangle, iconCls: 'text-white' },
  warning: { wrap: 'border-gold/40 bg-[#8a6d1f] text-white', icon: AlertTriangle, iconCls: 'text-white' },
  info: { wrap: 'border-brand-2/40 bg-brand-2 text-white', icon: Info, iconCls: 'text-white' },
  loading: { wrap: 'border-brand-2/40 bg-brand-2 text-white', icon: LoaderCircle, iconCls: 'animate-spin text-white' },
};

export function Toast({
  message,
  kind = 'success',
  toastId,
  onUndo,
  undoLabel = 'Undo',
  onRetry,
  onDismiss,
  durationMs,
}) {
  const [visible, setVisible] = useState(Boolean(message));
  const timerRef = useRef(null);

  useEffect(() => {
    if (!message) {
      setVisible(false);
      return undefined;
    }
    setVisible(true);
    const ms =
      typeof durationMs === 'number' && durationMs > 0
        ? durationMs
        : kind === 'error'
          ? 6500
          : kind === 'warning'
            ? 5000
            : onUndo
              ? 6000
              : kind === 'loading'
                ? 0
                : 3500;
    if (!ms) return undefined;
    timerRef.current = setTimeout(() => {
      setVisible(false);
      onDismiss?.();
    }, ms);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message, kind, toastId]);

  if (!message) return null;

  const style = TOAST_STYLES[kind] || TOAST_STYLES.success;
  const Icon = style.icon;

  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      aria-live={kind === 'error' ? 'assertive' : 'polite'}
      className={`flex max-w-[calc(100vw-24px)] items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-lg transition-all duration-300 ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
      } ${style.wrap}`}
    >
      <Icon size={15} className={`shrink-0 ${style.iconCls}`} aria-hidden="true" />
      <span className="min-w-0 flex-1 break-words">{message}</span>
      {onUndo && (
        <button
          type="button"
          onClick={onUndo}
          className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-white/25"
        >
          <Undo2 size={12} />
          {undoLabel}
        </button>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-white/30"
        >
          Retry
        </button>
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={() => {
            setVisible(false);
            onDismiss();
          }}
          className="grid size-5 shrink-0 place-items-center rounded text-white/75 transition hover:bg-white/15 hover:text-white"
          aria-label="Dismiss notification"
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}

const MAX_VISIBLE_TOASTS = 3;

export function ToastStack({ toasts = [], onDismiss, onUndo, onRetry }) {
  const visible = (toasts || []).filter(Boolean).slice(-MAX_VISIBLE_TOASTS);
  if (!visible.length) return null;
  return (
    <div className="pointer-events-none fixed bottom-[4.5rem] left-1/2 z-[80] flex w-full max-w-[calc(100vw-24px)] -translate-x-1/2 flex-col items-center gap-2 lg:bottom-5">
      {visible.map((t) => (
        <div key={t.id} className="pointer-events-auto flex w-full justify-center">
          <Toast
            toastId={t.id}
            message={t.message}
            kind={t.kind || 'success'}
            durationMs={t.durationMs}
            onUndo={t.onUndo ? () => onUndo?.(t) : undefined}
            onRetry={t.onRetry ? () => onRetry?.(t) : undefined}
            onDismiss={() => onDismiss?.(t.id)}
          />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="space-y-2 p-4" aria-hidden="true">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-3">
          {Array.from({ length: cols }).map((__, c) => (
            <div
              key={c}
              className="h-3.5 animate-pulse rounded bg-pale"
              style={{ flex: c === 0 ? 1.6 : 1 }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ lines = 4 }) {
  return (
    <div className="space-y-2.5 rounded-xl border border-line bg-white p-4" aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-3.5 animate-pulse rounded bg-pale"
          style={{ width: `${92 - i * 9}%` }}
        />
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 5, avatar = true }) {
  return (
    <div className="divide-y divide-line/60" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          {avatar && <div className="size-9 shrink-0 animate-pulse rounded-full bg-pale" />}
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 w-1/3 animate-pulse rounded bg-pale" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-pale" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton({ cards = 2, rows = 5 }) {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="h-6 w-52 animate-pulse rounded bg-pale" />
      {cards > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: cards }).map((_, i) => (
            <CardSkeleton key={i} lines={3} />
          ))}
        </div>
      )}
      <div className="rounded-xl border border-line bg-white">
        <TableSkeleton rows={rows} cols={4} />
      </div>
    </div>
  );
}
