import Link from "next/link";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/config";
import { BILL_TYPES, isBillType } from "@/lib/civic";
import { attempt, getCongressInfo, getRecentBills, isSample } from "@/lib/data";
import type { BillStage } from "@/lib/data/types";
import { BillCard } from "@/components/civic/cards";
import { ErrorPanel } from "@/components/civic/error-panel";
import { FilterPills } from "@/components/civic/filter-pills";
import { canonical } from "@/lib/site";
import { EmptyState, PageHeader, SourceNote } from "@/components/civic/primitives";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.bills.title, ...canonical("/legislation") };
}

const PAGE_SIZE = 50;
const STAGE_FILTERS: BillStage[] = ["introduced", "committee", "passed_house", "passed_senate", "passed_both", "to_president", "law"];

export default async function LegislationPage({ searchParams }: PageProps<"/legislation">) {
  const { t, locale } = await getI18n();
  const sp = await searchParams;
  const type = typeof sp.type === "string" && isBillType(sp.type) ? sp.type : undefined;
  const stage = typeof sp.stage === "string" && (STAGE_FILTERS as string[]).includes(sp.stage) ? (sp.stage as BillStage) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const { congress } = getCongressInfo();

  const res = await attempt(getRecentBills({ type, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }));
  const params = { type, stage, page: String(page) };
  const bills = res.ok ? res.value.data.bills.filter((b) => !stage || b.stage === stage) : [];
  const total = res.ok ? res.value.data.total : 0;

  return (
    <div>
      <PageHeader title={t.bills.title} subtitle={fmt(t.bills.subtitle, { congress: locale === "es" ? congress : `${congress}th` })} />

      <div className="mb-6 space-y-3">
        <FilterPills
          label={t.bills.type}
          param="type"
          basePath="/legislation"
          params={params}
          current={type}
          options={[{ value: "", label: t.bills.allTypes }, ...BILL_TYPES.map((bt) => ({ value: bt, label: t.billTypes[bt] }))]}
        />
        <FilterPills
          label={t.bills.stage}
          param="stage"
          basePath="/legislation"
          params={params}
          current={stage}
          options={[{ value: "", label: t.bills.anyStage }, ...STAGE_FILTERS.map((s) => ({ value: s, label: t.stages[s] }))]}
        />
      </div>

      <div>
        {!res.ok ? (
          <ErrorPanel />
        ) : bills.length === 0 ? (
          <EmptyState>{t.bills.empty}</EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {bills.map((b) => (
              <BillCard key={b.id} bill={b} sample={isSample} />
            ))}
          </div>
        )}
        {res.ok && (
          <div className="mt-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <SourceNote sources={res.value.sources} fetchedAt={res.value.fetchedAt} />
            {page * PAGE_SIZE < total && (
              <Link
                href={`/legislation?${new URLSearchParams({ ...(type && { type }), ...(stage && { stage }), page: String(page + 1) })}`}
                className="inline-flex h-11 shrink-0 items-center rounded-xl border-2 border-foreground bg-background px-4 text-base font-bold hover:bg-mint"
              >
                {t.bills.loadMore}
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
