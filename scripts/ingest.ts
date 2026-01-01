import fs from "node:fs";
import path from "node:path";
import { google, sheets_v4 } from "googleapis";
import fallbackDataset from "../data/fallbackSeed";
import { Company, PartnerDataset, Segment } from "@/types";

const compareStrings = (a: string, b: string) => {
  const s1 = a.toLowerCase();
  const s2 = b.toLowerCase();
  const longer = Math.max(s1.length, s2.length);
  if (longer === 0) return 1;
  const distance = editDistance(s1, s2);
  return (longer - distance) / longer;
};

const editDistance = (s1: string, s2: string) => {
  const costs = Array(s2.length + 1).fill(0);
  for (let i = 0; i <= s1.length; i += 1) {
    let lastValue = i;
    for (let j = 0; j <= s2.length; j += 1) {
      if (i === 0) costs[j] = j;
      else if (j > 0) {
        let newValue = costs[j - 1];
        if (s1[i - 1] !== s2[j - 1]) {
          newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
        }
        costs[j - 1] = lastValue;
        lastValue = newValue;
      }
    }
    if (i > 0) costs[s2.length] = lastValue;
  }
  return costs[s2.length];
};

type DriveClient = {
  drive: ReturnType<typeof google.drive>;
  sheets: sheets_v4.Sheets;
};

const dataDir = path.join(process.cwd(), "data");
const geocachePath = path.join(dataDir, "geocache.json");
const outputPath = path.join(dataDir, "companies.seed.json");

const ensureDataDir = () => {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(geocachePath)) {
    fs.writeFileSync(geocachePath, JSON.stringify({}, null, 2));
  }
};

const parseServiceAccount = () => {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (error) {
    console.warn("Invalid GOOGLE_SERVICE_ACCOUNT_KEY JSON, falling back to seed.", error);
    return null;
  }
};

const getDriveClient = (): DriveClient | null => {
  const credentials = parseServiceAccount();
  if (!credentials) return null;
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/drive.readonly"],
  });
  const drive = google.drive({ version: "v3", auth });
  const sheets = google.sheets({ version: "v4", auth });
  return { drive, sheets };
};

const findFileByName = async (
  drive: ReturnType<typeof google.drive>,
  name: string,
  mimeType?: string,
) => {
  const response = await drive.files.list({
    q: `name = '${name}' and trashed = false${mimeType ? ` and mimeType='${mimeType}'` : ""}`,
    fields: "files(id,name,mimeType)",
    spaces: "drive",
    pageSize: 5,
  });
  return response.data.files?.[0];
};

const fetchSheetValues = async (
  sheets: sheets_v4.Sheets,
  spreadsheetId: string,
  range = "A:Z",
) => {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range,
  });
  return res.data.values ?? [];
};

const normalizeName = (value: string) => value.trim().toLowerCase();

const mergeCompanies = (
  outreach: Company[],
  decisionMakers: Company[],
  briefMap: Record<string, string>,
  fallback: PartnerDataset,
): PartnerDataset => {
  const combined: Record<string, Company> = {};
  const allCandidates = [...fallback.companies, ...outreach];

  for (const company of allCandidates) {
    combined[normalizeName(company.name)] = company;
  }

  for (const dm of decisionMakers) {
    const matchKey = Object.keys(combined).find(
      (candidate) => compareStrings(candidate, normalizeName(dm.name)) > 0.6,
    );
    if (matchKey) {
      const existing = combined[matchKey];
      combined[matchKey] = {
        ...existing,
        decisionMaker: dm.decisionMaker,
        emailDraft: dm.emailDraft ?? existing.emailDraft,
        verified:
          Boolean(dm.decisionMaker?.name && dm.decisionMaker?.title && dm.emailDraft) || existing.verified,
        createdFrom: {
          ...existing.createdFrom,
          decisionMakerSheet: true,
        },
      };
    } else {
      combined[normalizeName(dm.name)] = dm;
    }
  }

  for (const [key, brief] of Object.entries(briefMap)) {
    const matchKey = Object.keys(combined).find(
      (candidate) => compareStrings(candidate, normalizeName(key)) > 0.6,
    );
    if (matchKey) {
      combined[matchKey] = {
        ...combined[matchKey],
        notes: [combined[matchKey].notes, "Brief attached"].filter(Boolean).join(" — "),
        researchBriefMarkdown: brief,
        createdFrom: { ...combined[matchKey].createdFrom, briefFile: true },
      };
    }
  }

  return {
    companies: Object.values(combined),
    extraProspects: fallback.extraProspects,
    generatedAt: new Date().toISOString(),
  };
};

