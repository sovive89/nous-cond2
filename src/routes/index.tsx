import { createFileRoute } from "@tanstack/react-router";
import { AppHeader } from "@/components/layout/AppHeader";
import { CampaignCarousel } from "@/components/home/CampaignCarousel";
import { OccupancySection } from "@/components/home/OccupancySection";
import { ModuleGrid } from "@/components/home/ModuleGrid";
import { NousFooter } from "@/components/brand/NousFooter";
import { TenantTheme } from "@/components/TenantTheme";
import { RouteError } from "@/components/RouteStates";
import { demoHomeData } from "@/lib/home-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Início | CøndouZ · Taguá Life Center" },
      { name: "description", content: "Reservas, serviços, acessos, encomendas e ocupação do Taguá Life Center em uma experiência mobile-first." },
      { property: "og:title", content: "Taguá Life Center | CøndouZ" },
      { property: "og:description", content: "Seu condomínio mais perto de você." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: RouteError,
});

function Index() {
  const { condominium, campaigns, occupancy } = demoHomeData;

  return (
    <TenantTheme branding={condominium.branding}>
      <AppHeader condominiumName={condominium.name} condominiumKind={condominium.kind} coverImageUrl={condominium.branding.coverImageUrl} isDemo={condominium.is_demo} />
      <main className="app-shell pt-4 sm:pt-6">
        <CampaignCarousel campaigns={campaigns} />
        <OccupancySection areas={occupancy} />
        <ModuleGrid />
        <NousFooter />
      </main>
    </TenantTheme>
  );
}
