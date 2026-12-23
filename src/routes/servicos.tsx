import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/modules/ModulePage";
import { createModuleHead } from "@/config/modules";

export const Route = createFileRoute("/servicos")({
  head: () => createModuleHead("servicos"),
  component: ServicosPage,
});

function ServicosPage() {
  return <ModulePage slug="servicos" />;
}
