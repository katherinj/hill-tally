"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Bookmark, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";
import { setLocale } from "@/i18n/actions";
import type { Locale } from "@/i18n/config";
import { Logo } from "./logo";
import { isActive, NAV } from "./nav-items";

export function Header() {
  const pathname = usePathname();
  const { t } = useI18n();
  return (
    <header className="mx-auto flex w-full max-w-[1160px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-4 md:px-8 md:py-5">
      <Logo />
      <nav aria-label="Primary" className="order-last hidden w-full gap-0.5 md:flex xl:order-none xl:w-auto">
        {NAV.map(({ href, key }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center rounded-full px-3 text-base font-bold whitespace-nowrap transition-colors first:md:-ml-3 first:xl:ml-0",
                active ? "bg-mint text-accent-foreground first:md:ml-0" : "hover:bg-surface",
              )}
            >
              {t.nav[key]}
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center gap-1">
        <IconLink href="/explore" label={t.nav.explore} icon={Search} />
        <IconLink href="/saved" label={t.nav.saved} icon={Bookmark} className="hidden sm:grid" />
        <LanguageToggle />
      </div>
    </header>
  );
}

function IconLink({ href, label, icon: Icon, className }: { href: string; label: string; icon: typeof Search; className?: string }) {
  return (
    <Link href={href} aria-label={label} title={label} className={cn("grid size-11 place-items-center rounded-full hover:bg-surface", className)}>
      <Icon className="size-5" aria-hidden />
    </Link>
  );
}

const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "es", name: "Español" },
] as const;

function LanguageToggle() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const choose = (l: Locale) =>
    start(async () => {
      await setLocale(l);
      document.documentElement.lang = l;
      router.refresh();
    });
  return (
    <div role="group" aria-label={t.top.language} className={cn("ml-1 flex rounded-full bg-muted p-1 text-sm font-bold", pending && "opacity-60")}>
      {LANGUAGES.map(({ code, name }) => (
        <button
          key={code}
          type="button"
          onClick={() => choose(code)}
          aria-pressed={locale === code}
          aria-label={name}
          lang={code}
          className={cn("h-10 min-w-10 rounded-full px-2.5 transition-colors sm:px-3", locale === code ? "bg-foreground text-background" : "hover:bg-background/70")}
        >
          <span className="sm:hidden">{code.toUpperCase()}</span>
          <span className="hidden sm:inline">{name}</span>
        </button>
      ))}
    </div>
  );
}
