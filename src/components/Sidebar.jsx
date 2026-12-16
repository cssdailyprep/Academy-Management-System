import React, { memo, useMemo } from 'react';
import { History, LogIn, LogOut, X } from 'lucide-react';

const Sidebar = memo(function Sidebar({
  nav,
  page,
  go,
  counts,
  coursesCount,
  member,
  sync,
  lastSyncAt,
  pendingSaves,
  userDisplayName,
  email,
  authUser,
  backend,
  mobileMenu,
  setMobileMenu,
  setHistoryOpen,
  enterLogin,
  canViewPage,
}) {
  const filteredNav = useMemo(
    () =>
      nav
        .map(([section, items]) => [
          section,
          items.filter((item) =>
            item[2] ? item[2].some(([label]) => canViewPage(label)) : canViewPage(item[0])
          ),
        ])
        .filter(([, items]) => items.length > 0),
    // Only recompute when role/permissions change, not on data mutations
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nav, member?.id, member?.role]
  );

  return (
    <>
      <aside
        id="primary-navigation"
        className={`fixed inset-y-0 left-0 z-30 flex h-[100dvh] w-60 flex-col overscroll-none border-r border-line bg-white px-3.5 pb-3 pt-4 transition-transform duration-200 lg:translate-x-0 ${
          mobileMenu ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="mb-5 flex items-center gap-3 px-2">
          <img src="/Hedayat-favicon.png" alt="SYB Hedayat" className="size-9 shrink-0 rounded-xl object-contain" />
          <div className="min-w-0">
            <strong className="block break-words font-display text-sm font-bold text-ink">SYB Hedayat</strong>
            <span className="block text-[9px] font-bold tracking-[1.6px] text-muted">ACADEMY DESK</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenu(false)}
            className="ml-auto grid size-8 place-items-center rounded-lg text-muted hover:bg-pale hover:text-ink lg:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav
          aria-label="Main navigation"
          className="min-h-0 flex-1 touch-pan-y space-y-5 overflow-y-auto overscroll-contain [scrollbar-width:none]"
        >
          {filteredNav.map(([section, items]) => (
            <div key={section}>
              <div className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-widest text-muted">{section}</div>
              <div className="space-y-0.5">
                {items.map(([label, Icon]) => {
                  const active = page === label || (label === 'Tasks & Events' && (page === 'Tasks' || page === 'Events'));
                  const isTasksEvents = label === 'Tasks & Events';
                  const badge = getBadge(label, counts, coursesCount);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => go(isTasksEvents ? 'Events' : label)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs font-medium transition ${
                        active ? 'bg-mint font-bold text-brand' : 'text-ink/75 hover:bg-pale hover:text-ink'
                      }`}
                    >
                      <Icon size={16} className={active ? 'text-brand' : 'text-muted'} />
                      <span className="min-w-0 flex-1 break-words">{label}</span>
                      {badge && (
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}>{badge.val}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-3 shrink-0 space-y-2.5 pt-2">
          <div className="flex items-center gap-2.5 rounded-xl border border-line bg-pale p-2.5">
            <div
              className={`size-2 shrink-0 rounded-full ${
                sync === 'All changes saved'
                  ? 'bg-[#3b8063] ring-4 ring-mint'
                  : sync === 'Could not save'
                    ? 'bg-danger ring-4 ring-danger/15'
                    : 'bg-gold ring-4 ring-[#f8f1e5]'
              }`}
            />
            <div className="min-w-0 flex-1">
              <b className="block break-words text-[11px] font-semibold text-ink">{sync}</b>
              <span className="block break-words text-[10px] text-muted">
                {pendingSaves > 0
                  ? `${pendingSaves} change(s) saving…`
                  : sync === 'All changes saved'
                    ? lastSyncAt
                      ? `Connected · synced ${new Date(lastSyncAt).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })}`
                      : 'Connected online'
                    : 'Saved on this device'}
              </span>
            </div>
            <button
              type="button"
              title="Recent changes"
              aria-label="Recent changes"
              onClick={() => setHistoryOpen(true)}
              className="grid size-7 shrink-0 place-items-center rounded-lg text-muted hover:bg-mint hover:text-brand"
            >
              <History size={14} />
            </button>
          </div>

          <div className="flex items-center gap-2.5 border-t border-line px-1 pt-2.5">
            <div className="grid size-8 shrink-0 place-items-center rounded-full bg-mint text-xs font-bold text-brand">
              {userDisplayName[0]?.toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <b className="block break-words text-xs font-semibold text-ink">{userDisplayName}</b>
              <span className="block break-all text-[10px] text-muted">{email || 'Administrator'}</span>
            </div>
            {authUser ? (
              <button
                type="button"
                title="Sign out"
                onClick={() => backend?.auth.signOut()}
                className="grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-pale hover:text-danger"
              >
                <LogOut size={15} />
              </button>
            ) : backend ? (
              <button
                type="button"
                title="Sign in"
                onClick={enterLogin}
                className="grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-pale hover:text-brand"
              >
                <LogIn size={15} />
              </button>
            ) : null}
          </div>
        </div>
      </aside>

      {mobileMenu && (
        <div
          className="fixed inset-0 z-20 touch-none bg-ink/30 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}
    </>
  );
});

function getBadge(label, counts, coursesCount) {
  if (label === 'Enrollment Intake' && counts.intakeCount > 0) {
    return { val: counts.intakeCount, cls: 'bg-pale text-muted' };
  }
  if (label === 'Attendance' && counts.pendingCount > 0) {
    return { val: counts.pendingCount, cls: 'bg-[#f8f1e5] text-gold' };
  }
  if (label === 'Tasks' && counts.openTasksCount > 0) {
    return { val: counts.openTasksCount, cls: 'bg-mint text-brand' };
  }
  if (label === 'Events' && counts.todayEventsCount > 0) {
    return { val: counts.todayEventsCount, cls: 'bg-[#edf2f2] text-brand-2' };
  }
  if (label === 'Issues' && counts.scheduleConflicts > 0) {
    return { val: counts.scheduleConflicts, cls: 'bg-danger/10 text-danger' };
  }
  if (label === 'Follow-ups' && counts.followUpTotal > 0) {
    return { val: counts.followUpTotal, cls: 'bg-[#f8f1e5] text-gold' };
  }
  if (label === 'Demos' && counts.pendingDemosCount > 0) {
    return { val: counts.pendingDemosCount, cls: 'bg-[#f8f1e5] text-gold' };
  }
  if (label === 'Courses') {
    return { val: coursesCount, cls: 'bg-pale text-muted' };
  }
  if (label === 'Lead Messages' && counts.newLeadsCount > 0) {
    return { val: counts.newLeadsCount, cls: 'bg-mint text-brand' };
  }
  return null;
}

export default Sidebar;
