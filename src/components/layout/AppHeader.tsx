import { AppSettings } from "@/components/layout/AppSettings";
import { Link } from "@tanstack/react-router";
import { Bell, ShieldAlert, Siren } from "lucide-react";
import { toast } from "sonner";

import avatarAsset from "@/assets/morador.jpg.asset.json";
import { TecnisaLogo } from "@/components/brand/TecnisaLogo";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type AppHeaderProps = {
  condominiumName: string;
  condominiumKind: string;
  coverImageUrl: string;
  isDemo?: boolean;
};

export function AppHeader({ condominiumName, condominiumKind, coverImageUrl, isDemo = true }: AppHeaderProps) {
  return (
    <header className="relative isolate overflow-hidden border-b border-border/35 bg-background">
      <img src={coverImageUrl} alt="" width={1774} height={887} fetchPriority="high" data-testid="tenant-cover" className="absolute inset-0 -z-20 size-full object-cover object-[62%_center]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-background via-background/80 to-background/30" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-background/85 via-transparent to-background/35" />
      <div className="app-shell pb-4 pt-[max(.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-2">
          <Link to="/" aria-label="Página inicial" className="shrink-0 rounded-sm">
            <TecnisaLogo className="h-10 w-[5.5rem] text-danger drop-shadow-lg sm:w-[8rem]" />
          </Link>

          <nav className="flex shrink-0 items-center gap-1" aria-label="Ações do morador">
          <Link to="/notificacoes" aria-label="Notificações, 3 não lidas" className="relative inline-flex size-7 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary">
            <Bell className="size-[1.35rem]" strokeWidth={1.7} />
            <span className="absolute right-0.5 top-0.5 size-2 rounded-full bg-primary ring-2 ring-background" />
          </Link>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button type="button" className="inline-flex h-8 items-center justify-center gap-1 rounded-full border border-danger bg-danger/10 px-2 text-[9px] font-bold text-danger shadow-[0_0_12px_color-mix(in_oklab,var(--danger)_18%,transparent)] transition-colors hover:bg-danger/20 min-[360px]:px-2 min-[360px]:text-[9px]" aria-label="Emergência">
                <Siren className="size-3.5 text-danger" />
                <span className="hidden min-[350px]:inline">Emergência</span>
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-3xl border-danger/40 bg-popover p-6 text-popover-foreground">
              <AlertDialogHeader>
                <span className="mx-auto mb-2 inline-flex size-12 items-center justify-center rounded-2xl bg-danger/15 text-danger sm:mx-0">
                  <ShieldAlert className="size-6" />
                </span>
                <AlertDialogTitle className="text-xl">Acionamento de emergência</AlertDialogTitle>
                <AlertDialogDescription className="leading-relaxed text-muted-foreground">
                  Esta confirmação protege contra toques acidentais. Em um ambiente conectado, a equipe de segurança seria acionada.
                  <strong className="mt-3 block font-semibold text-foreground">Demonstração: nenhum alerta real será enviado.</strong>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className="gap-2">
                <AlertDialogCancel className="min-h-11 rounded-xl border-border bg-transparent text-foreground hover:bg-secondary hover:text-foreground">Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  className="min-h-11 rounded-xl bg-danger text-danger-foreground hover:bg-danger/90"
                  onClick={() => toast.info("Demonstração concluída", { description: "Nenhum alerta foi enviado. Em uma emergência real, ligue 190." })}
                >
                  Entendi
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AppSettings />
          <Link to="/perfil" aria-label="Abrir perfil de Ricardo Ferreira" className="relative ml-0.5 inline-flex size-9 shrink-0 overflow-hidden rounded-full border-2 border-primary bg-secondary glow-primary">
            <img src={avatarAsset.url} alt="Ricardo Ferreira" className="size-full object-cover" />
          </Link>
          </nav>
        </div>

        <div className="mt-5 flex items-end justify-between gap-2"><div className="min-w-0 leading-tight">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-bold text-foreground sm:text-base">{condominiumName}</p>
            {isDemo && <span className="rounded-full border border-primary/40 bg-background/25 px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wider text-primary">Demo</span>}
          </div>
          <p className="mt-1 truncate text-[10px] text-muted-foreground">{condominiumKind}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
