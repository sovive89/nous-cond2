import academiaAsset from "@/assets/academia.jpg.asset.json";
import leisureAsset from "@/assets/areas-lazer.jpg.asset.json";
import packagesAsset from "@/assets/encomendas.jpg.asset.json";
import { demoBranding, type TenantBranding } from "@/config/tenant";

export { DEMO_CONDOMINIUM_SLUG, demoBranding } from "@/config/tenant";
export type { TenantBranding } from "@/config/tenant";

export type Campaign = {
  id: string;
  title: string;
  description: string;
  cta_label: string;
  target_path: string;
  image_url: string;
  position: number;
};

export type OccupancyArea = {
  id: string;
  name: string;
  icon_key: string;
  current_usage: number;
  capacity: number;
  unit_label: string;
  reservation_only: boolean;
};

export type HomeData = {
  condominium: {
    id: string;
    name: string;
    kind: string;
    is_demo: boolean;
    branding: TenantBranding;
  };
  campaigns: Campaign[];
  occupancy: OccupancyArea[];
};

export const demoHomeData: HomeData = {
  condominium: {
    id: "tagua-life-center-demo",
    name: "Taguá Life Center",
    kind: "Condomínio Residencial",
    is_demo: true,
    branding: demoBranding,
  },
  campaigns: [
    {
      id: "areas-de-lazer",
      title: "Novas áreas de lazer",
      description: "Mais conforto, bem-estar e qualidade de vida.",
      cta_label: "Saiba mais",
      target_path: "/reservas",
      image_url: leisureAsset.url,
      position: 1,
    },
    {
      id: "bem-estar",
      title: "Seu bem-estar em movimento",
      description: "Um espaço completo para cuidar de você.",
      cta_label: "Conheça",
      target_path: "/reservas",
      image_url: academiaAsset.url,
      position: 2,
    },
    {
      id: "encomendas",
      title: "Encomendas sem preocupação",
      description: "Acompanhe recebimentos e retiradas pelo app.",
      cta_label: "Acompanhar",
      target_path: "/encomendas",
      image_url: packagesAsset.url,
      position: 3,
    },
  ],
  occupancy: [
    { id: "academia", name: "Academia", icon_key: "gym", current_usage: 12, capacity: 25, unit_label: "pessoas", reservation_only: false },
    { id: "sala-de-estudo", name: "Sala de Estudo", icon_key: "study", current_usage: 4, capacity: 12, unit_label: "pessoas", reservation_only: false },
    { id: "piscina", name: "Piscina", icon_key: "pool", current_usage: 18, capacity: 40, unit_label: "pessoas", reservation_only: false },
    { id: "lavanderia", name: "Lavanderia", icon_key: "laundry", current_usage: 8, capacity: 12, unit_label: "máquinas em uso", reservation_only: false },
  ],
};
