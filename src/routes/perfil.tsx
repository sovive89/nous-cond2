import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Bell, Building2, CarFront, ChevronRight, Edit3, Mail, ShieldCheck, UsersRound } from "lucide-react";
import { toast } from "sonner";

import avatarAsset from "@/assets/morador.jpg.asset.json";
import { DemoLayout } from "@/components/layout/DemoLayout";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/perfil")({
  head: () => ({
    meta: [
      { title: "Meu perfil | Taguá Life Center" },
      { name: "description", content: "Perfil demonstrativo do morador, unidade, família, veículos e preferências." },
      { property: "og:title", content: "Meu perfil | Taguá Life Center" },
      { property: "og:description", content: "Dados e preferências do morador." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(false);

  return (
    <DemoLayout>
      <main className="app-shell pb-2 pt-5">
        <Link to="/" className="inline-flex min-h-9 items-center gap-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Início
        </Link>

        <section className="premium-card mt-3 overflow-hidden rounded-3xl">
          <div className="h-20 bg-linear-to-r from-secondary via-accent to-primary/20" />
          <div className="px-5 pb-5">
            <div className="-mt-10 flex items-end justify-between gap-3">
              <img src={avatarAsset.url} alt="Retrato ilustrativo de Ricardo Ferreira" className="glow-primary size-20 rounded-full border-4 border-card object-cover" />
              <span className="mb-1 rounded-full border border-primary/35 bg-primary/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-primary">Perfil demonstrativo</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight">Ricardo Ferreira</h1>
            <p className="mt-1 text-sm text-muted-foreground">Morador titular · Torre A, apartamento 1204</p>
            <button type="button" onClick={() => toast.info("Edição em preparação", { description: "Nenhum dado demonstrativo foi alterado ou salvo." })} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-secondary/50 px-4 text-xs font-bold text-foreground hover:bg-secondary">
              <Edit3 className="size-4" /> Editar perfil
            </button>
          </div>
        </section>

        <section className="mt-4 grid grid-cols-3 gap-2.5" aria-label="Resumo da unidade">
          {[
            { icon: Building2, value: "1204", label: "Unidade" },
            { icon: UsersRound, value: "3", label: "Familiares" },
            { icon: CarFront, value: "2", label: "Veículos" },
          ].map((item) => (
            <article key={item.label} className="premium-card rounded-2xl p-3 text-center">
              <item.icon className="mx-auto size-5 text-primary" />
              <p className="mt-2 text-lg font-extrabold">{item.value}</p>
              <p className="text-[9px] text-muted-foreground">{item.label}</p>
            </article>
          ))}
        </section>

        <section className="premium-card mt-4 rounded-3xl p-5">
          <div className="flex items-center gap-2">
            <Bell className="size-5 text-primary" />
            <h2 className="text-sm font-bold">Preferências de comunicação</h2>
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">Preferências locais para demonstração; não são salvas.</p>
          <div className="mt-4 space-y-4">
            <label className="flex items-center justify-between gap-4">
              <span><span className="block text-xs font-semibold">Notificações no aplicativo</span><span className="mt-1 block text-[10px] text-muted-foreground">Encomendas, reservas e comunicados</span></span>
              <Switch checked={pushEnabled} onCheckedChange={setPushEnabled} aria-label="Notificações no aplicativo" />
            </label>
            <label className="flex items-center justify-between gap-4">
              <span><span className="block text-xs font-semibold">Resumo por e-mail</span><span className="mt-1 block text-[10px] text-muted-foreground">Novidades semanais do condomínio</span></span>
              <Switch checked={emailEnabled} onCheckedChange={setEmailEnabled} aria-label="Resumo por e-mail" />
            </label>
          </div>
        </section>

        <section className="premium-card mt-4 rounded-3xl p-5">
          <div className="flex items-center gap-2"><ShieldCheck className="size-5 text-success" /><h2 className="text-sm font-bold">Privacidade e segurança</h2></div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">A localização familiar está desativada. O compartilhamento futuro exigirá autorização e será restrito aos responsáveis.</p>
          <Link to="/familia" className="mt-3 flex min-h-10 items-center justify-between rounded-xl bg-secondary/40 px-3 text-xs font-semibold">Ver configurações da família<ChevronRight className="size-4" /></Link>
        </section>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[9px] text-muted-foreground"><Mail className="size-3" /> Dados da unidade e imagem são ilustrativos.</p>
      </main>
    </DemoLayout>
  );
}
