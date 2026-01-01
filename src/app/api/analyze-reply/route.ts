import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";

const rateLimitWindowMs = 60 * 1000;
const maxRequestsPerIp = 8;

const rateLimiter = new Map<string, { count: number; resetAt: number }>();

const requestSchema = z.object({
  replyText: z.string().min(10),
  companyName: z.string().optional(),
  ctaTimeslots: z.array(z.string()).optional(),
});

const responseSchema = z.object({
  tone: z.string(),
  concerns: z.array(z.string()),
  suggestedApproach: z.array(z.string()),
  drafts: z.array(
    z.object({
      label: z.string(),
      body: z.string(),
    }),
  ),
});

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  : null;

const applyRateLimit = (ip: string) => {
  const record = rateLimiter.get(ip);
  const now = Date.now();
  if (!record || record.resetAt < now) {
    rateLimiter.set(ip, { count: 1, resetAt: now + rateLimitWindowMs });
    return false;
  }
  if (record.count >= maxRequestsPerIp) return true;
  record.count += 1;
  rateLimiter.set(ip, record);
  return false;
};

export async function POST(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip");
  const ip = forwarded?.split(",")[0]?.trim() ?? "anonymous";
  if (applyRateLimit(ip)) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let payload: z.infer<typeof requestSchema>;
  try {
    payload = requestSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const prompt = `
You are drafting responses for SunStay outreach. Keep replies concise, friendly, and action oriented.
Input reply text: """${payload.replyText}"""
Company: ${payload.companyName ?? "General partner"}
If CTA timeslots are provided, include one short CTA line referencing them.
Output JSON with tone, concerns (bullets), suggestedApproach (bullets), and three drafts:
1) Founder warm
2) Direct / short
3) Technical / detail
`;

  const mockMode = process.env.MOCK_MODE === "1";

  if (!openai || mockMode) {
    const fallback = {
      tone: "Demo Mock — friendly",
      concerns: ["Using deterministic mock analysis", "Awaiting live OpenAI key or MOCK_MODE=1"],
      suggestedApproach: [
        "Acknowledge their note and reference Melbourne time.",
        "Offer a concise CTA with provided timeslots if any.",
        "Highlight SunHour scoring and local weather readiness.",
      ],
      drafts: [
        {
          label: "Founder warm",
          body: "Appreciate the reply — I’m in Melbourne and can share your SunHour snapshot. If it helps, I can hold Tue/Thu (AEDT) for a 12-min walk-through and you can decide if the pilot is worth it.",
        },
        {
          label: "Direct / short",
          body: "Thanks for the note. I can drop your tailored dashboard + outreach kit. Want me to lock Tue 10:00 or Thu 15:00 AEDT?",
        },
        {
          label: "Technical / detail",
          body: "Sharing the SunHour scoring we use: weather suitability (temp, wind, rain, UV, cloud) blended to 0–100, cached for Melbourne. I can show the per-venue overlay and export pack; is Tue 10:00 or Thu 15:00 AEDT better?",
        },
      ],
      source: "demo-mock",
    };
    return NextResponse.json(fallback);
  }

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const ctaLine = payload.ctaTimeslots?.length
    ? `CTA timeslots: ${(payload.ctaTimeslots ?? []).join(", ")}`
    : "CTA timeslots: none supplied";

  const completion = await openai.responses.create({
    model,
    input: [
      {
        role: "user",
        content: [
          { type: "input_text", text: `${prompt}\n${ctaLine}` },
        ],
      },
    ],
  });

  type OutputShape = { content?: Array<{ text?: string }> };
  const output = (completion as unknown as { output?: OutputShape[] }).output;
  const dataOutput = (completion as unknown as { data?: OutputShape[] }).data;

  const message =
    completion.output_text ??
    (Array.isArray(output) ? output[0]?.content?.[0]?.text : undefined) ??
    (Array.isArray(dataOutput) ? dataOutput[0]?.content?.[0]?.text : undefined) ??
    "{}";
  let parsed: unknown;
  try {
    parsed = JSON.parse(message);
  } catch {
    return NextResponse.json({ error: "Model returned invalid JSON" }, { status: 500 });
  }

  const validated = responseSchema.safeParse(parsed);
  if (!validated.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 500 });
  }

  return NextResponse.json({ ...validated.data, source: "openai" });
}
