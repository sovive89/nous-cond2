import { queryOptions } from "@tanstack/react-query";

import { DEMO_CONDOMINIUM_SLUG } from "@/config/tenant";
import { getHomeData } from "@/lib/home.functions";

export { DEMO_CONDOMINIUM_SLUG, demoBranding } from "@/config/tenant";
export type { TenantBranding } from "@/config/tenant";

export const homeQueryOptions = queryOptions({
  queryKey: ["home", DEMO_CONDOMINIUM_SLUG],
  queryFn: () => getHomeData(),
  staleTime: 30_000,
});
