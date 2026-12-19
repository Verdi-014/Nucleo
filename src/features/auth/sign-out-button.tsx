import { getTranslations } from "next-intl/server";
import { LogOut } from "lucide-react";
import { signOut } from "./actions";
import { SubmitButton } from "@/components/ui/submit-button";

export async function SignOutButton({ className }: { className?: string }) {
  const t = await getTranslations("nav");
  return (
    <form action={signOut} className={className}>
      <SubmitButton variant="ghost" size="sm">
        <LogOut className="size-4" strokeWidth={1.75} aria-hidden />
        {t("signOut")}
      </SubmitButton>
    </form>
  );
}
