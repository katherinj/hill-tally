import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from "./config";
import en from "./en";
import es from "./es";

export const dictionaries = { en, es };

/** Cookie first; otherwise the browser's Accept-Language; otherwise English. */
export const getLocale = cache(async (): Promise<Locale> => {
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  const accept = (await headers()).get("accept-language") ?? "";
  return /^es\b/i.test(accept.trim()) ? "es" : defaultLocale;
});

export async function getI18n() {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
}
