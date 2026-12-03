/**
 * SAMPLE DATA — fictional people, fictional bills, fictional votes.
 *
 * Used only when CONGRESS_GOV_API_KEY is not set, so the app can be explored without credentials.
 * Every page that renders this shows a "Sample data" banner and badges. Names are deliberately
 * invented and the state is the fictional "Sample State (SS)" so nothing here can be mistaken for
 * a real member of Congress or a real roll call.
 */
import { billId, deriveStage } from "@/lib/civic";
import type { BillAction, BillDetail, Member, MemberDetail, MemberVote, Party, VoteDetail, VoteKind, VoteSummary, VoteTotals } from "./types";

export const SAMPLE_STATE = "SS";
export const SAMPLE_STATE_NAME = "Sample State";

const m = (bioguideId: string, name: string, party: Party, chamber: "house" | "senate", district?: number): Member => ({
  bioguideId,
  name,
  party,
  chamber,
  state: SAMPLE_STATE,
  stateName: SAMPLE_STATE_NAME,
  district,
});

export const SAMPLE_MEMBERS: Member[] = [
  m("SAMPLE01", "Avery Lindqvist", "D", "senate"),
  m("SAMPLE02", "Marcus Okafor", "R", "senate"),
  m("SAMPLE03", "Rosa Delgado-Hart", "R", "house", 1),
  m("SAMPLE04", "Theo Brandt", "D", "house", 2),
  m("SAMPLE05", "Priya Natarajan", "I", "house", 3),
  m("SAMPLE06", "Caleb Whitfield", "R", "house", 4),
];

export function sampleMemberDetail(id: string): MemberDetail | null {
  const base = SAMPLE_MEMBERS.find((x) => x.bioguideId === id);
  if (!base) return null;
  return {
    ...base,
    firstServed: 2019,
    website: undefined,
    phone: undefined,
    office: undefined,
    social: [],
    committees:
      base.chamber === "senate"
        ? [{ name: "Sample Committee on Energy and Natural Resources" }, { name: "Sample Committee on Veterans' Affairs", role: "Ranking Member" }]
        : [{ name: "Sample Committee on Education and the Workforce" }, { name: "Sample Committee on Transportation and Infrastructure" }],
    leadership: [],
    sponsoredCount: 12,
    cosponsoredCount: 87,
    congressGovUrl: "https://www.congress.gov/members",
  };
}

const a = (date: string, text: string, chamber?: "house" | "senate"): BillAction => ({ date, text, chamber });

interface SampleBillSeed {
  type: BillDetail["type"];
  number: string;
  title: string;
  policyArea: string;
  introduced: string;
  sponsor: string;
  cosponsors: string[];
  committees: string[];
  actions: BillAction[];
  crs: string;
  en: { summary: string; why: string };
  es: { summary: string; why: string };
}

