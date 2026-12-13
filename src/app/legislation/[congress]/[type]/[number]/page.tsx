import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink, FileText } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { fmt, formatDate } from "@/i18n/config";
import { billLabel, billPath, districtLabel, isBillType, needsBothChambers } from "@/lib/civic";
import { attempt, getBill, isSample } from "@/lib/data";
import type { PlainExplanation } from "@/lib/data/types";
import { isAiConfigured } from "@/lib/ai/explain";
import { BillStageTrack, FollowButton, VoteRow } from "@/components/civic/cards";
import { ExplainButton } from "@/components/civic/explain-button";
import { ImpactList } from "@/components/civic/impact-list";
import { ErrorPanel } from "@/components/civic/error-panel";
import { canonical } from "@/lib/site";
import { DataBadge, EmptyState, Panel, PartyDot, SourceNote, StagePill } from "@/components/civic/primitives";

async function load(params: PageProps<"/legislation/[congress]/[type]/[number]">["params"]) {
  const { congress, type, number } = await params;
  const c = Number(congress);
  const ty = type.toLowerCase();
  if (!Number.isInteger(c) || c < 93 || !isBillType(ty) || !/^\d{1,5}$/.test(number)) return null;
  return { congress: c, type: ty, number, res: await attempt(getBill(c, ty, number)) };
}

export async function generateMetadata({ params }: PageProps<"/legislation/[congress]/[type]/[number]">): Promise<Metadata> {
  const l = await load(params);
  if (!l) return {};
  const bill = l.res.ok ? l.res.value.data : null;
  const { locale } = await getI18n();
  const plain = bill?.explanation?.[locale]?.oneLiner;
  return {
    title: `${billLabel(l.type, l.number)}${bill ? ` — ${bill.title}` : ""}`,
    // The plain-language line reads better in search results; the official title is the fallback.
    description: plain ?? bill?.title,
    ...canonical(billPath(l.congress, l.type, l.number)),
  };
}

