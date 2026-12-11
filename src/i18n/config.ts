export const locales = ["en", "es"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
export const LOCALE_COOKIE = "hilltally-locale";

export const isLocale = (v: unknown): v is Locale => locales.includes(v as Locale);

/** Replaces {name} placeholders. */
export function fmt(template: string, vars: Record<string, string | number> = {}) {
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

const intlLocale = (l: Locale) => (l === "es" ? "es-US" : "en-US");

export function formatDate(value: string | undefined, locale: Locale, style: "short" | "long" = "short") {
  if (!value) return "";
  // Date-only strings are calendar dates, not instants: render them without timezone shifting.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
  if (isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat(intlLocale(locale), {
    month: style === "long" ? "long" : "short",
    day: "numeric",
    year: "numeric",
    timeZone: /^\d{4}-\d{2}-\d{2}$/.test(value) ? "UTC" : undefined,
  }).format(d);
}

export function formatRelative(value: string, locale: Locale, now = Date.now()) {
  const diff = (new Date(value).getTime() - now) / 1000;
  const rtf = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}

export const formatMoney = (n: number, locale: Locale) =>
  new Intl.NumberFormat(intlLocale(locale), { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

export const formatNumber = (n: number, locale: Locale) => new Intl.NumberFormat(intlLocale(locale)).format(n);
