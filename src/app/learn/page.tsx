import Link from "next/link";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/config";
import { EXPLAINERS } from "@/content/learn";
import { VoteKindInfoButton } from "@/components/civic/vote-kind";
import type { VoteKind } from "@/lib/data/types";
import { canonical } from "@/lib/site";
import { PageHeader } from "@/components/civic/primitives";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.learn.title, description: t.learn.subtitle, ...canonical("/learn") };
}

const TINTS = ["bg-mint", "bg-peach", "bg-sun"];
const WORDS: VoteKind[] = ["passage", "amendment", "procedural", "cloture", "nomination", "veto_override"];

export default async function LearnPage() {
  const { t, locale } = await getI18n();
  return (
    <div>
      <PageHeader title={t.learn.title} subtitle={t.learn.subtitle} />
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {EXPLAINERS.map((e, i) => {
          const c = e.content[locale];
          return (
            <li key={e.slug}>
              <Link href={`/learn/${e.slug}`} className={`group flex h-full flex-col rounded-2xl p-6 md:p-7 ${TINTS[i % TINTS.length]}`}>
                <h2 className="text-2xl leading-[1.15] font-bold underline-offset-4 group-hover:underline">{c.question}</h2>
                <p className="mt-3 line-clamp-4 text-base leading-normal">{c.definition}</p>
                <span className="mt-auto pt-4 text-sm font-bold">{fmt(t.learn.readTime, { min: e.minutes })}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <section id="words" className="mt-14 scroll-mt-6">
        <h2 className="text-3xl font-extrabold md:text-4xl">{t.learn.words}</h2>
        <p className="mt-2 text-lg text-body">{t.learn.wordsBody}</p>
        <dl className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-2">
          {WORDS.map((k) => (
            <div key={k} className="border-t-2 border-foreground pt-4">
              <dt className="flex items-center gap-1 font-heading text-xl font-bold">
                {t.voteKinds[k]}
                <VoteKindInfoButton kind={k} />
              </dt>
              <dd className="mt-1 text-base leading-normal text-body">{t.voteKindHelp[k]}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
