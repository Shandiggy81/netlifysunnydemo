import { Company, PartnerDataset, Segment } from "@/types";

const baseVenues = [
  { name: "Garden State Hotel", suburb: "Melbourne CBD", lat: -37.8138, lng: 144.965 },
  { name: "Young & Jackson", suburb: "Melbourne CBD", lat: -37.8172, lng: 144.9671 },
  { name: "Good Company Docklands", suburb: "Docklands", lat: -37.8145, lng: 144.9447 },
  { name: "Transport Hotel", suburb: "Federation Square", lat: -37.8175, lng: 144.969 },
  { name: "The Atlantic", suburb: "Southbank", lat: -37.822, lng: 144.9644 },
  { name: "The Park Melbourne", suburb: "Albert Park", lat: -37.849, lng: 144.9805 },
  { name: "Byblos Bar & Restaurant", suburb: "Docklands", lat: -37.821, lng: 144.9615 },
  { name: "CBD Signature Venue", suburb: "Melbourne CBD", lat: -37.82, lng: 144.97 },
  { name: "Punthill Little Bourke", suburb: "Melbourne CBD", lat: -37.8117, lng: 144.9696 },
  { name: "Novotel Melbourne on Collins", suburb: "Melbourne CBD", lat: -37.815, lng: 144.9655 },
  { name: "Blossom Rooftop Bar", suburb: "Melbourne CBD", lat: -37.814, lng: 144.962 },
  { name: "Terrace Bar", suburb: "Parliament Precinct", lat: -37.8125, lng: 144.972 },
  { name: "CBD Portfolio", suburb: "Melbourne CBD", lat: -37.81, lng: 144.965 },
  { name: "Premium Stays Melbourne", suburb: "Carlton", lat: -37.804, lng: 144.971 },
  { name: "Inner East Collection", suburb: "Hawthorn", lat: -37.824, lng: 145.035 },
  { name: "Albert Park Residences", suburb: "Albert Park", lat: -37.842, lng: 144.96 },
  { name: "Brighton Beach Villas", suburb: "Brighton", lat: -37.853, lng: 144.996 },
  { name: "Southbank Collection", suburb: "Southbank", lat: -37.824, lng: 144.99 },
];

const segments: Record<string, Segment> = {
  avc: "MultiVenueGroup",
  alh: "MultiVenueGroup",
  gcbg: "MultiVenueGroup",
  redrock: "MultiVenueGroup",
  atlantic: "MultiVenueGroup",
  jbs: "MultiVenueGroup",
  ghanem: "MultiVenueGroup",
  merivale: "MultiVenueGroup",
  punthill: "HotelOperator",
  accor: "HotelOperator",
  pullman: "HotelOperator",
  sheraton: "HotelOperator",
  bnbbutler: "ShortStayManager",
  madecomfy: "ShortStayManager",
  hometime: "ShortStayManager",
  labode: "ShortStayManager",
  propertymums: "ShortStayManager",
  urbanrest: "ShortStayManager",
};

const demoEmailDraft = (company: string) =>
  `Hi team ${company},

We built SunStay to help Melbourne partners schedule activations around perfect sun hours. Here’s a fast summary:
- Live weather suitability scoring (SunHour) for each venue
- Outreach kit for your decision makers
- Zero-risk pilot with localised reporting

If you’re open to a 12-minute call next week, I’ll bring your dashboard and a proposed test.`;

const makeCompany = (
  name: string,
  idx: number,
  segment: Segment,
  primaryMarket = "Melbourne",
  verified = false,
): Company => {
  const baseVenue = baseVenues[idx % baseVenues.length];
  return {
    id: `fallback-${idx}-${name.toLowerCase().replace(/[^a-z0-9]/gi, "")}`,
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""),
    segment,
    primaryMarket,
    links: {
      contactUrl: undefined,
      decisionMakerLink: undefined,
    },
    decisionMaker: verified
      ? { name: "DEMO Contact", title: "Partnerships Lead" }
      : {},
    notes: "FALLBACK SEED",
    emailDraft: verified ? demoEmailDraft(name) : undefined,
    venues: [baseVenue],
    verified,
    createdFrom: {
      outreachSheet: false,
      decisionMakerSheet: verified,
      briefFile: false,
    },
  };
};

