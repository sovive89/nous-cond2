import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/modules/ModulePage";
import { createModuleHead } from "@/config/modules";

export const Route = createFileRoute("/reservas")({
  head: () => createModuleHead("reservas"),
  component: ReservasPage,
});

function ReservasPage() {
  return <ModulePage slug="reservas" />;
}
