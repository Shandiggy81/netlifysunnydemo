"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AccordionItem } from "@/components/ui/accordion";
import { calculateSunHourScore, sunHourExplainer } from "@/lib/sunhour";
import { useLocalData } from "@/hooks/use-local-data";
import { Company, PartnerStatus, Venue } from "@/types";
import { formatLocalTime } from "@/lib/utils";
import MapPanel from "./partner-map";

type WeatherPoint = {
  tempC: number;
  windKmh: number;
  rainMmOrProb: number;
  uvIndex: number;
  cloudPct: number;
  description?: string;
  fetchedAt: string;
};

type ForecastPoint = WeatherPoint & { date: string };

type WeatherResponse = {
  source: string;
  current: WeatherPoint;
  daily: ForecastPoint[];
};

type Props = {
  company: Company;
};

const heatmapCache = new Map<
  string,
  { generatedAt: number; points: Array<{ lat: number; lng: number; score: number }> }
>();

const statusColors: Record<PartnerStatus, string> = {
  "Draft Ready": "bg-slate-100 text-slate-800",
  Sent: "bg-blue-100 text-blue-800",
  Replied: "bg-emerald-100 text-emerald-800",
  "Call Booked": "bg-amber-100 text-amber-800",
  Confirmed: "bg-orange-200 text-orange-900",
};

const Chart = ({ data }: { data: Array<{ day: string; score: number }> }) => {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="day" />
        <YAxis domain={[0, 100]} />
        <Tooltip />
        <Line type="monotone" dataKey="score" stroke="#f97316" strokeWidth={3} dot />
      </LineChart>
    </ResponsiveContainer>
  );
};