const SEEDS: SampleBillSeed[] = [
  {
    type: "hr",
    number: "9001",
    title: "Rural Broadband Access Improvement Act (sample)",
    policyArea: "Science, Technology, Communications",
    introduced: "2026-02-10",
    sponsor: "SAMPLE04",
    cosponsors: ["SAMPLE03", "SAMPLE05"],
    committees: ["House Energy and Commerce"],
    actions: [
      a("2026-11-18", "Passed/agreed to in House: On motion to suspend the rules and pass the bill, as amended Agreed to by the Yeas and Nays: 388 - 31.", "house"),
      a("2026-09-24", "Reported (Amended) by the Committee on Energy and Commerce.", "house"),
      a("2026-02-10", "Referred to the House Committee on Energy and Commerce.", "house"),
      a("2026-02-10", "Introduced in House", "house"),
    ],
    crs: "This bill directs the agency to update coverage maps used to award broadband grants and requires grant recipients to report actual service speeds annually.",
    en: {
      summary: "Requires the maps used to hand out rural internet grants to be updated every year, and makes companies that receive grants report the speeds customers actually get.",
      why: "Out-of-date maps can label an area as 'served' when residents can't get a usable connection, which makes it ineligible for help.",
    },
    es: {
      summary: "Exige que los mapas usados para otorgar subvenciones de internet rural se actualicen cada año y que las empresas que reciben fondos informen la velocidad real que reciben los clientes.",
      why: "Los mapas desactualizados pueden marcar una zona como 'con servicio' aunque sus residentes no tengan una conexión útil, lo que la deja sin acceso a ayuda.",
    },
  },
  {
    type: "s",
    number: "4100",
    title: "Veterans Telehealth Continuity Act (sample)",
    policyArea: "Armed Forces and National Security",
    introduced: "2026-03-05",
    sponsor: "SAMPLE01",
    cosponsors: ["SAMPLE02"],
    committees: ["Senate Veterans' Affairs"],
    actions: [
      a("2026-11-20", "Presented to President.", "senate"),
      a("2026-11-12", "Passed House without amendment by voice vote.", "house"),
      a("2026-10-01", "Received in the House.", "house"),
      a("2026-09-30", "Passed Senate with an amendment by Unanimous Consent.", "senate"),
      a("2026-03-05", "Read twice and referred to the Committee on Veterans' Affairs.", "senate"),
    ],
    crs: "This bill makes permanent the authority for VA clinicians to provide telehealth services across state lines and requires an annual report on telehealth wait times.",
    en: {
      summary: "Makes it permanent that VA doctors and nurses can see veterans by video even when they're in different states, and asks the VA to report wait times for video visits each year.",
      why: "Many veterans live far from a VA facility; this keeps a remote option from expiring.",
    },
    es: {
      summary: "Hace permanente que los médicos y enfermeros del VA puedan atender a veteranos por video aunque estén en estados distintos, y pide al VA un informe anual sobre los tiempos de espera de esas consultas.",
      why: "Muchos veteranos viven lejos de un centro del VA; esta ley evita que la opción a distancia caduque.",
    },
  },
  {
    type: "hr",
    number: "9002",
    title: "Student Loan Servicer Transparency Act (sample)",
    policyArea: "Education",
    introduced: "2026-04-22",
    sponsor: "SAMPLE05",
    cosponsors: ["SAMPLE04"],
    committees: ["House Education and the Workforce"],
    actions: [a("2026-04-22", "Referred to the House Committee on Education and the Workforce.", "house"), a("2026-04-22", "Introduced in House", "house")],
    crs: "This bill requires federal student loan servicers to provide borrowers with a written explanation of any change to their repayment plan within 30 days.",
    en: {
      summary: "If the company that manages your federal student loan changes your repayment plan, it would have to explain the change to you in writing within 30 days.",
      why: "Borrowers sometimes learn about plan changes only when a payment amount jumps.",
    },
    es: {
      summary: "Si la empresa que administra tu préstamo estudiantil federal cambia tu plan de pago, tendría que explicarte el cambio por escrito en un plazo de 30 días.",
      why: "A veces los prestatarios se enteran de un cambio solo cuando el monto del pago sube de repente.",
    },
  },
  {
    type: "s",
    number: "4101",
    title: "Wildfire Smoke Public Health Act (sample)",
    policyArea: "Health",
    introduced: "2026-06-11",
    sponsor: "SAMPLE02",
    cosponsors: ["SAMPLE01"],
    committees: ["Senate Health, Education, Labor, and Pensions"],
    actions: [
      a("2026-10-08", "Committee on Health, Education, Labor, and Pensions. Ordered to be reported with an amendment favorably.", "senate"),
      a("2026-06-11", "Read twice and referred to the Committee on Health, Education, Labor, and Pensions.", "senate"),
    ],
    crs: "This bill establishes a grant program for states to provide air filtration units to schools and community centers in areas affected by wildfire smoke.",
    en: {
      summary: "Creates grants that states can use to put air filters in schools and community centers when wildfire smoke makes the air unhealthy.",
      why: "Smoke events are becoming more common in many regions, and children are especially sensitive to poor air quality.",
    },
    es: {
      summary: "Crea subvenciones para que los estados instalen purificadores de aire en escuelas y centros comunitarios cuando el humo de incendios forestales vuelve el aire dañino.",
      why: "Los episodios de humo son cada vez más frecuentes en muchas regiones, y los niños son especialmente sensibles a la mala calidad del aire.",
    },
  },
  {
    type: "hres",
    number: "9003",
    title: "Recognizing National Library Week (sample)",
    policyArea: "Arts, Culture, Religion",
    introduced: "2026-04-06",
    sponsor: "SAMPLE03",
    cosponsors: [],
    committees: ["House Oversight and Government Reform"],
    actions: [a("2026-04-14", "On agreeing to the resolution Agreed to by voice vote.", "house"), a("2026-04-06", "Introduced in House", "house")],
    crs: "This resolution recognizes National Library Week and the contributions of public libraries.",
    en: { summary: "A symbolic House resolution honoring public libraries. It does not change any law.", why: "Resolutions like this express the House's views but do not create new rules or spending." },
    es: {
      summary: "Una resolución simbólica de la Cámara que reconoce a las bibliotecas públicas. No cambia ninguna ley.",
      why: "Las resoluciones de este tipo expresan la opinión de la Cámara, pero no crean reglas ni gastos nuevos.",
    },
  },
  {
    type: "hr",
    number: "9004",
    title: "Small Business Payroll Simplification Act (sample)",
    policyArea: "Commerce",
    introduced: "2026-07-15",
    sponsor: "SAMPLE06",
    cosponsors: ["SAMPLE03"],
    committees: ["House Ways and Means", "House Small Business"],
    actions: [
      a("2026-11-21", "Received in the Senate and Read twice and referred to the Committee on Finance.", "senate"),
      a("2026-11-19", "Passed/agreed to in House: On passage Passed by the Yeas and Nays: 221 - 204.", "house"),
      a("2026-07-15", "Referred to the Committee on Ways and Means, and in addition to the Committee on Small Business.", "house"),
    ],
    crs: "This bill allows employers with fewer than 25 employees to file payroll tax returns annually instead of quarterly.",
    en: {
      summary: "Lets businesses with fewer than 25 employees file payroll tax paperwork once a year instead of four times.",
      why: "Supporters say it cuts paperwork; others have raised questions about how it would affect timely tax collection.",
    },
    es: {
      summary: "Permite que las empresas con menos de 25 empleados presenten la declaración de impuestos sobre la nómina una vez al año en lugar de cuatro.",
      why: "Quienes la apoyan dicen que reduce trámites; otros han planteado dudas sobre cómo afectaría el cobro puntual de impuestos.",
    },
  },
];

