import {
  BookOpen,
  Building2,
  CalendarDays,
  CarFront,
  Dumbbell,
  Megaphone,
  Package,
  Shield,
  UserPlus,
  UsersRound,
  WashingMachine,
  Waves,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import type { ModuleDefinition } from "@/config/modules";
import { cn } from "@/lib/utils";

const lucideIcons: Record<string, LucideIcon> = {
  calendar: CalendarDays,
  shield: Shield,
  family: UsersRound,
  access: UserPlus,
  package: Package,
  megaphone: Megaphone,
  building: Building2,
  car: CarFront,
  gym: Dumbbell,
  study: BookOpen,
  pool: Waves,
  laundry: WashingMachine,
};

function ServicesIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M9 6L25 25" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" opacity="0.78" />
      <path d="M20.5 22.5L26 28M22.5 20.5L28 26M18.5 24.5L24 30" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.78" />
      <path d="M8 4L4 8L10 14L14 10L8 4Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" opacity="0.78" />
      <path
        d="M20.5 4.5C18.5 3.4 16.3 3.5 14.6 4.7L18 8.1L14.9 11.2L11.5 7.8C10.4 10 10.8 12.6 12.6 14.4C13.7 15.5 15.2 16 16.7 15.8L26.2 25.3C27 26.1 28.3 26.1 29.1 25.3C29.9 24.5 29.9 23.2 29.1 22.4L19.6 12.9C20 11.2 19.6 9.4 18.7 8.1"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(-3 -1) scale(.95)"
      />
    </svg>
  );
}

type ModuleIconProps = {
  icon: ModuleDefinition["icon"] | "services" | "gym" | "study" | "pool" | "laundry";
  tone?: ModuleDefinition["tone"];
  className?: string;
  iconClassName?: string;
};

export function ModuleIcon({ icon, tone = "blue", className, iconClassName }: ModuleIconProps) {
  const Icon = lucideIcons[icon];
  return (
    <span className={cn("module-icon", `module-icon--${tone}`, className)} aria-hidden="true">
      {icon === "services" ? (
        <ServicesIcon className={cn("size-6", iconClassName)} />
      ) : Icon ? (
        <Icon className={cn("size-6", iconClassName)} strokeWidth={1.8} />
      ) : (
        <Wrench className={cn("size-6", iconClassName)} />
      )}
    </span>
  );
}
