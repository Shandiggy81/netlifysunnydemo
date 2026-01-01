export type Segment = "MultiVenueGroup" | "HotelOperator" | "ShortStayManager" | "Other";

export type PartnerStatus = "Draft Ready" | "Sent" | "Replied" | "Call Booked" | "Confirmed";

export interface Venue {
  name: string;
  suburb?: string;
  address?: string;
  lat?: number;
  lng?: number;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  segment: Segment;
  primaryMarket: string;
  links: {
    contactUrl?: string;
    decisionMakerLink?: string;
  };
  decisionMaker: {
    name?: string;
    title?: string;
  };
  notes?: string;
  emailDraft?: string;
  venues: Venue[];
  verified: boolean;
  researchBriefMarkdown?: string;
  createdFrom: {
    outreachSheet?: boolean;
    decisionMakerSheet?: boolean;
    briefFile?: boolean;
  };
}

export interface PartnerDataset {
  companies: Company[];
  extraProspects: Company[];
  generatedAt: string;
}

export interface LocalPartnerState {
  status: PartnerStatus;
  notes?: string;
}

export interface LocalStoragePayload {
  partners: Record<string, LocalPartnerState>;
  hideUnverified: boolean;
  demoFields: {
    potentialUpliftPercent?: string;
    bookingsInfluenced?: string;
    customCtaTimeslots?: string[];
  };
}

export type SunHourInputs = {
  tempC: number;
  windKmh: number;
  rainMmOrProb: number;
  uvIndex: number;
  cloudPct: number;
};

export type SunHourScore = {
  score: number;
  band: "Perfect" | "Good" | "Fair" | "Indoor";
  reasons: string[];
};

export interface WeatherPoint {
  lat: number;
  lng: number;
  tempC: number;
  windKmh: number;
  rainMmOrProb: number;
  uvIndex: number;
  cloudPct: number;
}

export interface AnalyzeReplyRequest {
  replyText: string;
  companyName?: string;
  ctaTimeslots?: string[];
}

export interface AnalyzeReplyResponse {
  tone: string;
  concerns: string[];
  suggestedApproach: string[];
  drafts: {
    label: string;
    body: string;
  }[];
}
