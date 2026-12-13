import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink, Globe, Mail, MapPin, Phone } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { fmt, formatDate, formatNumber } from "@/i18n/config";
import { districtLabel, NON_STATES } from "@/lib/civic";
import { attempt, getMember, getMemberCampaign, getMemberVotes, isSample } from "@/lib/data";
import { FollowButton, MemberAvatar, VoteRow } from "@/components/civic/cards";
import { MemberPatternChart } from "@/components/civic/charts";
import { VoteKindGuide } from "@/components/civic/vote-kind";
import { MoneyPanel } from "@/components/civic/money-panel";
import { ErrorPanel } from "@/components/civic/error-panel";
import { canonical } from "@/lib/site";
import { DataBadge, EmptyState, Panel, PartyDot, PositionPill, SectionHeader, SourceNote } from "@/components/civic/primitives";

export async function generateMetadata({ params }: PageProps<"/representatives/[id]">): Promise<Metadata> {
  const { id } = await params;
  const res = await attempt(getMember(id));
  const m = res.ok ? res.value.data : null;
  if (!m) return { title: id };
  const { t } = await getI18n();
  const role = m.chamber === "senate" ? t.reps.senator : NON_STATES.has(m.state) ? t.reps.delegate : t.reps.representative;
  const seat = districtLabel(m.state, m.chamber === "house" ? (m.district ?? 0) : undefined);
  return {
    title: `${m.name} (${m.party}-${seat})`,
    description: fmt(t.member.metaDescription, { name: m.name, role, place: m.stateName ?? m.state }),
    ...canonical(`/representatives/${m.bioguideId}`),
  };
}

