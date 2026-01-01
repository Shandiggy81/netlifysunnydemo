import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { Company } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatLocalTime = (date = new Date()) =>
  new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Melbourne",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

export const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const companySearch = (companies: Company[], query: string) => {
  const needle = query.trim().toLowerCase();
  if (!needle) return companies;
  return companies.filter(
    (company) =>
      company.name.toLowerCase().includes(needle) ||
      company.primaryMarket.toLowerCase().includes(needle) ||
      company.segment.toLowerCase().includes(needle),
  );
};

export const formatNumber = (value?: string) => {
  if (!value) return "—";
  return value;
};
