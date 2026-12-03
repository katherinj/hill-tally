import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { FlaskConical } from "lucide-react";
import "./globals.css";
import { I18nProvider } from "@/i18n/client";
import { getI18n } from "@/i18n/server";
import { getCongressInfo, isSample } from "@/lib/data";
import { getUser } from "@/lib/supabase/server";
import { Sidebar } from "@/components/shell/sidebar";
import { TopBar } from "@/components/shell/top-bar";
import { MobileNav } from "@/components/shell/mobile-nav";
import { TooltipProvider } from "@/components/ui/tooltip";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: { default: `Hilltally — ${t.meta.tagline}`, template: "%s · Hilltally" },
    description: t.meta.description,
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, t } = await getI18n();
  const user = await getUser();
  const { congress, session } = getCongressInfo();
  return (
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <I18nProvider locale={locale} t={t}>
          <TooltipProvider>
            <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">
              {t.common.skip}
            </a>
            <div className="flex min-h-dvh">
              <Sidebar congress={congress} session={session} />
              <div className="flex min-w-0 flex-1 flex-col">
                <TopBar userEmail={user?.email} />
                {isSample && (
                  <div role="note" className="border-b border-src-sample/30 bg-src-sample/10">
                    <p className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-2.5 text-[13px] leading-snug md:px-8">
                      <FlaskConical className="mt-0.5 size-4 shrink-0 text-src-sample" aria-hidden />
                      {t.data.sampleBanner}
                    </p>
                  </div>
                )}
                <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-28 md:px-8 lg:pb-16">
                  {children}
                </main>
              </div>
            </div>
            <MobileNav />
          </TooltipProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
