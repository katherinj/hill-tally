import "server-only";
/**
 * Community-maintained enrichment from the public-domain @unitedstates/congress-legislators project.
 * Used for: contact details, social accounts, committee assignments, and Senate LIS → bioguide ids.
 * Always labelled "community-maintained" in the UI; official data wins where both exist.
 */
import { normalizeParty } from "@/lib/civic";
import type { Chamber, MemberDetail, Party } from "./types";

const BASE = "https://unitedstates.github.io/congress-legislators";
export const LEGISLATORS_SOURCE = {
  name: "@unitedstates/congress-legislators",
  url: "https://github.com/unitedstates/congress-legislators",
  kind: "community" as const,
};

/* eslint-disable @typescript-eslint/no-explicit-any */
async function get(file: string): Promise<any> {
  const res = await fetch(`${BASE}/${file}`, { next: { revalidate: 86400, tags: ["legislators"] } });
  if (!res.ok) throw new Error(`legislators ${file} → ${res.status}`);
  return res.json();
}

export interface Legislator {
  bioguideId: string;
  lisId?: string;
  fecIds: string[];
  name: string;
  party: Party;
  state: string;
  district?: number;
  chamber: Chamber;
  website?: string;
  phone?: string;
  office?: string;
  contactForm?: string;
  termEnd?: string;
  stateRank?: string;
}

export async function getLegislators(): Promise<Legislator[]> {
  const raw = (await get("legislators-current.json")) as any[];
  return raw.map((l) => {
    const t = l.terms[l.terms.length - 1];
    return {
      bioguideId: l.id.bioguide,
      lisId: l.id.lis,
      fecIds: l.id.fec ?? [],
      name: l.name.official_full ?? `${l.name.first} ${l.name.last}`,
      party: normalizeParty(t.party),
      state: t.state,
      district: t.district,
      chamber: t.type === "sen" ? "senate" : "house",
      website: t.url,
      phone: t.phone,
      office: t.address,
      contactForm: t.contact_form,
      termEnd: t.end,
      stateRank: t.state_rank,
    };
  });
}

export async function lisToBioguideMap() {
  return new Map((await getLegislators()).filter((l) => l.lisId).map((l) => [l.lisId!, l.bioguideId]));
}

export async function getSocial(bioguideId: string): Promise<MemberDetail["social"]> {
  const raw = (await get("legislators-social-media.json")) as any[];
  const s = raw.find((x) => x.id.bioguide === bioguideId)?.social;
  if (!s) return [];
  const out: MemberDetail["social"] = [];
  if (s.twitter) out.push({ platform: "x", handle: `@${s.twitter}`, url: `https://x.com/${s.twitter}` });
  if (s.facebook) out.push({ platform: "facebook", handle: s.facebook, url: `https://www.facebook.com/${s.facebook}` });
  if (s.instagram) out.push({ platform: "instagram", handle: `@${s.instagram}`, url: `https://www.instagram.com/${s.instagram}` });
  if (s.youtube || s.youtube_id)
    out.push({
      platform: "youtube",
      handle: s.youtube ?? s.youtube_id,
      url: s.youtube_id ? `https://www.youtube.com/channel/${s.youtube_id}` : `https://www.youtube.com/${s.youtube}`,
    });
  return out;
}

export interface Committee {
  id: string;
  name: string;
  chamber: "house" | "senate" | "joint";
  url?: string;
  jurisdiction?: string;
}

export async function getCommittees(): Promise<Committee[]> {
  const raw = (await get("committees-current.json")) as any[];
  return raw.map((c) => ({ id: c.thomas_id, name: c.name, chamber: c.type, url: c.url, jurisdiction: c.jurisdiction }));
}

export async function getMemberCommittees(bioguideId: string): Promise<MemberDetail["committees"]> {
  const [membership, committees] = await Promise.all([get("committee-membership-current.json") as Promise<Record<string, any[]>>, getCommittees()]);
  const byId = new Map(committees.map((c) => [c.id, c]));
  const out: MemberDetail["committees"] = [];
  for (const [id, members] of Object.entries(membership)) {
    const m = members.find((x) => x.bioguide === bioguideId);
    if (!m) continue;
    const parent = byId.get(id.slice(0, 4));
    if (!parent) continue;
    // Full committees have 4-char ids; subcommittees append a number.
    if (id.length === 4) out.push({ name: parent.name, role: m.title, url: parent.url });
  }
  return out;
}
