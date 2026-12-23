import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, CloudOff, RotateCcw } from "lucide-react";
import type { ErrorComponentProps } from "@tanstack/react-router";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <section className="premium-card w-full max-w-sm rounded-3xl p-7 text-center">
        <CloudOff className="mx-auto size-9 text-primary" />
        <h1 className="mt-4 text-xl font-bold">Não foi possível carregar</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Verifique sua conexão e tente novamente. Seus dados não foram alterados.
        </p>
        <button
          type="button"
          className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          <RotateCcw className="size-4" /> Tentar novamente
        </button>
        <Link to="/" className="mt-4 inline-flex items-center gap-2 text-xs text-muted-foreground">
          <ArrowLeft className="size-4" /> Voltar ao início
        </Link>
      </section>
    </main>
  );
}
