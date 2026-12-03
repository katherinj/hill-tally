import { Calculator, Gavel, Landmark, Scale, Timer, Users } from "lucide-react";
import type { Explainer } from "@/content/learn";

const ICONS = { landmark: Landmark, scale: Scale, users: Users, gavel: Gavel, timer: Timer, calculator: Calculator };

export function ExplainerIcon({ icon, className }: { icon: Explainer["icon"]; className?: string }) {
  const Icon = ICONS[icon];
  return <Icon className={className} aria-hidden />;
}
