import { LocalPartnerState, LocalStoragePayload, PartnerStatus } from "@/types";

const STORAGE_KEY = "sunstay_partner_hub_v1";

export const defaultLocalState: LocalStoragePayload = {
  partners: {},
  hideUnverified: false,
  demoFields: {},
};

export const statusOptions: PartnerStatus[] = [
  "Draft Ready",
  "Sent",
  "Replied",
  "Call Booked",
  "Confirmed",
];

export const loadLocalState = (): LocalStoragePayload => {
  if (typeof window === "undefined") return defaultLocalState;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return defaultLocalState;
  try {
    return { ...defaultLocalState, ...JSON.parse(raw) } as LocalStoragePayload;
  } catch (error) {
    console.warn("Local data parse failed, resetting.", error);
    return defaultLocalState;
  }
};

export const saveLocalState = (payload: LocalStoragePayload) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
};

export const upsertPartnerState = (
  companyId: string,
  data: Partial<LocalPartnerState>,
): LocalStoragePayload => {
  const current = loadLocalState();
  const updated: LocalStoragePayload = {
    ...current,
    partners: {
      ...current.partners,
      [companyId]: {
        status: current.partners[companyId]?.status ?? "Draft Ready",
        notes: current.partners[companyId]?.notes,
        ...data,
      },
    },
  };
  saveLocalState(updated);
  return updated;
};

export const exportLocalState = (): string => JSON.stringify(loadLocalState(), null, 2);

export const importLocalState = (raw: string) => {
  const parsed = JSON.parse(raw) as LocalStoragePayload;
  const merged: LocalStoragePayload = {
    ...defaultLocalState,
    ...parsed,
    partners: { ...parsed.partners },
  };
  saveLocalState(merged);
  return merged;
};
