"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useI18n } from "@/i18n/client";
import type { MemberVote, Position } from "@/lib/data/types";
import { EmptyState, PartyDot, PositionPill } from "./primitives";

const ORDER: Position[] = ["yes", "no", "present", "not_voting"];

export function MemberVoteTable({ members }: { members: MemberVote[] }) {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [pos, setPos] = useState<Position | "">("");
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return members
      .filter((m) => (!pos || m.position === pos) && (!n || m.name.toLowerCase().includes(n) || m.state.toLowerCase() === n))
      .sort((a, b) => a.state.localeCompare(b.state) || a.name.localeCompare(b.name));
  }, [members, q, pos]);

  if (!members.length) return <EmptyState>{t.votes.noMembers}</EmptyState>;
  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.votes.filterMembers}
            aria-label={t.votes.filterMembers}
            className="h-10 w-full rounded-xl border bg-card pl-9 pr-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
          />
        </div>
        <div className="flex gap-1" role="group">
          {(["", ...ORDER] as const).map((p) => (
            <button
              key={p || "all"}
              onClick={() => setPos(p)}
              aria-pressed={pos === p}
              className={`h-10 rounded-lg px-3 text-xs font-medium ring-1 ring-inset ${pos === p ? "bg-primary text-primary-foreground ring-primary" : "ring-border hover:bg-muted"}`}
            >
              {p ? t.positions[p] : t.explore.tabs.all}
            </button>
          ))}
        </div>
      </div>
      <ul className="grid gap-x-6 sm:grid-cols-2">
        {shown.map((m) => (
          <li key={`${m.bioguideId ?? m.name}-${m.state}`} className="flex items-center justify-between gap-3 border-b py-2 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <PartyDot party={m.party} />
              {m.bioguideId ? (
                <Link href={`/representatives/${m.bioguideId}`} className="truncate hover:underline underline-offset-4">
                  {m.name}
                </Link>
              ) : (
                <span className="truncate">{m.name}</span>
              )}
              <span className="shrink-0 text-xs text-muted-foreground">
                {m.party}-{m.state}
              </span>
            </span>
            <PositionPill position={m.position} />
          </li>
        ))}
      </ul>
    </div>
  );
}
