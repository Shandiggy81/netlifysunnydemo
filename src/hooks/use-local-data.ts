import { useState } from "react";
import { loadLocalState, saveLocalState, upsertPartnerState } from "@/lib/local-data";
import { LocalPartnerState, LocalStoragePayload, PartnerStatus } from "@/types";

export const useLocalData = () => {
  const [state, setState] = useState<LocalStoragePayload>(() => loadLocalState());
  const ready = true;

  const updatePartner = (companyId: string, data: Partial<LocalPartnerState>) => {
    const updated = upsertPartnerState(companyId, data);
    setState(updated);
  };

  const setStatus = (companyId: string, status: PartnerStatus) => updatePartner(companyId, { status });
  const setNotes = (companyId: string, notes: string) => updatePartner(companyId, { notes });

  const toggleHideUnverified = (value: boolean) => {
    const next = { ...state, hideUnverified: value };
    setState(next);
    saveLocalState(next);
  };

  const setDemoFields = (fields: LocalStoragePayload["demoFields"]) => {
    const next = { ...state, demoFields: { ...state.demoFields, ...fields } };
    setState(next);
    saveLocalState(next);
  };

  const importState = (raw: string) => {
    try {
      const parsed = JSON.parse(raw) as LocalStoragePayload;
      setState(parsed);
      saveLocalState(parsed);
      return true;
    } catch (error) {
      console.error("Import failed", error);
      return false;
    }
  };

  return {
    ready,
    state,
    setStatus,
    setNotes,
    toggleHideUnverified,
    setDemoFields,
    importState,
    exportState: () => JSON.stringify(state, null, 2),
  };
};