const companies: Company[] = [
  makeCompany("Australian Venue Co (AVC)", 0, segments.avc),
  makeCompany("ALH Hotels", 1, segments.alh),
  makeCompany("Good Company Bar Group (GCBG)", 2, segments.gcbg),
  makeCompany("Red Rock Venues", 3, segments.redrock),
  makeCompany("Atlantic Group", 4, segments.atlantic),
  makeCompany("JBS Hospitality & Events Group", 5, segments.jbs),
  makeCompany("Ghanem Group", 6, segments.ghanem),
  makeCompany("Merivale", 7, segments.merivale),
  makeCompany("Punthill Apartment Hotels", 8, segments.punthill, "Melbourne"),
  makeCompany("Accor apartment hotels (Melbourne)", 9, segments.accor, "Melbourne"),
  makeCompany("Pullman Melbourne City Centre (Blossom Rooftop Bar)", 10, segments.pullman, "Melbourne"),
  makeCompany("Sheraton Melbourne Hotel (Terrace Bar)", 11, segments.sheraton, "Melbourne"),
  makeCompany("BNB Butler", 12, segments.bnbbutler),
  makeCompany("MadeComfy", 13, segments.madecomfy),
  makeCompany("Hometime", 14, segments.hometime),
  makeCompany("L'Abode Accommodation", 15, segments.labode),
  makeCompany("Property Mums", 16, segments.propertymums),
  makeCompany("Urban Rest", 17, segments.urbanrest),
].map((company, index) => ({
  ...company,
  // Mark a subset as verified so the UI can surface the badge and filters even when relying on fallback data.
  verified: index < 6,
  decisionMaker: index < 6 ? { name: "DEMO Contact", title: "Partnerships Lead" } : company.decisionMaker,
  emailDraft: index < 6 ? demoEmailDraft(company.name) : company.emailDraft,
  createdFrom: {
    ...company.createdFrom,
    decisionMakerSheet: index < 6,
  },
}));

const extraProspects: Company[] = [
  {
    id: "extra-staypilot",
    name: "Staypilot (Geelong/Mornington/Bellarine)",
    slug: "staypilot-geelong-mornington-bellarine",
    segment: "ShortStayManager",
    primaryMarket: "Geelong & Mornington",
    links: {},
    decisionMaker: {},
    notes: "Extra prospect",
    venues: [{ name: "Bellarine & Mornington Portfolio", lat: -38.1499, lng: 144.3617 }],
    verified: false,
    createdFrom: { outreachSheet: false, decisionMakerSheet: false, briefFile: false },
  },
  {
    id: "extra-oasis-stay",
    name: "Oasis Stay (South Melbourne Portfolio)",
    slug: "oasis-stay-south-melbourne-portfolio",
    segment: "ShortStayManager",
    primaryMarket: "Melbourne",
    links: {},
    decisionMaker: {},
    notes: "Extra prospect",
    venues: [{ name: "South Melbourne Portfolio", lat: -37.832, lng: 144.958 }],
    verified: false,
    createdFrom: { outreachSheet: false, decisionMakerSheet: false, briefFile: false },
  },
  {
    id: "extra-lanestay",
    name: "LaneStay (CBD Portfolio)",
    slug: "lanestay-cbd-portfolio",
    segment: "ShortStayManager",
    primaryMarket: "Melbourne",
    links: {},
    decisionMaker: {},
    notes: "Extra prospect",
    venues: [{ name: "CBD Portfolio", lat: -37.811, lng: 144.9635 }],
    verified: false,
    createdFrom: { outreachSheet: false, decisionMakerSheet: false, briefFile: false },
  },
  {
    id: "extra-method-stay",
    name: "Method Stay (Carlton Portfolio)",
    slug: "method-stay-carlton-portfolio",
    segment: "ShortStayManager",
    primaryMarket: "Melbourne",
    links: {},
    decisionMaker: {},
    notes: "Extra prospect",
    venues: [{ name: "Carlton Portfolio", lat: -37.799, lng: 144.966 }],
    verified: false,
    createdFrom: { outreachSheet: false, decisionMakerSheet: false, briefFile: false },
  },
  {
    id: "extra-live-luxe",
    name: "Live Luxe (South Yarra Portfolio)",
    slug: "live-luxe-south-yarra-portfolio",
    segment: "ShortStayManager",
    primaryMarket: "Melbourne",
    links: {},
    decisionMaker: {},
    notes: "Extra prospect",
    venues: [{ name: "South Yarra Portfolio", lat: -37.839, lng: 144.996 }],
    verified: false,
    createdFrom: { outreachSheet: false, decisionMakerSheet: false, briefFile: false },
  },
  {
    id: "extra-johny-chhy",
    name: "Johny Chhy (Docklands Portfolio)",
    slug: "johny-chhy-docklands-portfolio",
    segment: "ShortStayManager",
    primaryMarket: "Melbourne",
    links: {},
    decisionMaker: {},
    notes: "Extra prospect",
    venues: [{ name: "Docklands Portfolio", lat: -37.8158, lng: 144.947 }],
    verified: false,
    createdFrom: { outreachSheet: false, decisionMakerSheet: false, briefFile: false },
  },
];

export const fallbackDataset: PartnerDataset = {
  companies,
  extraProspects,
  generatedAt: new Date().toISOString(),
};

export default fallbackDataset;