const ref = (id: string) => {
  const x = SAMPLE_MEMBERS.find((s) => s.bioguideId === id)!;
  return { bioguideId: x.bioguideId, name: x.name, party: x.party, state: x.state, district: x.district };
};

export const SAMPLE_BILLS: BillDetail[] = SEEDS.map((s) => {
  const latest = s.actions[0];
  return {
    id: billId(119, s.type, s.number),
    congress: 119,
    type: s.type,
    number: s.number,
    title: s.title,
    originChamber: s.type.startsWith("h") ? "house" : "senate",
    introducedDate: s.introduced,
    latestAction: { date: latest.date, text: latest.text },
    stage: deriveStage(s.type, latest.text, s.actions),
    updateDate: latest.date,
    policyArea: s.policyArea,
    sponsors: [ref(s.sponsor)],
    cosponsorCount: s.cosponsors.length,
    cosponsors: s.cosponsors.map((c) => ({ ...ref(c), isOriginal: true, sponsorshipDate: s.introduced })),
    committees: s.committees.map((name) => ({ name, chamber: name.startsWith("House") ? "house" : "senate" })),
    actions: s.actions,
    crsSummary: { text: s.crs, actionDesc: "Introduced", date: s.introduced },
    explanation: {
      en: { summary: s.en.summary, whyItMatters: s.en.why, kind: "sample" },
      es: { summary: s.es.summary, whyItMatters: s.es.why, kind: "sample" },
    },
    relatedBills: [],
    laws: [],
    congressGovUrl: "https://www.congress.gov/",
    votes: [],
  };
});

