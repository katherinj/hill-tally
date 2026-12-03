"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";
import { isActive, NAV } from "./nav-items";

/** Bottom tab bar on small screens: the five most-used destinations. Learn & Saved live in the top bar menu. */
const MOBILE = NAV.filter((n) => ["/", "/representatives", "/legislation", "/votes", "/explore"].includes(n.href));

export function MobileNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
    >
      {MOBILE.map(({ href, key, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn("flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-medium", active ? "text-primary" : "text-muted-foreground")}
          >
            <Icon className="size-5" aria-hidden />
            <span className="truncate max-w-full px-1">{t.nav[key]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
