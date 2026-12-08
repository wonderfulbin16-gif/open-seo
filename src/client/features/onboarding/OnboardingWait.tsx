import { useLocale } from "@/client/lib/locale";
import { Spinner } from "@/client/components/optic";

/** "Checking…" while a step loads what it needs. */
export function OnboardingWait() {
  const { t } = useLocale();
  return (
    <p className="o-ob-wait">
      <Spinner size="xs" label={t("Checking…", "正在检查…")} />
      <span aria-hidden>{t("Checking…", "正在检查…")}</span>
    </p>
  );
}
