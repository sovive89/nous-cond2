import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

import { DEMO_CONDOMINIUM_SLUG, demoBranding, type TenantBranding } from "@/config/tenant";
import type { Database, Json, Tables } from "@/integrations/supabase/types";

type Condominium = Tables<"condominiums">;
type Campaign = Tables<"campaigns">;
type OccupancyArea = Tables<"occupancy_areas">;

export type HomeData = {
  condominium: Omit<Condominium, "branding"> & { branding: TenantBranding };
  campaigns: Campaign[];
  occupancy: OccupancyArea[];
};

function stringValue(value: Json | undefined, fallback: string): string {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

function parseBranding(branding: Json): TenantBranding {
  if (typeof branding !== "object" || branding === null || Array.isArray(branding)) {
    return demoBranding;
  }
  return {
    background: stringValue(branding["background"], demoBranding.background),
    card: stringValue(branding["card"], demoBranding.card),
    accent: stringValue(branding["accent"], demoBranding.accent),
    accentStrong: stringValue(branding["accentStrong"], demoBranding.accentStrong),
    logo: stringValue(branding["logo"], demoBranding.logo),
  };
}

export const getHomeData = createServerFn({ method: "GET" }).handler(async (): Promise<HomeData> => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!key || !url) throw new Error("A conexão de dados não está configurada.");

  const supabasePublic = createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });

  const condominiumResult = await supabasePublic
    .from("condominiums")
    .select("id, slug, name, kind, developer_name, branding, is_demo, created_at")
    .eq("slug", DEMO_CONDOMINIUM_SLUG)
    .single();

  if (condominiumResult.error) {
    throw new Error("Não foi possível carregar os dados do condomínio.");
  }

  const condominiumId = condominiumResult.data.id;
  const [campaignsResult, occupancyResult] = await Promise.all([
    supabasePublic
      .from("campaigns")
      .select("id, condominium_id, title, description, cta_label, target_path, image_url, position, is_active, created_at")
      .eq("condominium_id", condominiumId)
      .eq("is_active", true)
      .order("position", { ascending: true })
      .order("id", { ascending: true }),
    supabasePublic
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
});
