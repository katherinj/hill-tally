"use client";
/**
 * Small, presentational building blocks shared across Hilltally pages.
 * Client components so they can read the active dictionary; they render fine on the server too.
 */
import Link from "next/link";
import { BadgeCheck, Bot, FlaskConical, Info, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";
import { fmt, formatDate, formatNumber } from "@/i18n/config";
import { districtLabel } from "@/lib/civic";
import type { BillStage, Party, Source, SourceKind, VoteKind, VoteTotals } from "@/lib/data/types";

// ── Provenance ───────────────────────────────────────────────────────────

const KIND_STYLE: Record<SourceKind, { icon: typeof BadgeCheck; cls: string }> = {
  official: { icon: BadgeCheck, cls: "text-src-official bg-src-official/8 ring-src-official/20" },
  community: { icon: Users, cls: "text-src-community bg-src-community/8 ring-src-community/25" },
  ai: { icon: Bot, cls: "text-src-ai bg-src-ai/8 ring-src-ai/25" },
  sample: { icon: FlaskConical, cls: "text-src-sample bg-src-sample/10 ring-src-sample/30" },
};

export function DataBadge({ kind, className }: { kind: SourceKind; className?: string }) {
  const { t } = useI18n();
  const { icon: Icon, cls } = KIND_STYLE[kind];
  const hint = { official: t.data.officialHint, community: t.data.communityHint, ai: t.data.aiHint, sample: t.data.sampleHint }[kind];
  return (
    <span
      title={hint}
      className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap", cls, className)}
    >
      <Icon className="size-3" aria-hidden />
      {t.data[kind]}
    </span>
  );
}

export function SourceNote({ sources, fetchedAt, className }: { sources: Source[]; fetchedAt?: string; className?: string }) {
  const { t, locale } = useI18n();
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground", className)}>
      <span className="inline-flex items-center gap-1">
        <Info className="size-3.5" aria-hidden />
        {sources.length > 1 ? t.data.sources : t.data.source}:
      </span>
      {sources.map((s) => (
        <span key={s.name} className="inline-flex items-center gap-1.5">
          {s.url ? (
            <a href={s.url} target="_blank" rel="noreferrer" className="underline decoration-border underline-offset-2 hover:text-foreground">
              {s.name}
            </a>
          ) : (
            s.name
          )}
          <DataBadge kind={s.kind} />
        </span>
      ))}
      {fetchedAt && (
        <span>
          · {t.data.fetched} {formatDate(fetchedAt, locale)}{" "}
          {new Date(fetchedAt).toLocaleTimeString(locale === "es" ? "es-US" : "en-US", { hour: "numeric", minute: "2-digit" })}
        </span>
      )}
    </div>
  );
}

// ── Party ────────────────────────────────────────────────────────────────

const PARTY_DOT: Record<Party, string> = {
  D: "bg-party-d",
  R: "bg-party-r",
  I: "bg-party-i",
  ID: "bg-party-i",
  L: "bg-party-i",
  unknown: "bg-muted-foreground/40",
};

