import path from "node:path";
import fs from "node:fs";
import fallbackDataset from "../../data/fallbackSeed";
import { PartnerDataset } from "@/types";

const dataPath = path.join(process.cwd(), "data", "companies.seed.json");

export const loadDataset = (): PartnerDataset => {
  try {
    const raw = fs.readFileSync(dataPath, "utf-8");
    return JSON.parse(raw) as PartnerDataset;
  } catch (error) {
    console.warn("Seed read failed, using fallback.", error);
    return fallbackDataset;
  }
};
