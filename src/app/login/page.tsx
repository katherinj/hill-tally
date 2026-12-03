import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Panel } from "@/components/civic/primitives";
import { LoginForm } from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.top.signIn };
}

export default async function LoginPage() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto max-w-md pt-6">
      <Panel>
        <h1 className="text-2xl font-semibold">{t.auth.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t.auth.why}</p>
        <div className="mt-6">{isSupabaseConfigured ? <LoginForm /> : <p className="rounded-xl bg-muted px-4 py-3 text-sm">{t.auth.notConfigured}</p>}</div>
      </Panel>
    </div>
  );
}
