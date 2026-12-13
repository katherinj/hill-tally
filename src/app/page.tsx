import Link from "next/link";
import type { Metadata } from "next";
import { canonical, SITE_URL } from "@/lib/site";
import { getI18n } from "@/i18n/server";
import { attempt, getRecentBills, getRecentVotes, isSample } from "@/lib/data";
import { BillCard, VoteCard } from "@/components/civic/cards";
import { ErrorPanel } from "@/components/civic/error-panel";
import { EmptyState, SourceNote } from "@/components/civic/primitives";
import { SavedList } from "@/components/civic/saved-list";
import { LocationForm } from "@/components/forms/location-form";

const CARDS = 4;

export const metadata: Metadata = canonical("/");

/** Tells search engines the site's name, including the spaced spelling people type. */
const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "HillTally",
  alternateName: ["Hill Tally", "HillTally.com"],
  url: `${SITE_URL}/`,
  inLanguage: ["en", "es"],
  potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/explore?q={search_term_string}`, "query-input": "required name=search_term_string" },
};

export default async function HomePage() {
  const { t } = await getI18n();
  const [billsRes, votesRes] = await Promise.all([attempt(getRecentBills({ limit: 40 })), attempt(getRecentVotes({ limit: 20 }))]);

  const recent = billsRes.ok ? billsRes.value.data.bills : [];
  // Bills we can explain in plain words come first; both groups stay in order of most recent activity.
  const bills = [...recent.filter((b) => b.oneLiner), ...recent.filter((b) => !b.oneLiner)].slice(0, CARDS);
  const anyPlain = bills.some((b) => b.oneLiner);
  const votes = votesRes.ok ? votesRes.value.data.slice(0, CARDS) : [];

  return (
    <div className="space-y-14 md:space-y-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD).replace(/</g, "\\u003c") }} />
      <section>
        <h1 className="max-w-[820px] text-[2.6rem] leading-[1.02] font-extrabold md:text-[3.55rem]">{t.overview.greeting}</h1>
        <p className="mt-4 max-w-[640px] text-lg leading-normal text-body md:text-xl">{t.overview.intro}</p>

        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          <div className="rounded-2xl bg-mint p-6 md:p-7">
            <h2 className="mb-4 text-[1.7rem] leading-[1.1] font-bold">{t.overview.whoTitle}</h2>
            <LocationForm layout="stack" />
          </div>
          <QuestionCard href="/legislation" title={t.overview.workTitle} body={t.overview.workBody} link={t.overview.workLink} className="bg-peach" linkClassName="text-peach-ink" />
          <QuestionCard href="/learn" title={t.overview.wordTitle} body={t.overview.wordBody} link={t.overview.wordLink} className="bg-sun" linkClassName="text-sun-ink" />
        </div>
      </section>

      <section>
        <HomeHeading title={anyPlain ? t.overview.latestBills : t.overview.latestBillsPlain} href="/legislation" link={t.overview.allBills} />
        {billsRes.ok ? (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {bills.map((b) => (
                <BillCard key={b.id} bill={b} sample={isSample} />
              ))}
            </div>
            {anyPlain && <p className="mt-4 text-sm text-muted-foreground">{t.overview.latestBillsNote}</p>}
            <SourceNote className="mt-2" sources={billsRes.value.sources} fetchedAt={billsRes.value.fetchedAt} />
          </>
        ) : (
          <ErrorPanel />
        )}
      </section>

      <section>
        <HomeHeading title={t.overview.recentVotes} href="/votes" link={t.overview.allVotes} />
        {!votesRes.ok ? (
          <ErrorPanel />
        ) : votes.length ? (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {votes.map((v) => (
                <VoteCard key={v.id} vote={v} sample={isSample} />
              ))}
            </div>
            <SourceNote className="mt-4" sources={votesRes.value.sources} fetchedAt={votesRes.value.fetchedAt} />
          </>
        ) : (
          <EmptyState>{t.votes.empty}</EmptyState>
        )}
      </section>

      <section>
        <HomeHeading title={t.overview.yourSaved} href="/saved" link={t.overview.viewAll} />
        <SavedList limit={5} emptyText={t.overview.yourSavedEmpty} />
      </section>
    </div>
  );
}

function QuestionCard({ href, title, body, link, className, linkClassName }: { href: string; title: string; body: string; link: string; className: string; linkClassName: string }) {
  return (
    <Link href={href} className={`group flex flex-col gap-3 rounded-2xl p-6 md:p-7 ${className}`}>
      <h2 className="text-[1.7rem] leading-[1.1] font-bold">{title}</h2>
      <p className="text-base leading-normal">{body}</p>
      <span className={`mt-auto pt-3 text-base font-bold underline-offset-4 group-hover:underline ${linkClassName}`}>{link} →</span>
    </Link>
  );
}

function HomeHeading({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <h2 className="text-3xl font-extrabold md:text-4xl">{title}</h2>
      <Link href={href} className="inline-flex min-h-11 items-center text-base font-bold text-primary underline-offset-4 hover:underline">
        {link} →
      </Link>
    </div>
  );
}
