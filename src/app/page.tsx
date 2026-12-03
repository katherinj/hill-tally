import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/config";
import { attempt, getCongressInfo, getRecentBills, getRecentVotes, getTopicTally, isSample } from "@/lib/data";
import { BillRow, VoteRow } from "@/components/civic/cards";
import { VoteKindChart } from "@/components/civic/charts";
import { ErrorPanel } from "@/components/civic/error-panel";
import { DataBadge, EmptyState, Panel, SectionHeader, SourceNote } from "@/components/civic/primitives";
import { SavedList } from "@/components/civic/saved-list";
import { LocationForm } from "@/components/forms/location-form";

const MILESTONE_STAGES = new Set(["passed_house", "passed_senate", "passed_both", "to_president"]);

export default async function OverviewPage() {
  const { t, locale } = await getI18n();
  const { congress, session } = getCongressInfo();
  const [billsRes, votesRes] = await Promise.all([attempt(getRecentBills({ limit: 20 })), attempt(getRecentVotes({ limit: 20 }))]);
  const topicsRes = billsRes.ok ? await attempt(getTopicTally(billsRes.value.data.bills)) : null;

  const bills = billsRes.ok ? billsRes.value.data.bills : [];
  const votes = votesRes.ok ? votesRes.value.data : [];
  const milestones = bills.filter((b) => MILESTONE_STAGES.has(b.stage));
  const passageCount = votes.filter((v) => v.kind === "passage").length;

  return (
    <div className="space-y-8">
      <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div>
          <p className="text-sm font-medium text-primary">{fmt(t.overview.session, { congress: locale === "es" ? congress : `${congress}th`, session })}</p>
          <h1 className="mt-2 text-4xl font-semibold leading-[1.1] md:text-5xl">{t.overview.greeting}</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">{t.meta.description}</p>
        </div>
        <Panel className="bg-gradient-to-br from-card to-accent/40">
          <h2 className="text-base font-semibold">{t.overview.findReps}</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">{t.overview.findRepsBody}</p>
          <LocationForm size="md" />
        </Panel>
      </section>

      <section className="grid grid-cols-3 gap-3 md:gap-4">
        {[
          { label: t.overview.statBills, value: billsRes.ok ? bills.length : "—" },
          { label: t.overview.statVotes, value: votesRes.ok ? votes.length : "—" },
          { label: t.overview.statPassed, value: votesRes.ok ? passageCount : "—" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border bg-card px-4 py-4 md:px-5">
            <div className="font-mono text-2xl font-semibold tabular-nums md:text-3xl">{s.value}</div>
            <div className="mt-1 text-xs text-muted-foreground md:text-sm">{s.label}</div>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <SectionHeader title={t.overview.latestBills} subtitle={t.overview.latestBillsBody} href="/legislation" />
          {billsRes.ok ? (
            <>
              <div className="divide-y">
                {bills.slice(0, 6).map((b) => (
                  <BillRow key={b.id} bill={b} sample={isSample} />
                ))}
              </div>
              <SourceNote className="mt-4" sources={billsRes.value.sources} fetchedAt={billsRes.value.fetchedAt} />
            </>
          ) : (
            <ErrorPanel />
          )}
        </Panel>

        <Panel>
          <SectionHeader title={t.overview.recentVotes} subtitle={t.overview.recentVotesBody} href="/votes" />
          {votesRes.ok ? (
            votes.length ? (
              <>
                <div className="divide-y">
                  {votes.slice(0, 6).map((v) => (
                    <VoteRow key={v.id} vote={v} sample={isSample} />
                  ))}
                </div>
                <SourceNote className="mt-4" sources={votesRes.value.sources} fetchedAt={votesRes.value.fetchedAt} />
              </>
            ) : (
              <EmptyState>{t.votes.empty}</EmptyState>
            )
          ) : (
            <ErrorPanel />
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel>
          <SectionHeader title={t.overview.milestones} subtitle={t.overview.milestonesBody} />
          {milestones.length ? (
            <div className="divide-y">
              {milestones.slice(0, 4).map((b) => (
                <BillRow key={b.id} bill={b} sample={isSample} />
              ))}
            </div>
          ) : (
            <EmptyState>{t.bills.empty}</EmptyState>
          )}
        </Panel>

        <Panel>
          <SectionHeader title={t.overview.trending} subtitle={t.overview.trendingBody} />
          {topicsRes?.ok && topicsRes.value.data.length ? (
            <ul className="space-y-2.5">
              {topicsRes.value.data.map(({ topic, count }) => (
                <li key={topic}>
                  <Link href={`/explore?q=${encodeURIComponent(topic)}`} className="group block">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate font-medium group-hover:underline underline-offset-4">{topic}</span>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">{count}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary/70" style={{ width: `${(count / topicsRes.value.data[0].count) * 100}%` }} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>{t.data.notAvailable}</EmptyState>
          )}
          <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <DataBadge kind={isSample ? "sample" : "official"} /> {t.bills.policyArea}
          </div>
        </Panel>

        <Panel>
          <SectionHeader title={t.overview.yourSaved} href="/saved" />
          <SavedList limit={5} emptyText={t.overview.yourSavedEmpty} />
        </Panel>
      </div>

      {votesRes.ok && votes.length > 0 && (
        <Panel>
          <SectionHeader title={t.votes.kindLabel} subtitle={t.votes.subtitle} />
          <VoteKindChart votes={votes} />
        </Panel>
      )}
    </div>
  );
}
