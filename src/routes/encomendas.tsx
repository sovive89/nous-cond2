import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/modules/ModulePage";
import { createModuleHead } from "@/config/modules";

export const Route = createFileRoute("/encomendas")({
  head: () => createModuleHead("encomendas"),
  component: EncomendasPage,
});

function EncomendasPage() {
  return <ModulePage slug="encomendas" />;
}
