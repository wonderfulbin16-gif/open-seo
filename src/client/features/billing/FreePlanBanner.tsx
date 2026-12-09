import { useLocale } from "@/client/lib/locale";
import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { AppBanner } from "@/client/layout/AppBanner";
import { BASE_PLAN_OFFER } from "@/client/features/billing/plan-offers";
import { useCreditBalance } from "@/client/features/billing/useCreditBalance";
import { captureClientEvent } from "@/client/lib/posthog";
import { useCanManageBilling } from "@/client/features/team/organizationQueries";
import { BILLING_ROUTE, SUBSCRIBE_ROUTE } from "@/shared/billing";

export function FreePlanBanner() {
  const { t } = useLocale();
  const {
    accountQuery,
    isFreePlan,
    isOutOfCredits,
    isLowCredits,
    refillDate,
    autoReload,
    autoReloadState,
    isPausedByBudget,
  } = useCreditBalance();
  const canManageBilling = useCanManageBilling();
  const showsOutOfCredits = Boolean(accountQuery.data) && isOutOfCredits;

  useEffect(() => {
    if (showsOutOfCredits)
      captureClientEvent("billing:out_of_credits_shown", { surface: "banner" });
  }, [showsOutOfCredits]);

  if (!accountQuery.data) {
    return null;
  }

  // Credits may be in the balance, but the budget holds them back; buying
  // more would not help, only raising it does.
  if (isPausedByBudget && autoReload) {
    const until = refillDate
      ? t(` until ${refillDate}`, `至 ${refillDate}`)
      : "";
    return (
      <AppBanner variant="warning">
        {canManageBilling ? (
          <>
            {t("You’ve hit your $", "你已达到 $")}
            {autoReload.monthlyLimitUsd}
            {t(
              " monthly auto-reload budget, so credits are paused",
              " 每月自动充值预算，积分充值已暂停",
            )}
            {until}.{" "}
            <Link to={BILLING_ROUTE} className="o-ws-link">
              {t("Raise your budget", "提高预算")}
            </Link>{" "}
            {t("to keep going.", "后继续使用。")}
          </>
        ) : (
          <>
            {t(
              "Your organization hit its monthly auto-reload budget, so credits are paused",
              "组织已达到每月自动充值预算，积分充值已暂停",
            )}
            {until}
            {t(". Ask the owner to raise it.", "。请联系所有者提高预算。")}
          </>
        )}
      </AppBanner>
    );
  }

  // Out of credits with auto-reload on and working means Autumn is charging
  // the card right now; a "buy more" notice would have them pay twice.
  if (!isFreePlan && isOutOfCredits && autoReloadState === "on" && autoReload) {
    return (
      <AppBanner variant="info">
        {t(
          "You’re out of credits. Auto-reload is adding $",
          "积分已用完，正在自动充值 $",
        )}
        {autoReload.amountUsd}
        {t(" now.", "。")}
      </AppBanner>
    );
  }

  // Only the owner can change the plan or buy credits, so a link would lead
  // everyone else to a page where they can't act.
  if (!canManageBilling && (isOutOfCredits || isLowCredits)) {
    return (
      <AppBanner variant={isOutOfCredits ? "destructive" : "warning"}>
        {isOutOfCredits
          ? autoReloadState === "card_failed"
            ? t(
                "Your organization is out of credits and its card was declined.",
                "组织的积分已用完，付款卡交易被拒绝。",
              )
            : t("Your organization has used its credits.", "组织的积分已用完。")
          : t(
              "Your organization is running low on credits.",
              "组织的积分即将用完。",
            )}{" "}
        {t("Ask your organization owner to", "请联系组织所有者")}{" "}
        {autoReloadState === "card_failed"
          ? t("update it", "更新付款方式")
          : t("add more", "购买更多积分")}
        .
      </AppBanner>
    );
  }

  const creditsActionLink = isFreePlan ? (
    <Link to={SUBSCRIBE_ROUTE} search={{ upgrade: true }} className="o-ws-link">
      {t("Upgrade your plan", "升级套餐")}
    </Link>
  ) : (
    <Link to={BILLING_ROUTE} className="o-ws-link">
      {t("Buy more credits", "购买更多积分")}
    </Link>
  );

  if (isOutOfCredits) {
    return (
      <AppBanner variant="destructive">
        {isFreePlan ? (
          <>
            {t("You’ve used your free credits. ", "免费积分已用完。 ")}
            {creditsActionLink}
            {t(" to get $", " 以获得 $")}
            {BASE_PLAN_OFFER.monthlyCreditsUsd}
            {t(" of credits every month.", " 积分/月。")}
          </>
        ) : autoReloadState === "card_failed" ? (
          <>
            {t(
              "You’re out of credits and auto-reload couldn’t charge your card.",
              "积分已用完，自动充值未能从付款卡扣款。",
            )}{" "}
            <Link to={BILLING_ROUTE} className="o-ws-link">
              {t("Update your card", "更新付款卡")}
            </Link>{" "}
            {t("to keep going.", "后继续使用。")}
          </>
        ) : autoReloadState === "failed" ? (
          <>
            {t(
              "You’re out of credits and auto-reload couldn’t buy more.",
              "积分已用完，自动充值未能购买更多积分。",
            )}{" "}
            {creditsActionLink}
            {t(" to keep going.", " 后继续使用。")}
          </>
        ) : (
          <>
            {t("You’ve used this month’s credits. ", "本月积分已用完。 ")}
            {creditsActionLink}
            {t(" to keep going", " 以继续使用")}
            {refillDate
              ? t(
                  `, or wait for them to refill on ${refillDate}`,
                  `，也可等待 ${refillDate} 积分补充`,
                )
              : ""}
            .
          </>
        )}
      </AppBanner>
    );
  }

  if (isLowCredits) {
    return (
      <AppBanner variant="warning">
        {t("You’re running low on credits. ", "积分即将用完。 ")}
        {creditsActionLink}
        {t(" to keep using OpenSEO.", " 后继续使用 OpenSEO。")}
      </AppBanner>
    );
  }

  if (isFreePlan) {
    return (
      <AppBanner variant="info">
        {t("We hope you’re enjoying OpenSEO!", "希望 OpenSEO 对你有所帮助！")}{" "}
        <Link
          to={SUBSCRIBE_ROUTE}
          search={{ upgrade: true }}
          className="o-ws-link"
        >
          {t("Upgrade anytime", "可随时升级")}
        </Link>{" "}
        {t("or", "或")}{" "}
        <Link to="/support" className="o-ws-link">
          {t("reach out with questions", "如有疑问，请联系我们")}
        </Link>
        .
      </AppBanner>
    );
  }

  return null;
}
