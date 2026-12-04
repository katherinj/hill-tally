import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { attempt, getRecentVotes, isSample } from "@/lib/data";
import type { Chamber, VoteKind } from "@/lib/data/types";
import { VoteRow } from "@/components/civic/cards";
import { VoteKindChart } from "@/components/civic/charts";
import { VoteKindInfoButton } from "@/components/civic/vote-kind";
import { ErrorPanel } from "@/components/civic/error-panel";
import { FilterPills } from "@/components/civic/filter-pills";
import { EmptyState, PageHeader, Panel, SectionHeader, SourceNote } from "@/components/civic/primitives";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.votes.title };
}

const KINDS: VoteKind[] = ["passage", "amendment", "procedural", "cloture", "nomination"];

export default async function VotesPage({ searchParams }: PageProps<"/votes">) {
  const { t } = await getI18n();
  const sp = await searchParams;
  const chamber = sp.chamber === "house" || sp.chamber === "senate" ? (sp.chamber as Chamber) : undefined;
  const kind = typeof sp.kind === "string" && (KINDS as string[]).includes(sp.kind) ? (sp.kind as VoteKind) : undefined;
  const res = await attempt(getRecentVotes({ chamber, limit: 40 }));
  const votes = res.ok ? res.value.data.filter((v) => !kind || v.kind === kind) : [];
  const params = { chamber, kind };

  return (
    <div>
      <PageHeader title={t.votes.title} subtitle={t.votes.subtitle} />
      <div className="mb-6 space-y-3">
        <FilterPills
          label={t.explore.chamber}
          param="chamber"
          basePath="/votes"
          params={params}
          current={chamber}
          options={[
            { value: "", label: t.votes.all },
            { value: "house", label: t.votes.house },
            { value: "senate", label: t.votes.senate },
          ]}
        />
        <FilterPills
          label={t.votes.kindLabel}
          param="kind"
          basePath="/votes"
          params={params}
          current={kind}
          options={[{ value: "", label: t.explore.tabs.all }, ...KINDS.map((k) => ({ value: k, label: t.voteKinds[k] }))]}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Panel>
          {!res.ok ? (
            <ErrorPanel />
          ) : votes.length === 0 ? (
            <EmptyState>{t.votes.empty}</EmptyState>
          ) : (
            <div className="divide-y">
              {votes.map((v) => (
                <VoteRow key={v.id} vote={v} sample={isSample} />
              ))}
            </div>
          )}
          {res.ok && <SourceNote className="mt-6" sources={res.value.sources} fetchedAt={res.value.fetchedAt} />}
        </Panel>
        <aside className="space-y-6">
          {res.ok && res.value.data.length > 0 && (
            <Panel>
              <SectionHeader title={t.votes.kindLabel} />
              <VoteKindChart votes={res.value.data} />
            </Panel>
          )}
          <Panel>
            <dl className="space-y-3 text-sm">
              {KINDS.map((k) => (
                <div key={k}>
                  <dt className="flex items-center gap-1 font-medium">
                    {t.voteKinds[k]}
                    <VoteKindInfoButton kind={k} className="text-muted-foreground" />
                  </dt>
                  <dd className="text-muted-foreground">{t.voteKindHelp[k]}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
