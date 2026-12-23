import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/modules/ModulePage";
import { createModuleHead } from "@/config/modules";

export const Route = createFileRoute("/administracao")({
  head: () => createModuleHead("administracao"),
  component: AdministracaoPage,
});

function AdministracaoPage() {
  return <ModulePage slug="administracao" />;
}
