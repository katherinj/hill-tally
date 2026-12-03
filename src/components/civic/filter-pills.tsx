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
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      <span className="mr-1 text-xs font-medium text-muted-foreground">{label}</span>
      {options.map((o) => {
        const active = (current ?? "") === o.value;
        return (
          <Link
            key={o.value || "all"}
            href={href(o.value)}
            aria-current={active ? "true" : undefined}
            scroll={false}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition-colors",
              active ? "bg-primary text-primary-foreground ring-primary" : "bg-card text-muted-foreground ring-border hover:text-foreground",
            )}
          >
            {o.label}
          </Link>
        );
      })}
    </div>
  );
}
