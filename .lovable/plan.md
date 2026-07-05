
## Wealth Playbook — Build Plan

A disciplined, rules-based finance tracker for an Egyptian professional managing EGP + USD/gold diversification. 7 screens, sidebar navigation, dark-mode fintech aesthetic.

---

### 1. Design System

- **Theme**: dark mode default. Deep navy background (`oklch(~0.17 0.03 260)`), charcoal cards, gold/amber accent (`oklch(~0.78 0.15 75)`), emerald for gains, red for losses, muted slate text.
- **Typography**: display font `Space Grotesk` for headings + numerics, `Inter` for body. Loaded via `<link>` in `__root.tsx` (not `@import`).
- **Tokens** in `src/styles.css` under `@theme inline` + `:root`/`.dark`: add `--gold`, `--gold-glow`, `--gain`, `--loss`, `--gradient-gold`, `--shadow-card`.
- Card-based layout, generous padding, tabular-nums for money, subtle border + soft shadow.
- All colors via semantic tokens — no hardcoded `text-white`/`bg-black`.

### 2. App Shell & Navigation

- Shadcn `Sidebar` (`collapsible="icon"`) inside `__root.tsx` via `SidebarProvider`. Header strip with `SidebarTrigger` + current page title + EGP/USD toggle (display only).
- Sidebar sections: Dashboard, Allocation Planner, Portfolio, Decision Checklist, Learning Roadmap, Reviews, Milestones. Lucide icons, active-route highlight.
- Update `__root.tsx` head metadata (title "Wealth Playbook", real description, og tags — no placeholder).

### 3. State Architecture (in-memory, swap-ready)

Single `WealthProvider` context in `src/context/wealth-context.tsx` exposing typed slices + actions. Structured so each slice can later map 1:1 to a DB table:

- `profile`: monthlyIncome, monthlyExpenses, currentEmergencyFund, riskTolerance, currency prefs.
- `allocationRules`: phase (1|2), splits `{usd, emergency, investments, gold, cash}` as %.
- `allocationLog`: `[{id, date, surplus, breakdown}]`.
- `holdings`: `[{id, name, type, amountInvested, currentValue, category}]`.
- `decisions`: buy/sell checklist submissions with scores.
- `learning`: topic completion + notes.
- `reviews`: monthly/quarterly/yearly log entries.
- `milestones`: net worth history points.
- `healthScore`: derived selector (not stored).

Seed data: 26,000 EGP income, 13,500 EGP expenses, 2,800 EGP portfolio across 18 holdings (mix of Egyptian stocks, 2 mutual funds, gold grams, USD balance), zero debt, emergency fund ~15,000 EGP (mid-Phase 1).

### 4. Routes (`src/routes/`)

Each is a separate file with its own `head()` metadata.

1. `index.tsx` — **Dashboard**
   - Financial Health Score card: 0–10 gauge + 8 category bars (income stability, savings rate, debt, risk tolerance, discipline, investing knowledge, emergency fund, portfolio structure). Scoring is a pure function from state.
   - Emergency fund progress: current vs 3× and 6× monthly expenses, dual-marker bar.
   - Donut (recharts) of current-month allocation.
   - Quick stat tiles: income, expenses, savings rate %, net worth.

2. `allocation.tsx` — **Monthly Allocation Planner**
   - Surplus input → live split preview per rules.
   - Editable rule table with % sliders (must sum to 100, validated).
   - Phase 1 / Phase 2 preset toggle (Phase 1 weights emergency fund heavily; Phase 2 shifts to investments).
   - "Log this month" button → append to allocationLog, shown in a table below.

3. `portfolio.tsx` — **Portfolio Tracker**
   - Holdings table with inline edit + add/remove rows. Columns: name, type, invested, current, gain/loss %, % of portfolio.
   - Warning badges: any holding > 10%, or individual-stock count > 10.
   - Bar chart: target allocation (Egyptian Stocks 35 / Mutual Funds 30 / Gold 15 / USD 15 / Cash 5) vs actual, with drift indicators.

4. `decisions.tsx` — **Buy/Sell Assistant**
   - Tabs: **Buy Checklist** (multi-section form: Business Understanding, Financials, Valuation, Risk — each with 3–5 yes/no/scale questions) → weighted score → "Proceed" / "Reconsider" / "Do not buy" banner.
   - **Sell Checklist** (short: thesis broken? fundamentals changed? need cash for goal? rebalancing?) with persistent red callout: *"Never sell because the price is temporarily down."*
   - Submissions logged with timestamp + asset name.

5. `learning.tsx` — **Learning Roadmap**
   - Ordered checklist: Budgeting → Asset Allocation → Risk & Return → Mutual Funds → Financial Statements → Valuation → Behavioral Finance → Egyptian Market Fundamentals → International Investing.
   - Per topic: complete toggle, notes textarea, progress bar at top.

6. `reviews.tsx` — **Review Schedule**
   - Three cards: Monthly (15 min, 4 reflection questions), Quarterly (1 hr, holdings review checklist + rebalance flag button), Yearly (net worth line chart from milestones history + goal edit).
   - Each writes a log entry with date.

7. `milestones.tsx` — **Milestones**
   - Horizontal stepper: 100k → 250k → 500k → 1M → 3M+ EGP, each with focus label (e.g. "Build discipline", "Diversify", "Compound", "Preserve"). Current net worth marker animates along track. Progress % to next tier.

### 5. Components (`src/components/`)

- `app-sidebar.tsx`, `page-header.tsx`, `stat-tile.tsx`, `money.tsx` (formats EGP/USD with tabular-nums), `progress-dual.tsx`, `health-score-gauge.tsx`, `allocation-donut.tsx`, `target-vs-actual-bar.tsx`, `net-worth-line.tsx`, `checklist-section.tsx`, `warning-badge.tsx`.
- Charts via `recharts` (already common; install if missing).

### 6. Copy & Tone

Direct, no hype. Short labels. Tooltips reinforce rules ("Gold is insurance, not a growth asset"; "Rebalance quarterly, not on impulse"; sell-checklist reminder above).

---

### Technical notes

- Stack per template: TanStack Start file-based routing under `src/routes/`, Tailwind v4 tokens in `src/styles.css`, shadcn components.
- No backend this iteration; Context + `useReducer` for state. Actions are typed so a future `createServerFn` swap is mechanical.
- Fonts via `<link>` in `__root.tsx` head (never CSS `@import` of URL).
- Recharts installed via `bun add recharts` if not present.
- Mobile-responsive: sidebar collapses, tables become stacked cards under `md`, charts use `ResponsiveContainer`.
- No placeholder content left in `index.tsx`; real dashboard ships on first build.

### Out of scope (flag for later)

- Persistence (localStorage or Lovable Cloud) — state is in-memory only per request.
- Live market prices / FX rates.
- Auth.
