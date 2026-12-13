import Link from "next/link";
import type { Metadata } from "next";
import { Search } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/config";
import { EXPLAINERS } from "@/content/learn";
import { attempt, getRecentVotes, isSample, searchBills, searchCommittees, searchMembers } from "@/lib/data";
import { BillCard, VoteRow } from "@/components/civic/cards";
import { FilterPills } from "@/components/civic/filter-pills";
import { DataBadge, EmptyState, PageHeader, Panel, PartyDot, SectionHeader, SourceNote } from "@/components/civic/primitives";
import { canonical } from "@/lib/site";
import { districtLabel } from "@/lib/civic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.explore.title, description: t.explore.subtitle, ...canonical("/explore") };
}

const TABS = ["all", "bills", "members", "votes", "committees", "learn"] as const;
type Tab = (typeof TABS)[number];

const TOPICS = [
  "Health", "Education", "Taxation", "Immigration", "Energy", "Armed Forces and National Security",
  "Agriculture and Food", "Housing and Community Development", "Transportation and Public Works", "Environmental Protection",
];

export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  const { t, locale } = await getI18n();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : "all";
  const party = sp.party === "D" || sp.party === "R" || sp.party === "I" ? sp.party : undefined;
  const chamber = sp.chamber === "house" || sp.chamber === "senate" ? sp.chamber : undefined;
  const want = (x: Tab) => tab === "all" || tab === x;

  const [bills, members, votes, committees] = q
    ? await Promise.all([
        want("bills") ? attempt(searchBills(q)) : null,
        want("members") ? attempt(searchMembers(q, 24)) : null,
        want("votes") ? attempt(getRecentVotes({ chamber, limit: 40 })) : null,
        want("committees") ? attempt(searchCommittees(q)) : null,
      ])
    : [null, null, null, null];

  const needle = q.toLowerCase();
  const memberList = members?.ok ? members.value.data.filter((m) => (!party || m.party === party) && (!chamber || m.chamber === chamber)) : [];
  const voteList = votes?.ok ? votes.value.data.filter((v) => `${v.question} ${v.title ?? ""} ${v.bill?.label ?? ""}`.toLowerCase().includes(needle)) : [];
  const learnList = want("learn")
    ? EXPLAINERS.filter((e) => Object.values(e.content).some((c) => `${c.title} ${c.question} ${c.definition}`.toLowerCase().includes(needle)))
    : [];
  const params = { q, tab: tab === "all" ? undefined : tab, party, chamber };
  const nothing =
    q &&
    !(bills?.ok && bills.value.data.length) &&
    !memberList.length &&
    !voteList.length &&
    !(committees?.ok && committees.value.data.length) &&
    !learnList.length;

  return (
    <div>
      <PageHeader title={t.explore.title} subtitle={t.explore.subtitle} />
      <form action="/explore" className="relative mb-4">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          name="q"
          defaultValue={q}
          placeholder={t.explore.placeholder}
          aria-label={t.explore.placeholder}
          autoFocus={!q}
          className="h-14 w-full rounded-xl border-2 border-input bg-card pl-12 pr-4 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
        />
        {tab !== "all" && <input type="hidden" name="tab" value={tab} />}
      </form>
      <p className="mb-6 text-xs text-muted-foreground">{t.explore.hint}</p>

      {!q ? (
        <Panel>
          <SectionHeader title={t.explore.topics} />
          <div className="flex flex-wrap gap-2">
            {TOPICS.map((topic) => (
              <Link key={topic} href={`/explore?q=${encodeURIComponent(topic)}`} className="inline-flex min-h-11 items-center rounded-full bg-card px-4 text-base font-bold hover:bg-mint">
                {topic}
              </Link>
            ))}
          </div>
          <div className="mt-8">
            <SectionHeader title={t.nav.learn} href="/learn" />
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {EXPLAINERS.map((e) => (
                <li key={e.slug}>
                  <Link href={`/learn/${e.slug}`} className="block rounded-xl bg-card px-4 py-3 text-base font-medium hover:bg-mint">
                    {e.content[locale].question}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Panel>
      ) : (
        <>
          <div className="mb-6 space-y-3">
            <FilterPills label="" param="tab" basePath="/explore" params={params} current={tab === "all" ? "" : tab} options={TABS.map((x) => ({ value: x === "all" ? "" : x, label: t.explore.tabs[x] }))} />
            {(tab === "members" || tab === "votes") && (
              <FilterPills
                label={t.explore.chamber}
                param="chamber"
                basePath="/explore"
                params={params}
                current={chamber}
                options={[
                  { value: "", label: t.votes.all },
                  { value: "house", label: t.votes.house },
                  { value: "senate", label: t.votes.senate },
                ]}
              />
            )}
            {tab === "members" && (
              <FilterPills
                label={t.explore.party}
                param="party"
                basePath="/explore"
                params={params}
                current={party}
                options={[{ value: "", label: t.explore.anyParty }, { value: "D", label: t.parties.D }, { value: "R", label: t.parties.R }, { value: "I", label: t.parties.I }]}
              />
            )}
          </div>

          {nothing && <EmptyState>{fmt(t.explore.noResults, { q })}</EmptyState>}

          <div className="space-y-6">
            {bills?.ok && bills.value.data.length > 0 && (
              <Panel>
                <SectionHeader title={t.explore.tabs.bills} subtitle={t.explore.billSearchNote} />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {bills.value.data.map((b) => (
                    <BillCard key={b.id} bill={b} sample={isSample} />
                  ))}
                </div>
                <SourceNote className="mt-4" sources={bills.value.sources} fetchedAt={bills.value.fetchedAt} />
              </Panel>
            )}

            {memberList.length > 0 && members?.ok && (
              <Panel>
                <SectionHeader title={t.explore.tabs.members} />
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {memberList.map((m) => (
                    <li key={m.bioguideId}>
                      <Link href={`/representatives/${m.bioguideId}`} className="flex items-center gap-2.5 rounded-xl bg-card px-3 py-2.5 text-sm hover:bg-mint">
                        <PartyDot party={m.party} />
                        <span className="min-w-0 flex-1 truncate font-medium">{m.name}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {m.chamber === "senate" ? t.votes.senate : t.votes.house} · {districtLabel(m.state, m.chamber === "house" ? m.district : undefined)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <SourceNote className="mt-4" sources={members.value.sources} fetchedAt={members.value.fetchedAt} />
              </Panel>
            )}

            {voteList.length > 0 && votes?.ok && (
              <Panel>
                <SectionHeader title={t.explore.tabs.votes} />
                <div className="divide-y">
                  {voteList.map((v) => (
                    <VoteRow key={v.id} vote={v} sample={isSample} />
                  ))}
                </div>
                <SourceNote className="mt-4" sources={votes.value.sources} fetchedAt={votes.value.fetchedAt} />
              </Panel>
            )}

            {committees?.ok && committees.value.data.length > 0 && (
              <Panel>
                <SectionHeader title={t.explore.tabs.committees} />
                <ul className="space-y-3">
                  {committees.value.data.map((c) => (
                    <li key={c.id} className="text-sm">
                      <a href={c.url} target="_blank" rel="noreferrer" className="font-medium hover:underline underline-offset-4">
                        {c.name}
                      </a>
                      {c.jurisdiction && <p className="mt-0.5 line-clamp-2 text-muted-foreground">{c.jurisdiction}</p>}
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <DataBadge kind="community" /> @unitedstates/congress-legislators
                </div>
              </Panel>
            )}

            {learnList.length > 0 && (
              <Panel>
                <SectionHeader title={t.explore.tabs.learn} />
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {learnList.map((e) => (
                    <li key={e.slug}>
                      <Link href={`/learn/${e.slug}`} className="block rounded-xl bg-card px-4 py-3 text-base hover:bg-mint">
                        <span className="font-medium">{e.content[locale].title}</span>
                        <span className="mt-0.5 block text-muted-foreground">{e.content[locale].question}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
