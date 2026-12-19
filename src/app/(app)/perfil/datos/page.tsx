import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Download } from "lucide-react";
import { Alert, Card, CardTitle, PageHeader } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { requireReadyUser } from "@/lib/auth/session";

export const metadata = { title: "Mis datos" };

export default async function DataPage({ searchParams }: PageProps<"/perfil/datos">) {
  await requireReadyUser();
  const sp = await searchParams;
  const t = await getTranslations("data");
  const error = typeof sp.error === "string" && ["confirmar", "pago", "borrar"].includes(sp.error) ? sp.error : null;
  return (
    <>
      <PageHeader title={t("title")} action={<Link href="/perfil" className="text-sm text-accent hover:underline">{t("back")}</Link>} />
      <div className="flex flex-col gap-5">
        <Card>
          <CardTitle>{t("export.title")}</CardTitle>
          <p className="mb-4 text-sm text-muted">{t("export.body")}</p>
          <a href="/api/cuenta/exportar" className={buttonClass("secondary")} download>
            <Download className="size-4" aria-hidden /> {t("export.button")}
          </a>
        </Card>
        <Card className="border-danger/40">
          <CardTitle>{t("delete.title")}</CardTitle>
          <div className="flex flex-col gap-4 text-sm">
            <p>{t("delete.body")}</p>
            {error && <Alert tone="error">{t(`delete.error.${error}`)}</Alert>}
            <form action="/api/cuenta/borrar" method="post" className="flex flex-col gap-3">
              <Field id="confirm" label={t("delete.confirmLabel")}>
                <Input id="confirm" name="confirm" required autoComplete="off" pattern="[Bb][Oo][Rr][Rr][Aa][Rr]" />
              </Field>
              <div><button type="submit" className={buttonClass("danger")}>{t("delete.button")}</button></div>
            </form>
          </div>
        </Card>
        <p className="text-xs text-muted">{t("rights")} <Link href="/legal/privacidad" className="text-accent underline">{t("privacy")}</Link></p>
      </div>
    </>
  );
}
