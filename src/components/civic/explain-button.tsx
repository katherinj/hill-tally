"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { explainBill, type ExplainResult } from "@/app/legislation/actions";

export function ExplainButton({ congress, type, number, label }: { congress: number; type: string; number: string; label?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<Exclude<ExplainResult, { ok: true }>["reason"] | null>(null);

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await explainBill(congress, type, number);
            if (r.ok) router.refresh();
            else setError(r.reason);
          })
        }
        className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-5 py-2 text-base font-bold text-primary-foreground transition-colors hover:bg-accent-foreground disabled:opacity-70"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {pending ? t.bills.explaining : (label ?? t.bills.explain)}
      </button>
      <p className="text-sm text-muted-foreground">{pending ? t.bills.explainingHint : t.bills.explainHint}</p>
      {error && <p role="alert" className="text-sm text-destructive">{t.bills.explainErrors[error]}</p>}
    </div>
  );
}
