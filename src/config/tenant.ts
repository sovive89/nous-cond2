import coverAsset from "@/assets/capa-tecnisa.jpg.asset.json";

export const DEMO_CONDOMINIUM_SLUG = "tagua-life-center-demo";

export type TenantBranding = {
  background: string;
  card: string;
  accent: string;
  accentStrong: string;
  logo: string;
  coverImageUrl: string;
};

export const demoBranding: TenantBranding = {
  background: "#06111F",
  card: "#0D1B2D",
  accent: "#FF9D1E",
  accentStrong: "#FF7A18",
  logo: "tecnisa",
  coverImageUrl: coverAsset.url,
};
