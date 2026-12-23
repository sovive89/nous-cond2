import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { moduleDefinitions } from "@/config/modules";
import { ModuleIcon } from "@/components/modules/ModuleIcon";

export function ModuleGrid() {
  return (
    <section className="mt-6" aria-label="Módulos do condomínio">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {moduleDefinitions.map((module) => (
          <Link
            key={module.slug}
            to={module.path}
            className="premium-card group relative flex min-h-[8.6rem] flex-col items-start rounded-[1.15rem] p-3 transition-[transform,border-color,background] duration-200 hover:-translate-y-0.5 hover:border-border-strong active:translate-y-0 sm:min-h-[9.25rem] sm:p-4"
          >
            <ModuleIcon icon={module.icon} tone={module.tone} />
            <h3 className="mt-2.5 pr-3 text-[15px] font-bold leading-tight tracking-tight sm:text-lg">{module.title}</h3>
            <p className="mt-1 pr-1 text-[10.5px] leading-[1.35] text-foreground/85 sm:text-xs">{module.subtitle}</p>
            <ChevronRight className="absolute right-2.5 top-[58%] size-4 -translate-y-1/2 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" strokeWidth={1.6} />
          </Link>
        ))}
      </div>
    </section>
  );
}
