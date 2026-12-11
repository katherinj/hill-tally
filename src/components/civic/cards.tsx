"use client";

import Link from "next/link";
import { Bookmark, BookmarkCheck, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";
import { fmt, formatDate } from "@/i18n/config";
import { billLabel, billPath, districtLabel, stageIndex, stageTrack, voteApproved } from "@/lib/civic";
import type { Dictionary } from "@/i18n/en";
import { useSaved, type SavedItem } from "@/lib/saved";
import type { BillStage, BillSummary, BillType, Member, VoteSummary } from "@/lib/data/types";
import { DataBadge, PartyDot, VoteBar, VoteKindBadge } from "./primitives";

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
        "inline-flex h-11 items-center gap-1.5 rounded-xl border-2 px-4 text-base font-bold transition-colors",
        saved ? "border-primary bg-mint text-accent-foreground" : "border-foreground bg-background hover:bg-mint",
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
  // Stacked on phones, side by side from md up: the labels are too long for six narrow columns.
  return (
    <ol className={cn("flex flex-col gap-3 md:grid md:gap-0", className)} style={{ gridTemplateColumns: `repeat(${track.length}, minmax(0, 1fr))` }}>
      {track.map((s, i) => {
        const reached = i <= current;
        const isCurrent = i === current;
        return (
          <li key={s} className="relative flex items-center gap-3 md:flex-col md:items-start md:gap-0" aria-current={isCurrent ? "step" : undefined}>
            <div className="flex items-center md:w-full">
              <span
                className={cn(
                  "z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors",
                  reached ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
                  isCurrent && "ring-4 ring-primary/15",
                )}
              >
                {reached && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
              </span>
              {i < track.length - 1 && <span className={cn("hidden h-0.5 flex-1 md:block", i < current ? "bg-primary" : "bg-border")} />}
            </div>
            <span className={cn("pr-2 text-base leading-snug md:mt-2 md:text-sm", reached ? "font-bold text-foreground" : "text-muted-foreground")}>
              {t.stages[s]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// ── Bill card ────────────────────────────────────────────────────────────

/** Leads with the AI one-liner when we have one (always labeled), otherwise the official title. */
export function BillCard({ bill, sample }: { bill: BillSummary; sample?: boolean }) {
  const { t, locale } = useI18n();
  const oneLiner = bill.oneLiner?.[locale];
  const forYou = bill.forYou?.[locale];
  return (
    <Link
      href={billPath(bill.congress, bill.type, bill.number)}
      className="group flex h-full flex-col gap-3 rounded-2xl border-2 border-foreground bg-card p-5 transition-colors hover:bg-mint md:p-6"
    >
      {bill.impactAreas && bill.impactAreas.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {bill.impactAreas.slice(0, 3).map((a) => (
            <span key={a} className="rounded-full bg-mint px-3 py-1 text-sm font-bold group-hover:bg-background">
              {t.impactAreas[a] ?? a}
            </span>
          ))}
        </div>
      )}
      <h3 className={cn("font-bold", oneLiner ? "text-xl leading-snug" : "line-clamp-4 text-lg leading-snug")} lang={oneLiner ? locale : "en"}>
        {oneLiner ?? bill.title}
      </h3>
      {oneLiner && forYou && (
        <p className="line-clamp-4 text-base leading-normal text-body" lang={locale}>
          <strong className="text-foreground">{t.bills.forYouShort}</strong> {forYou}
        </p>
      )}
      <p className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-sm text-muted-foreground">
        <span className="font-bold text-foreground">{billLabel(bill.type, bill.number)}</span>
        <span aria-hidden>·</span>
        <span>{t.stages[bill.stage]}</span>
        {bill.latestAction && (
          <>
            <span aria-hidden>·</span>
            <span>{formatDate(bill.latestAction.date, locale)}</span>
          </>
        )}
        {oneLiner && (
          <>
            <span aria-hidden>·</span>
            <span title={t.data.aiHint} className="text-src-ai">
              {t.bills.aiSummary}
            </span>
          </>
        )}
        {sample && <DataBadge kind="sample" />}
      </p>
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
    <div className="group relative -mx-3 flex flex-col gap-3 rounded-xl px-3 py-3.5 transition-colors hover:bg-card sm:flex-row sm:items-center">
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
        <p className="mt-1.5 text-base font-bold">
          <Link href={voteHref(vote)} className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring/50">
            {vote.question}
            {vote.bill && <span className="text-sm text-primary"> · {vote.bill.label}</span>}
          </Link>
        </p>
        {vote.title && <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{vote.title}</p>}
      </div>
      <div className={cn("flex shrink-0 items-center gap-4", !right && "sm:w-56")}>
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

/** One plain sentence saying what happened, e.g. "The House passed H.R. 3495". Unfamiliar results are quoted, not guessed. */
function voteSentence(vote: VoteSummary, t: Dictionary) {
  const s = t.voteStory;
  const bill = vote.bill?.label;
  const on = bill ? fmt(s.on, { bill }) : "";
  const to = bill ? fmt(s.to, { bill }) : "";
  const chamber = vote.chamber === "house" ? s.house : s.senate;
  const approved = voteApproved(vote.kind, vote.result);
  if (vote.kind === "other" || approved === undefined) return `${fmt(s.other, { chamber, on, question: vote.question })}. ${fmt(s.result, { result: vote.result })}.`;
  return `${fmt(s[vote.kind][approved ? "yes" : "no"], { chamber, on, to, what: bill ?? s.measure })}.`;
}

export function VoteCard({ vote, sample }: { vote: VoteSummary; sample?: boolean }) {
  const { t, locale } = useI18n();
  return (
    <div className="relative flex h-full flex-col gap-3 rounded-2xl bg-surface p-5 transition-colors hover:bg-muted md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-muted-foreground">
          {vote.chamber === "house" ? t.votes.house : t.votes.senate} · {formatDate(vote.date, locale)}
        </p>
        <VoteKindBadge kind={vote.kind} />
      </div>
      <h3 className="text-xl leading-snug font-bold">
        <Link href={voteHref(vote)} className="rounded-2xl outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring">
          {voteSentence(vote, t)}
        </Link>
      </h3>
      {vote.title && (
        <p className="line-clamp-2 text-base leading-normal text-body" lang="en">
          {vote.title}
        </p>
      )}
      <p className="text-base leading-normal text-body">{t.voteKindHelp[vote.kind]}</p>
      <div className="mt-auto flex flex-col gap-2 pt-1">
        {vote.totals && (
          <>
            <p className="text-base font-bold">{fmt(t.voteStory.totals, { yes: vote.totals.yes, no: vote.totals.no })}</p>
            <VoteBar totals={vote.totals} compact />
          </>
        )}
        {sample && <DataBadge kind="sample" className="self-start" />}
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
    <img src={member.photoUrl} alt="" width={size} height={size} className="shrink-0 rounded-2xl bg-muted object-cover object-top" style={{ width: size, height: size }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-2xl bg-accent font-semibold text-accent-foreground" style={{ width: size, height: size, fontSize: size / 3 }}>
      {initials}
    </span>
  );
}

export function MemberCard({ member, role, sample }: { member: Member; role: string; sample?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-4 rounded-2xl border-2 border-foreground bg-card p-5 md:p-6">
      <div className="flex items-start gap-4">
        <MemberAvatar member={member} size={88} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-muted-foreground">{role}</div>
          <Link href={`/representatives/${member.bioguideId}`} className="mt-0.5 block font-heading text-xl leading-tight font-bold hover:underline underline-offset-4">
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
        <Link href={`/representatives/${member.bioguideId}`} className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-primary px-4 text-base font-bold text-primary-foreground hover:bg-accent-foreground">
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
