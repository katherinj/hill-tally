import Link from "next/link";
import { cn } from "@/lib/utils";

/** Server-rendered filter chips that update one search param and keep the rest. */
export function FilterPills({
  label,
  param,
  options,
  current,
  basePath,
  params,
}: {
  label: string;
  param: string;
  options: { value: string; label: string }[];
  current?: string;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  const href = (value: string) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== param && k !== "page") next.set(k, v);
    if (value) next.set(param, value);
    const qs = next.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  return (
    <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0" role="group" aria-label={label}>
      <span className="mr-1 shrink-0 text-sm font-bold text-muted-foreground">{label}</span>
      {options.map((o) => {
        const active = (current ?? "") === o.value;
        return (
          <Link
            key={o.value || "all"}
            href={href(o.value)}
            aria-current={active ? "true" : undefined}
            scroll={false}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-bold transition-colors",
              active ? "bg-foreground text-background" : "bg-surface hover:bg-muted",
            )}
          >
            {o.label}
          </Link>
        );
      })}
    </div>
  );
}
