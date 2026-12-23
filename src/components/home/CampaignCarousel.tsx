import { useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { Link } from "@tanstack/react-router";
import { Bot, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

import type { Tables } from "@/integrations/supabase/types";
import { asAppPath } from "@/config/modules";

type Campaign = Tables<"campaigns">;

type CampaignCarouselProps = {
  campaigns: Campaign[];
};

export function CampaignCarousel({ campaigns }: CampaignCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: campaigns.length > 1, align: "start" });
  const [selected, setSelected] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!emblaApi) return;
    const updateSelected = () => setSelected(emblaApi.selectedScrollSnap());
    updateSelected();
    emblaApi.on("select", updateSelected);
    return () => {
      emblaApi.off("select", updateSelected);
    };
  }, [emblaApi]);

  useEffect(() => {
    setIsPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!emblaApi || !isPlaying || campaigns.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => emblaApi.scrollNext(), 5500);
    return () => window.clearInterval(timer);
  }, [campaigns.length, emblaApi, isPlaying]);

  const pauseAnd = (action: () => void) => {
    setIsPlaying(false);
    action();
  };

  return (
    <section aria-label="Comunicados e campanhas" className="relative">
      <div className="relative min-w-0 overflow-hidden rounded-[1.35rem] border border-border-strong bg-card shadow-[0_14px_35px_color-mix(in_oklab,var(--background)_55%,transparent)]" ref={emblaRef}>
        <div className="flex h-[10rem] sm:h-[12rem]">
          {campaigns.map((campaign, index) => (
            <article className="relative min-w-0 flex-[0_0_100%] overflow-hidden" key={campaign.id} aria-label={`${index + 1} de ${campaigns.length}`}>
              <img
                src={campaign.image_url}
                alt=""
                className="absolute inset-0 size-full object-cover"
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "low"}
                width={1792}
                height={1008}
              />
              <div className="absolute inset-0 bg-[image:var(--gradient-banner)]" />
              <div className="relative flex h-full max-w-[88%] flex-col items-start px-9 pb-7 pt-4 sm:px-10 sm:pt-5">
                <span className="mb-1.5 rounded-full border border-border-strong/70 bg-background/35 px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.13em] text-muted-foreground backdrop-blur-sm">Comunicado demo</span>
                <h2 className="max-w-[15rem] text-[1.05rem] font-extrabold leading-tight tracking-tight text-foreground sm:text-2xl">{campaign.title}</h2>
                <p className="mt-1 max-w-[13rem] text-[10px] leading-snug text-foreground/90 sm:text-sm">{campaign.description}</p>
                <Link
                  to={asAppPath(campaign.target_path)}
                  className="mt-auto inline-flex min-h-7 items-center gap-1 rounded-full border-2 border-primary bg-background/30 px-3 text-[10px] font-bold text-primary backdrop-blur-sm transition-colors hover:bg-primary hover:text-primary-foreground sm:min-h-8 sm:text-xs"
                >
                  {campaign.cta_label}<ChevronRight className="size-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        {campaigns.length > 1 && (
          <>
            <button type="button" aria-label="Banner anterior" onClick={() => pauseAnd(() => emblaApi?.scrollPrev())} className="absolute left-1.5 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-full border border-border/60 bg-overlay/60 text-foreground backdrop-blur-md transition-colors hover:bg-secondary sm:left-2 sm:size-7">
              <ChevronLeft className="size-4" />
            </button>
            <button type="button" aria-label="Próximo banner" onClick={() => pauseAnd(() => emblaApi?.scrollNext())} className="absolute right-1.5 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-full border border-border/60 bg-overlay/60 text-foreground backdrop-blur-md transition-colors hover:bg-secondary sm:right-2 sm:size-7">
              <ChevronRight className="size-4" />
            </button>
            <div className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-1.5">
              {campaigns.map((campaign, index) => (
                <button
                  key={campaign.id}
                  type="button"
                  aria-label={`Ir para banner ${index + 1}`}
                  aria-current={selected === index ? "true" : undefined}
                  onClick={() => pauseAnd(() => emblaApi?.scrollTo(index))}
                  className={`h-1.5 rounded-full transition-all ${selected === index ? "w-4 bg-primary" : "w-1.5 bg-foreground/65"}`}
                />
              ))}
            </div>
          </>
        )}
        <button type="button" aria-label={isPlaying ? "Pausar carrossel" : "Retomar carrossel"} onClick={() => setIsPlaying((current) => !current)} className="absolute right-2 top-2 inline-flex size-6 items-center justify-center rounded-full bg-overlay/65 text-foreground backdrop-blur-md">
          {isPlaying ? <Pause className="size-3" /> : <Play className="size-3" />}
        </button>
      </div>

      <Link to="/atendente" className="glow-primary absolute bottom-3 right-3 z-20 flex h-[4.35rem] w-[4.15rem] flex-col items-center justify-center gap-1 rounded-2xl border border-primary bg-overlay/90 px-1 text-center text-foreground backdrop-blur-md transition-transform active:scale-[0.96] sm:h-[4.75rem] sm:w-[4.5rem]" aria-label="Abrir Atendente IA">
        <span className="relative inline-flex size-8 items-center justify-center rounded-xl bg-primary/10 text-foreground">
          <Bot className="size-6" strokeWidth={1.7} />
          <span className="absolute right-0.5 top-0.5 size-1.5 rounded-full bg-primary" />
        </span>
        <span className="text-[9px] font-bold leading-tight sm:text-[10px]">Atendente IA</span>
      </Link>
    </section>
  );
}
