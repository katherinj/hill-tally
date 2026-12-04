import { Briefcase, Bus, Cpu, Globe, GraduationCap, HandHeart, HeartPulse, House, Leaf, Medal, Receipt, Scale, Shield, ShoppingCart, Users, Wheat } from "lucide-react";
import type { Dictionary } from "@/i18n/en";
import type { ImpactArea } from "@/lib/impact-areas";

const ICON: Record<ImpactArea, typeof Receipt> = {
  taxes: Receipt,
  healthcare: HeartPulse,
  immigration: Globe,
  jobs_wages: Briefcase,
  education: GraduationCap,
  housing: House,
  family_benefits: Users,
  seniors_social_security: HandHeart,
  veterans_military: Medal,
  public_safety: Shield,
  environment_energy: Leaf,
  technology_privacy: Cpu,
  consumer_costs: ShoppingCart,
  civil_rights: Scale,
  agriculture_food: Wheat,
  transportation: Bus,
};

/** The everyday areas a bill addresses, each with what the source says would change there. */
export function ImpactList({ impacts, t }: { impacts: { area: ImpactArea; effect: string }[]; t: Dictionary }) {
  if (!impacts.length) return <p className="text-sm text-muted-foreground">{t.bills.noImpacts}</p>;
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {impacts.map(({ area, effect }) => {
        const Icon = ICON[area] ?? Scale;
        return (
          <li key={area} className="flex gap-3 rounded-xl border bg-card p-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
              <Icon className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold">{t.impactAreas[area] ?? area}</div>
              <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{effect}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
