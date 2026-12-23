import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/modules/ModulePage";
import { createModuleHead } from "@/config/modules";

export const Route = createFileRoute("/mural")({
  head: () => createModuleHead("mural"),
  component: MuralPage,
});

function MuralPage() {
  return <ModulePage slug="mural" />;
}
