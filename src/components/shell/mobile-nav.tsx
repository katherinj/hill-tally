"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";
import { isActive, MOBILE_NAV } from "./nav-items";

/** Bottom tab bar on phones. Search lives in the header; saved items in the footer. */
export function MobileNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t-2 border-foreground bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
      {MOBILE_NAV.map(({ href, short, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 py-2 text-[12px]", active ? "bg-mint font-bold text-accent-foreground" : "font-medium")}
          >
            <Icon className="size-5" aria-hidden />
            <span className="max-w-full truncate px-0.5">{t.nav[short]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
