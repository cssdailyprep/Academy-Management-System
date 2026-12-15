---
description: Enforce all project rules and user-defined system requirements from AGENTS.md
alwaysApply: true
---

<!-- AUTO-SYNCED FROM AGENTS.md — Do not edit directly. Update AGENTS.md and run `npm run sync:rules`. -->

# SYB Hedayat Academy Desk — Master Rules & System Requirements

## 0. Mandatory AI Operating Contract (Read First)

- **Single Source of Truth**: `AGENTS.md` is the authoritative specification for all project rules, coding standards, and user-defined system requirements across **every AI assistant** (Antigravity, Claude Code, Cursor, Codex, GitHub Copilot, Gemini CLI, OpenCode, Trae, Devin, Windsurf, etc.).
- **Strict Adherence**: Every rule and requirement in this document is **mandatory** during all development, refactoring, UI changes, and bug fixes.
- **Immutability Until Changed by User**: Never silently ignore, weaken, bypass, or delete a requirement; every rule stays in effect until the user explicitly changes it.
- **Conflict Handling**: If a new user request conflicts with an existing rule in `AGENTS.md`, stop and notify the user before proceeding, asking whether to update the rule or follow the existing one.
- **Living Document Maintenance & Automatic Multi-AI Sync**: Whenever the user asks to add, edit, or remove a rule or requirement, update `AGENTS.md` directly in the appropriate section (adding subsections as needed), keep entries concise and testable, append a dated entry to **Section 8 (Change Log)**, and **immediately run `npm run sync:rules`** (without waiting for the user to ask) so every AI tool's rule file stays 100% synced:
  - `AGENTS.md` — Master file (Antigravity, Devin, OpenCode, Codex, Windsurf)
  - `CLAUDE.md` — Claude Code (full synced copy)
  - `GEMINI.md` — Gemini CLI (full synced copy)
  - `.github/copilot-instructions.md` — GitHub Copilot (full synced copy)
  - `.cursor/rules/project-rules.mdc` — Cursor (`alwaysApply: true` + full synced copy)
  - `.trae/rules/project_rules.md` — Trae IDE (`alwaysApply: true` + full synced copy)
  - `opencode.json` — OpenCode config (`instructions` referencing `AGENTS.md` and any split `docs/rules/*.md` files)
  If `npm run sync:rules` cannot be run in an environment, update all listed target files directly so they remain identical to `AGENTS.md`.
- **Size Management**: Keep `AGENTS.md` under **15 KB** so it always fits cleanly inside **Devin's 16 KiB** auto-load limit as well as Antigravity's 24 KB limit. If it approaches 15 KB, split detailed domain specs into `docs/rules/<topic>.md`, reference them from `AGENTS.md` with a mandatory instruction to read them before editing related code, and run `npm run sync:rules` so `opencode.json` includes them automatically.
- **Proactive Engineering Care**: While implementing requirements, cover data validation, edge cases (loading/empty/error), auth/security, responsiveness, regressions, and verify the build (`npm run build`).
- **Mandatory SYB Agent Capability Parity**: After **every** new feature, rule, field, or improvement, update the SYB Agent (`src/lib/aiEngine.js`) in the same change with snapshot visibility, clear prompt instructions, and real executable actions (`describeAiAction` + `executeAiAction`), and verify them — so the AI can actually perform every task and never says "done" for an unsupported or unapplied action.

---

## 1. Project Baseline & Tech Stack

