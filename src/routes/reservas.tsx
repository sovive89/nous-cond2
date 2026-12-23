import { createFileRoute } from "@tanstack/react-router";
import { ReservationsPage } from "@/components/modules/ReservationsPage";
import { createModuleHead } from "@/config/modules";

export const Route = createFileRoute("/reservas")({
  head: () => createModuleHead("reservas"),
  component: ReservasPage,
});

function ReservasPage() {
  return <ReservationsPage />;
}
