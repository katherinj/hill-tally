"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Bell, BookOpen, Bookmark, LogIn, LogOut, Menu, Search, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";
import { setLocale } from "@/i18n/actions";
import type { Locale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/client";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Logo } from "./logo";

export function TopBar({ userEmail }: { userEmail?: string | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const [q, setQ] = useState("");

  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-8">
        <Logo className="lg:hidden" />
        <form
          role="search"
          className="relative ml-auto hidden max-w-md flex-1 md:block lg:ml-0"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) router.push(`/explore?q=${encodeURIComponent(q.trim())}`);
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.top.searchPlaceholder}
            aria-label={t.top.searchPlaceholder}
            className="h-10 w-full rounded-xl border bg-card pl-9 pr-3 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/30"
          />
        </form>
        <div className="ml-auto flex items-center gap-1.5">
          <Link href="/explore" className="grid size-9 place-items-center rounded-lg hover:bg-muted md:hidden" aria-label={t.nav.explore}>
            <Search className="size-4.5" />
          </Link>
          <LanguageToggle />
          <Notifications />
          <UserMenu email={userEmail} />
          <MobileMore />
        </div>
      </div>
    </header>
  );
}

export function LanguageToggle() {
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
    <div role="group" aria-label={t.top.language} className={cn("flex h-9 items-center rounded-lg border bg-card p-0.5 text-xs font-semibold", pending && "opacity-60")}>
      {(["en", "es"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => choose(l)}
          aria-pressed={locale === l}
          lang={l}
          className={cn("h-full rounded-md px-2.5 uppercase transition-colors", locale === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function Notifications() {
  const { t } = useI18n();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="grid size-9 place-items-center rounded-lg hover:bg-muted" aria-label={t.top.notifications}>
        <Bell className="size-4.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 p-0">
        <div className="border-b px-4 py-3 text-sm font-semibold">{t.top.notifications}</div>
        <p className="px-4 py-6 text-sm text-muted-foreground">{t.top.noNotifications}</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu({ email }: { email?: string | null }) {
  const { t } = useI18n();
  const router = useRouter();
  if (!email) {
    return (
      <Link href="/login" className="hidden h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:inline-flex">
        <LogIn className="size-4" aria-hidden />
        {t.top.signIn}
      </Link>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="grid size-9 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground" aria-label={t.top.account}>
        {email[0]?.toUpperCase() ?? <UserRound className="size-4" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="truncate text-xs text-muted-foreground">{email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/saved")}>
          <Bookmark /> {t.nav.saved}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={async () => {
            await createClient()?.auth.signOut();
            router.refresh();
          }}
        >
          <LogOut /> {t.top.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileMore() {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="grid size-9 place-items-center rounded-lg hover:bg-muted lg:hidden" aria-label={t.common.menu}>
        <Menu className="size-4.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => router.push("/learn")}>
          <BookOpen /> {t.nav.learn}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/saved")}>
          <Bookmark /> {t.nav.saved}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/login")}>
          <LogIn /> {t.top.signIn}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
