import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Bell, CalendarDays, ChevronRight, Megaphone, Package } from "lucide-react";

import { DemoLayout } from "@/components/layout/DemoLayout";
import type { AppPath } from "@/config/modules";

export const Route = createFileRoute("/notificacoes")({
  head: () => ({
    meta: [
      { title: "Notificações | Taguá Life Center" },
      { name: "description", content: "Comunicados e avisos demonstrativos do condomínio." },
      { property: "og:title", content: "Notificações | Taguá Life Center" },
      { property: "og:description", content: "Avisos do seu condomínio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NotificationsPage,
});

const notifications: { icon: typeof Package; title: string; text: string; time: string; path: AppPath }[] = [
  { icon: Package, title: "Encomenda demonstrativa", text: "Exemplo de aviso de recebimento na portaria.", time: "Hoje, 14h20", path: "/encomendas" },
  { icon: CalendarDays, title: "Reserva demonstrativa", text: "Exemplo de lembrete para o Espaço Gourmet.", time: "Hoje, 10h05", path: "/reservas" },
  { icon: Megaphone, title: "Comunicado demonstrativo", text: "Exemplo de convite para a assembleia ordinária.", time: "Ontem, 18h30", path: "/mural" },
];

function NotificationsPage() {
  return (
    <DemoLayout>
      <main className="app-shell pb-2 pt-5">
        <Link to="/" className="inline-flex min-h-9 items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Início</Link>
        <div className="mt-4 flex items-center justify-between gap-3">
          <div><h1 className="text-2xl font-extrabold tracking-tight">Notificações</h1><p className="mt-1 text-xs text-muted-foreground">3 exemplos para demonstração</p></div>
          <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Bell className="size-5" /></span>
        </div>
        <section className="mt-5 space-y-2.5" aria-label="Lista de notificações demonstrativas">
          {notifications.map((notification) => (
            <Link key={notification.title} to={notification.path} className="premium-card group flex gap-3 rounded-2xl p-4 transition-colors hover:border-border-strong">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"><notification.icon className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2"><h2 className="text-xs font-bold">{notification.title}</h2><span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-primary" /></div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{notification.text}</p>
                <p className="mt-2 text-[9px] text-muted-foreground">{notification.time}</p>
              </div>
              <ChevronRight className="mt-3 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
        </section>
        <p className="mt-4 rounded-xl border border-border/60 bg-secondary/25 p-3 text-center text-[10px] leading-relaxed text-muted-foreground">Estas notificações não representam eventos reais e não são enviadas por push.</p>
      </main>
    </DemoLayout>
  );
}
