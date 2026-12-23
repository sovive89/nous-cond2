import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { AppHeader } from "@/components/layout/AppHeader";
import { CampaignCarousel } from "@/components/home/CampaignCarousel";
import { OccupancySection } from "@/components/home/OccupancySection";
import { ModuleGrid } from "@/components/home/ModuleGrid";
import { NousFooter } from "@/components/brand/NousFooter";
import { TenantTheme } from "@/components/TenantTheme";
import { RouteError } from "@/components/RouteStates";
import { homeQueryOptions } from "@/lib/home-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Início | Taguá Life Center" },
      { name: "description", content: "Reservas, serviços, acessos, encomendas e ocupação do Taguá Life Center em uma experiência mobile-first." },
      { property: "og:title", content: "Taguá Life Center | NØUS Condomínios" },
      { property: "og:description", content: "Seu condomínio mais perto de você." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQueryOptions),
  component: Index,
  errorComponent: RouteError,
});

function Index() {
  const { data } = useSuspenseQuery(homeQueryOptions);
  const { condominium, campaigns, occupancy } = data;

  return (
    <TenantTheme branding={condominium.branding}>
      <AppHeader condominiumName={condominium.name} condominiumKind={condominium.kind} isDemo={condominium.is_demo} />
      <main className="app-shell pt-4 sm:pt-6">
        <CampaignCarousel campaigns={campaigns} />
        <OccupancySection areas={occupancy} condominiumId={condominium.id} />
        <ModuleGrid />
        <NousFooter />
      </main>
    </TenantTheme>
  );
}