const geocodeVenue = async (
  venue: { name: string; address?: string; lat?: number; lng?: number },
  geocache: Record<string, { lat: number; lng: number }>,
) => {
  if (venue.lat && venue.lng) return venue;
  const token = process.env.MAPBOX_TOKEN;
  if (!token) return venue;
  const key = venue.address ?? venue.name;
  if (geocache[key]) return { ...venue, ...geocache[key] };
  const query = encodeURIComponent(key);
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${query}.json?access_token=${token}&limit=1&proximity=144.9631,-37.8136`;
  const res = await fetch(url);
  if (!res.ok) return venue;
  const data = (await res.json()) as { features?: Array<{ center: [number, number] }> };
  const coords = data.features?.[0]?.center;
  if (coords) {
    const [lng, lat] = coords;
    geocache[key] = { lat, lng };
    return { ...venue, lat, lng };
  }
  return venue;
};

const geocodeCompanies = async (dataset: PartnerDataset) => {
  const geocache = JSON.parse(fs.readFileSync(geocachePath, "utf-8")) as Record<
    string,
    { lat: number; lng: number }
  >;
  for (const company of [...dataset.companies, ...dataset.extraProspects]) {
    company.venues = await Promise.all(company.venues.map((venue) => geocodeVenue(venue, geocache)));
  }
  fs.writeFileSync(geocachePath, JSON.stringify(geocache, null, 2));
  return dataset;
};

const parseOutreachSheet = (values: string[][]): Company[] => {
  const rows = values.slice(1);
  const companies: Company[] = [];
  for (const row of rows) {
    const [name, segment, url, notes] = row;
    if (!name) continue;
    const normalizedSegment = (segment?.trim() || "Other") as Segment;
    companies.push({
      id: `outreach-${name.toLowerCase().replace(/[^a-z0-9]/gi, "")}`,
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      segment: normalizedSegment,
      primaryMarket: "Melbourne",
      links: { contactUrl: url },
      decisionMaker: {},
      notes,
      venues: [],
      verified: false,
      createdFrom: { outreachSheet: true, decisionMakerSheet: false, briefFile: false },
    });
  }
  return companies;
};

const parseDecisionMakerSheet = (values: string[][]): Company[] => {
  const rows = values.slice(1);
  const companies: Company[] = [];
  for (const row of rows) {
    const [name, decisionMakerName, title, emailDraft] = row;
    if (!name) continue;
    companies.push({
      id: `decision-${name.toLowerCase().replace(/[^a-z0-9]/gi, "")}`,
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      segment: "Other",
      primaryMarket: "Melbourne",
      links: {},
      decisionMaker: { name: decisionMakerName, title },
      notes: "Decision-maker sheet",
      emailDraft,
      venues: [],
      verified: Boolean(decisionMakerName && title && emailDraft),
      createdFrom: { outreachSheet: false, decisionMakerSheet: true, briefFile: false },
    });
  }
  return companies;
};

const parseMarkdownBrief = (content: string) => {
  const blocks = content
    .split(/^##\s+/gm)
    .map((block) => block.trim())
    .filter(Boolean);
  const briefMap: Record<string, string> = {};
  for (const block of blocks) {
    const [heading, ...rest] = block.split("\n");
    if (heading) {
      briefMap[heading.trim()] = rest.join("\n").trim();
    }
  }
  return briefMap;
};

const fetchBriefFile = async (client: DriveClient) => {
  try {
    const file = await findFileByName(client.drive, "SunStay_Deep_Research_Brief.md");
    if (!file?.id) return {};
    const res = await client.drive.files.get(
      { fileId: file.id, alt: "media" },
      { responseType: "text" },
    );
    const content = typeof res.data === "string" ? res.data : "";
    return parseMarkdownBrief(content);
  } catch (error) {
    console.warn("Brief fetch skipped, using fallback.", error);
    return {};
  }
};

const loadFromDrive = async (): Promise<PartnerDataset | null> => {
  const client = getDriveClient();
  if (!client) return null;
  try {
    const outreachFile = await findFileByName(client.drive, "Sunstay Global Company Outreach", undefined);
    const decisionFile = await findFileByName(client.drive, "Untitled spreadsheet", undefined);

    const outreachSheetValues = outreachFile?.id
      ? await fetchSheetValues(client.sheets, outreachFile.id)
      : [];
    const decisionSheetValues = decisionFile?.id
      ? await fetchSheetValues(client.sheets, decisionFile.id)
      : [];

    const outreachCompanies = outreachSheetValues.length ? parseOutreachSheet(outreachSheetValues) : [];
    const decisionCompanies = decisionSheetValues.length ? parseDecisionMakerSheet(decisionSheetValues) : [];
    const briefMap = await fetchBriefFile(client);

    const merged = mergeCompanies(outreachCompanies, decisionCompanies, briefMap, fallbackDataset);
    return merged;
  } catch (error) {
    console.warn("Drive ingest failed, falling back to embedded dataset.", error);
    return null;
  }
};

async function main() {
  ensureDataDir();
  const driveData = await loadFromDrive();
  const dataset = await geocodeCompanies(driveData ?? fallbackDataset);
  fs.writeFileSync(outputPath, JSON.stringify(dataset, null, 2));
  console.log(`Data seed written to ${outputPath}`);
}

main();
