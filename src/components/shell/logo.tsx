import Link from "next/link";
import { cn } from "@/lib/utils";

/** Wordmark: a small line-drawn capitol building, the neighborhood landmark. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2 rounded-lg", className)}>
      <svg viewBox="0 0 34 34" className="size-8 stroke-primary" fill="none" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
        <path d="M4 30h26M7 30V16M13 30V16M21 30V16M27 30V16M4 14 17 5l13 9z" />
      </svg>
      <span className="font-heading text-2xl font-extrabold tracking-tight">HillTally</span>
    </Link>
  );
}
