import Link from "next/link";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { attempt, getRecentVotes, isSample } from "@/lib/data";
import type { Chamber, VoteKind } from "@/lib/data/types";
import { VoteCard } from "@/components/civic/cards";
import { ErrorPanel } from "@/components/civic/error-panel";
import { FilterPills } from "@/components/civic/filter-pills";
import { canonical } from "@/lib/site";
import { EmptyState, PageHeader, SourceNote } from "@/components/civic/primitives";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.votes.title, description: t.votes.subtitle, ...canonical("/votes") };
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
      <PageHeader title={t.votes.title} subtitle={t.votes.subtitle}>
        <Link href="/learn#words" className="inline-flex min-h-11 shrink-0 items-center text-base font-bold text-primary underline-offset-4 hover:underline">
          {t.overview.wordLink} →
        </Link>
      </PageHeader>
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

      <div>
        <div>
          {!res.ok ? (
            <ErrorPanel />
          ) : votes.length === 0 ? (
            <EmptyState>{t.votes.empty}</EmptyState>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {votes.map((v) => (
                <VoteCard key={v.id} vote={v} sample={isSample} />
              ))}
            </div>
          )}
          {res.ok && <SourceNote className="mt-6" sources={res.value.sources} fetchedAt={res.value.fetchedAt} />}
        </div>
      </div>
    </div>
  );
}
