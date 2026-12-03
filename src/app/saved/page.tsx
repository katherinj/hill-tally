import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getUser } from "@/lib/supabase/server";
import { PageHeader, Panel, SectionHeader } from "@/components/civic/primitives";
import { SavedList } from "@/components/civic/saved-list";
import { SyncSaved } from "./sync";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.saved.title };
}

export default async function SavedPage() {
  const { t } = await getI18n();
  const user = await getUser();
  return (
    <div>
      <PageHeader title={t.saved.title} subtitle={t.saved.subtitle} />
      <p className="mb-6 text-sm text-muted-foreground">{user ? t.saved.synced : t.saved.localOnly}</p>
      {user && <SyncSaved />}
      <div className="grid gap-6 lg:grid-cols-2">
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
