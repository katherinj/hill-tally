import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { fmt, formatMoney } from "@/i18n/config";
import { attempt, getMember, getMemberPacs } from "@/lib/data";
import { PacList, PacNotes } from "@/components/civic/pacs";
import { EmptyState, PageHeader, SourceNote } from "@/components/civic/primitives";
import { canonical } from "@/lib/site";
import { ErrorPanel } from "@/components/civic/error-panel";

export async function generateMetadata({ params }: PageProps<"/representatives/[id]/pacs">): Promise<Metadata> {
  const { id } = await params;
  const { t } = await getI18n();
  const res = await attempt(getMember(id.toUpperCase()));
  return { title: fmt(t.pac.allTitle, { name: res.ok && res.value.data ? res.value.data.name : id }), ...canonical(`/representatives/${id.toUpperCase()}/pacs`) };
}

export default async function MemberPacsPage({ params }: PageProps<"/representatives/[id]/pacs">) {
  const { id } = await params;
  if (!/^[A-Z0-9]{6,9}$/i.test(id)) notFound();
  const { t, locale } = await getI18n();
  const memberRes = await attempt(getMember(id.toUpperCase()));
  if (!memberRes.ok) return <ErrorPanel />;
  const m = memberRes.value.data;
  if (!m) notFound();
  const res = await attempt(getMemberPacs(m.bioguideId, m.chamber));
  if (!res.ok) return <ErrorPanel />;
  const pacs = res.value?.data;

  return (
    <div className="max-w-3xl">
      <Link href={`/representatives/${m.bioguideId}`} className="mb-4 inline-flex min-h-11 items-center text-base font-bold text-primary underline-offset-4 hover:underline">
        ← {fmt(t.pac.back, { name: m.name })}
      </Link>
      <PageHeader
        title={fmt(t.pac.allTitle, { name: m.name })}
        subtitle={
          pacs && pacs.donors.length > 0 && !pacs.partial
            ? fmt(t.pac.allBody, { count: pacs.donors.length, amount: formatMoney(pacs.total, locale), start: pacs.cycle - 1, end: pacs.cycle })
            : undefined
        }
      />
      {pacs && pacs.donors.length > 0 ? (
        <div className="rounded-2xl bg-surface p-5 pt-2 md:p-7 md:pt-4">
          <PacList donors={pacs.donors} />
          <PacNotes pacs={pacs} />
          <SourceNote className="mt-4" sources={res.value!.sources} fetchedAt={res.value!.fetchedAt} />
        </div>
      ) : (
        <EmptyState>{pacs ? t.pac.none : t.money.unavailable}</EmptyState>
      )}
    </div>
  );
}
