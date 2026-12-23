import { createFileRoute } from "@tanstack/react-router";
import { AccessInvitationsPage } from "@/components/modules/AccessInvitationsPage";
import { createModuleHead } from "@/config/modules";

export const Route = createFileRoute("/acessos")({
  head: () => createModuleHead("acessos"),
  component: AcessosPage,
});

function AcessosPage() {
  return <AccessInvitationsPage />;
}
