"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useI18n } from "@/i18n/client";
import type { MemberVotePosition, VoteKind } from "@/lib/data/types";

const KIND_ORDER: VoteKind[] = ["passage", "amendment", "procedural", "cloture", "nomination", "veto_override", "other"];

/** A member's positions, grouped by vote kind. */
export function MemberPatternChart({ positions }: { positions: MemberVotePosition[] }) {
  const { t } = useI18n();
  const data = KIND_ORDER.map((k) => {
    const ps = positions.filter((p) => p.vote.kind === k);
    return {
      label: t.voteKinds[k],
      yes: ps.filter((p) => p.position === "yes").length,
      no: ps.filter((p) => p.position === "no").length,
      other: ps.filter((p) => p.position === "present" || p.position === "not_voting").length,
    };
  }).filter((d) => d.yes + d.no + d.other > 0);
  return (
    <figure>
      <div className="h-48" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 0, right: 16, top: 4, bottom: 4 }}>
            <XAxis type="number" hide allowDecimals={false} />
            <YAxis type="category" dataKey="label" width={150} tickLine={false} axisLine={false} tick={{ fontSize: 15, fill: "var(--muted-foreground)" }} />
            <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ borderRadius: 10, border: "1px solid var(--border)", fontSize: 15, background: "var(--popover)" }} />
            <Bar dataKey="yes" name={t.votes.yes} stackId="a" fill="var(--vote-yes)" barSize={18} />
            <Bar dataKey="no" name={t.votes.no} stackId="a" fill="var(--vote-no)" />
            <Bar dataKey="other" name={`${t.votes.present} / ${t.votes.notVoting}`} stackId="a" fill="var(--vote-nv)" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">{data.map((d) => `${d.label}: ${t.votes.yes} ${d.yes}, ${t.votes.no} ${d.no}, ${t.votes.notVoting} ${d.other}`).join("; ")}</figcaption>
    </figure>
  );
}
