#!/usr/bin/env node
/**
 * Builds data/zip-cd119.json from the U.S. Census Bureau's ZCTA ↔ 119th Congressional District
 * relationship file (public domain, ~6 MB download):
 *   https://www2.census.gov/geo/docs/maps-data/data/rel2020/cd-sld/tab20_cd11920_zcta520_natl.txt
 *
 * Output: { "80202": [["CO", 1, 1.0]], "20500": [["DC", 0, 1.0]], ... }
 * where the third value is the share of the ZIP's land area inside that district.
 * Districts holding < 0.5% of a ZIP's land are dropped as boundary slivers.
 */
import { writeFile, mkdir } from "node:fs/promises";

const URL = "https://www2.census.gov/geo/docs/maps-data/data/rel2020/cd-sld/tab20_cd11920_zcta520_natl.txt";
const FIPS = {
  "01": "AL", "02": "AK", "04": "AZ", "05": "AR", "06": "CA", "08": "CO", "09": "CT", "10": "DE", "11": "DC",
  "12": "FL", "13": "GA", "15": "HI", "16": "ID", "17": "IL", "18": "IN", "19": "IA", "20": "KS", "21": "KY",
  "22": "LA", "23": "ME", "24": "MD", "25": "MA", "26": "MI", "27": "MN", "28": "MS", "29": "MO", "30": "MT",
  "31": "NE", "32": "NV", "33": "NH", "34": "NJ", "35": "NM", "36": "NY", "37": "NC", "38": "ND", "39": "OH",
  "40": "OK", "41": "OR", "42": "PA", "44": "RI", "45": "SC", "46": "SD", "47": "TN", "48": "TX", "49": "UT",
  "50": "VT", "51": "VA", "53": "WA", "54": "WV", "55": "WI", "56": "WY", "60": "AS", "66": "GU", "69": "MP",
  "72": "PR", "78": "VI",
};

console.log(`Downloading ${URL}`);
const res = await fetch(URL);
if (!res.ok) throw new Error(`Download failed: ${res.status}`);
const lines = (await res.text()).split(/\r?\n/).filter(Boolean);
const header = lines.shift().split("|");
const col = (name) => {
  const i = header.indexOf(name);
  if (i === -1) throw new Error(`Column ${name} missing; header is: ${header.join(", ")}`);
  return i;
};
const iCd = col("GEOID_CD119_20");
const iZ = col("GEOID_ZCTA5_20");
const iLand = col("AREALAND_PART");
const iZLand = col("AREALAND_ZCTA5_20");

const out = {};
for (const line of lines) {
  const f = line.split("|");
  const zcta = f[iZ];
  const cd = f[iCd];
  if (!zcta || !cd) continue;
  const state = FIPS[cd.slice(0, 2)];
  const d = cd.slice(2);
  if (!state || d === "ZZ") continue;
  const district = d === "00" || d === "98" ? 0 : Number(d);
  const share = Number(f[iZLand]) > 0 ? Number(f[iLand]) / Number(f[iZLand]) : 1;
  if (share < 0.005) continue;
  (out[zcta] ??= []).push([state, district, Math.round(share * 1000) / 1000]);
}
for (const rows of Object.values(out)) rows.sort((a, b) => b[2] - a[2]);

await mkdir("data", { recursive: true });
await writeFile("data/zip-cd119.json", JSON.stringify(out));
console.log(`Wrote data/zip-cd119.json with ${Object.keys(out).length} ZIP codes.`);
