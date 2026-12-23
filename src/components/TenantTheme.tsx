import type { CSSProperties, ReactNode } from "react";

import type { TenantBranding } from "@/lib/home-data";

type TenantThemeProps = {
  branding: TenantBranding;
  children: ReactNode;
};

type TenantStyle = CSSProperties & Record<`--tenant-${string}`, string>;

export function TenantTheme({ branding, children }: TenantThemeProps) {
  const style: TenantStyle = {
    "--tenant-background": branding.background,
    "--tenant-card": branding.card,
    "--tenant-accent": branding.accent,
    "--tenant-accent-strong": branding.accentStrong,
  };
  return (
    <div className="min-h-screen bg-background text-foreground" style={style}>
      {children}
    </div>
  );
}