export function PartnerDashboard({ company }: Props) {
  const { state, setNotes, setStatus } = useLocalData();
  const [weather, setWeather] = useState<Record<string, WeatherResponse>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const localNotes = state.partners[company.id]?.notes ?? "";
  const localStatus = state.partners[company.id]?.status ?? "Draft Ready";

  const primaryVenue = company.venues[0];

  const fetchWeather = async (venue: Venue) => {
    if (!venue.lat || !venue.lng) return null;
    const [currentRes, forecastRes] = await Promise.all([
      fetch(`/api/weather?lat=${venue.lat}&lng=${venue.lng}&mode=current`),
      fetch(`/api/weather?lat=${venue.lat}&lng=${venue.lng}&mode=daily`),
    ]);
    const currentJson = await currentRes.json();
    const forecastJson = await forecastRes.json();
    return {
      source: currentJson.source,
      current: currentJson.current,
      daily: forecastJson.daily,
    } as WeatherResponse;
  };

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const responses: Record<string, WeatherResponse> = {};
        for (const venue of company.venues) {
          const res = await fetchWeather(venue);
          if (res) responses[venue.name] = res;
        }
        setWeather(responses);
      } catch (err) {
        console.error(err);
        setError("Weather unavailable; showing cached data only.");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [company.id, company.venues]);

  const perVenueScores = useMemo(() => {
    return company.venues.map((venue) => {
      const wx = weather[venue.name]?.current;
      const score = wx
        ? calculateSunHourScore({
            tempC: wx.tempC,
            windKmh: wx.windKmh,
            rainMmOrProb: wx.rainMmOrProb,
            uvIndex: wx.uvIndex,
            cloudPct: wx.cloudPct,
          })
        : null;
      return { venue, wx, score };
    });
  }, [company.venues, weather]);

  const chartData = useMemo(() => {
    if (!primaryVenue || !weather[primaryVenue.name]?.daily) return [];
    return weather[primaryVenue.name].daily.map((day) => {
      const score = calculateSunHourScore({
        tempC: day.tempC,
        windKmh: day.windKmh,
        rainMmOrProb: day.rainMmOrProb,
        uvIndex: day.uvIndex,
        cloudPct: day.cloudPct,
      });
      return { day: day.date, score: score.score };
    });
  }, [primaryVenue, weather]);

  const seeded = useCallback((index: number) => {
    let hash = 0;
    for (const char of company.id) {
      hash = (hash << 5) - hash + char.charCodeAt(0) + index;
    }
    return Math.abs(Math.sin(hash));
  }, [company.id]);

  const heatmapPoints = useMemo(() => {
    if (!primaryVenue) return [];
    const cacheKey = company.id;
    const cached = heatmapCache.get(cacheKey);
    const now = Date.now();
    if (cached && now - cached.generatedAt < 10 * 60 * 1000) {
      return cached.points;
    }
    const baseScore = perVenueScores[0]?.score?.score ?? 70;
    const samplePoints: Array<{ lat: number; lng: number; score: number }> = [];
    const baseLat = primaryVenue.lat ?? -37.8136;
    const baseLng = primaryVenue.lng ?? 144.9631;
    for (let i = 0; i < 16; i += 1) {
      const random = seeded(i);
      const lat = baseLat + (random - 0.5) * 0.3;
      const lng = baseLng + (random - 0.3) * 0.3;
      const variance = (random - 0.4) * 12;
      samplePoints.push({ lat, lng, score: Math.max(0, Math.min(100, baseScore + variance)) });
    }
    heatmapCache.set(cacheKey, { generatedAt: now, points: samplePoints });
    return samplePoints;
  }, [company.id, perVenueScores, primaryVenue, seeded]);

  const copyDraft = async () => {
    if (!company.emailDraft) return;
    await navigator.clipboard.writeText(company.emailDraft);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Melbourne time {formatLocalTime()}</p>
          <h1 className="text-3xl font-semibold">{company.name}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant="secondary">{company.segment}</Badge>
            {company.verified && <Badge variant="success">Verified</Badge>}
            {company.createdFrom.decisionMakerSheet && <Badge>Decision-maker data</Badge>}
            {process.env.OPENWEATHER_API_KEY ? null : (
              <Badge variant="outline">Demo Mock Weather</Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-sm">Status</Label>
          <select
            className="rounded-md border bg-white px-3 py-2 text-sm"
            value={localStatus}
            onChange={(e) => setStatus(company.id, e.target.value as PartnerStatus)}
          >
            {Object.keys(statusColors).map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <Badge className={statusColors[localStatus as PartnerStatus]}>{localStatus}</Badge>
          {process.env.MOCK_MODE === "1" && <Badge variant="secondary">Demo Mock Mode</Badge>}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Outreach kit</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Decision-maker</p>
                <p className="font-semibold">
                  {company.decisionMaker.name ?? "Add in Settings"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {company.decisionMaker.title ?? "Title needed for verification"}
                </p>
              </div>
              {company.links.contactUrl && (
                <a
                  href={company.links.contactUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({ variant: "secondary" })}
                >
                  Open link
                </a>
              )}
            </div>
            <div className="space-y-2">
              <Label>Email draft</Label>
              <Textarea
                value={company.emailDraft ?? "No draft yet — add via Settings."}
                readOnly
                className="min-h-[140px] bg-muted/40"
              />
              <div className="flex items-center gap-2">
                <Button onClick={copyDraft} disabled={!company.emailDraft}>
                  Copy draft
                </Button>
                <Badge variant="secondary">Draft-only • no sending</Badge>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Local notes (saved in your browser)</Label>
              <Textarea
                placeholder="Add call outcomes or playbook notes"
                value={localNotes}
                onChange={(e) => setNotes(company.id, e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Current weather snapshot</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {primaryVenue && weather[primaryVenue.name]?.current ? (
              <div className="rounded-lg bg-gradient-to-br from-blue-50 to-orange-50 p-4">
                <p className="text-sm text-muted-foreground">{primaryVenue.name}</p>
                <p className="text-3xl font-semibold">
                  {weather[primaryVenue.name].current.tempC.toFixed(0)}°C
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                  <span>Wind: {weather[primaryVenue.name].current.windKmh.toFixed(1)} km/h</span>
                  <span>Rain: {weather[primaryVenue.name].current.rainMmOrProb.toFixed(1)} mm</span>
                  <span>UV: {weather[primaryVenue.name].current.uvIndex.toFixed(1)}</span>
                  <span>Cloud: {weather[primaryVenue.name].current.cloudPct}%</span>
                </div>
                <div className="mt-2 text-xs text-muted-foreground">
                  Source: {weather[primaryVenue.name].source ?? "Demo Mock"}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {loading ? "Fetching live weather..." : "Weather data unavailable."}
              </p>
            )}
            <div className="space-y-2">
              <Label>Value preview (DEMO)</Label>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-lg border bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">[DEMO] Potential uplift %</p>
                  <p className="text-lg font-semibold">
                    {state.demoFields.potentialUpliftPercent ?? "Editable in Settings"}
                  </p>
                </div>
                <div className="rounded-lg border bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">[DEMO] Bookings influenced</p>
                  <p className="text-lg font-semibold">
                    {state.demoFields.bookingsInfluenced ?? "Editable in Settings"}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-2">
          <CardTitle>SunHour dashboard</CardTitle>
          <p className="text-sm text-muted-foreground">
            Live score per venue plus a 7-day “best window” view.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {perVenueScores.map(({ venue, score }) => (
              <div key={venue.name} className="rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{venue.name}</p>
                    <p className="text-xs text-muted-foreground">{venue.suburb}</p>
                  </div>
                  <Badge>{score?.band ?? "Loading"}</Badge>
                </div>
                <p className="mt-3 text-3xl font-semibold">
                  {score ? score.score : "—"}
                  <span className="text-sm text-muted-foreground ml-1">/100</span>
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {score ? score.reasons.join(" • ") : "Fetching live inputs..."}
                </p>
              </div>
            ))}
          </div>
          <div className="rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <p className="font-semibold">7-day best SunHour window</p>
              <Badge variant="secondary">
                {process.env.MOCK_MODE === "1" ? "Demo Mock Forecast" : "Forecast"}
              </Badge>
            </div>
            {chartData.length ? (
              <Chart data={chartData} />
            ) : (
              <p className="text-sm text-muted-foreground">Waiting for forecast data.</p>
            )}
          </div>
          <AccordionItem title="How SunHour works" defaultOpen>
            <pre className="whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">
              {sunHourExplainer}
            </pre>
          </AccordionItem>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Map & weather suitability overlay</CardTitle>
        </CardHeader>
        <CardContent>
          <MapPanel venues={company.venues} heatmapPoints={heatmapPoints} />
        </CardContent>
      </Card>
    </div>
  );
}
