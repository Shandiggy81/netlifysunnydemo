import { notFound } from "next/navigation";
import { loadDataset } from "@/lib/dataset";
import { PartnerDashboard } from "@/components/partner/partner-dashboard";

type Props = {
  params: { slug: string };
};

export default function PartnerDetailPage({ params }: Props) {
  const dataset = loadDataset();
  const company = [...dataset.companies, ...dataset.extraProspects].find(
    (c) => c.slug === params.slug,
  );
  if (!company) return notFound();
  return (
    <div className="space-y-6">
      <PartnerDashboard company={company} />
    </div>
  );
}
