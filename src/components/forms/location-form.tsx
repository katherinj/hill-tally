"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";

export function LocationForm({ defaultZip = "", defaultAddress = "", layout = "row", className }: { defaultZip?: string; defaultAddress?: string; layout?: "row" | "stack"; className?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [mode, setMode] = useState<"zip" | "address">(defaultAddress ? "address" : "zip");
  const [zip, setZip] = useState(defaultZip);
  const [address, setAddress] = useState(defaultAddress);
  const [pending, start] = useTransition();

  const valid = mode === "zip" ? /^\d{5}$/.test(zip) : address.trim().length > 8;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const qs = mode === "zip" ? `zip=${zip}` : `address=${encodeURIComponent(address.trim())}`;
    try {
      if (mode === "zip") localStorage.setItem("hilltally-zip", zip);
    } catch {}
    start(() => router.push(`/representatives?${qs}`));
  };

  const inputClass = "h-14 w-full min-w-0 flex-none rounded-xl border-2 border-input bg-background px-4 text-xl font-bold outline-none placeholder:font-normal placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/40";
  return (
    <form onSubmit={submit} className={cn("w-full", className)}>
      <label htmlFor="loc" className="mb-2 block text-base">
        {mode === "zip" ? t.reps.zipLabel : t.reps.addressLabel}
      </label>
      <div className={cn("flex flex-col gap-3", layout === "row" && "sm:flex-row")}>
        {mode === "zip" ? (
          <input
            id="loc"
            required
            pattern="[0-9]{5}"
            title={t.reps.zipHint}
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={5}
            value={zip}
            onChange={(e) => setZip(e.target.value.replace(/\D/g, ""))}
            placeholder={t.reps.zipPlaceholder}
            className={cn(inputClass, layout === "row" && "sm:flex-1")}
          />
        ) : (
          <input
            id="loc"
            required
            minLength={9}
            autoComplete="street-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t.reps.addressPlaceholder}
            className={cn(inputClass, layout === "row" && "sm:flex-1")}
          />
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-lg font-bold text-primary-foreground transition-colors hover:bg-accent-foreground disabled:opacity-70"
        >
          {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {pending ? t.reps.finding : t.overview.findReps}
        </button>
      </div>
      <button type="button" onClick={() => setMode(mode === "zip" ? "address" : "zip")} className="mt-1 min-h-11 text-base font-bold text-primary underline-offset-4 hover:underline">
        {mode === "zip" ? t.reps.useAddress : t.reps.useZip}
      </button>
    </form>
  );
}
