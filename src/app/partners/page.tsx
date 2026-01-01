import { loadDataset } from "@/lib/dataset";
import { PartnerTable } from "@/components/partners/partner-table";

export const dynamic = "force-static";

export default function PartnersPage() {
  const dataset = loadDataset();
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Partner dashboards & outreach</p>
        <h1 className="text-3xl font-semibold">SunStay Partner Intelligence Hub</h1>
      </div>
      <PartnerTable dataset={dataset} />
    </div>
  );
}
