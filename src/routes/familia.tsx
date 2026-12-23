import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/modules/ModulePage";
import { createModuleHead } from "@/config/modules";

export const Route = createFileRoute("/familia")({
  head: () => createModuleHead("familia"),
  component: FamiliaPage,
});

function FamiliaPage() {
  return <ModulePage slug="familia" />;
}
