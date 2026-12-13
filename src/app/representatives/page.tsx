import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight, Info } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/config";
import { districtLabel, NON_STATES, STATES } from "@/lib/civic";
import { attempt, getDelegation, isSample, lookupLocation } from "@/lib/data";
import type { DistrictMatch } from "@/lib/data/types";
import { MemberCard } from "@/components/civic/cards";
import { ErrorPanel } from "@/components/civic/error-panel";
import { EmptyState, PageHeader, Panel, SourceNote } from "@/components/civic/primitives";
import { LocationForm } from "@/components/forms/location-form";
import { canonical } from "@/lib/site";
import { SAMPLE_STATE_NAME } from "@/lib/data/sample";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.reps.title, description: t.reps.subtitle, ...canonical("/representatives") };
}

export default async function RepresentativesPage({ searchParams }: PageProps<"/representatives">) {
  const { t } = await getI18n();
  const sp = await searchParams;
  const zip = typeof sp.zip === "string" && /^\d{5}$/.test(sp.zip) ? sp.zip : undefined;
  const address = typeof sp.address === "string" ? sp.address.slice(0, 200) : undefined;
  const pickedState = typeof sp.state === "string" ? sp.state.toUpperCase() : undefined;
  const pickedDistrict = typeof sp.district === "string" ? Number(sp.district) : undefined;

  let match: DistrictMatch | undefined;
  let choices: DistrictMatch[] = [];
  let message: string | undefined;
  let matchedAddress: string | undefined;

  if (pickedState && pickedDistrict !== undefined && !Number.isNaN(pickedDistrict)) {
    match = { state: pickedState, district: pickedDistrict };
  } else if (zip || address) {
    const res = await attempt(lookupLocation({ zip, address }));
    if (!res.ok) message = t.reps.unavailable;
    else if (res.value.status === "ok") {
      matchedAddress = res.value.matchedAddress;
      if (res.value.matches.length === 1) match = res.value.matches[0];
      else choices = res.value.matches;
    } else {
      message = { not_found: t.reps.notFound, needs_address: t.reps.needsAddress, unavailable: t.reps.unavailable }[res.value.status];
    }
  }

  const delegation = match ? await attempt(getDelegation(match.state, match.district)) : null;
  const stateName = match ? (match.state === "SS" ? SAMPLE_STATE_NAME : STATES[match.state]) : undefined;
  const isTerritory = match ? NON_STATES.has(match.state) : false;

  return (
    <div>
      <PageHeader title={t.reps.title} subtitle={t.reps.subtitle} />

      <Panel className="mb-10 bg-mint">
        <LocationForm defaultZip={zip} defaultAddress={address} />
        <details className="mt-4 text-sm text-muted-foreground">
          <summary className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-foreground/80">
            <Info className="size-3.5" aria-hidden /> {t.reps.howWeKnow}
          </summary>
          <p className="mt-2 max-w-2xl leading-relaxed">{t.reps.howWeKnowBody}</p>
        </details>
      </Panel>

      {message && <EmptyState className="mb-8">{message}</EmptyState>}

      {choices.length > 0 && (
        <Panel className="mb-8">
          <p className="mb-4 text-sm">{fmt(t.reps.multipleDistricts, { count: choices.length })}</p>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {choices.map((c) => (
              <li key={`${c.state}-${c.district}`}>
                <Link
                  href={`/representatives?zip=${zip ?? ""}&state=${c.state}&district=${c.district}`}
                  className="flex items-center justify-between rounded-xl bg-card px-4 py-3 hover:bg-mint"
                >
                  <span>
                    <span className="font-semibold">{districtLabel(c.state, c.district)}</span>
                    {c.share !== undefined && <span className="ml-2 text-xs text-muted-foreground">{fmt(t.reps.shareOfZip, { pct: Math.round(c.share * 100) })}</span>}
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {match && delegation && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-3xl font-extrabold">
              {stateName} · {match.district === 0 ? t.reps.atLarge : fmt(t.reps.district, { district: match.district })}
            </h2>
            {matchedAddress && (
              <span className="text-sm text-muted-foreground">
                {t.reps.matched}: {matchedAddress}
              </span>
            )}
          </div>

          {!delegation.ok ? (
            <ErrorPanel />
          ) : (
            <>
              <section>
                <h3 className="mb-4 text-xl font-bold">{t.reps.house}</h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {delegation.value.data.representative ? (
                    <MemberCard member={delegation.value.data.representative} role={isTerritory ? t.reps.delegate : t.reps.representative} sample={isSample} />
                  ) : (
                    <EmptyState>{t.reps.noRep}</EmptyState>
                  )}
                </div>
              </section>
              {!isTerritory && (
                <section>
                  <h3 className="mb-4 text-xl font-bold">{t.reps.senate}</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {delegation.value.data.senators.length ? (
                      delegation.value.data.senators.map((s) => <MemberCard key={s.bioguideId} member={s} role={t.reps.senator} sample={isSample} />)
                    ) : (
                      <EmptyState>{t.reps.vacant}</EmptyState>
                    )}
                  </div>
                </section>
              )}
              <SourceNote sources={delegation.value.sources} fetchedAt={delegation.value.fetchedAt} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