export default async function BillPage({ params }: PageProps<"/legislation/[congress]/[type]/[number]">) {
  const l = await load(params);
  if (!l) notFound();
  const { t, locale } = await getI18n();
  if (!l.res.ok) return <ErrorPanel />;
  const bill = l.res.value.data;
  if (!bill) notFound();

  const label = billLabel(bill.type, bill.number);
  const aiEnabled = isAiConfigured();
  const primary: PlainExplanation | undefined = bill.explanation?.[locale];
  const secondary: PlainExplanation | undefined = locale === "en" ? undefined : bill.explanation?.en;
  const [showAll, rest] = [bill.actions.slice(0, 6), bill.actions.slice(6)];

  return (
    <article className="space-y-6">
      <header>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link href="/legislation" className="hover:text-foreground">
            {t.nav.legislation}
          </Link>
          <span>/</span>
          <span>{t.billTypes[bill.type]}</span>
          <span>·</span>
          <span>{locale === "es" ? `${bill.congress}.º Congreso` : `${bill.congress}th Congress`}</span>
        </div>
        <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-lg font-semibold text-primary">{label}</span>
              <StagePill stage={bill.stage} />
              {isSample && <DataBadge kind="sample" />}
            </div>
            <h1 className="mt-2 text-3xl leading-tight font-extrabold md:text-4xl">{bill.title}</h1>
            {bill.laws.length > 0 && (
              <p className="mt-2 text-sm font-medium text-primary">{fmt(t.bills.becameLaw, { law: bill.laws.map((x) => `${x.type} ${x.number}`).join(", ") })}</p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <FollowButton item={{ type: "bill", id: bill.id, label, sublabel: bill.title, href: billPath(bill.congress, bill.type, bill.number) }} />
            {!isSample && (
              <a href={bill.congressGovUrl} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-xl border-2 border-foreground bg-background px-4 text-base font-bold hover:bg-mint">
                <ExternalLink className="size-4" aria-hidden /> Congress.gov
              </a>
            )}
          </div>
        </div>
      </header>

      <Panel>
        <h2 className="mb-5 text-xl font-bold">{t.bills.timeline}</h2>
        <BillStageTrack type={bill.type} stage={bill.stage} />
        {!needsBothChambers(bill.type) && <p className="mt-5 text-sm text-muted-foreground">{t.bills.resolutionNote}</p>}
        {bill.latestAction && (
          <p className="mt-5 border-t pt-4 text-sm">
            <span className="font-medium">{t.bills.latestAction}:</span> <span className="tabular-nums text-muted-foreground">{formatDate(bill.latestAction.date, locale)}</span> — {bill.latestAction.text}
          </p>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel className="border-2 border-foreground bg-card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">{t.bills.plainSummary}</h2>
              {primary && <DataBadge kind={primary.kind} />}
            </div>
            {primary ? (
              <div className="space-y-4 text-base leading-relaxed" lang={locale}>
                {primary.oneLiner && <p className="font-heading text-2xl leading-snug font-bold">{primary.oneLiner}</p>}
                <p>{primary.summary}</p>
                {primary.forYou && (
                  <div className="rounded-xl bg-mint px-5 py-4">
                    <div className="text-base font-bold text-primary">{t.bills.forYou}</div>
                    <p className="mt-1">{primary.forYou}</p>
                  </div>
                )}
                {primary.impacts && (
                  <div>
                    <div className="mb-2 text-base font-bold text-muted-foreground">{t.bills.impacts}</div>
                    <ImpactList impacts={primary.impacts} t={t} />
                  </div>
                )}
                {primary.keyPoints && primary.keyPoints.length > 0 && (
                  <div>
                    <div className="text-base font-bold text-muted-foreground">{t.bills.keyPoints}</div>
                    <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-primary/60">
                      {primary.keyPoints.map((k, i) => (
                        <li key={i}>{k}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {primary.whyItMatters && (
                  <div className="rounded-xl bg-sun px-5 py-4">
                    <div className="text-base font-bold text-sun-ink">{t.bills.whyItMatters}</div>
                    <p className="mt-1">{primary.whyItMatters}</p>
                  </div>
                )}
                {secondary && (
                  <details className="text-sm text-muted-foreground">
                    <summary className="cursor-pointer font-medium">English</summary>
                    <p className="mt-2" lang="en">
                      {secondary.summary}
                    </p>
                  </details>
                )}
                {primary.kind === "ai" && (
                  <p className="border-t pt-3 text-xs text-muted-foreground">
                    {fmt(t.bills.aiNote, {
                      model: primary.model ?? "Claude",
                      source: primary.groundedOn === "bill_text" ? t.bills.aiSourceText : t.bills.aiSourceCrs,
                      date: formatDate(primary.generatedAt, locale),
                    })}
                  </p>
                )}
                {primary.outdated && !primary.stale && aiEnabled && (
                  <div className="space-y-2 rounded-xl border border-dashed px-4 py-3 text-sm">
                    <p className="text-muted-foreground">{t.bills.outdated}</p>
                    <ExplainButton congress={bill.congress} type={bill.type} number={bill.number} label={t.bills.addSections} />
                  </div>
                )}
                {primary.stale && (
                  <div className="space-y-2 rounded-xl border border-src-sample/30 bg-src-sample/10 px-4 py-3 text-sm">
                    <p>{t.bills.aiStale}</p>
                    {aiEnabled && <ExplainButton congress={bill.congress} type={bill.type} number={bill.number} label={t.bills.regenerate} />}
                  </div>
                )}
              </div>
            ) : aiEnabled && !isSample ? (
              <ExplainButton congress={bill.congress} type={bill.type} number={bill.number} />
            ) : (
              <p className="text-sm text-muted-foreground">{t.bills.noPlainSummary}</p>
            )}
          </Panel>

          <Panel>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">{t.bills.officialSummary}</h2>
              <DataBadge kind={isSample ? "sample" : "official"} />
            </div>
            {bill.crsSummary ? (
              <>
                <div className="space-y-3 text-base leading-relaxed" lang="en">
                  {bill.crsSummary.text.split("\n").filter(Boolean).slice(0, 12).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                  {fmt(t.bills.officialSummaryBy, { desc: bill.crsSummary.actionDesc, date: formatDate(bill.crsSummary.date, locale) })}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{t.bills.noOfficialSummary}</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {bill.textUrl && (
                <a href={bill.textUrl} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-xl border-2 border-foreground bg-background px-4 text-base font-bold hover:bg-mint">
                  <FileText className="size-4" aria-hidden /> {t.bills.readText}
                </a>
              )}
            </div>
          </Panel>

          <Panel>
            <h2 className="mb-3 text-xl font-bold">{t.bills.votes}</h2>
            {bill.votes.length ? (
              <div className="divide-y">
                {bill.votes.map((v) => (
                  <VoteRow key={v.id} vote={v} sample={isSample} />
                ))}
              </div>
            ) : (
              <EmptyState>{t.bills.noVotes}</EmptyState>
            )}
          </Panel>

          <Panel>
            <h2 className="mb-4 text-xl font-bold">{t.bills.actions}</h2>
            <ol className="relative space-y-4 border-l pl-5">
              {showAll.map((a, i) => (
                <ActionItem key={i} date={formatDate(a.date, locale)} text={a.text} first={i === 0} />
              ))}
            </ol>
            {rest.length > 0 && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-medium text-primary">{fmt(t.bills.showAllActions, { count: bill.actions.length })}</summary>
                <ol className="relative mt-4 space-y-4 border-l pl-5">
                  {rest.map((a, i) => (
                    <ActionItem key={i} date={formatDate(a.date, locale)} text={a.text} />
                  ))}
                </ol>
              </details>
            )}
          </Panel>
        </div>

        <aside className="space-y-6">
          <Panel>
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">{t.bills.introduced}</dt>
                <dd className="font-medium">{formatDate(bill.introducedDate, locale, "long") || t.data.notAvailable}</dd>
              </div>
              {bill.policyArea && (
                <div>
                  <dt className="text-xs text-muted-foreground">{t.bills.policyArea}</dt>
                  <dd className="font-medium">{bill.policyArea}</dd>
                </div>
              )}
              <div>
                <dt className="mb-1.5 text-xs text-muted-foreground">{t.bills.sponsor}</dt>
                {bill.sponsors.map((s) => (
                  <dd key={s.bioguideId}>
                    <Link href={`/representatives/${s.bioguideId}`} className="inline-flex items-center gap-2 font-medium hover:underline underline-offset-4">
                      <PartyDot party={s.party} /> {s.name}
                      <span className="font-normal text-muted-foreground">
                        {s.party}-{districtLabel(s.state, s.district)}
                      </span>
                    </Link>
                  </dd>
                ))}
              </div>
            </dl>
          </Panel>

          <Panel>
            <h2 className="mb-3 flex items-baseline justify-between text-base font-bold">
              {t.bills.cosponsors} <span className="text-sm text-muted-foreground">{bill.cosponsorCount}</span>
            </h2>
            {bill.cosponsors.length ? (
              <ul className="space-y-1.5 text-sm">
                {bill.cosponsors.slice(0, 12).map((c) => (
                  <li key={c.bioguideId}>
                    <Link href={`/representatives/${c.bioguideId}`} className="inline-flex items-center gap-2 hover:underline underline-offset-4">
                      <PartyDot party={c.party} /> {c.name}
                      <span className="text-muted-foreground">
                        {c.party}-{districtLabel(c.state, c.district)}
                      </span>
                    </Link>
                  </li>
                ))}
                {bill.cosponsors.length > 12 && <li className="text-muted-foreground">{fmt(t.common.more, { n: bill.cosponsors.length - 12 })}</li>}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{t.bills.noCosponsors}</p>
            )}
          </Panel>

          <Panel>
            <h2 className="mb-3 text-base font-bold">{t.bills.committees}</h2>
            {bill.committees.length ? (
              <ul className="space-y-1.5 text-sm">
                {bill.committees.map((c) => (
                  <li key={c.name}>{c.name}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{t.bills.noCommittees}</p>
            )}
          </Panel>

          {bill.relatedBills.length > 0 && (
            <Panel>
              <h2 className="mb-3 text-base font-bold">{t.bills.related}</h2>
              <ul className="space-y-3 text-sm">
                {bill.relatedBills.slice(0, 8).map((r) => {
                  const [c, ty, n] = r.id.split("-");
                  return (
                    <li key={r.id}>
                      <Link href={`/legislation/${c}/${ty}/${n}`} className="group block">
                        <span className="text-sm font-semibold text-primary">{r.label}</span>
                        <span className="ml-2 text-xs text-muted-foreground">{r.relationship}</span>
                        <span className="mt-0.5 line-clamp-2 block group-hover:underline underline-offset-4">{r.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          )}
        </aside>
      </div>

      <SourceNote sources={l.res.value.sources} fetchedAt={l.res.value.fetchedAt} />
    </article>
  );
}

function ActionItem({ date, text, first }: { date: string; text: string; first?: boolean }) {
  return (
    <li className="relative">
      <span className={`absolute -left-[25px] top-1.5 size-2.5 rounded-full border-2 border-card ${first ? "bg-primary" : "bg-border"}`} aria-hidden />
      <div className="text-xs tabular-nums text-muted-foreground">{date}</div>
      <p className="mt-0.5 text-sm leading-snug">{text}</p>
    </li>
  );
}