- **Application**: `syb-hedayat-academy-desk` (React + Vite SPA)
- **Frontend**: React 18 (`react`, `react-dom` `^18.3.1`), Vite 6 (`vite` `^6.0.7`, `@vitejs/plugin-react` `^4.3.4`)
- **Styling**: Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/vite` `^4.3.5`)
- **Backend / Database / Auth**: Supabase (`@supabase/supabase-js` `^2.57.0`)
- **Icons**: Lucide React (`lucide-react` `^0.468.0`)
- **Spreadsheets**: SheetJS (`xlsx` `^0.18.5`)

---

## 2. System Vision & Core Requirements

_(No custom system requirements added yet. Add entries here whenever the user defines how the system should work.)_

---

## 3. Modules, Features & Business Logic

### 3.1 SYB Agent (AI Chat Panel)

- The agent is the admin's operations assistant with full database CRUD rights, applying confirmed changes in real time. Never show database-audit/sync-audit suggestions, prompts, or buttons to the admin.
- Welcome cards, follow-up pills, and quick actions suggest admin tasks: pending fees, follow-ups, adding demos, and today's/week's schedule.
- Model routing: `meta/muse-ember-1.1` (Muse) is the default and is tried first; free ZenMux models auto-switch silently in order when one fails. Never display model names, badges, or a selector in the UI.
- Do not display tab/section pickers (`Add tab`, `Focus section`) in the chat composer; the agent reads academy context automatically.
- Always show transparent live thinking progress (step-by-step activity and streamed reasoning) while the agent works.
- Always name students, demos, leads, and teachers properly in replies and summaries - never by roll number/ID or vague "this student/demo". Sent prompts must be copyable and editable without undoing saved changes.
- **Capability Parity & Honest Execution**: Keep the SYB Agent synced with every app feature (snapshot fields, rules, and executable actions). Never claim a change is "done" unless a real supported action was prepared and applied; if unavailable or invalid, state that clearly.
- **Goal Mode (`goalEngine.js`)**: Selecting `Goal` runs an unstoppable closed-loop workflow: retries across outages/errors, auto-resumes on reconnect/reload, applies edits directly with 1-click Undo (signed-in users only; read-only when signed out), verifies live records + fresh snapshot, and auto-fixes gaps.
- The chat panel opens in `compact` layout by default (a user-chosen size persists); responsiveness must hold from 320px phones to full screen.
- **Minimize (not just close)**: The SYB Agent header has both a Minimize ("−") button and Close ("×"). Minimize shrinks the panel to a small bottom bar (status text such as "Goal running…" / "Working…", Restore "⌃", Close "×") while the chat stays mounted, so a running reply/goal keeps streaming visibly and the draft text, scroll position, and chosen panel size are preserved. Restore returns to the previous size; Close fully hides the panel back to the floating "SYB Agent" button. `⌘J`/`Ctrl+J` toggles open → minimized → restored. Minimize is UI-only — no SYB Agent snapshot/prompt/action change needed, and minimize never stops a running reply or goal.

### 3.2 Events & Calendar

- Today's Events always include regular classes, demos, and academy events by default (`classes` enabled), with no manual events.

### 3.3 Teacher Schedule & Conflict Prevention

> **Detailed Spec**: Read [academy-operations.md](docs/rules/academy-operations.md) before editing scheduling, payouts, payment, or sync logic.

- **Strict No-Overlap + 1-Hour Buffer**: Every booking (regular class, demo, coverup) reserves `max(actualDuration, 60)` minutes from start time. Block overlapping bookings for the same teacher across all days of a student's weekly schedule.
- **Teacher Weekly Working Hours (Per-Day)**: Each teacher can save per-weekday working hours (`weeklyHours`: `{from,to}` PKT per day, `null` = day off; unset day = flexible) edited in the teacher form (free-text like "Mon 3–7 PM, other days 6–10 PM" auto-parses too). Demos, regular classes, coverups, slots and enrollments outside a teacher's saved hours for that weekday are blocked (full 1-hour window must fit); teachers without saved hours stay unrestricted. A student may run at different times on different weekdays (`dayTimes`) synced into their weekly slots. Existing bookings outside hours are never deleted — they appear in **Issues → Outside Teacher Hours** (plus page banners) for admin review/edit.
- **Single Demo-Only Spare-Slot Exception**: Strictly for demos (never regular enrollments or coverup classes), if a regular student is absent on that date, mark them `Absent` or `Excused` first before assigning the demo.
- **Coverup Classes**: Any regular class that was **not conducted** for any reason — student `Absent`/`Excused`, teacher `Absent`/`Excused`, both `Present` but marked Not Conducted, mixed marks, or a past class still unmarked (never cancelled, future, demo, or coverup classes) — can be rescheduled as a Coverup Class (`isCoverupEligible` in `syncEngine.js`), links bi-directionally (`makeupForDate`), blocks duplicate active coverups per missed date, needs a free 1-hour teacher window, and syncs across Attendance, Schedule, Calendar, and Teacher Payouts.
- **Joining-Date Attendance Start**: Enrolled attendance/class tracking starts exactly on the joining date. Every not-conducted class from then on can be rescheduled as a Coverup Class and auto-opens a coverup task in **Tasks**.
- **Student Attendance Calendar**: Clicking any student opens a monthly calendar marking Present, Absent, Excused, Coverup, and Pending days with off-days disabled, day-click class/teacher details, inline marking, and 1-click coverup scheduling.
- **Related Students & Shared-Class Exception**: Record `relatedTo`/`relationType`. Separate-study siblings require different teachers or 1-hour apart slots; sharing the same teacher at the exact same start time requires `studyTogether`, `relationNotes` (or `notes`), and explicit admin confirmation (`sharedConfirmed`).
- **Issues Tab**: Lists existing overlaps (excluding `Absent`/`Excused`-freed demo slots) with direct Edit and attendance actions.

### 3.4 Teacher Payouts, Conducted Classes & Punctuality

- **Conducted Regular & Coverup Classes Only**: Pay counts only conducted non-demo classes (`!cancelled`, `studentMark === 'Present'`, `teacherMark === 'Present'`, `conducted !== false`). Teacher attendance alone is not payable; demos are unpaid; it tracks punctuality only.
- **Dedicated `Teacher Payouts` Page**: Shows payable conducted classes, non-conducted classes, unpaid demos, punctuality %, breakdown, month/all-time filter, and `.xlsx` export.
- **Teachers List — No Staff ID; Students & Classes Counts**: The Teachers page never shows a teacher's Staff ID (no column, nothing under the teacher name) — instead it shows assigned-student and weekly-class counts, sortable by both. The field stays in records/forms/imports only.
- **No Horizontal Scroll Anywhere — Wrap, Never Cut**: No page, table, card, modal, chat message, or shell element scrolls sideways (zero `overflow-x-auto` in `src/`, no `truncate` on data text, no `whitespace-nowrap` forcing width). Long values (subjects, course, teacher, Zoom/meeting links, emails, names, IBANs) **wrap** in-cell/phone cards with `break-words`/`break-all` so the full text stays visible — data is never cut or hidden; `CopyChip` copies the full value in one click, and the Records mobile cards show every field (course, teacher, subjects/Zoom, plan, payment, phone/email, dates) in a labelled block. `html`/`body` use `overflow-x: clip` in `style.css` as a safety net. Desktop uses fixed-layout tables in `overflow-hidden` with `align-top` cells; phones (from 320px) use stacked cards instead of tables.
- **Teachers List Hover Previews**: Hovering (or focusing) the Students count shows that teacher's assigned students with courses; the Weekly Classes count shows classes grouped by weekday with student + PKT/GMT time; Subjects shows the full "can teach" list (plus languages). Cards render via portal (`TeacherCellTip` in `RecordsPage`) so table cell clipping never cuts them.
- **Teacher Detail — Assigned Students & Classes (Synced)**: Opening a teacher shows their synced assigned students (Enrolled students with that teacher ∪ students in their weekly classes) with course/plan/payment and a search box; every student is clickable into their full student details. It also lists their weekly classes grouped by day (clickable to the student) and upcoming demos, all derived live via `getTeacherStudentsAndClasses` so edits elsewhere stay synced.

### 3.5 Demo Status, Follow-ups, Enrollment Payment Gate & Pending Tasks

- Maintain every demo's status (past `Scheduled` demos auto-create follow-up tasks).
- **Payment Gate & Follow-ups**: Unpaid committed or post-demo students (`payment` not `Paid`/`Free`) stay in **`Follow-ups`** (`status: 'Follow-up'`), never active `Enrolled` Students, avoiding missing-teacher/timing tasks. Unpaid students with no active classes are flagged there for 1-click move or payment confirmation.
- Personal email is optional on demos/follow-ups but **required for enrolled students**: enrollment proceeds, a `Medium` priority task (never `Urgent`) opens in Tasks and clears only after the email is added. Student details offer quick copy.
- Fee, `paymentAmount`, `plan`, and `days` are optional on demos/follow-ups but mandatory (with `Paid`/`Free`) once `Enrolled` - missing items auto-create and auto-complete tasks in **Tasks**.
- **Demo Date Filters & View-Only Links**: Demos has instant **Today** (date = today PKT), **Tomorrow** (date = tomorrow PKT), and **Upcoming** (date after today; cancelled still shown) filters beside Pending/Past/Enrolled/Cancelled. `Copy Demo Link` copies `#demos?status=…&when=today|tomorrow|upcoming&q=…` synced to the URL; opening it signed-out shows only those demos view-only (no login, no edits, no other sections) via `GET /api/demo-view`, which returns a demo-only projection (never fees/payments/notes/emails) using the server-only `SUPABASE_SERVICE_ROLE_KEY` — RLS stays signed-in only unless the optional anon-read fallback in `supabase/demo-view-policy.sql` is deliberately applied.

