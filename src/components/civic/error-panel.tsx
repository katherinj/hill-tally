"use client";

import { CloudOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n/client";

export function ErrorPanel() {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <div className="flex flex-col items-start gap-2 rounded-xl border border-dashed px-4 py-6 text-sm">
      <div className="flex items-center gap-2 font-medium">
        <CloudOff className="size-4 text-muted-foreground" aria-hidden />
        {t.data.errorTitle}
      </div>
      <p className="text-muted-foreground">{t.data.errorBody}</p>
      <button onClick={() => router.refresh()} className="mt-1 text-sm font-medium text-primary hover:underline underline-offset-4">
        {t.data.retry}
      </button>
    </div>
  );
}