export default async function MemberPage({ params }: PageProps<"/representatives/[id]">) {
  const { id } = await params;
  if (!/^[A-Z0-9]{6,9}$/i.test(id)) notFound();
  const { t, locale } = await getI18n();
  const res = await attempt(getMember(id.toUpperCase()));
  if (!res.ok) return <ErrorPanel />;
  const m = res.value.data;
  if (!m) notFound();

  const [votesRes, campaignRes] = await Promise.all([attempt(getMemberVotes(m.bioguideId, m.chamber)), attempt(getMemberCampaign(m.bioguideId, m.chamber))]);
  const role = m.chamber === "senate" ? t.reps.senator : NON_STATES.has(m.state) ? t.reps.delegate : t.reps.representative;
  const chamberName = m.chamber === "senate" ? t.reps.senate : t.reps.house;
  const contactKind = isSample ? "sample" : "official";

  return (
    <div className="space-y-6">
      <Panel className="flex flex-col gap-6 bg-mint md:flex-row md:items-center">
        <MemberAvatar member={m} size={136} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-muted-foreground">
            {role} · {chamberName}
          </div>
          <h1 className="mt-1 text-4xl font-extrabold md:text-5xl">{m.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <PartyDot party={m.party} /> {t.parties[m.party]}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5" aria-hidden /> {m.stateName ?? m.state} · {districtLabel(m.state, m.chamber === "house" ? (m.district ?? 0) : undefined)}
            </span>
            {m.firstServed && <span>{fmt(t.member.serving, { year: m.firstServed })}</span>}
            {m.termEnd && <span>{fmt(t.member.termEnds, { date: formatDate(m.termEnd, locale, "long") })}</span>}
          </div>
          {m.photoAttribution && <p className="mt-2 text-xs text-muted-foreground/80">{m.photoAttribution}</p>}
        </div>
        <div className="flex flex-wrap gap-2 md:flex-col">
          <FollowButton
            item={{
              type: "member",
              id: m.bioguideId,
              label: m.name,
              sublabel: `${m.party}-${districtLabel(m.state, m.chamber === "house" ? (m.district ?? 0) : undefined)}`,
              href: `/representatives/${m.bioguideId}`,
            }}
          />
          {!isSample && (
            <a href={m.congressGovUrl} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-xl border-2 border-foreground bg-background px-4 text-base font-bold hover:bg-mint">
              <ExternalLink className="size-4" aria-hidden /> Congress.gov
            </a>
          )}
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <MoneyPanel campaign={campaignRes.ok ? campaignRes.value : null} chamber={m.chamber} bioguideId={m.bioguideId} />

          <Panel>
            <SectionHeader title={t.member.votingRecord} subtitle={fmt(t.member.votingRecordBody, { chamber: chamberName })} />
            {!votesRes.ok ? (
              <ErrorPanel />
            ) : votesRes.value.data.length === 0 ? (
              <EmptyState>{t.member.noVotes}</EmptyState>
            ) : (
              <>
                <div className="mb-6 rounded-xl bg-card p-4">
                  <h3 className="mb-2 text-sm font-medium">{t.member.patterns}</h3>
                  <MemberPatternChart positions={votesRes.value.data} />
                </div>
                <VoteKindGuide className="mb-4" kinds={votesRes.value.data.map((p) => p.vote.kind)} />
                <div className="divide-y">
                  {votesRes.value.data.map(({ vote, position }) => (
                    <VoteRow key={vote.id} vote={vote} sample={isSample} right={<PositionPill position={position} />} />
                  ))}
                </div>
                <SourceNote className="mt-4" sources={votesRes.value.sources} fetchedAt={votesRes.value.fetchedAt} />
              </>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">{t.member.contact}</h2>
              <DataBadge kind={contactKind} />
            </div>
            <dl className="space-y-3 text-sm">
              <ContactRow icon={Globe} label={t.member.website} value={m.website} href={m.website} />
              <ContactRow icon={Phone} label={t.member.phone} value={m.phone} href={m.phone ? `tel:${m.phone.replace(/[^\d+]/g, "")}` : undefined} />
              <ContactRow icon={MapPin} label={t.member.office} value={m.office} />
              <ContactRow icon={Mail} label={t.member.contactForm} value={m.contactForm} href={m.contactForm} badge={!isSample && m.contactForm ? <DataBadge kind="community" /> : undefined} />
            </dl>
          </Panel>

          <Panel>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">{t.member.social}</h2>
              <DataBadge kind={isSample ? "sample" : "community"} />
            </div>
            {m.social.length ? (
              <ul className="space-y-2 text-sm">
                {m.social.map((s) => (
                  <li key={s.platform}>
                    <a href={s.url} target="_blank" rel="noreferrer" className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-1.5 -mx-2 hover:bg-card">
                      <span className="capitalize text-muted-foreground">{s.platform === "x" ? "X" : s.platform}</span>
                      <span className="font-medium">{s.handle}</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{t.data.notAvailable}</p>
            )}
          </Panel>

          <Panel>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">{t.member.committees}</h2>
              <DataBadge kind={isSample ? "sample" : "community"} />
            </div>
            {m.committees.length ? (
              <ul className="space-y-2.5 text-sm">
                {m.committees.map((c) => (
                  <li key={c.name} className="flex items-start justify-between gap-3">
                    {c.url ? (
                      <a href={c.url} target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">
                        {c.name}
                      </a>
                    ) : (
                      <span>{c.name}</span>
                    )}
                    {c.role && <span className="shrink-0 rounded-md bg-accent px-1.5 py-0.5 text-xs font-medium text-accent-foreground">{c.role}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{t.member.noCommittees}</p>
            )}
          </Panel>

          <Panel>
            <h2 className="mb-3 text-xl font-bold">{t.member.leadership}</h2>
            {m.leadership.length ? (
              <ul className="space-y-1 text-sm">
                {m.leadership.map((l) => (
                  <li key={l.title}>{l.title}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{t.member.noLeadership}</p>
            )}
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                { label: t.member.sponsored, v: m.sponsoredCount },
                { label: t.member.cosponsored, v: m.cosponsoredCount },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-card px-3 py-3">
                  <div className="text-xl font-semibold tabular-nums">{s.v === undefined ? "—" : formatNumber(s.v, locale)}</div>
                  <div className="text-xs text-muted-foreground">{s.label}</div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>

      <SourceNote sources={res.value.sources} fetchedAt={res.value.fetchedAt} />
      <p className="text-xs text-muted-foreground">
        <Link href="/representatives" className="hover:underline underline-offset-4">
          ← {t.reps.title}
        </Link>
      </p>
    </div>
  );
}

function ContactRow({ icon: Icon, label, value, href, badge }: { icon: typeof Globe; label: string; value?: string; href?: string; badge?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0">
        <dt className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {label} {badge}
        </dt>
        <dd className="break-words">
          {value ? (
            href ? (
              <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="font-medium hover:underline underline-offset-4">
                {value.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              </a>
            ) : (
              value
            )
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </dd>
      </div>
    </div>
  );
}
