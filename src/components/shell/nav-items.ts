import { BookOpen, FileText, House, Users, Vote } from "lucide-react";
import type { Dictionary } from "@/i18n/en";

type NavItem = { href: string; key: keyof Dictionary["nav"]; short: keyof Dictionary["nav"]; icon: typeof House };

/** The four destinations in the header. `short` is the label for the narrow mobile tab bar. */
export const NAV: NavItem[] = [
  { href: "/representatives", key: "representatives", short: "repsShort", icon: Users },
  { href: "/legislation", key: "legislation", short: "billsShort", icon: FileText },
  { href: "/votes", key: "votes", short: "votes", icon: Vote },
  { href: "/learn", key: "learn", short: "learn", icon: BookOpen },
];

export const MOBILE_NAV: NavItem[] = [{ href: "/", key: "overview", short: "overview", icon: House }, ...NAV];

export const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
