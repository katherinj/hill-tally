import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { fmt, formatDate } from "@/i18n/config";
import { EXPLAINERS, getExplainer } from "@/content/learn";
import { ExplainerIcon } from "@/components/civic/explainer-icon";
import { Panel } from "@/components/civic/primitives";

export function generateStaticParams() {
  return EXPLAINERS.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { locale } = await getI18n();
  const e = getExplainer(slug);
  return e ? { title: e.content[locale].question } : {};
}

export default async function ExplainerPage({ params }: PageProps<"/learn/[slug]">) {
  const { slug } = await params;
  const e = getExplainer(slug);
  if (!e) notFound();
  const { t, locale } = await getI18n();
  const c = e.content[locale];
  const other = locale === "en" ? "es" : "en";

  const sections = [
    { n: 1, title: t.learn.definition, body: c.definition },
    { n: 2, title: t.learn.why, body: c.why },
    { n: 3, title: t.learn.example, body: c.example },
  ];

  return (
    <article className="mx-auto max-w-2xl">
      <Link href="/learn" className="text-sm text-muted-foreground hover:text-foreground">
        ← {t.learn.title}
      </Link>
      <span className="mt-6 grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
        <ExplainerIcon icon={e.icon} className="size-6" />
      </span>
      <p className="mt-4 text-sm font-medium text-primary">{c.title}</p>
      <h1 className="mt-1 text-3xl font-semibold leading-tight md:text-4xl">{c.question}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{fmt(t.learn.readTime, { min: e.minutes })}</p>

      <div className="mt-8 space-y-8">
        {sections.map((s) => (
          <section key={s.n} className="grid grid-cols-[2rem_1fr] gap-3">
            <span className="grid size-7 place-items-center rounded-full bg-primary font-mono text-xs font-semibold text-primary-foreground">{s.n}</span>
            <div>
              <h2 className="text-lg font-semibold">{s.title}</h2>
              <p className="mt-2 text-[16px] leading-[1.7]">{s.body}</p>
            </div>
          </section>
        ))}
      </div>

      <details className="mt-10 rounded-2xl border bg-card px-5 py-4">
        <summary className="cursor-pointer text-sm font-medium">{other === "es" ? "Leer en español" : "Read in English"}</summary>
        <div lang={other} className="mt-4 space-y-3 text-[15px] leading-relaxed text-muted-foreground">
          <p className="font-semibold text-foreground">{e.content[other].question}</p>
          <p>{e.content[other].definition}</p>
          <p>{e.content[other].why}</p>
          <p>{e.content[other].example}</p>
        </div>
      </details>

      <Panel className="mt-6">
        <h2 className="text-sm font-semibold">{t.data.sources}</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {e.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer" className="text-primary hover:underline underline-offset-4">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">{fmt(t.learn.reviewed, { date: formatDate(e.reviewed, locale, "long") })}</p>
      </Panel>

      <div className="mt-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t.learn.more}</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {e.related.map((r) => {
            const x = getExplainer(r)!;
            return (
              <li key={r}>
                <Link href={`/learn/${r}`} className="block rounded-xl border bg-card px-4 py-3 text-sm font-medium hover:bg-muted/60">
                  {x.content[locale].question}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}