- **Lead Messages (New-Lead WhatsApp Copy-Paste)**: Sidebar page under Admissions & Students (`Lead Messages`, `admissions` permission) for messaging new leads: pick a lead (new leads listed first, sidebar badge + page banner count those awaiting a first message), tick **Greeting**, **Course info**, **Free demo booking details**, and **Payment info** (monthly fee plans), then preview/edit one combined WhatsApp message and copy it whole in one click, copy any single part on its own, or open WhatsApp prefilled. Templates live in `src/lib/leadMessages.js` (fee lines derived from `ACADEMY_FEE_PLANS`); SYB Agent snapshot/prompt + `prepare_lead_message` copy action stay synced.
- **Student Links (Games & Practice Links for Students)**: Sidebar page under Admissions & Students (`Student Links`, visible to signed-in team; adding/editing/removing needs `attendance`) holding shareable links (Wordwall games etc.) sent to students: three starter Wordwall links show until staff save their own list in `data.studentLinks` (synced + 3-way merged like other collections); search + group filters, and per link **Copy link**, **Copy message**, **Open**, and **WhatsApp**. SYB Agent snapshot/prompt + `add_student_link` / `share_student_link` (any signed-in role) / `delete_student_link` stay synced — the agent must never invent a link URL.

### 3.6 Payment Details, Fee Plans & Quick Share

