/** Everyday-life areas a bill can touch. Labels live in the i18n dictionaries (impactAreas). */
export const IMPACT_AREAS = [
  "taxes",
  "healthcare",
  "immigration",
  "jobs_wages",
  "education",
  "housing",
  "family_benefits",
  "seniors_social_security",
  "veterans_military",
  "public_safety",
  "environment_energy",
  "technology_privacy",
  "consumer_costs",
  "civil_rights",
  "agriculture_food",
  "transportation",
] as const;
export type ImpactArea = (typeof IMPACT_AREAS)[number];
