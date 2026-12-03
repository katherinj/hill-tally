import { BookOpen, Bookmark, Compass, FileText, LayoutDashboard, Users, Vote } from "lucide-react";
import type { Dictionary } from "@/i18n/en";

export const NAV = [
  { href: "/", key: "overview", icon: LayoutDashboard },
  { href: "/representatives", key: "representatives", icon: Users },
  { href: "/legislation", key: "legislation", icon: FileText },
  { href: "/votes", key: "votes", icon: Vote },
  { href: "/explore", key: "explore", icon: Compass },
  { href: "/learn", key: "learn", icon: BookOpen },
  { href: "/saved", key: "saved", icon: Bookmark },
] as const satisfies readonly { href: string; key: keyof Dictionary["nav"]; icon: unknown }[];

export const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