- **Standard Fee Plans**: `2 days a week = 3,000 PKR/month`, `3 days a week = 4,000 PKR/month`, `4 days a week = 5,000 PKR/month`, `5 days a week = 6,000 PKR/month` (auto-suggested on plan/day selection).
- **Dedicated `Payment Details` Page**: Displays the HBL QR code, bank details (title `Shaheryaar`, account `53117000249203`, IBAN `PK53HABB0053117000249203`, branch `IBB LAKE CITY BR, LHR`), and a plain-text **Quick Share** generator (no links) for fee plans and bank details.

### 3.7 Zoom Integration

> **Detailed Spec**: Read [zoom-integration.md](docs/rules/zoom-integration.md) before editing Zoom, meeting, webhook, or auto-attendance code.

- Manage Zoom meetings from the app and SYB Agent (create/invite/share links on WhatsApp); auto-mark attendance only when teacher and student both join a system meeting for 5+ minutes, never for classes hosted directly on Zoom outside the system.

---

## 4. Roles, Permissions & Security

- Never commit secrets, API keys, service-role tokens, or `.env.local` values into source code or version control.
- Respect authentication boundaries and Supabase Row-Level Security (RLS) policies; never bypass access or permission checks in client code.
- **Login-Only Access — No Direct-Link Entry**: Without an authorized sign-in there is NO app access at all: no Preview mode, no signed-out demo-view, no data from a direct/copied link. `src/main.jsx` renders only `LoginScreen` whenever there is no authorized user (demo-link hashes merely prefill Demos filters for after sign-in). `/api/demo-view` likewise requires a valid session of an Active academy member (401 otherwise). A Supabase Auth account alone is not enough: the user must have an **Active** `academy_members` row (`isAuthorizedMember`) — non-members and Disabled/Invited accounts are signed out to the login screen with a plain message, and the member check shows a neutral "Checking your access…" state so no data flashes first. Password recovery (`PASSWORD_RECOVERY`) is the only signed-out exception and shows only the set-password screen.
- **Signed-Out AI Limit**: The SYB Agent allows at most **10 requests per minute** for a visitor who is not signed in, with a clear wait message when the limit is reached; signed-in team members are not rate-limited. When a signed-out or view-only user asks for a change, the agent must say they lack access instead of silently dropping the request. (Signed-out visitors normally only reach the login screen, so this is defense-in-depth.)
- **Role-Based Access — AI, UI & Database (3 layers)**: Every signed-in role may only see/do what its permissions allow, enforced in the UI, the SYB Agent, the APIs and RLS — never rely on hiding alone.
  - **Roles**: `Admin` (full + staff/backups/delete), `Manager` (operations incl. finance/Zoom, no delete/backups), `Attendance` (attendance + tasks/events only), `Teacher` (teacher login: attendance + tasks/events only, same preset as Attendance), `Viewer` (view-only: read/copy, no writes at all). Signed-out visitors get only the login screen. Roles are changeable any time by an Admin on **Staff Access** (`updateStaffMember` → `functions/api/members.js` PATCH → `academy_members` upsert + Auth `user_metadata` role/permissions; rank guards prevent touching equal/higher admins or oneself). Manager/Attendance/Teacher keep per-member capability toggles (`src/lib/permissions.js`, mirrored in `functions/api/members.js`).
  - **UI hiding**: Sidebar, mobile bottom bar and page bodies hide pages the role cannot access (`PAGE_PERMISSION_MAP` + `canMemberViewPage`): `Teacher Payouts` + `Payment Details` need `finance`; `Staff Access` + `Settings` are Admin-only; WhatsApp pages need `messaging`; Zoom pages need `teachers`; `Courses` needs any write permission. `go()` blocks disallowed pages even via hash/deep links. In-page mutating buttons (attendance marks, schedule edits, task/event CRUD, follow-up/payment actions, course admin, payment-info copy, weekly-hours edit, Quick Add items) check their section permission (`can('attendance'|'admissions'|'students'|'teachers'|'finance'|'messaging')`), not just overall `canEdit`.
  - **SYB Agent**: `executeAiAction(action, data, member, hasCloudAuth)` refuses any (sub-)action outside the role (`AI_ACTION_PERMISSION_MAP` in `permissions.js`) in Normal and Goal Mode; side effects (WhatsApp/Zoom) check `messaging`/`teachers`; the system prompt carries the signed-in role's permission list and the agent must politely refuse out-of-role requests instead of preparing them. Viewer/Guest get a plain-language access note; nothing is silently dropped or claimed done.
  - **Server**: Zoom mutations require a valid token of an active Admin/Manager (or a `teachers` permission) member (`requireZoomUser` in `functions/api/zoom.js`; connect/disconnect stay Admin-only); the AI API enforces the signed-out 10/min limit server-side per IP and never rate-limits valid signed-in tokens. RLS (`supabase/role-rls.sql`, run in SQL Editor): `academy_state` SELECT only for Active members (any role), writes only for active non-Viewer members; `academy_members` SELECT only for Active members, writes Admin-only; `zoom_events` SELECT Active-only. Deliberately NO anon policies — signed-out visitors get nothing from the database (`supabase/demo-view-policy.sql` is deprecated, never run it). Until that SQL is run, app+API gates still apply.
  - **View-Only**: Viewer members see no add/edit/delete controls anywhere (Quick Add hidden, edit buttons hidden, AI read-only). Signed-out visitors see only the login screen.
  - **Read-Only Never Sees Course / Payment / Lead-Message Content**: Read-only members (`isReadOnlyMember`: Viewer, disabled, or any member with zero write permissions) must never see Course details, Payment Details, or Lead Messages — not the pages/nav/badges, not the Dashboard "Browse & share courses" card, not command-palette course results, not hover-preview Course/Plan/Payment rows (`EntityHover` `hideCommercial`), not "Payment Info"/"Copy Payment Info" buttons (RecordDetail + Follow-ups, `finance`-gated), and not in the SYB Agent snapshot/prompt (`courseCatalog`, fee plans/bank details and `leadMessages` templates are omitted and the prompt bullets become hidden-notices). `Courses` page visibility is gated on the `students` permission (not any-write), so Attendance/Teacher logins don't see course details either; `go()` still blocks deep links.

