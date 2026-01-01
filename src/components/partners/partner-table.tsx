"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { statusOptions } from "@/lib/local-data";
import { companySearch, formatLocalTime } from "@/lib/utils";
import { Company, PartnerStatus, PartnerDataset } from "@/types";
import { useLocalData } from "@/hooks/use-local-data";

type Props = {
  dataset: PartnerDataset;
};

const segments = [
  { label: "All segments", value: "all" },
  { label: "Multi Venue Group", value: "MultiVenueGroup" },
  { label: "Hotel Operator", value: "HotelOperator" },
  { label: "Short Stay Manager", value: "ShortStayManager" },
  { label: "Other", value: "Other" },
];

const defaultStatus = "Draft Ready" as PartnerStatus;

export function PartnerTable({ dataset }: Props) {
  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const { state, setStatus, ready } = useLocalData();

  const companies = useMemo(() => {
    const merged = [...dataset.companies, ...dataset.extraProspects];
    const filteredBySearch = companySearch(merged, search);
    return filteredBySearch.filter((company) => {
      const segmentMatch = segment === "all" || company.segment === segment;
      const verifiedMatch = verifiedOnly ? company.verified : true;
      const hideToggle = state.hideUnverified ? company.verified : true;
      return segmentMatch && verifiedMatch && hideToggle;
    });
  }, [dataset, search, segment, verifiedOnly, state.hideUnverified]);

  const pipelineCounts = useMemo(() => {
    const counts: Record<PartnerStatus, number> = {
      "Draft Ready": 0,
      Sent: 0,
      Replied: 0,
      "Call Booked": 0,
      Confirmed: 0,
    };
    for (const company of companies) {
      const status = state.partners[company.id]?.status ?? defaultStatus;
      counts[status] += 1;
    }
    return counts;
  }, [companies, state.partners]);

  const copyDraft = async (company: Company) => {
    if (!company.emailDraft) return;
    await navigator.clipboard.writeText(company.emailDraft);
  };

  const exportPack = (company: Company) => {
    const payload = JSON.stringify(company, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${company.slug}-pack.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <Card className="border-orange-100 bg-gradient-to-br from-white to-orange-50">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Local time (Melbourne)</p>
              <CardTitle className="text-2xl">Outreach runway</CardTitle>
            </div>
            <Badge variant="secondary">Updated {formatLocalTime()}</Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-4">
          {statusOptions.map((status) => (
            <div
              key={status}
              className="rounded-lg border bg-white/80 p-3 shadow-sm flex flex-col gap-1"
            >
              <p className="text-xs text-muted-foreground">{status}</p>
              <p className="text-2xl font-semibold">{pipelineCounts[status]}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Partner list</CardTitle>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} />
              <span>Verified only</span>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <Label htmlFor="search">Search</Label>
              <Input
                id="search"
                placeholder="Search by name or market"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="segment">Segment</Label>
              <Select id="segment" value={segment} onChange={(e) => setSegment(e.target.value)}>
                {segments.map((seg) => (
                  <option key={seg.value} value={seg.value}>
                    {seg.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-end">
              <p className="text-xs text-muted-foreground">
                Status + notes saved locally (no CRM writes).
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="hidden grid-cols-7 gap-3 rounded-md bg-muted/40 p-3 text-xs font-semibold text-muted-foreground md:grid">
            <p>Name</p>
            <p>Segment</p>
            <p>Market</p>
            <p>Status</p>
            <p>Verified</p>
            <p>Email</p>
            <p className="text-right">Actions</p>
          </div>
          <div className="space-y-2">
            {companies.map((company) => {
              const status = state.partners[company.id]?.status ?? defaultStatus;
              return (
                <div
                  key={company.id}
                  className="grid gap-3 rounded-lg border bg-white p-3 shadow-sm md:grid-cols-7 md:items-center"
                >
                  <div>
                    <p className="font-semibold">{company.name}</p>
                    <p className="text-xs text-muted-foreground">{company.venues[0]?.suburb}</p>
                  </div>
                  <p className="text-sm text-muted-foreground">{company.segment}</p>
                  <p className="text-sm text-muted-foreground">{company.primaryMarket}</p>
                  <Select
                    value={status}
                    onChange={(e) => setStatus(company.id, e.target.value as PartnerStatus)}
                  >
                    {statusOptions.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </Select>
                  <div className="flex items-center gap-2">
                    {company.verified ? (
                      <Badge variant="success">Verified</Badge>
                    ) : (
                      <Badge variant="secondary">Prospect</Badge>
                    )}
                    {company.createdFrom.decisionMakerSheet && (
                      <Badge variant="outline">Decision-maker</Badge>
                    )}
                  </div>
                  <div>
                    {company.emailDraft ? (
                      <Badge variant="secondary">Draft ready</Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">No draft</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 justify-end">
                    <Link href={`/partner/${company.slug}`} className="w-full md:w-auto">
                      <Button variant="secondary" className="w-full">
                        Open dashboard
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      className="w-full md:w-auto"
                      disabled={!company.emailDraft}
                      onClick={() => copyDraft(company)}
                    >
                      Copy draft
                    </Button>
                    <Button variant="ghost" className="w-full md:w-auto" onClick={() => exportPack(company)}>
                      Export pack
                    </Button>
                  </div>
                </div>
              );
            })}
            {!companies.length && ready && (
              <div className="rounded-lg border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
                No partners match this filter. Adjust search or toggle verified-only.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
