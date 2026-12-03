"use client";

import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const { t, locale } = useI18n();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setState("sending");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/saved`, data: { locale } },
    });
    if (error) {
      setError(error.message);
      setState("error");
    } else setState("sent");
  }

  if (state === "sent") return <p className="rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">{t.auth.sent}</p>;
  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-sm">{t.auth.body}</p>
      <label htmlFor="email" className="block text-sm font-medium">
        {t.auth.email}
      </label>
      <input
        id="email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="h-11 w-full rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
      />
      <button
        type="submit"
        disabled={state === "sending"}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
      >
        {state === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Mail className="size-4" aria-hidden />}
        {t.auth.send}
      </button>
      {state === "error" && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