---

## 5. Database & Data Integrity Rules

- **Pure & Transparent Cross-System Synchronization**: Any create, update, attendance mark, or delete in one section (`Students`, `Demos`, `Enrollment Intake`, `Schedule`, `Attendance`, `Teachers`, `Leads`, `Zoom Accounts`, `Tasks`, `Events`) must synchronously propagate to all linked sections, derived views, and auto-tasks in one atomic update so the entire desk stays 100% consistent.
- **Database-Only CRUD — localStorage Never Stores Academy Data**: The shared Supabase database (`academy_state`) is the ONLY store for academy records. `localStorage` must never be used to load, update or persist academy data (no `syb_academy_v1` read/write, no cloud-base snapshot in storage — the optimistic-concurrency base lives in memory only, `cloudBaseRef`). Every create/update/delete (UI and SYB Agent alike) mutates in-memory state and saves to the database through the single debounced `queueCloudSave`/`writeCloud` path with optimistic concurrency; if a save fails, the view **rolls back** to the last verified database payload (with a clear toast) instead of keeping a local-only copy — the database always wins. On load, the shared copy is fetched from the database (known-base 3-way merge only within the session; no common base → shared copy wins, device-only copy downloaded as backup, never uploaded). UI-only preferences (chat layout, AI mode, palette recents, records/attendance view state) may still use localStorage — they are not academy data and must never affect records. Seed data is only the first-publish fallback for an empty database. No record/action change — SYB Agent prompt carries the same rule.

---

## 6. UI / UX & Design Rules

### 6.1 Styling: Tailwind CSS v4 only

