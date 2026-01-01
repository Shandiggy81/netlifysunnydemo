import { NextRequest, NextResponse } from "next/server";

type Mode = "current" | "daily";

type WeatherSample = {
  tempC: number;
  windKmh: number;
  rainMmOrProb: number;
  uvIndex: number;
  cloudPct: number;
  description?: string;
  fetchedAt: string;
};

type WeatherDaily = WeatherSample & { date: string };

type WeatherPayload = {
  source: string;
  current?: WeatherSample;
  daily: WeatherDaily[];
};

type CachedItem = { expiresAt: number; payload: WeatherPayload };

const cache = new Map<string, CachedItem>();

const FIVE_MIN = 5 * 60 * 1000;

const mockWeather = (lat: number, lng: number) => {
  const seed = Math.abs(Math.sin(lat + lng) * 100);
  const tempC = 18 + (seed % 8);
  const windKmh = 8 + ((seed * 3) % 12);
  const rainMmOrProb = (seed % 4) / 2;
  const uvIndex = 5 + (seed % 3);
  const cloudPct = 25 + (seed % 60);
  return { tempC, windKmh, rainMmOrProb, uvIndex, cloudPct };
};

const buildResponse = (payload: WeatherPayload) =>
  NextResponse.json(payload, {
    headers: { "cache-control": "public, max-age=300" },
  });

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  const mode = (searchParams.get("mode") ?? "current") as Mode;
  const mockMode = process.env.MOCK_MODE === "1";

  if (!lat || !lng) {
    return NextResponse.json({ error: "lat and lng are required" }, { status: 400 });
  }

  const cacheKey = `${lat}-${lng}-${mode}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return buildResponse(cached.payload);
  }

  const apiKey = mockMode ? null : process.env.OPENWEATHER_API_KEY;
  const baseUrl =
    apiKey &&
    `https://api.openweathermap.org/data/3.0/onecall?lat=${lat}&lon=${lng}&appid=${apiKey}&units=metric`;

  try {
    if (baseUrl) {
      const res = await fetch(baseUrl, { next: { revalidate: 300 } });
      if (res.ok) {
        const data = (await res.json()) as {
          current?: {
            temp?: number;
            wind_speed?: number;
            rain?: { "1h"?: number };
            pop?: number;
            uvi?: number;
            clouds?: number;
            weather?: Array<{ description?: string }>;
          };
          daily?: Array<{
            dt: number;
            temp?: { day?: number };
            wind_speed?: number;
            rain?: number;
            pop?: number;
            uvi?: number;
            clouds?: number;
            weather?: Array<{ description?: string }>;
          }>;
        };
        const current: WeatherSample = {
          tempC: data.current?.temp ?? 0,
          windKmh: (data.current?.wind_speed ?? 0) * 3.6,
          rainMmOrProb: data.current?.rain?.["1h"] ?? data.current?.pop ?? 0,
          uvIndex: data.current?.uvi ?? 0,
          cloudPct: data.current?.clouds ?? 0,
          description: data.current?.weather?.[0]?.description,
          fetchedAt: new Date().toISOString(),
        };

        const daily: WeatherDaily[] = Array.isArray(data.daily)
          ? data.daily.slice(0, 7).map((day) => ({
              date: new Date(day.dt * 1000).toLocaleDateString("en-AU", {
                weekday: "short",
                timeZone: "Australia/Melbourne",
              }),
              tempC: day.temp?.day ?? 0,
              windKmh: (day.wind_speed ?? 0) * 3.6,
              rainMmOrProb: day.rain ?? day.pop ?? 0,
              uvIndex: day.uvi ?? 0,
              cloudPct: day.clouds ?? 0,
              description: day.weather?.[0]?.description,
              fetchedAt: new Date().toISOString(),
            }))
          : [];

        const payload =
          mode === "daily"
            ? { source: "openweather", daily }
            : { source: "openweather", current, daily };
        cache.set(cacheKey, { payload, expiresAt: Date.now() + FIVE_MIN });
        return buildResponse(payload);
      }
    }
  } catch (error) {
    console.warn("OpenWeather fetch failed, falling back to mock data.", error);
  }

  // Fallback deterministic mock
  const mock = mockWeather(lat, lng);
  const current = { ...mock, description: "Demo weather", fetchedAt: new Date().toISOString() };
  const daily = Array.from({ length: 7 }).map((_, index) => {
    const variation = (index - 3) * 1.5;
    return {
      date: new Date(Date.now() + index * 86400000).toLocaleDateString("en-AU", {
        weekday: "short",
        timeZone: "Australia/Melbourne",
      }),
      tempC: current.tempC + variation,
      windKmh: current.windKmh + index,
      rainMmOrProb: current.rainMmOrProb + Math.max(0, index - 3) * 0.4,
      uvIndex: current.uvIndex,
      cloudPct: Math.min(90, mock.cloudPct + index * 3),
      fetchedAt: new Date().toISOString(),
    };
  });
  const payload =
    mode === "daily"
      ? { source: mockMode ? "demo-mock" : "demo", daily }
      : { source: mockMode ? "demo-mock" : "demo", current, daily };
  cache.set(cacheKey, { payload, expiresAt: Date.now() + FIVE_MIN });
  return buildResponse(payload);
}
