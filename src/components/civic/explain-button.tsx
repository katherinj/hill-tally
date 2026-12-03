"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Sparkles } from "lucide-react";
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
        className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 active:translate-y-px disabled:opacity-70"
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
        {pending ? t.bills.explaining : (label ?? t.bills.explain)}
      </button>
      <p className="text-xs text-muted-foreground">{pending ? t.bills.explainingHint : t.bills.explainHint}</p>
      {error && <p role="alert" className="text-sm text-destructive">{t.bills.explainErrors[error]}</p>}
    </div>
  );
}
