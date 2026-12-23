import type { ReactNode } from "react";

import { AppHeader } from "@/components/layout/AppHeader";
import { NousFooter } from "@/components/brand/NousFooter";
import { TenantTheme } from "@/components/TenantTheme";
import { demoBranding } from "@/lib/home-data";

export function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <TenantTheme branding={demoBranding}>
      <AppHeader condominiumName="Taguá Life Center" condominiumKind="Condomínio Residencial" coverImageUrl={demoBranding.coverImageUrl} />
      {children}
      <div className="app-shell"><NousFooter /></div>
    </TenantTheme>
  );
}
