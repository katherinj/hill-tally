import Link from "next/link";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/config";
import { EXPLAINERS } from "@/content/learn";
import { ExplainerIcon } from "@/components/civic/explainer-icon";
import { PageHeader } from "@/components/civic/primitives";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.learn.title };
}

export default async function LearnPage() {
  const { t, locale } = await getI18n();
  return (
    <div>
      <PageHeader title={t.learn.title} subtitle={t.learn.subtitle} />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {EXPLAINERS.map((e) => {
          const c = e.content[locale];
          return (
            <li key={e.slug}>
              <Link href={`/learn/${e.slug}`} className="group flex h-full flex-col rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-md">
                <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <ExplainerIcon icon={e.icon} className="size-5" />
                </span>
                <h2 className="mt-4 text-lg font-semibold">{c.question}</h2>
                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">{c.definition}</p>
                <span className="mt-4 text-xs font-medium text-muted-foreground">{fmt(t.learn.readTime, { min: e.minutes })}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
