"use client";
/**
 * Vote-type label with a hover/focus tooltip (short definition) and an ⓘ button that opens
 * the full explanation: what the vote is, what "yes" and "no" mean, and how it appears on the record.
 */
import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";
import { Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { VoteKind } from "@/lib/data/types";

export const VOTE_KIND_ORDER: VoteKind[] = ["passage", "amendment", "procedural", "cloture", "nomination", "veto_override", "other"];

const KIND_TONE: Record<VoteKind, string> = {
  passage: "bg-primary text-primary-foreground",
  amendment: "bg-accent text-accent-foreground",
  procedural: "bg-secondary text-secondary-foreground ring-1 ring-inset ring-border",
  cloture: "bg-secondary text-secondary-foreground ring-1 ring-inset ring-border",
  nomination: "bg-accent text-accent-foreground",
  veto_override: "bg-primary text-primary-foreground",
  other: "bg-secondary text-muted-foreground",
};

const LEARN_SLUG: Partial<Record<VoteKind, string>> = { cloture: "filibuster", veto_override: "veto" };

export function VoteKindBadge({ kind, info = true, className }: { kind: VoteKind; info?: boolean; className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn("relative z-10 inline-flex items-center rounded-md text-[11px] font-medium uppercase tracking-wide whitespace-nowrap", KIND_TONE[kind], className)}>
      <Tooltip>
        <TooltipTrigger render={<span tabIndex={0} className="cursor-help rounded-md py-0.5 pl-1.5 pr-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/50" />}>
          {t.voteKinds[kind]}
        </TooltipTrigger>
        <TooltipContent className="normal-case tracking-normal">{t.voteKindHelp[kind]}</TooltipContent>
      </Tooltip>
      {info ? <VoteKindInfoButton kind={kind} /> : <span className="pr-0.5" />}
    </span>
  );
}

export function VoteKindInfoButton({ kind, className }: { kind: VoteKind; className?: string }) {
  const { t } = useI18n();
  const d = t.voteKindDetail[kind];
  const slug = LEARN_SLUG[kind];
  return (
    <Dialog.Root>
      <Dialog.Trigger
        aria-label={fmt(t.voteKindInfo.open, { kind: t.voteKinds[kind] })}
        onClick={(e) => e.stopPropagation()}
        className={cn("grid size-5 place-items-center rounded-md opacity-75 outline-none hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/50", className)}
      >
        <Info className="size-3.5" aria-hidden />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/20 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-xs" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[85dvh] w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border bg-popover p-6 text-sm text-popover-foreground shadow-xl transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="text-lg font-semibold">{t.voteKinds[kind]}</Dialog.Title>
            <Dialog.Close aria-label={t.common.close} className="-mt-1 -mr-2 grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
              <X className="size-4" aria-hidden />
            </Dialog.Close>
          </div>
          <Dialog.Description className="mt-1 text-muted-foreground">{t.voteKindHelp[kind]}</Dialog.Description>
          <dl className="mt-5 space-y-4">
            <Item label={t.voteKindInfo.whatItIs}>{d.what}</Item>
            <div className="grid gap-3 sm:grid-cols-2">
              <Item label={t.voteKindInfo.yesMeans} tone="yes">
                {d.yes}
              </Item>
              <Item label={t.voteKindInfo.noMeans} tone="no">
                {d.no}
              </Item>
            </div>
            <Item label={t.voteKindInfo.example}>
              <span className="font-mono text-[13px]">{d.example}</span>
            </Item>
          </dl>
          {slug && (
            <Link href={`/learn/${slug}`} className="mt-5 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">
              {t.voteKindInfo.learnMore} →
            </Link>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Item({ label, tone, children }: { label: string; tone?: "yes" | "no"; children: React.ReactNode }) {
  return (
    <div className={cn(tone && "rounded-xl p-3 ring-1 ring-inset", tone === "yes" && "bg-vote-yes/8 ring-vote-yes/25", tone === "no" && "bg-vote-no/10 ring-vote-no/30")}>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 leading-relaxed">{children}</dd>
    </div>
  );
}

/** A row of every vote type present, each with its tooltip and ⓘ — a legend for voting records. */
export function VoteKindGuide({ kinds, className }: { kinds: VoteKind[]; className?: string }) {
  const { t } = useI18n();
  const present = VOTE_KIND_ORDER.filter((k) => kinds.includes(k));
  if (!present.length) return null;
  return (
    <div className={cn("rounded-xl border border-dashed p-4", className)}>
      <h3 className="text-sm font-medium">{t.voteKindInfo.guide}</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">{t.voteKindInfo.guideHint}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {present.map((k) => (
          <VoteKindBadge key={k} kind={k} />
        ))}
      </div>
    </div>
  );
}
