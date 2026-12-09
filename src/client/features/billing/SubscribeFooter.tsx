import { useLocale } from "@/client/lib/locale";
import { captureClientEvent } from "@/client/lib/posthog";
import { SUPPORT_EMAIL } from "@/client/lib/support";

export function SubscribeFooter() {
  const { t } = useLocale();
  return (
    <p className="o-plan-foot flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
      <a
        href="https://openseo.so/pricing"
        target="_blank"
        rel="noreferrer"
        onClick={() => captureClientEvent("billing:pricing_estimator_click")}
      >
        {t("How far do usage credits go? ", "积分可以支持多少用量？ ")}
        <span aria-hidden="true">&#8599;</span>
      </a>
      <span aria-hidden="true">&middot;</span>
      <span>{t("30-day money-back guarantee", "30 天退款保证")}</span>
      <span aria-hidden="true">&middot;</span>
      <span>{t("Cancel anytime", "可随时取消")}</span>
      <span aria-hidden="true">&middot;</span>
      <span>
        {t("Questions? ", "有疑问？ ")}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
      </span>
    </p>
  );
}
