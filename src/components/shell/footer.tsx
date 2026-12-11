"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";

export function Footer() {
  const { t } = useI18n();
  const links = [
    { href: "/explore", label: t.nav.explore },
    { href: "/saved", label: t.nav.saved },
    { href: "/learn", label: t.nav.learn },
  ];
  return (
    <footer className="bg-foreground pb-24 text-background md:pb-0">
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-7 text-base md:px-8">
        <p>{t.common.footer}</p>
        <nav aria-label={t.common.morePages} className="flex flex-wrap gap-x-6">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