export function PartyDot({ party, className }: { party: Party; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-full", PARTY_DOT[party], className)} />;
}

export function PartyLabel({ party, state, district, className }: { party: Party; state: string; district?: number; className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm text-muted-foreground", className)}>
      <PartyDot party={party} />
      <span>
        {t.parties[party]} · {districtLabel(state, district)}
      </span>
    </span>
  );
}

// ── Votes ────────────────────────────────────────────────────────────────

const KIND_TONE: Record<VoteKind, string> = {
  passage: "bg-primary text-primary-foreground",
  amendment: "bg-accent text-accent-foreground",
  procedural: "bg-secondary text-secondary-foreground ring-1 ring-inset ring-border",
  cloture: "bg-secondary text-secondary-foreground ring-1 ring-inset ring-border",
  nomination: "bg-accent text-accent-foreground",
  veto_override: "bg-primary text-primary-foreground",
  other: "bg-secondary text-muted-foreground",
};

export function VoteKindBadge({ kind, withHelp = false }: { kind: VoteKind; withHelp?: boolean }) {
  const { t } = useI18n();
  return (
    <span
      title={t.voteKindHelp[kind]}
      className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide whitespace-nowrap", KIND_TONE[kind])}
    >
      {t.voteKinds[kind]}
      {withHelp && <Info className="size-3 opacity-70" aria-hidden />}
    </span>
  );
}

export function VoteBar({ totals, compact = false, className }: { totals?: VoteTotals; compact?: boolean; className?: string }) {
  const { t, locale } = useI18n();
  if (!totals) return <span className="text-xs text-muted-foreground">{t.votes.totalsUnavailable}</span>;
  const total = totals.yes + totals.no + totals.present + totals.notVoting || 1;
  const segs = [
    { k: "yes", v: totals.yes, cls: "bg-vote-yes", label: t.votes.yes },
    { k: "no", v: totals.no, cls: "bg-vote-no", label: t.votes.no },
    { k: "present", v: totals.present, cls: "bg-vote-present", label: t.votes.present },
    { k: "nv", v: totals.notVoting, cls: "bg-vote-nv", label: t.votes.notVoting },
  ];
  const summary = segs.map((s) => `${s.label} ${s.v}`).join(", ");
  return (
    <div className={cn("w-full", className)}>
      <div role="img" aria-label={summary} className={cn("flex w-full overflow-hidden rounded-full bg-muted", compact ? "h-1.5" : "h-2.5")}>
        {segs.map((s) => (s.v ? <div key={s.k} className={cn(s.cls, "transition-all")} style={{ width: `${(s.v / total) * 100}%` }} /> : null))}
      </div>
      {!compact && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {segs.map((s) =>
            s.v || s.k === "yes" || s.k === "no" ? (
              <span key={s.k} className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span className={cn("size-2 rounded-sm", s.cls)} />
                {s.label} <span className="font-mono font-medium text-foreground tabular-nums">{formatNumber(s.v, locale)}</span>
              </span>
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}

export function PositionPill({ position }: { position: "yes" | "no" | "present" | "not_voting" }) {
  const { t } = useI18n();
  const cls = {
    yes: "bg-vote-yes/15 text-[color-mix(in_oklch,var(--vote-yes),black_25%)] ring-vote-yes/30",
    no: "bg-vote-no/20 text-[color-mix(in_oklch,var(--vote-no),black_40%)] ring-vote-no/40",
    present: "bg-vote-present/15 text-foreground ring-vote-present/30",
    not_voting: "bg-muted text-muted-foreground ring-border",
  }[position];
  return <span className={cn("inline-flex min-w-16 justify-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset", cls)}>{t.positions[position]}</span>;
}

// ── Bills ────────────────────────────────────────────────────────────────

export function StagePill({ stage }: { stage: BillStage }) {
  const { t } = useI18n();
  const done = stage === "law" || stage === "agreed";
  const ended = stage === "vetoed" || stage === "failed";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        done ? "bg-primary text-primary-foreground ring-primary" : ended ? "bg-muted text-muted-foreground ring-border" : "bg-accent text-accent-foreground ring-primary/15",
      )}
    >
      <span className={cn("size-1.5 rounded-full", done ? "bg-primary-foreground" : ended ? "bg-muted-foreground" : "bg-primary")} />
      {t.stages[stage]}
    </span>
  );
}

// ── Layout helpers ───────────────────────────────────────────────────────

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}

export function SectionHeader({ title, subtitle, href, action }: { title: string; subtitle?: string; href?: string; action?: string }) {
  const { t } = useI18n();
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="shrink-0 text-sm font-medium text-primary hover:underline underline-offset-4">
          {action ?? t.overview.viewAll} →
        </Link>
      )}
    </div>
  );
}

export function Panel({ className, children, ...rest }: React.ComponentProps<"section">) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] md:p-6", className)} {...rest}>
      {children}
    </section>
  );
}

export function EmptyState({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground", className)}>{children}</p>;
}

export function Fmt({ template, vars }: { template: string; vars: Record<string, string | number> }) {
  return <>{fmt(template, vars)}</>;
}
