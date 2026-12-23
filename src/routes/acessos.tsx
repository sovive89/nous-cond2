import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/modules/ModulePage";
import { createModuleHead } from "@/config/modules";

export const Route = createFileRoute("/acessos")({
  head: () => createModuleHead("acessos"),
  component: AcessosPage,
});

function AcessosPage() {
  return <ModulePage slug="acessos" />;
}
