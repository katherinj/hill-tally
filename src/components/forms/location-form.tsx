"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowRight, Loader2, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/client";

export function LocationForm({ defaultZip = "", defaultAddress = "", size = "lg", className }: { defaultZip?: string; defaultAddress?: string; size?: "lg" | "md"; className?: string }) {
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

  return (
    <form onSubmit={submit} className={cn("w-full", className)}>
      <label htmlFor="loc" className="mb-2 block text-sm font-medium">
        {mode === "zip" ? t.reps.zipLabel : t.reps.addressLabel}
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          {mode === "zip" ? (
            <input
              id="loc"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
              value={zip}
              onChange={(e) => setZip(e.target.value.replace(/\D/g, ""))}
              placeholder={t.reps.zipPlaceholder}
              className={cn("w-full rounded-xl border bg-card pl-10 pr-3 font-mono tracking-wider outline-none focus-visible:ring-3 focus-visible:ring-ring/30", size === "lg" ? "h-12 text-base" : "h-10 text-sm")}
            />
          ) : (
            <input
              id="loc"
              autoComplete="street-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t.reps.addressPlaceholder}
              className={cn("w-full rounded-xl border bg-card pl-10 pr-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/30", size === "lg" ? "h-12 text-base" : "h-10 text-sm")}
            />
          )}
        </div>
        <button
          type="submit"
          disabled={!valid || pending}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl bg-primary px-5 font-medium text-primary-foreground transition-all hover:bg-primary/90 active:translate-y-px disabled:opacity-50",
            size === "lg" ? "h-12" : "h-10 text-sm",
          )}
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
          <span className="hidden sm:inline">{pending ? t.reps.finding : t.reps.find}</span>
        </button>
      </div>
      <button type="button" onClick={() => setMode(mode === "zip" ? "address" : "zip")} className="mt-2 text-xs font-medium text-primary hover:underline underline-offset-4">
        {mode === "zip" ? t.reps.useAddress : t.reps.useZip}
      </button>
    </form>
  );
}