// ── Votes ────────────────────────────────────────────────────────────────

interface VoteSeed {
  chamber: "house" | "senate";
  roll: number;
  date: string;
  question: string;
  kind: VoteKind;
  result: string;
  bill?: string; // sample bill id
  totals: VoteTotals;
  positions: Record<string, MemberVote["position"]>;
}

const VOTE_SEEDS: VoteSeed[] = [
  {
    chamber: "house", roll: 301, date: "2026-11-19", question: "On Passage", kind: "passage", result: "Passed", bill: "119-hr-9004",
    totals: { yes: 221, no: 204, present: 0, notVoting: 10 },
    positions: { SAMPLE03: "yes", SAMPLE04: "no", SAMPLE05: "no", SAMPLE06: "yes" },
  },
  {
    chamber: "house", roll: 300, date: "2026-11-19", question: "On Motion to Recommit", kind: "procedural", result: "Failed", bill: "119-hr-9004",
    totals: { yes: 203, no: 220, present: 0, notVoting: 12 },
    positions: { SAMPLE03: "no", SAMPLE04: "yes", SAMPLE05: "yes", SAMPLE06: "no" },
  },
  {
    chamber: "house", roll: 296, date: "2026-11-18", question: "On Motion to Suspend the Rules and Pass, as Amended", kind: "passage", result: "Passed", bill: "119-hr-9001",
    totals: { yes: 388, no: 31, present: 0, notVoting: 16 },
    positions: { SAMPLE03: "yes", SAMPLE04: "yes", SAMPLE05: "yes", SAMPLE06: "not_voting" },
  },
  {
    chamber: "house", roll: 295, date: "2026-11-18", question: "On Agreeing to the Amendment", kind: "amendment", result: "Failed", bill: "119-hr-9001",
    totals: { yes: 190, no: 229, present: 1, notVoting: 15 },
    positions: { SAMPLE03: "yes", SAMPLE04: "no", SAMPLE05: "present", SAMPLE06: "yes" },
  },
  {
    chamber: "senate", roll: 210, date: "2026-11-17", question: "On the Cloture Motion", kind: "cloture", result: "Cloture Motion Agreed to",
    totals: { yes: 64, no: 33, present: 0, notVoting: 3 },
    positions: { SAMPLE01: "yes", SAMPLE02: "yes" },
  },
  {
    chamber: "senate", roll: 209, date: "2026-11-16", question: "On the Nomination", kind: "nomination", result: "Confirmed",
    totals: { yes: 52, no: 46, present: 0, notVoting: 2 },
    positions: { SAMPLE01: "no", SAMPLE02: "yes" },
  },
];

export const SAMPLE_VOTES: VoteDetail[] = VOTE_SEEDS.map((v) => {
  const bill = v.bill ? SAMPLE_BILLS.find((b) => b.id === v.bill) : undefined;
  const members: MemberVote[] = Object.entries(v.positions).map(([id, position]) => {
    const r = ref(id);
    return { bioguideId: id, name: r.name, party: r.party, state: r.state, position, rawPosition: position };
  });
  const summary: VoteSummary = {
    id: `${v.chamber}-119-2-${v.roll}`,
    chamber: v.chamber,
    congress: 119,
    session: 2,
    roll: v.roll,
    date: v.date,
    question: v.question,
    kind: v.kind,
    result: v.result,
    title: bill?.title ?? (v.kind === "nomination" ? "Sample nomination: Jane Q. Example, to be an Assistant Secretary (sample)" : "Sample measure"),
    bill: bill ? { id: bill.id, label: `${bill.type === "hr" ? "H.R." : bill.type === "s" ? "S." : "H.Res."} ${bill.number}` } : undefined,
    totals: v.totals,
    sourceUrl: "https://www.congress.gov/roll-call-votes",
  };
  return { ...summary, members, byParty: {} };
});

for (const b of SAMPLE_BILLS) b.votes = SAMPLE_VOTES.filter((v) => v.bill?.id === b.id);
