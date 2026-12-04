"use client";

import Link from "next/link";
import { Bookmark, BookmarkCheck, Bot, Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";
import { fmt, formatDate } from "@/i18n/config";
import { billLabel, billPath, districtLabel, stageIndex, stageTrack } from "@/lib/civic";
import { useSaved, type SavedItem } from "@/lib/saved";
import type { BillStage, BillSummary, BillType, Member, VoteSummary } from "@/lib/data/types";
import { DataBadge, PartyDot, StagePill, VoteBar, VoteKindBadge } from "./primitives";

// ── Follow ───────────────────────────────────────────────────────────────

export function FollowButton({ item, className }: { item: Omit<SavedItem, "savedAt">; className?: string }) {
  const { t } = useI18n();
  const { isSaved, toggle } = useSaved();
  const saved = isSaved(item.type, item.id);
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <button
      type="button"
      onClick={() => toggle(item)}
      aria-pressed={saved}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors active:translate-y-px",
        saved ? "border-primary/20 bg-accent text-accent-foreground" : "bg-background hover:bg-muted",
        className,
      )}
    >
      <Icon className="size-4" aria-hidden />
      {saved ? t.member.following : t.member.follow}
    </button>
  );
}

// ── Bill stage timeline ──────────────────────────────────────────────────

export function BillStageTrack({ type, stage, className }: { type: BillType; stage: BillStage; className?: string }) {
  const { t } = useI18n();
  const track = stageTrack(type);
  const current = stageIndex(type, stage);
  return (
    <ol className={cn("grid gap-0", className)} style={{ gridTemplateColumns: `repeat(${track.length}, minmax(0, 1fr))` }}>
      {track.map((s, i) => {
        const reached = i <= current;
        const isCurrent = i === current;
        return (
          <li key={s} className="relative flex flex-col items-start" aria-current={isCurrent ? "step" : undefined}>
            <div className="flex w-full items-center">
              <span
                className={cn(
                  "z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors",
                  reached ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
                  isCurrent && "ring-4 ring-primary/15",
                )}
              >
                {reached && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
              </span>
              {i < track.length - 1 && <span className={cn("h-0.5 flex-1", i < current ? "bg-primary" : "bg-border")} />}
            </div>
            <span className={cn("mt-2 pr-2 text-xs leading-snug", reached ? "font-medium text-foreground" : "text-muted-foreground")}>
              {t.stages[s]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// ── Bill card ────────────────────────────────────────────────────────────

export function BillRow({ bill, sample }: { bill: BillSummary; sample?: boolean }) {
  const { t, locale } = useI18n();
  return (
    <Link
      href={billPath(bill.congress, bill.type, bill.number)}
      className="group flex items-start gap-4 rounded-xl px-3 py-3.5 -mx-3 transition-colors hover:bg-muted/60"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[13px] font-semibold text-primary">{billLabel(bill.type, bill.number)}</span>
          <StagePill stage={bill.stage} />
          {sample && <DataBadge kind="sample" />}
        </div>
        <p className="mt-1.5 line-clamp-2 text-[15px] leading-snug font-medium text-foreground">{bill.title}</p>
        {bill.oneLiner && (
          <p className="mt-1 flex items-start gap-1.5 text-sm leading-snug text-foreground/80" lang={locale}>
            <Bot className="mt-0.5 size-3.5 shrink-0 text-src-ai" aria-label={t.data.ai} />
            <span title={t.data.aiHint}>{bill.oneLiner[locale]}</span>
          </p>
        )}
        {bill.latestAction && (
          <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
            <span className="tabular-nums">{formatDate(bill.latestAction.date, locale)}</span> · {bill.latestAction.text}
          </p>
        )}
      </div>
      <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden />
    </Link>
  );
}

// ── Vote row ─────────────────────────────────────────────────────────────

export function voteHref(v: Pick<VoteSummary, "chamber" | "congress" | "session" | "roll">) {
  return `/votes/${v.chamber}/${v.congress}/${v.session}/${v.roll}`;
}

export function VoteRow({ vote, sample, right }: { vote: VoteSummary; sample?: boolean; right?: React.ReactNode }) {
  const { t, locale } = useI18n();
  return (
    // The whole row is clickable through the stretched link on the question; the vote-type ⓘ sits above it.
    <div className="group relative -mx-3 flex flex-col gap-3 rounded-xl px-3 py-3.5 transition-colors hover:bg-muted/60 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{vote.chamber === "house" ? t.votes.house : t.votes.senate}</span>
          <span>·</span>
          <span className="tabular-nums">{formatDate(vote.date, locale)}</span>
          <span>·</span>
          <span>{fmt(t.votes.roll, { roll: vote.roll })}</span>
          <VoteKindBadge kind={vote.kind} />
          {sample && <DataBadge kind="sample" />}
        </div>
        <p className="mt-1.5 line-clamp-1 text-[15px] font-medium">
          <Link href={voteHref(vote)} className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring/50">
            {vote.question}
            {vote.bill && <span className="font-mono text-[13px] text-primary"> · {vote.bill.label}</span>}
          </Link>
        </p>
        {vote.title && <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{vote.title}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-4 sm:w-56">
        {right ?? (
          <div className="w-full">
            <div className="mb-1.5 text-xs font-medium">{vote.result}</div>
            <VoteBar totals={vote.totals} compact />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Member card ──────────────────────────────────────────────────────────

export function MemberAvatar({ member, size = 56 }: { member: Pick<Member, "name" | "photoUrl">; size?: number }) {
  const initials = member.name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return member.photoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- official portraits are served from congress.gov
    <img src={member.photoUrl} alt="" width={size} height={size} className="shrink-0 rounded-xl bg-muted object-cover object-top" style={{ width: size, height: size }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-xl bg-accent font-semibold text-accent-foreground" style={{ width: size, height: size, fontSize: size / 3 }}>
      {initials}
    </span>
  );
}

export function MemberCard({ member, role, sample }: { member: Member; role: string; sample?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5 transition-shadow hover:shadow-sm">
      <div className="flex items-start gap-4">
        <MemberAvatar member={member} />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{role}</div>
          <Link href={`/representatives/${member.bioguideId}`} className="mt-0.5 block text-lg leading-tight font-semibold hover:underline underline-offset-4">
            {member.name}
          </Link>
          <div className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <PartyDot party={member.party} />
            {t.parties[member.party]} · {districtLabel(member.state, member.chamber === "house" ? (member.district ?? 0) : undefined)}
          </div>
        </div>
        {sample && <DataBadge kind="sample" />}
      </div>
      <div className="flex items-center gap-2">
        <Link href={`/representatives/${member.bioguideId}`} className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          {t.reps.viewProfile}
        </Link>
        <FollowButton
          item={{
            type: "member",
            id: member.bioguideId,
            label: member.name,
            sublabel: `${member.party}-${districtLabel(member.state, member.chamber === "house" ? (member.district ?? 0) : undefined)}`,
            href: `/representatives/${member.bioguideId}`,
          }}
        />
      </div>
    </div>
  );
}
