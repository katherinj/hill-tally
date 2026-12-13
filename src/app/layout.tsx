import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import { FlaskConical } from "lucide-react";
import "./globals.css";
import { SITE_URL } from "@/lib/site";
import { I18nProvider } from "@/i18n/client";
import { getI18n } from "@/i18n/server";
import { isSample } from "@/lib/data";
import { Footer } from "@/components/shell/footer";
import { Header } from "@/components/shell/header";
import { MobileNav } from "@/components/shell/mobile-nav";
import { SiteAnalytics } from "@/components/shell/site-analytics";
import { TooltipProvider } from "@/components/ui/tooltip";

// Atkinson Hyperlegible was designed by the Braille Institute for low-vision readers.
const atkinson = Atkinson_Hyperlegible_Next({ variable: "--font-atkinson", subsets: ["latin"], fallback: ["system-ui", "sans-serif"], adjustFontFallback: false });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getI18n();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `HillTally — ${t.meta.tagline}`, template: "%s · HillTally" },
    description: t.meta.description,
    applicationName: "HillTally",
    openGraph: { type: "website", siteName: "HillTally", title: `HillTally — ${t.meta.tagline}`, description: t.meta.description, locale: locale === "es" ? "es_US" : "en_US" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, t } = await getI18n();
  return (
    <html lang={locale} className={`${atkinson.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="min-h-full">
        <I18nProvider locale={locale} t={t}>
          <TooltipProvider>
            <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">
              {t.common.skip}
            </a>
            <div className="flex min-h-dvh flex-col">
              <Header />
              {isSample && (
                <div role="note" className="bg-sun text-sun-ink">
                  <p className="mx-auto flex max-w-[1160px] items-start gap-2 px-4 py-2.5 text-sm leading-snug md:px-8">
                    <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
                    {t.data.sampleBanner}
                  </p>
                </div>
              )}
              <main id="main" className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-16 md:px-8 md:pt-8">
                {children}
              </main>
              <Footer />
            </div>
            <MobileNav />
          </TooltipProvider>
        </I18nProvider>
        <SiteAnalytics />
      </body>
    </html>
  );
}
