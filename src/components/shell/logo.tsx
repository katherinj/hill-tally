import Link from "next/link";

/** Wordmark: a tally mark (four strokes + crossbar) sitting on a dome-like arc — civic, not patriotic. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2.5 ${className}`} aria-label="Hilltally">
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect width="32" height="32" rx="8" className="fill-primary" />
        <path d="M7 24c1.8-6 5.2-9 9-9s7.2 3 9 9" fill="none" className="stroke-primary-foreground/35" strokeWidth="1.6" />
        <g className="stroke-primary-foreground" strokeWidth="2" strokeLinecap="round">
          <path d="M11 9v10M14.3 9v10M17.6 9v10M20.9 9v10" />
          <path d="M9 17.5 23 10.5" />
        </g>
      </svg>
      <span className="text-[17px] font-semibold tracking-tight">Hilltally</span>
    </Link>
  );
}
