import logoAsset from "@/assets/nous-logo.png.asset.json";
export function NousFooter() {
  return (
    <footer className="flex items-center justify-center gap-4 px-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8 text-muted-foreground">
      <span className="h-px min-w-5 flex-1 bg-linear-to-r from-transparent to-border-strong" />
      <p className="flex shrink-0 items-baseline gap-2 text-xs tracking-wide">
        <span>Powered by</span>
        <img src={logoAsset.url} alt="NØUS" width={340} height={193} loading="lazy" className="h-10 w-auto rounded-md" />
      </p>
      <span className="h-px min-w-5 flex-1 bg-linear-to-l from-transparent to-border-strong" />
    </footer>
  );
}
