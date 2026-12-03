"use client";

import Link from "next/link";
import { FileText, UserRound } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useSaved, type SavedItem } from "@/lib/saved";
import { EmptyState } from "./primitives";

export function SavedList({ type, limit, emptyText }: { type?: SavedItem["type"]; limit?: number; emptyText?: string }) {
  const { t } = useI18n();
  const { items } = useSaved();
  const shown = items.filter((i) => !type || i.type === type).slice(0, limit);
  if (!shown.length) return <EmptyState>{emptyText ?? t.saved.empty}</EmptyState>;
  return (
    <ul className="divide-y">
      {shown.map((i) => {
        const Icon = i.type === "bill" ? FileText : UserRound;
        return (
          <li key={`${i.type}:${i.id}`}>
            <Link href={i.href} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-muted/60">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className={i.type === "bill" ? "block font-mono text-[13px] font-semibold text-primary" : "block text-sm font-medium"}>{i.label}</span>
                {i.sublabel && <span className="block truncate text-xs text-muted-foreground">{i.sublabel}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
