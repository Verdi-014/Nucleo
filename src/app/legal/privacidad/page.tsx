import { PublicShell } from "@/components/public-shell";
import PrivacidadEs from "@/content/legal/privacidad.es";

export const metadata = { title: "Política de privacidad" };

export default function PrivacyPage() {
  return (
    <PublicShell>
      <PrivacidadEs />
    </PublicShell>
  );
}
