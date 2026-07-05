## Phase 2 — Persistence + Auth

Swap the in-memory `WealthProvider` for Lovable Cloud (Postgres + email/password auth). Zero UI changes to the 7 screens.

---

### 1. Enable Lovable Cloud + Auth

- Enable Cloud (provisions DB + Auth).
- Email/password only. No profiles table — `auth.users` is sufficient.
- Add `/auth` route (public): tabs for Sign in / Sign up, standard Supabase email/password flows, redirect to `/` on success.
- Move all app routes under `src/routes/_authenticated/` so the managed gate redirects signed-out users to `/auth`. Keep file names/paths mapping to the same URLs (`/`, `/allocation`, `/portfolio`, `/decisions`, `/learning`, `/reviews`, `/milestones`).
- Header gets a "Sign out" button driven by session state.

### 2. Database schema (one migration)

Every table has `user_id uuid not null references auth.users(id) on delete cascade`, RLS enabled, and policies scoped to `auth.uid() = user_id` for select/insert/update/delete. Grants: `authenticated` + `service_role` (no `anon`).

- **`profile`** — 1 row per user. Columns match `Profile` type (income, expenses, emergency_fund, has_debt, risk_tolerance, discipline_score, knowledge_score, years_investing). Unique on `user_id`.
- **`allocation_rules`** — 1 row per user. `phase`, `splits jsonb`. Unique on `user_id`.
- **`allocation_log`** — many. `date`, `surplus`, `breakdown jsonb`.
- **`holdings`** — many. `name`, `type`, `amount_invested`, `current_value`.
- **`decisions`** — many. `asset`, `kind`, `score`, `verdict`, `notes`, `date`.
- **`learning_topics`** — many. `topic_key` (stable id like `t1`), `title`, `complete`, `notes`. Unique on `(user_id, topic_key)`.
- **`reviews`** — many. `kind`, `date`, `answers jsonb`.
- **`net_worth_history`** — many. `date`, `value`.

New-user bootstrap: DB trigger `on auth.users insert` seeds one `profile` row (zeros), one `allocation_rules` row (Phase 1 default splits), and the 9 static learning topics with `complete=false`. All other tables start empty.

### 3. State layer swap

Rewrite `src/context/wealth-context.tsx` to be a thin wrapper around TanStack Query:

- Replace `useReducer` + seed with per-slice queries: `useProfile()`, `useAllocationRules()`, `useAllocationLog()`, `useHoldings()`, `useDecisions()`, `useLearning()`, `useReviews()`, `useNetWorthHistory()`.
- Each query calls a `createServerFn` with `requireSupabaseAuth` middleware — files live in `src/lib/*.functions.ts`.
- Replace each dispatch action with a `useMutation` calling a matching server fn that writes with the user's supabase client (RLS enforces ownership). On success: `queryClient.invalidateQueries` for that slice.
- Keep the **exact same `useWealth()` shape** returned to components (`state`, `derived`, plus action functions renamed/kept) so no screen file needs UI changes. `dispatch({ type: "..." })` calls become named action functions on the context value; if simpler, keep `dispatch` as a shim that routes to the right mutation. Derived selectors (`portfolioValue`, `netWorth`, `savingsRate`, emergency targets) stay pure and unchanged.
- Loading state: show a lightweight skeleton at the app shell while the initial `profile` + `holdings` queries resolve, so screens don't flash empty.

### 4. Files touched

- New: `src/routes/auth.tsx`, `src/routes/_authenticated/route.tsx` (if integration doesn't auto-create), `src/lib/{profile,allocation,holdings,decisions,learning,reviews,milestones}.functions.ts`, one migration.
- Moved: all 7 existing route files into `src/routes/_authenticated/` (same filenames).
- Rewritten: `src/context/wealth-context.tsx` (same exported API).
- Edited: `src/routes/__root.tsx` (sign-out button, session-aware header), `src/components/app-sidebar.tsx` (add sign-out entry if desired).
- Untouched: `src/styles.css`, all screen JSX, all chart components, design tokens, `page-header`, `stat-tile`, etc.

### 5. Out of scope (unchanged from Phase 1)

Live prices/FX, Google/social login, profiles/avatars, multi-user sharing.

### Verification

After build: sign up → dashboard is empty (zeros). Add a holding → refresh → still there. Log out → `/auth`. Log back in from a different browser → same data.
