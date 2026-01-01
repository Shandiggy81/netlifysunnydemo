"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useLocalData } from "@/hooks/use-local-data";
import { PartnerDataset } from "@/types";

type AnalysisResult = {
  tone: string;
  concerns: string[];
  suggestedApproach: string[];
  drafts: { label: string; body: string }[];
  source?: string;
};

type Props = {
  dataset: PartnerDataset;
};

const defaultTimeslots = ["Tue 10:00 AEDT", "Thu 15:00 AEDT"];

export function ReplyAnalyzer({ dataset }: Props) {
  const [replyText, setReplyText] = useState("");
  const [companyId, setCompanyId] = useState<string>("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [ctaEnabled, setCtaEnabled] = useState(true);
  const [customTimeslots, setCustomTimeslots] = useState(defaultTimeslots.join(", "));
  const [error, setError] = useState<string>();
  const { state } = useLocalData();

  const companies = useMemo(
    () => [...dataset.companies, ...dataset.extraProspects],
    [dataset.companies, dataset.extraProspects],
  );

  useEffect(() => {
    if (state.demoFields.customCtaTimeslots?.length) {
      setCustomTimeslots(state.demoFields.customCtaTimeslots.join(", "));
    }
  }, [state.demoFields.customCtaTimeslots]);

  const selectedCompany = companies.find((c) => c.id === companyId);

  const handleAnalyze = async () => {
    setLoading(true);
    setError(undefined);
    try {
      const timeslots = ctaEnabled ? customTimeslots.split(",").map((slot) => slot.trim()) : [];
      const res = await fetch("/api/analyze-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          replyText,
          companyName: selectedCompany?.name,
          ctaTimeslots: timeslots,
        }),
      });
      if (!res.ok) {
        throw new Error(await res.text());
      }
      const json = await res.json();
      setResult(json);
    } catch {
      setError("Analysis unavailable right now. Try again soon.");
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (text: string) => {
    await navigator.clipboard.writeText(text);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Reply analyzer</CardTitle>
          <p className="text-sm text-muted-foreground">
            Paste any partner reply to generate talking points and three draft responses. Draft-only — no sends.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="company">Attach company (optional)</Label>
              <Select
                id="company"
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                className="w-full"
              >
                <option value="">No selection</option>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="timeslots">CTA timeslots (comma separated)</Label>
              <Input
                id="timeslots"
                disabled={!ctaEnabled}
                value={customTimeslots}
                onChange={(e) => setCustomTimeslots(e.target.value)}
              />
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  id="cta-enabled"
                  type="checkbox"
                  checked={ctaEnabled}
                  onChange={(e) => setCtaEnabled(e.target.checked)}
                />
                <Label htmlFor="cta-enabled">Insert CTA timeslots</Label>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Paste reply text</Label>
            <Textarea
              placeholder="Paste the partner reply..."
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              className="min-h-[160px]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleAnalyze} disabled={!replyText || loading}>
              {loading ? "Analyzing..." : "Analyze reply"}
            </Button>
            <Badge variant="secondary">Local-only. Drafts are not sent.</Badge>
            {state.demoFields.customCtaTimeslots && (
              <Badge variant="secondary">CTA preset: {state.demoFields.customCtaTimeslots.join(", ")}</Badge>
            )}
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>Analysis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Tone</p>
                <p className="text-lg font-semibold">{result.tone}</p>
                <p className="text-[11px] text-muted-foreground">Source: {result.source ?? "Demo Mock"}</p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Concerns</p>
                <ul className="list-disc pl-4 text-sm">
                  {result.concerns.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Suggested approach</p>
                <ul className="list-disc pl-4 text-sm">
                  {result.suggestedApproach.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {result.drafts.map((draft) => (
                <div key={draft.label} className="rounded-lg border p-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">{draft.label}</p>
                    <Button size="sm" variant="outline" onClick={() => copyText(draft.body)}>
                      Copy
                    </Button>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{draft.body}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
