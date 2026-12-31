import { useEffect } from "react";
import { NousFooter } from "@/components/brand/NousFooter";

// Canonical visitor flow is a static page shared with the PWA. The URL fragment
// is kept client-side until the destination validates its shape and clears it.
export function getGuestPortalPath(location: Pick<Location, "search" | "hostname" | "hash">) {
  const params = new URLSearchParams(location.search);
  const demo = params.get("demo") === "1";
  const issue = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) && params.get("issue") === "1";
  const query = demo ? "?demo=1" : issue ? "?issue=1" : "";
  return "/convite.html" + query + location.hash;
}

export function GuestRegistrationPage() {
  useEffect(() => {
    window.location.replace(getGuestPortalPath(window.location));
  }, []);
  return <main className="mx-auto max-w-lg px-4 py-8 text-foreground">
    <h1 className="text-xl font-bold">KøndouZ · Portal do visitante</h1>
    <p className="mt-3 text-sm text-muted-foreground" role="status">Abrindo o portal…</p>
    <a className="mt-5 inline-block text-primary underline" href="/convite.html">Abrir portal manualmente</a>
    <NousFooter />
  </main>;
}
