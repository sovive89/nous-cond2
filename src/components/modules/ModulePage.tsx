import { Link } from "@tanstack/react-router";
import { ArrowLeft, Bot, CheckCircle2, FlaskConical, Info } from "lucide-react";

import { getModuleDefinition, type ModuleSlug } from "@/config/modules";
import { DemoLayout } from "@/components/layout/DemoLayout";
import { ModuleIcon } from "@/components/modules/ModuleIcon";

export function ModulePage({ slug }: { slug: ModuleSlug }) {
  const module = getModuleDefinition(slug);
  return (
    <DemoLayout>
      <main className="app-shell pb-2 pt-5">
        <Link to="/" className="inline-flex min-h-9 items-center gap-2 rounded-lg text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" /> Início
        </Link>

        <section className="premium-card mt-3 rounded-3xl p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <ModuleIcon icon={module.icon} tone={module.tone} className="size-14 rounded-2xl" iconClassName="size-8" />
            <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-primary">
              <FlaskConical className="size-3" /> Demonstração
            </span>
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">{module.title}</h1>
          <p className="mt-1 text-sm font-medium text-muted-foreground">{module.subtitle}</p>
          <p className="mt-4 text-sm leading-relaxed text-foreground/90">{module.introduction}</p>
        </section>

        <section className="mt-5" aria-label={`Recursos de ${module.title}`}>
          <h2 className="mb-3 text-sm font-bold">O que você encontra aqui</h2>
          <div className="space-y-2.5">
            {module.features.map((feature) => (
              <article key={feature.title} className="premium-card flex gap-3 rounded-2xl p-4">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" strokeWidth={1.7} />
                <div>
                  <h3 className="text-sm font-bold">{feature.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{feature.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="mt-5 flex gap-3 rounded-2xl border border-border/70 bg-secondary/35 p-4">
          <Info className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <h2 className="text-xs font-bold">Etapa de demonstração</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{module.note}</p>
          </div>
        </aside>

        <Link to="/atendente" className="glow-primary mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-primary bg-primary/10 px-4 text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground">
          <Bot className="size-5" /> Falar com o Atendente IA
        </Link>
      </main>
    </DemoLayout>
  );
}
