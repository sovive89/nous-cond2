import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Json, Tables } from "@/integrations/supabase/types";

export const DEMO_CONDOMINIUM_SLUG = "tagua-life-center-demo";

export type TenantBranding = {
  background: string;
  card: string;
  accent: string;
  accentStrong: string;
  logo: string;
};

type Condominium = Tables<"condominiums">["Row"];
type Campaign = Tables<"campaigns">["Row"];
type OccupancyArea = Tables<"occupancy_areas">["Row"];

export type HomeData = {
  condominium: Omit<Condominium, "branding"> & { branding: TenantBranding };
  campaigns: Campaign[];
  occupancy: OccupancyArea[];
};

export const demoBranding: TenantBranding = {
  background: "#06111F",
  card: "#0D1B2D",
  accent: "#FF9D1E",
  accentStrong: "#FF7A18",
  logo: "tecnisa",
};

const fallbackBranding = demoBranding;

function stringValue(value: Json | undefined, fallback: string): string {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

function parseBranding(branding: Json): TenantBranding {
  if (typeof branding !== "object" || branding === null || Array.isArray(branding)) {
    return fallbackBranding;
  }
  return {
    background: stringValue(branding["background"], fallbackBranding.background),
    card: stringValue(branding["card"], fallbackBranding.card),
    accent: stringValue(branding["accent"], fallbackBranding.accent),
    accentStrong: stringValue(branding["accentStrong"], fallbackBranding.accentStrong),
    logo: stringValue(branding["logo"], fallbackBranding.logo),
  };
}

async function getHomeData(): Promise<HomeData> {
  const condominiumResult = await supabase
    .from("condominiums")
    .select("id, slug, name, kind, developer_name, branding, is_demo, created_at")
    .eq("slug", DEMO_CONDOMINIUM_SLUG)
    .single();

  if (condominiumResult.error) {
    throw new Error("Não foi possível carregar os dados do condomínio.");
  }

  const condominiumId = condominiumResult.data.id;
  const [campaignsResult, occupancyResult] = await Promise.all([
    supabase
      .from("campaigns")
      .select("id, condominium_id, title, description, cta_label, target_path, image_url, position, is_active, created_at")
      .eq("condominium_id", condominiumId)
      .eq("is_active", true)
      .order("position", { ascending: true })
      .order("id", { ascending: true }),
    supabase
      .from("occupancy_areas")
      .select("id, condominium_id, name, icon_key, current_usage, capacity, unit_label, position, reservation_only, updated_at")
      .eq("condominium_id", condominiumId)
      .eq("reservation_only", false)
      .order("position", { ascending: true })
      .order("id", { ascending: true }),
  ]);

  if (campaignsResult.error || occupancyResult.error) {
    throw new Error("Não foi possível carregar os comunicados e a ocupação.");
  }

  return {
    condominium: { ...condominiumResult.data, branding: parseBranding(condominiumResult.data.branding) },
    campaigns: campaignsResult.data,
    occupancy: occupancyResult.data,
  };
}

export const homeQueryOptions = queryOptions({
  queryKey: ["home", DEMO_CONDOMINIUM_SLUG],
  queryFn: getHomeData,
  staleTime: 30_000,
});
