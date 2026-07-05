import { createFileRoute } from "@tanstack/react-router";
import {
  Wallet,
  Receipt,
  ClipboardCheck,
  BookOpen,
  CalendarCheck,
  Sparkles,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { StatTile } from "@/components/stat-tile";
import { InsightsPanel } from "@/components/insights-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWealth } from "@/context/wealth-context";
import { formatEGP, formatPct } from "@/lib/format";

import { PortfolioPage } from "./portfolio";
import { SpendingPage } from "./spending";
import { DecisionsPage } from "./decisions";
import { LearningPage } from "./learning";
import { ReviewsPage } from "./reviews";

export const Route = createFileRoute("/_authenticated/hub")({
  head: () => ({
    meta: [
      { title: "Financial Hub — Wealth Playbook" },
      {
        name: "description",
        content:
          "One connected view of your portfolio, spending, decisions, learning, reviews, and insights.",
      },
    ],
  }),
  component: HubPage,
});

function HubPage() {
  const { state, derived } = useWealth();
  const { currentMonthSpend, prevMonthSpend, liveSurplus, portfolioValue, portfolioCost, netWorth } =
    derived;
  const spendDelta = currentMonthSpend - prevMonthSpend;
  const pnl = portfolioValue - portfolioCost;
  const decisionsThisMonth = state.decisions.filter((d) => {
    const dt = new Date(d.date);
    const now = new Date();
    return dt.getUTCFullYear() === now.getUTCFullYear() && dt.getUTCMonth() === now.getUTCMonth();
  }).length;
  const topicsComplete = state.learning.filter((l) => l.complete).length;

  return (
    <div className="pb-16">
      <PageHeader
        title="Financial Hub"
        description="Every module, one page. Numbers stay in sync as you change them."
      />

      {/* Cross-module snapshot — all live from shared derived state */}
      <div className="grid gap-4 px-6 pt-2 md:grid-cols-4 md:px-8">
        <StatTile
          label="Net Worth"
          value={formatEGP(netWorth)}
          hint={`Portfolio ${formatEGP(portfolioValue)} + EF ${formatEGP(
            state.profile.emergencyFund,
          )}`}
          tone="gold"
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatTile
          label="Portfolio P&L"
          value={formatEGP(pnl)}
          hint={`Cost ${formatEGP(portfolioCost)}`}
          tone={pnl >= 0 ? "gain" : "loss"}
          icon={pnl >= 0 ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
        />
        <StatTile
          label="Spent this month"
          value={formatEGP(currentMonthSpend)}
          hint={
            prevMonthSpend > 0
              ? `${spendDelta >= 0 ? "+" : ""}${formatEGP(spendDelta)} vs last`
              : `Live surplus ${formatEGP(liveSurplus)}`
          }
          tone={spendDelta > 0 && prevMonthSpend > 0 ? "loss" : spendDelta < 0 ? "gain" : "default"}
          icon={<Receipt className="h-4 w-4" />}
        />
        <StatTile
          label="Savings Rate"
          value={formatPct(derived.savingsRate, 0)}
          hint={`${decisionsThisMonth} decisions · ${topicsComplete} topics done`}
          tone={derived.savingsRate >= 40 ? "gain" : "default"}
          icon={<Sparkles className="h-4 w-4" />}
        />
      </div>

      <div className="px-6 pt-6 md:px-8">
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="mb-4 flex w-full flex-wrap gap-1 overflow-x-auto">
            <TabsTrigger value="overview">
              <Sparkles className="mr-1 h-3.5 w-3.5" /> Overview
            </TabsTrigger>
            <TabsTrigger value="portfolio">
              <Wallet className="mr-1 h-3.5 w-3.5" /> Portfolio
            </TabsTrigger>
            <TabsTrigger value="spending">
              <Receipt className="mr-1 h-3.5 w-3.5" /> Spending
            </TabsTrigger>
            <TabsTrigger value="decisions">
              <ClipboardCheck className="mr-1 h-3.5 w-3.5" /> Decisions
            </TabsTrigger>
            <TabsTrigger value="learning">
              <BookOpen className="mr-1 h-3.5 w-3.5" /> Learning
            </TabsTrigger>
            <TabsTrigger value="reviews">
              <CalendarCheck className="mr-1 h-3.5 w-3.5" /> Reviews
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-0">
            <div className="-mx-6 md:-mx-8">
              <InsightsPanel
                description="Top signals from your rules, spending, decisions and behaviour — regenerated across all modules."
              />
            </div>
          </TabsContent>
          <TabsContent value="portfolio" className="mt-0">
            <div className="-mx-6 md:-mx-8">
              <PortfolioPage />
            </div>
          </TabsContent>
          <TabsContent value="spending" className="mt-0">
            <div className="-mx-6 md:-mx-8">
              <SpendingPage />
            </div>
          </TabsContent>
          <TabsContent value="decisions" className="mt-0">
            <div className="-mx-6 md:-mx-8">
              <DecisionsPage />
            </div>
          </TabsContent>
          <TabsContent value="learning" className="mt-0">
            <div className="-mx-6 md:-mx-8">
              <LearningPage />
            </div>
          </TabsContent>
          <TabsContent value="reviews" className="mt-0">
            <div className="-mx-6 md:-mx-8">
              <ReviewsPage />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}