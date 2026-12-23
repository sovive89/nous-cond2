import type { CSSProperties } from "react";
import { Radio } from "lucide-react";

import { ModuleIcon } from "@/components/modules/ModuleIcon";
import type { OccupancyArea } from "@/lib/home-data";
import { getOccupancyPercentage, visibleOccupancyAreas } from "@/lib/occupancy";

type OccupancyStyle = CSSProperties & { "--occupancy-scale": number };

type OccupancySectionProps = {
  areas: OccupancyArea[];
};

export function OccupancySection({ areas }: OccupancySectionProps) {
  return (
    <section id="ocupacao" className="mt-6 scroll-mt-24" aria-labelledby="occupancy-title">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Radio className="animate-live size-5 shrink-0 text-success" />
          <div className="min-w-0">
            <h2 id="occupancy-title" className="truncate text-[1.05rem] font-bold tracking-tight sm:text-xl">Ocupação em tempo real</h2>
            <p className="mt-0.5 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">Dados demonstrativos</p>
          </div>
        </div>
        <span className="shrink-0 text-xs text-muted-foreground">Agora</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {visibleOccupancyAreas(areas).map((area) => {
          const percentage = getOccupancyPercentage(area.current_usage, area.capacity);
          const style: OccupancyStyle = { "--occupancy-scale": percentage / 100 };
          const icon = ["gym", "study", "pool", "laundry"].includes(area.icon_key) ? area.icon_key as "gym" | "study" | "pool" | "laundry" : "gym";
          return (
            <article key={area.id} className="premium-card rounded-2xl p-2.5 sm:p-3">
              <div className="flex items-center gap-2.5">
                <ModuleIcon icon={icon} className="size-9 rounded-lg" iconClassName="size-5" />
                <div className="min-w-0">
                  <h3 className="truncate text-[11px] font-semibold sm:text-xs">{area.name}</h3>
                  <p className="mt-0.5 whitespace-nowrap text-sm font-bold tracking-tight">
                    {area.current_usage} <span className="font-normal text-muted-foreground">/ {area.capacity}</span>
                  </p>
                </div>
              </div>
              {area.unit_label !== "pessoas" && <p className="mt-1 truncate text-[8px] text-muted-foreground">{area.unit_label}</p>}
              <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`Ocupação de ${area.name}`} aria-valuemin={0} aria-valuemax={area.capacity} aria-valuenow={area.current_usage}>
                <div className="animate-occupancy h-full w-full rounded-full bg-linear-to-r from-success to-success/70" style={style} />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
