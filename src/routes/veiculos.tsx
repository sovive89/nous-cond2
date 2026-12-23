import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/modules/ModulePage";
import { createModuleHead } from "@/config/modules";

export const Route = createFileRoute("/veiculos")({
  head: () => createModuleHead("veiculos"),
  component: VeiculosPage,
});

function VeiculosPage() {
  return <ModulePage slug="veiculos" />;
}
