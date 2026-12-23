import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/modules/ModulePage";
import { createModuleHead } from "@/config/modules";

export const Route = createFileRoute("/portaria")({
  head: () => createModuleHead("portaria"),
  component: PortariaPage,
});

function PortariaPage() {
  return <ModulePage slug="portaria" />;
}
