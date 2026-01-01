"use client";

import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useLocalData } from "@/hooks/use-local-data";

const EnvItem = ({ label, present }: { label: string; present: boolean }) => (
  <div className="flex items-center justify-between rounded-lg border p-3">
    <div>
      <p className="font-medium">{label}</p>
      <p className="text-xs text-muted-foreground">
        {present ? "Detected in environment." : "Missing — add in Vercel + .env.local."}
      </p>
    </div>
    <Badge variant={present ? "success" : "secondary"}>{present ? "Present" : "Missing"}</Badge>
  </div>
);

type EnvStatus = {
  openWeather: boolean;
  mapbox: boolean;
  openai: boolean;
};

export function SettingsPanel({ envStatus }: { envStatus: EnvStatus }) {
  const { state, setDemoFields, toggleHideUnverified, importState, exportState } = useLocalData();
  const [uplift, setUplift] = useState(state.demoFields.potentialUpliftPercent ?? "");
  const [bookings, setBookings] = useState(state.demoFields.bookingsInfluenced ?? "");
  const [ctaPreset, setCtaPreset] = useState(
    state.demoFields.customCtaTimeslots?.join(", ") ?? "Tue 10:00 AEDT, Thu 15:00 AEDT",
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string>();
  const mockMode = process.env.MOCK_MODE === "1";

  const handleSaveDemo = () => {
    setDemoFields({
      potentialUpliftPercent: uplift,
      bookingsInfluenced: bookings,
      customCtaTimeslots: ctaPreset.split(",").map((c) => c.trim()),
    });
    setMessage("Demo fields updated locally.");
  };

  const handleExport = () => {
    const blob = new Blob([exportState()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sunstay_partner_hub_v1.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = importState(text);
    setMessage(ok ? "Local data imported." : "Import failed.");
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Environment status</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <EnvItem label="OpenWeather API key" present={envStatus.openWeather} />
          <EnvItem label="Mapbox token" present={envStatus.mapbox} />
          <EnvItem label="OpenAI API key" present={envStatus.openai} />
          <div className="md:col-span-3 flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="font-medium">MOCK_MODE</p>
              <p className="text-xs text-muted-foreground">
                When enabled, APIs use deterministic demo responses so the app runs without keys.
              </p>
            </div>
            <Badge variant={mockMode ? "success" : "secondary"}>
              {mockMode ? "MOCK_MODE=1 (Demo Mock)" : "Disabled"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>DEMO placeholders</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <div className="space-y-2">
            <Label>[DEMO] Potential uplift %</Label>
            <Input value={uplift} onChange={(e) => setUplift(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>[DEMO] Bookings influenced</Label>
            <Input value={bookings} onChange={(e) => setBookings(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>CTA timeslots preset</Label>
            <Input value={ctaPreset} onChange={(e) => setCtaPreset(e.target.value)} />
          </div>
          <div className="md:col-span-3">
            <Button onClick={handleSaveDemo}>Save placeholders locally</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Local data controls</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3">
            <Switch
              checked={state.hideUnverified}
              onChange={(e) => toggleHideUnverified(e.target.checked)}
            />
            <div>
              <p className="font-medium">Hide unverified prospects</p>
              <p className="text-xs text-muted-foreground">Applied across partner lists.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={handleExport}>
              Export JSON
            </Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              Import JSON
            </Button>
            <input
              type="file"
              accept="application/json"
              className="hidden"
              ref={fileRef}
              onChange={handleImport}
            />
          </div>
          {message && <p className="text-sm text-muted-foreground">{message}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