- Style everything with **Tailwind CSS v4 utility classes**. This includes new pages, components, and one-off tweaks.
- **No custom CSS.** Do not add classes, selectors, or rules to `src/style.css` or any other stylesheet, and do not create new stylesheets.
- `src/style.css` may only contain: the Google Fonts import, `@import "tailwindcss"`, the `@theme` design tokens, and a minimal `@layer base` (e.g. a body default). Component/element styling belongs in JSX classNames.
- Prefer the theme tokens defined in `@theme` over hard-coded hex values:
  `bg-brand`, `bg-brand-2`, `bg-mint`, `border-line`, `text-muted`, `text-ink`, `bg-pale`, `text-gold`, `text-danger`, `font-display`.
- Use built-in utilities and variants instead of hand-written CSS: `hover:`, `focus:`, `disabled:`, `sm:`, `md:`, `max-[650px]:`, etc.
- Avoid arbitrary values (`text-[13px]`, `bg-[#123456]`) when a token or standard utility already covers the need.
- Inline `style` is only allowed for values that must be computed at runtime (e.g. dynamic widths or data-driven colors).
- The sign-in page (`function LoginScreen` in `src/main.jsx`) is the reference implementation of this style.

### 6.2 Layout, UX & Interaction Rules

- Use plain, non-technical academy-administration English everywhere in UI copy (e.g. `Dashboard`, `Enrollment Intake`, `Staff Access`, `Weekly Classes`, `Board View`, `Reminders`, `Save Backup`). Never expose developer, database, or technical jargon (`JSON`, `dataset`, `database audit`, `sync fixes`, `Kanban`, `layers`, `modules`, `tables`, `templates`, `slots`) to academy admins.
- **Scrollable Modals, Drawers & Sticky Panels**: Every modal (`ModalShell`), slide-over drawer (`SlideOverDrawer`), sticky panel, and popover must use viewport-bounded flex heights (`flex-col`, `shrink-0` header/footer, `min-h-0 flex-1 overflow-y-auto overscroll-contain`), never put `overflow-hidden` on a `sticky` ancestor (use `overflow-clip`), clear floating controls, and lock `html`/`body` scroll (`useBodyScrollLock`, `position: fixed` on `body`) when a full-screen overlay or mobile sidebar is open.
- **Quick Access & Cross-Entity Linking**: Keep `+ Quick Add` visible in the top bar on all screen sizes, provide the mobile bottom quick-nav bar (`Home`, `Attendance`, `Students`, `Tasks`, `Menu`) below `lg`, keep `RecordDetail` actions compact, and make related entities (students, teachers, demos, Zoom accounts, schedules, tasks) clickable across views.
- **Hover Preview + Click-to-Modal Quick View (Students, Demos & Teachers)**: Hovering any student, demo, or teacher name anywhere (lists, Schedule, Attendance, Dashboard, Follow-ups, Tasks, Events, Issues, Teacher Payouts, and inside detail views) shows a small preview card with key facts — age, course, teacher, timing, plan, payment, subjects — so the full detail doesn't need opening for a quick glance. Clicking the name opens the full `RecordDetail` in a modal (`ModalShell`, quick view) on the same page via `EntityHover` + `onOpenQuickView` in `main.jsx`; records pages also open the same modal from row clicks. Touch devices skip hover and tap straight to the modal.
- **Demos List — No ID Under Name, Course Shown, Teacher 2 in Detail Only**: The Demos list never shows the demo/student ID under the student name (age shows there instead when saved). The list has a sortable **Course** column; **Teacher 2** (`backup2`) is not a list column — it appears only in the demo detail modal (backup sequence, fields, and hover preview).
- **Page-Level Pending Issue Banners**: Every page displays a top contextual alert banner (`PageIssueBanner` via `getPagePendingIssues`) whenever that page has pending items or issues, with direct `Fix` buttons jumping to the exact record, modal, date, or tab (and stays hidden when clear).

---

## 7. Engineering, Code Quality & Verification Standards

- Preserve existing working functionality unless explicitly asked to change or remove it.
- Handle loading, empty, and error states gracefully across all UI flows and async operations.
- Keep code modular, readable, and consistent with existing project patterns; avoid duplicating logic.
- Run `npm run build` after code changes to verify there are no syntax or build errors before reporting completion.
- Verify SYB Agent capability parity (snapshot visibility, prompt guidance, `describeAiAction` + `executeAiAction`) whenever adding or modifying features or workflows.

---

## 8. Change Log

