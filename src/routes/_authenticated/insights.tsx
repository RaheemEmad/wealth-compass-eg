import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { InsightsPanel } from "@/components/insights-panel";

export const Route = createFileRoute("/_authenticated/insights")({
  component: InsightsPage,
});

function InsightsPage() {
  return (
    <div className="pb-16">
      <PageHeader
        title="Tips & Insights"
        description="Decision-support signals drawn from your own numbers and the Investment Playbook rules."
      />
      <div className="px-6 py-6 md:px-8">
        <InsightsPanel description="Regenerates once per week automatically. Use Refresh to force a new pass." />
      </div>
    </div>
  );
}
