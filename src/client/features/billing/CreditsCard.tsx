import { useLocale } from "@/client/lib/locale";
import { WarningCircleIcon, WarningIcon } from "@phosphor-icons/react";
import { Panel } from "@/client/components/optic";
import { BASE_PLAN_OFFER } from "@/client/features/billing/plan-offers";
import { useCreditBalance } from "@/client/features/billing/useCreditBalance";

/** What is left to spend: the total first, then the monthly credits against
 *  the plan's allowance and the top-up credits. */
export function CreditsCard() {
  const { t } = useLocale();
  const {
    accountQuery,
    isFreePlan,
    monthlyRemaining,
    topUpRemaining,
    totalRemaining,
    isOutOfCredits,
    isLowCredits,
    refillDate,
  } = useCreditBalance();
  const monthlyCreditsUsd = accountQuery.data?.monthlyCreditsUsd ?? 0;

  return (
    <Panel className="o-ws-sum" labelledBy="billing-credits-title">
      <h2 className="o-ws-sum-label" id="billing-credits-title">
        {t("Credits", "积分")}
      </h2>
      <p className="o-ws-sum-value">
        <span className="o-tnum">${totalRemaining.toFixed(2)}</span>
        <small>{t("remaining", "剩余")}</small>
      </p>
      {isOutOfCredits ? (
        <p className="o-ws-sum-alert" data-tone="bad">
          <WarningCircleIcon aria-hidden />
          {isFreePlan
            ? t(
                "You’ve used your free credits. Upgrade your plan to continue.",
                "免费积分已用完，请升级套餐后继续。",
              )
            : t(
                `You’ve used this month’s credits. Buy more below to keep going${
                  refillDate
                    ? `, or wait for them to refill on ${refillDate}`
                    : ""
                }.`,
                `本月积分已用完。可在下方继续购买${refillDate ? `，或等待 ${refillDate} 自动补充` : ""}。`,
              )}
        </p>
      ) : isLowCredits ? (
        <p className="o-ws-sum-alert" data-tone="warn">
          <WarningIcon aria-hidden />
          <span>
            {t("You’re running low on credits.", "积分即将用完。")}{" "}
            {isFreePlan
              ? t(
                  `Upgrade to get $${BASE_PLAN_OFFER.monthlyCreditsUsd}/month.`,
                  `升级后每月可获得 $${BASE_PLAN_OFFER.monthlyCreditsUsd} 的积分。`,
                )
              : t("Buy more credits below.", "可在下方购买更多积分。")}
          </span>
        </p>
      ) : isFreePlan ? (
        <p className="o-ws-sum-line">
          {t("Your free credits don’t refill.", "免费积分不会自动补充。")}
        </p>
      ) : null}

      {isFreePlan ? null : (
        <dl className="o-ws-balances">
          <div>
            <dt>{t("Monthly", "每月积分")}</dt>
            <dd className="o-tnum">
              ${monthlyRemaining.toFixed(2)}
              {monthlyCreditsUsd > 0 ? (
                <span>
                  {t(" of $", " / $")}
                  {monthlyCreditsUsd.toFixed(2)}
                </span>
              ) : null}
            </dd>
          </div>
          {monthlyCreditsUsd > 0 ? (
            <div
              className="o-ws-meter"
              role="meter"
              aria-label={t("Monthly credits left", "本月剩余积分")}
              aria-valuemin={0}
              aria-valuemax={100}
              // Credits carried over from an upgrade can top the allowance.
              aria-valuenow={Math.round(
                Math.min(monthlyRemaining / monthlyCreditsUsd, 1) * 100,
              )}
            >
              <i
                style={{
                  width: `${Math.min(monthlyRemaining / monthlyCreditsUsd, 1) * 100}%`,
                }}
              />
            </div>
          ) : null}
          {refillDate ? (
            <p className="o-ws-sum-note">
              {t("Refills ", "补充时间 ")}
              {refillDate}
            </p>
          ) : null}
          <div>
            <dt>{t("Top-ups", "充值")}</dt>
            <dd className="o-tnum">${topUpRemaining.toFixed(2)}</dd>
          </div>
        </dl>
      )}
    </Panel>
  );
}
