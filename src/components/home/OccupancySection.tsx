import { useEffect, type CSSProperties } from "react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { Radio, RefreshCw } from "lucide-react";

import { ModuleIcon } from "@/components/modules/ModuleIcon";
import type { Tables } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { DEMO_CONDOMINIUM_SLUG } from "@/lib/home-data";
import { getOccupancyPercentage, visibleOccupancyAreas } from "@/lib/occupancy";

type OccupancyArea = Tables<"occupancy_areas">;
type OccupancyStyle = CSSProperties & { "--occupancy-scale": number };

type OccupancySectionProps = {
  areas: OccupancyArea[];
  condominiumId: string;
};

export function OccupancySection({ areas, condominiumId }: OccupancySectionProps) {
  const queryClient = useQueryClient();
  const fetching = useIsFetching({ queryKey: ["home", DEMO_CONDOMINIUM_SLUG] }) > 0;

  useEffect(() => {
    const channel = supabase
      .channel(`occupancy-${condominiumId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "occupancy_areas", filter: `condominium_id=eq.${condominiumId}` },
        () => queryClient.invalidateQueries({ queryKey: ["home", DEMO_CONDOMINIUM_SLUG] }),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [condominiumId, queryClient]);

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
        <div className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
          <span>Agora</span>
          <button type="button" aria-label="Atualizar ocupação" disabled={fetching} onClick={() => queryClient.invalidateQueries({ queryKey: ["home", DEMO_CONDOMINIUM_SLUG] })} className="inline-flex size-8 items-center justify-center rounded-full transition-colors hover:bg-secondary disabled:opacity-60">
            <RefreshCw className={`size-4 ${fetching ? "animate-spin" : ""}`} />
          </button>
        </div>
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
