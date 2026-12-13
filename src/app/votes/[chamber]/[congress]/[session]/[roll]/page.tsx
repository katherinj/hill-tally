import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink, Info } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { fmt, formatDate } from "@/i18n/config";
import { attempt, getVote, isSample } from "@/lib/data";
import type { Chamber, Party } from "@/lib/data/types";
import { ErrorPanel } from "@/components/civic/error-panel";
import { MemberVoteTable } from "@/components/civic/member-vote-table";
import { canonical } from "@/lib/site";
import { DataBadge, Panel, PartyDot, SourceNote, VoteBar, VoteKindBadge } from "@/components/civic/primitives";

type P = PageProps<"/votes/[chamber]/[congress]/[session]/[roll]">;

async function load(params: P["params"]) {
  const p = await params;
  const chamber = p.chamber as Chamber;
  const [congress, session, roll] = [Number(p.congress), Number(p.session), Number(p.roll)];
  if (!(chamber === "house" || chamber === "senate") || ![congress, session, roll].every((n) => Number.isInteger(n) && n > 0)) return null;
  return { chamber, congress, session, roll, res: await attempt(getVote(chamber, congress, session, roll)) };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = await load(params);
  if (!l?.res.ok || !l.res.value.data) return {};
  const v = l.res.value.data;
  return {
    title: `${v.question} — ${l.chamber === "house" ? "House" : "Senate"} roll call ${l.roll}`,
    description: v.title ?? `${v.question}: ${v.result}`,
    ...canonical(`/votes/${v.chamber}/${v.congress}/${v.session}/${v.roll}`),
  };
}

const PARTY_ORDER: Party[] = ["D", "R", "I", "ID", "L", "unknown"];

export default async function VotePage({ params }: P) {
  const l = await load(params);
  if (!l) notFound();
  const { t, locale } = await getI18n();
  if (!l.res.ok) return <ErrorPanel />;
  const v = l.res.value.data;
  if (!v) notFound();
  const parties = PARTY_ORDER.filter((p) => v.byParty[p]);

  return (
    <article className="space-y-6">
      <header>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link href="/votes" className="hover:text-foreground">
            {t.nav.votes}
          </Link>
          <span>/</span>
          <span>{v.chamber === "house" ? t.votes.house : t.votes.senate}</span>
          <span>·</span>
          <span>{fmt(t.votes.roll, { roll: v.roll })}</span>
          <span>·</span>
          <span className="tabular-nums">{formatDate(v.date, locale, "long")}</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <VoteKindBadge kind={v.kind} />
          {isSample && <DataBadge kind="sample" />}
        </div>
        <h1 className="mt-2 text-3xl leading-tight font-extrabold md:text-4xl">{v.question}</h1>
        {v.title && <p className="mt-2 max-w-3xl text-base leading-relaxed text-muted-foreground">{v.title}</p>}
        {v.bill && (
          <p className="mt-3 text-sm">
            {t.votes.on}{" "}
            <Link href={`/legislation/${v.bill.id.split("-").join("/")}`} className="font-semibold text-primary hover:underline underline-offset-4">
              {v.bill.label}
            </Link>
          </p>
        )}
      </header>

      <div role="note" className="flex items-start gap-3 rounded-2xl bg-mint px-6 py-5 text-base leading-relaxed">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <div className="space-y-1.5">
          <p>
            <span className="font-semibold">{t.voteKinds[v.kind]}.</span> {t.voteKindHelp[v.kind]}
          </p>
          <p>
            <span className="font-medium text-foreground">{t.voteKindInfo.yesMeans}:</span> {t.voteKindDetail[v.kind].yes}{" "}
            <span className="font-medium text-foreground">{t.voteKindInfo.noMeans}:</span> {t.voteKindDetail[v.kind].no}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold">
              {t.votes.result}: <span className="text-primary">{v.result}</span>
            </h2>
            {v.majorityRequired && <span className="text-sm text-muted-foreground">{fmt(t.votes.majorityRequired, { req: v.majorityRequired })}</span>}
          </div>
          <VoteBar totals={v.totals} />
        </Panel>
        <Panel>
          <h2 className="mb-4 text-xl font-bold">{t.votes.byParty}</h2>
          {parties.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="pb-2 font-medium" />
                  <th className="pb-2 text-right font-medium">{t.votes.yes}</th>
                  <th className="pb-2 text-right font-medium">{t.votes.no}</th>
                  <th className="pb-2 text-right font-medium">{t.votes.notVoting}</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {parties.map((p) => (
                  <tr key={p} className="border-t">
                    <td className="py-2 font-sans">
                      <span className="inline-flex items-center gap-2">
                        <PartyDot party={p} /> {t.parties[p]}
                      </span>
                    </td>
                    <td className="py-2 text-right">{v.byParty[p].yes}</td>
                    <td className="py-2 text-right">{v.byParty[p].no}</td>
                    <td className="py-2 text-right">{v.byParty[p].notVoting + v.byParty[p].present}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-muted-foreground">{t.data.notAvailable}</p>
          )}
        </Panel>
      </div>

      <Panel>
        <h2 className="mb-4 text-xl font-bold">{t.votes.members}</h2>
        <MemberVoteTable members={v.members} />
      </Panel>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SourceNote sources={l.res.value.sources} fetchedAt={l.res.value.fetchedAt} />
        {!isSample && (
          <a href={v.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border-2 border-foreground bg-background px-4 text-base font-bold hover:bg-mint">
            <ExternalLink className="size-4" aria-hidden /> {t.data.viewOriginal}
          </a>
        )}
      </div>
    </article>
  );
}
