import { useLocale } from "@/client/lib/locale";
import { Btn, btnClass, GlassDialog } from "@/client/components/optic";
import { planDisplayName } from "@/client/features/billing/plan-offers";
import { SUPPORT_EMAIL } from "@/client/lib/support";

// Checkout sells the yearly plans to organizations without a plan. A monthly
// subscriber who picks one on /subscribe is sent to support, who credit what
// is left of the month they paid for. Render it only while open.
export function AnnualPlanDialog({
  onClose,
  planName,
  annualPriceUsd,
}: {
  onClose: () => void;
  planName: string;
  annualPriceUsd: number;
}) {
  const { t } = useLocale();
  return (
    <GlassDialog
      title={t(
        "Switching to yearly is set up by email for now",
        "目前需要通过电子邮件申请改为按年付费",
      )}
      description={
        <>
          {t("Email ", "请发送邮件至 ")}
          {SUPPORT_EMAIL}
          {t(" and we’ll move you to the ", " ，我们会为你切换到 ")}
          {planDisplayName(planName, t)}
          {t(" at $", "，年费为 $")}
          {annualPriceUsd.toLocaleString()}
          {t(
            "/year. We’ll credit the rest of your month toward it.",
            "/年。本月剩余费用会用于抵扣。",
          )}
        </>
      }
      onClose={onClose}
      actions={
        <>
          <Btn variant="quiet" onClick={onClose}>
            {t("Close", "关闭")}
          </Btn>
          <a
            className={btnClass("primary")}
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
              `Yearly ${planName}`,
            )}`}
          >
            {t("Email us", "给我们发邮件")}
          </a>
        </>
      }
    />
  );
}