- **2026-12-15**: Login-only, authorized-only, database-only access: removed Preview mode and signed-out demo-view (direct/copied links now land on the login screen; `/api/demo-view` requires an Active member session, `supabase/demo-view-policy.sql` deprecated); signed-in users without an Active `academy_members` row (or Disabled) are signed out to login (`isAuthorizedMember` + "Checking your access…" state, no data flash); academy data no longer reads/writes localStorage (`syb_academy_v1`/`syb_cloud_base_v1` gone, in-memory base only) and failed saves roll back to the last verified database payload, so every CRUD goes to Supabase `academy_state` as the single truth; RLS (`supabase/role-rls.sql`) now gates SELECT to Active members and writes to active non-Viewers, no anon access; roles remain Admin-changeable any time via Staff Access → members API. AGENTS.md Sections 4–5 updated; rules synced; build verified. **Action for Admin: run `supabase/role-rls.sql` in the Supabase SQL Editor.**
- **2026-12-15**: Read-only members (`isReadOnlyMember` in `permissions.js`: Viewer, signed-out/Preview, disabled, or zero-write-permission members) now never see Course details, Payment Details, or Lead Messages anywhere: `Courses` page gate changed from any-write to the `students` permission (Attendance/Teacher no longer see it either), Payment Details/Lead Messages double-gated read-only in nav + page body + palette, Dashboard course card, command-palette course results, hover-preview Course/Plan/Payment rows, Follow-ups "Copy Payment Info", and the SYB Agent snapshot/prompt (courseCatalog, fee plans/bank details, lead templates omitted for hidden roles). Build + gate sanity verified; rules synced.
- **2026-12-15**: Shared database is now the single source of truth: removed the "Two different copies" banner and its device-vs-online choice (`syncDecision` flow in `src/main.jsx`). On sign-in, when this device has no common base with the shared copy, the shared copy now wins automatically and the device-only copy is downloaded as a backup file instead of asking the admin to choose or offering to upload it. Known-base 3-way merges, optimistic-concurrency saves, realtime updates, and first-publish into an empty database are unchanged; "This device only" / "Not saved online" retry banners stay. SYB Agent prompt synced with the single-source-of-truth rule (no snapshot/record/action change).
- **2026-12-15**: New **Student Links** sidebar page for student game/practice links (Wordwall etc.): three starter links show by default, staff save their own team-shared list (`data.studentLinks`, synced/merged, `attendance` to manage, copy/share for all signed-in), with search/group filters and per-link Copy link / Copy message / Open / WhatsApp; SYB Agent snapshot/prompt + `add_student_link` / `share_student_link` / `delete_student_link` synced (agent never invents a URL).
- **2026-12-15**: New **Lead Messages** sidebar page (Admissions & Students, `admissions`-gated) for new-lead WhatsApp messages: pick a new lead, tick Greeting / Course info / Free demo booking details / Payment info, preview & edit one combined message, copy it whole or copy any single part, or open WhatsApp prefilled (`src/lib/leadMessages.js`, fees from `ACADEMY_FEE_PLANS`); sidebar badge + page banner count new leads awaiting a first message; SYB Agent snapshot/prompt + `prepare_lead_message` copy action synced.
- **2026-12-15**: App-wide responsive wrap pass: every desktop table (Records, Attendance, Schedule, Teacher Payouts, demo-view, summary views) and card/list now wraps long text (`break-words`/`break-all`) instead of truncating — zero `truncate`/`overflow-x-auto` remains in `src/` (grep-verified), `html`/`body` clip horizontal overflow as a safety net, and Records mobile cards show every field in a labelled block. Shared `Button`/`Badge`/`CopyChip`/`StatCard`/`Card` also wrap. Chat tables/code wrap too. UI-only — no data/schema/AI-action change; synced all AI rules.
- **2026-12-14**: Shared-database sync hardened after work done on one device did not appear on another. Saves now use optimistic concurrency (compare the shared `updated_at`, merge on conflict instead of overwriting), a failed read never replaces the online copy with local data, signing in merges this device's changes instead of discarding them, a stored base snapshot enables 3-way merges, pending saves flush on tab close/reconnect, and a page banner shows "Not saved online", "This device only" and "Two different copies" states with a choice. Realtime publication added to `supabase/schema.sql`. No record/field change - SYB Agent actions unchanged.

