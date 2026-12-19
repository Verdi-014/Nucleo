import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { Alert } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { decideGuardianConsent, getConsentPreview } from "@/features/auth/guardian-actions";

export const metadata = { title: "Consentimiento parental", robots: { index: false } };

export default async function GuardianPage({ params, searchParams }: PageProps<"/tutor/[token]">) {
  const { token } = await params;
  const { r } = await searchParams;
  const t = await getTranslations("guardian");

  let body: React.ReactNode;
  if (r === "accepted") body = <Alert tone="success">{t("accepted")}</Alert>;
  else if (r === "rejected") body = <Alert>{t("rejected")}</Alert>;
  else {
    const preview = await getConsentPreview(token);
    if (!preview) body = <Alert tone="error">{t("invalid")}</Alert>;
    else
      body = (
        <div className="flex flex-col gap-5">
          <p>{t("intro", { name: preview.name ?? "—" })}</p>
          <div>
            <h2 className="mb-1 text-sm font-semibold">{t("dataTitle")}</h2>
            <p className="text-sm text-muted">{t("dataList")}</p>
          </div>
          <p className="text-sm text-muted">{t("noTherapy")}</p>
          <p className="text-sm text-muted">{t("rights")}</p>
          <Link href="/legal/privacidad" className="text-sm text-accent underline">{t("readPrivacy")}</Link>
          <form action={decideGuardianConsent} className="flex flex-col gap-3 sm:flex-row">
            <input type="hidden" name="token" value={token} />
            <SubmitButton name="decision" value="accept">{t("accept")}</SubmitButton>
            <SubmitButton name="decision" value="reject" variant="secondary">{t("reject")}</SubmitButton>
          </form>
        </div>
      );
  }

  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-lg flex-col gap-6 px-6 py-10">
      <div className="flex items-center gap-2">
        <Logo />
        <span className="text-lg font-semibold">Núcleo</span>
      </div>
      <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
        <ShieldCheck className="size-6 text-accent" strokeWidth={1.5} aria-hidden />
        {t("title")}
      </h1>
      {body}
    </main>
  );
}
