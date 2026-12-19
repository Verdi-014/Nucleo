import { PublicShell } from "@/components/public-shell";
import TerminosEs from "@/content/legal/terminos.es";

export const metadata = { title: "Términos de uso" };

export default function TermsPage() {
  return (
    <PublicShell>
      <TerminosEs />
    </PublicShell>
  );
}
