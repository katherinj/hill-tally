"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { Logo } from "./logo";
import { isActive, NAV } from "./nav-items";

export function Sidebar({ congress, session }: { congress: number; session: number }) {
  const pathname = usePathname();
  const { t, locale } = useI18n();
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-sidebar px-3 py-5 lg:flex">
      <Logo className="px-2" />
      <nav className="mt-8 flex flex-col gap-0.5" aria-label="Primary">
        {NAV.map(({ href, key, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
              )}
            >
              <Icon className={cn("size-4.5", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} aria-hidden />
              {t.nav[key]}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto rounded-xl border bg-card px-3 py-3 text-xs text-muted-foreground">
        <div className="font-medium text-foreground">
          {fmt(t.overview.session, { congress: locale === "es" ? congress : `${congress}th`, session })}
        </div>
        <div className="mt-0.5">{t.common.nonpartisan}</div>
      </div>
    </aside>
  );
}
