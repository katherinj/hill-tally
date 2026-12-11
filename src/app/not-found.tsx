import Link from "next/link";
import { getI18n } from "@/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p className="text-sm text-muted-foreground">404</p>
      <h1 className="mt-2 text-4xl font-extrabold">{t.data.notAvailable}</h1>
      <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-xl bg-primary px-5 text-base font-bold text-primary-foreground">
        {t.nav.overview}
      </Link>
    </div>
  );
}
