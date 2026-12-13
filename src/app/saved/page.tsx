import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { PageHeader, Panel, SectionHeader } from "@/components/civic/primitives";
import { SavedList } from "@/components/civic/saved-list";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.saved.title, robots: { index: false } };
}

export default async function SavedPage() {
  const { t } = await getI18n();
  return (
    <div>
      <PageHeader title={t.saved.title} subtitle={t.saved.subtitle} />
      <p className="mb-6 text-sm text-muted-foreground">{t.saved.localOnly}</p>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel>
          <SectionHeader title={t.saved.bills} />
          <SavedList type="bill" />
        </Panel>
        <Panel>
          <SectionHeader title={t.saved.members} />
          <SavedList type="member" />
        </Panel>
      </div>
    </div>
  );
}
