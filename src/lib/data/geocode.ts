import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { FIPS_TO_STATE } from "@/lib/civic";
import type { DistrictMatch, LookupResult } from "./types";

/**
 * Address → district via the U.S. Census Geocoder. We pin `vintage=ACS2025_Current`, which returns
 * **119th Congress** districts. The default `Current_Current` vintage already returns 120th-Congress
 * districts, which differ in states that redistricted mid-decade and would point people at the wrong
 * sitting member.
 */
export async function lookupAddress(address: string): Promise<LookupResult> {
  const qs = new URLSearchParams({ address, benchmark: "Public_AR_Current", vintage: "ACS2025_Current", format: "json" });
  const res = await fetch(`https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?${qs}`, {
    next: { revalidate: 60 * 60 * 24 * 30 },
  });
  if (!res.ok) return { status: "unavailable", message: `Census geocoder → ${res.status}` };
  const json = await res.json();
  const match = json?.result?.addressMatches?.[0];
  if (!match) return { status: "not_found" };
  const layer = Object.entries(match.geographies ?? {}).find(([k]) => /119th Congressional Districts/.test(k))?.[1] as
    | Array<Record<string, string>>
    | undefined;
  const cd = layer?.[0];
  if (!cd) return { status: "not_found" };
  const state = FIPS_TO_STATE[cd.STATE];
  const raw = cd.CD119 ?? cd.BASENAME ?? "";
  // "00"/"98"/"at Large" → at-large (0)
  const digits = raw.match(/\d+/)?.[0];
  const district = /large/i.test(raw) || digits === "98" || digits === "00" ? 0 : Number(digits);
  if (!state || Number.isNaN(district)) return { status: "not_found" };
  return { status: "ok", method: "address", matches: [{ state, district }], matchedAddress: match.matchedAddress };
}

type ZipTable = Record<string, [state: string, district: number, share: number][]>;
let zipTable: ZipTable | null | undefined;

async function loadZipTable(): Promise<ZipTable | null> {
  if (zipTable !== undefined) return zipTable;
  try {
    zipTable = JSON.parse(await readFile(path.join(process.cwd(), "data", "zip-cd119.json"), "utf8"));
  } catch {
    zipTable = null;
  }
  return zipTable ?? null;
}

/**
 * ZIP → district(s) via the Census ZCTA ↔ 119th CD relationship file, built by
 * `npm run data:zip`. A ZIP can span several districts, so this may return more than one match.
 */
export async function lookupZip(zip: string): Promise<LookupResult> {
  const table = await loadZipTable();
  if (!table) return { status: "needs_address", message: "zip_table_missing" };
  const rows = table[zip];
  if (!rows?.length) return { status: "not_found" };
  const matches: DistrictMatch[] = rows.map(([state, district, share]) => ({ state, district, share }));
  return { status: "ok", method: "zip", matches };
}