- **2026-12-14**: No horizontal scroll in desktop tables (fixed layout + truncation with `title`, `CopyChip` for Zoom/emails) across Records, Attendance, Schedule, Teacher Payouts and the demo-view table; Events month grid no longer forces a min width. Teachers list gained hover previews on the Students count (assigned students + courses), Weekly Classes count (classes by weekday with times), and Subjects ("can teach" list + languages) via portal `TeacherCellTip`. UI-only — no data/schema/AI-action change; synced all AI rules.
- **2026-12-14**: Coverup rescheduling widened: **any** Not Conducted regular class (student/teacher Absent/Excused, both Present but marked Not Conducted, mixed marks, or past unmarked; never cancelled/future/demo/coverup) now offers Schedule Coverup in Attendance + Student Attendance Calendar, the Coverups ledger/tasks count it (`isCoverupEligible`/`coverupReasonFor`), and SYB Agent snapshot/prompt synced. Conducted/payable rules unchanged.
- **2026-12-14**: Fixed duplicate minimized SYB Agent bar: removed the extra status bar rendered in `main.jsx` so minimizing shows a single bar (the panel's own header).
- **2026-12-14**: UX batch 1+2: toasts gained success/error/warning/info kinds (auto-detected, stacked max 3, retry where supported); record forms show Saving busy state, discard-unsaved warning (`RecordFormModal`), and phone/email/fee/time hints; attendance shows marked-progress bar + Next Pending jump, persists date/view/search/teacher, and confirms Mark All; deletes toast the record name and bulk delete needs a confirm modal (`RecordsPage`); Demos sidebar badge counts unassigned/past-Scheduled demos; records filters/sort/page/page-size persist per table with Clear Filters; auth + demo-view loading use skeleton rows (`TableSkeleton`); Ctrl+K palette shows meaningful sub-text (no raw ID), remembers Recently Viewed, and `?` opens a shortcuts help panel; copy-page-link now reports failure; attendance mark buttons carry aria-labels. UI-only — no data/schema/AI-action change.
- Older entries are archived in [docs/change-log.md](docs/change-log.md).
- **2026-12-14**: Role-based access hardened end-to-end: added `Teacher` role (attendance/tasks preset, synced client + `members.js`); central `PAGE_PERMISSION_MAP`/`AI_ACTION_PERMISSION_MAP` in `permissions.js` drive nav/page/mobile-bar hiding, `go()` deep-link guard, per-page button gates, Quick Add filtering, and per-action SYB Agent refusal (Normal + Goal + side effects, prompt carries the role's permission list); Zoom API now verifies caller role on every mutation and AI API enforces signed-out 10/min server-side; new `supabase/role-rls.sql` restricts DB writes to active non-Viewer members (Admin-only staff directory). AGENTS.md Section 4 + this log updated; run `npm run sync:rules`.
- **2026-12-14**: Teacher weekly working hours are now a synced, per-day system: teachers save weekday hours (e.g. Sumaira Mon 3–7 PM, Tue–Sun 6–10 PM) in their form; demo/regular/coverup/enrollment booking blocks outside those hours, existing outside-hours bookings surface in Issues → Outside Teacher Hours for review, students support per-day class times (`dayTimes`), and SYB Agent snapshot/prompt/rules synced.
- **2026-12-14**: Fixed signed-in users being told to sign in: demo view-only links turned Preview on without an auth check and never cleared it on sign-in. Sign-in now auto-clears Preview, the Preview banner only shows signed-out, and all Sign-in buttons use `enterLogin()` (also strips demo hash params).
- **2026-12-14**: Demos/Students/Teachers names now have hover quick-preview (age, course, teacher, timing, payment, subjects) and click-to-open detail modal everywhere (`EntityHover` + `onOpenQuickView`); `RecordDetail` now opens as a modal on all pages. Demos list hides the ID under the student name (age shows instead), has a sortable Course column, and Teacher 2 moved out of the list into the demo detail modal/hover preview only. SYB Agent snapshot/prompt synced for age/backup fields.
- **2026-12-14**: SYB Agent panel gained a Minimize ("−") button beside Close ("×"): minimizing shrinks it to a bottom status bar (chat stays mounted, running replies/goals keep working, draft/scroll/size preserved) with Restore and Close; `⌘J`/`Ctrl+J` toggles open → minimized → restored; synced all AI rules.
- **2026-12-14**: Teachers page no longer shows Staff ID (shows students/weekly-class counts instead); teacher detail now lists synced assigned students (clickable), weekly classes by day, and upcoming demos via `getTeacherStudentsAndClasses`; SYB Agent snapshot/prompt synced.
- **2026-12-14**: Demos Today/Tomorrow/Upcoming instant filters + copyable view-only demo links (`#/demos?when=…`) that open signed-out with the same filters via server-filtered `/api/demo-view` (demo fields only, service-role read, RLS unchanged); SYB Agent `share_demo_view` action + snapshot counts synced.
- **2026-12-12**: Added **Goal Mode** (`goalEngine.js`) in SYB Agent: endless retry/reconnect/auto-resume, direct execution with Undo, 2-layer verification & auto-fix loop, and 2-attempt Normal Mode action repair; synced all AI rules.
