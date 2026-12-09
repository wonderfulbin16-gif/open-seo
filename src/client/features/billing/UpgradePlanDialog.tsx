import { useLocale } from "@/client/lib/locale";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Btn, GlassDialog } from "@/client/components/optic";
import { UpdateCardButton } from "@/client/features/billing/AutoReloadNotice";
import {
  planDisplayName,
  type PlanOffer,
} from "@/client/features/billing/plan-offers";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { queryClient } from "@/client/tanstack-db";
import { previewPlanUpgrade, upgradePlan } from "@/serverFunctions/billing";
import { BILLING_ROUTE } from "@/shared/billing";

const usd = (amount: number) => `$${amount.toFixed(2)}`;

function upgradeErrorMessage(
  error: unknown,
  fallback: string,
  t: ReturnType<typeof useLocale>["t"],
) {
  // A charge that got no answer may still land, so ask for a look before
  // another try. The standard message for the code is about auto-reload.
  if (getErrorCode(error) === "PAYMENT_ACTION_REQUIRED") {
    return t(
      "Your bank needs more time or a confirmation for this charge. Check your plan on the Billing page in a minute before trying again.",
      "银行需要更多时间处理或确认这笔扣款。请在一分钟后查看账单页面的套餐状态，再决定是否重试。",
    );
  }
  return getStandardErrorMessage(error, fallback);
}

/**
 * Confirms an upgrade with what it charges today, the credits the
 * organization will have and when the plan renews. The plan starts over
 * today, and credits left from the current plan carry over until then.
 * Render it only while open.
 */
export function UpgradePlanDialog({
  onClose,
  offer,
}: {
  onClose: () => void;
  offer: PlanOffer;
}) {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const previewQuery = useQuery({
    queryKey: ["billing", "upgrade-preview", offer.planId],
    queryFn: () => previewPlanUpgrade({ data: { planId: offer.planId } }),
    // The charge depends on today's balance and plan.
    staleTime: 0,
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: () => upgradePlan({ data: { planId: offer.planId } }),
    // Errors show in the dialog, with the portal when the card is the problem.
    meta: { errorToast: false },
    onSuccess: async ({ paymentUrl }) => {
      if (paymentUrl) {
        window.location.assign(paymentUrl);
        return;
      }
      // Billing opens on the new plan, so its reads finish first. The
      // preview was for the plan just bought and would now be refused.
      await queryClient.invalidateQueries({
        queryKey: ["billing"],
        predicate: (query) => query.queryKey[1] !== "upgrade-preview",
      });
      toast.success(
        t(
          `You're on the ${offer.name}`,
          `已启用${planDisplayName(offer.name, t)}`,
        ),
      );
      void navigate({ to: BILLING_ROUTE });
    },
  });
  // Stays pending through the redirect after a success.
  const upgrading = mutation.isPending || mutation.isSuccess;
  const preview = previewQuery.data;
  const error = mutation.error ?? previewQuery.error;

  return (
    <GlassDialog
      title={t(
        `Upgrade to the ${offer.name}`,
        `升级至${planDisplayName(offer.name, t)}`,
      )}
      description={t(
        "Your plan starts over today. Credits you haven’t used carry over until it renews.",
        "套餐今天进入新周期。尚未使用的积分将保留至套餐续订。",
      )}
      busy={upgrading}
      onClose={onClose}
      actions={
        <>
          <Btn variant="quiet" disabled={upgrading} onClick={onClose}>
            {t("Cancel", "取消")}
          </Btn>
          <Btn
            variant="primary"
            pending={upgrading}
            disabled={!preview}
            onClick={() => mutation.mutate()}
          >
            {preview
              ? t(
                  `Pay ${usd(preview.chargeUsd)} and upgrade`,
                  `支付 ${usd(preview.chargeUsd)} 并升级`,
                )
              : t("Upgrade", "升级")}
          </Btn>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {preview ? (
          // What they pay, then, set apart below, the credits they get: both
          // are dollar amounts, so they must not read as one list.
          <dl className="o-plan-charge">
            <div>
              <dt>{t("Due today", "今天应付")}</dt>
              <dd>
                <b>{usd(preview.chargeUsd)}</b>
              </dd>
            </div>
            <div>
              <dt>{t("Then", "然后")}</dt>
              <dd>
                {usd(preview.renewalUsd)}
                {t("/month", "/月")}
              </dd>
            </div>
            <div className="o-plan-charge-credits">
              <dt>
                {t("Usage credits until ", "使用积分有效期至 ")}
                {renewalDate(preview.renewsAt, locale)}
                {preview.carriedUsd > 0 ? (
                  <small>
                    {usd(offer.monthlyCreditsUsd)}
                    {t(" plan +", " 套餐，另有")} {usd(preview.carriedUsd)}
                    {t(" unused", " 未使用")}
                  </small>
                ) : null}
              </dt>
              <dd>
                <b>{usd(offer.monthlyCreditsUsd + preview.carriedUsd)}</b>
              </dd>
            </div>
          </dl>
        ) : previewQuery.isPending ? (
          <div aria-busy className="flex flex-col gap-3">
            <span className="o-ghost" style={{ width: "100%" }} />
            <span className="o-ghost" style={{ width: "100%" }} />
            <span className="o-ghost" style={{ width: "66%" }} />
          </div>
        ) : null}

        {error ? (
          <div className="flex flex-col gap-2">
            <p role="alert" className="o-auth-error">
              {upgradeErrorMessage(
                error,
                mutation.error
                  ? t(
                      "We couldn't upgrade your plan. Please try again.",
                      "无法升级套餐，请重试。",
                    )
                  : t(
                      "We couldn't work out the price of this upgrade. Please try again.",
                      "无法计算升级费用，请重试。",
                    ),
                t,
              )}
            </p>
            {getErrorCode(error) === "PAYMENT_METHOD_REQUIRED" ? (
              <UpdateCardButton />
            ) : null}
          </div>
        ) : null}
      </div>
    </GlassDialog>
  );
}

// e.g. "Dec 21", like the refill date on the Billing page.
function renewalDate(at: number, locale: string) {
  return new Date(at).toLocaleDateString(
    locale === "zh-CN" ? locale : undefined,
    {
      month: "short",
      day: "numeric",
    },
  );
}
