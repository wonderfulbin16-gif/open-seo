import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { toast } from "sonner";
import { Btn } from "@/client/components/optic";
import type { useCreditBalance } from "@/client/features/billing/useCreditBalance";
import { Note } from "@/client/features/settings/optic/layout";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { SUPPORT_EMAIL } from "@/client/lib/support";
import { createBillingPortalSession } from "@/serverFunctions/billing";
import {
  AUTO_RELOAD_CARD_FAILURE_REASONS,
  AUTO_RELOAD_MAX_MONTHLY_USD,
  BILLING_ROUTE,
} from "@/shared/billing";

type AutoReload = NonNullable<
  ReturnType<typeof useCreditBalance>["autoReload"]
>;
type AutoReloadState = ReturnType<typeof useCreditBalance>["autoReloadState"];

// What the one-click raise adds once the cycle's budget is spent.
const BUDGET_RAISE_STEP_USD = 50;

// Why a reload did not go through, in the customer's terms, for the reasons
// in AUTO_RELOAD_CARD_FAILURE_REASONS. Anything else is ours and gets support.
const CARD_FAILURES: Record<string, [string, string]> = {
  charge_failed: ["your card was declined", "付款卡交易被拒绝"],
  suspended_after_failures: [
    "your card kept declining",
    "付款卡连续多次被拒绝",
  ],
  missing_payment_method: ["there is no card on file", "没有已绑定的付款卡"],
  payment_method_not_supported: [
    "your payment method can't be charged automatically",
    "当前付款方式不支持自动扣款",
  ],
  payment_method_delayed: [
    "your payment method settles too slowly",
    "当前付款方式结算时间过长",
  ],
};

function formatDate(epochMs: number, locale: string) {
  return new Date(epochMs).toLocaleDateString(
    locale === "zh-CN" ? locale : undefined,
    {
      month: "short",
      day: "numeric",
    },
  );
}

/** The last failed reload, or the cycle's budget being spent. */
export function AutoReloadNotice({
  saved,
  state,
  canRetry,
  resetDate,
  onRaise,
  pending,
}: {
  saved: AutoReload;
  state: AutoReloadState;
  /** Whether saving below charges the card again, which is the retry. */
  canRetry: boolean;
  resetDate: string | null;
  /** Saves a higher budget at once; absent when saving would charge the card. */
  onRaise: ((monthlyLimitUsd: number) => void) | undefined;
  pending: boolean;
}) {
  const { locale, t } = useLocale();
  // A failure is news while reloads are expected; off, it is history.
  if (saved.enabled && saved.failure) {
    const isCardFailure = AUTO_RELOAD_CARD_FAILURE_REASONS.has(
      saved.failure.reason,
    );
    const reason = CARD_FAILURES[saved.failure.reason];
    return (
      <Note tone="bad" action={isCardFailure ? <UpdateCardButton /> : null}>
        {isCardFailure ? (
          <>
            {t("Auto-reload failed on ", "自动充值失败时间： ")}
            {formatDate(saved.failure.at, locale)}
            {t(": ", "，原因：")}
            {reason
              ? t(reason[0], reason[1])
              : t("the charge failed", "付款失败")}
            {t(". ", "。")}
            {canRetry
              ? t("Update your card, then retry.", "请更新付款卡后重试。")
              : t(
                  "Update your card so it works the next time you run low.",
                  "请更新付款卡，以便积分不足时能够充值。",
                )}
          </>
        ) : (
          <>
            {t(
              "Auto-reload isn’t working right now. Buy credits above and email ",
              "自动充值暂时无法使用。请在上方购买积分并发送邮件至 ",
            )}
            {SUPPORT_EMAIL}.
          </>
        )}
      </Note>
    );
  }
  if (state === "budget_spent") {
    const raised = Math.min(
      saved.monthlyLimitUsd + BUDGET_RAISE_STEP_USD,
      AUTO_RELOAD_MAX_MONTHLY_USD,
    );
    // At the maximum there is nothing to raise; the reset is the way out.
    const canRaise = raised > saved.monthlyLimitUsd;
    return (
      <Note
        tone="warn"
        action={
          onRaise && canRaise ? (
            <Btn size="sm" pending={pending} onClick={() => onRaise(raised)}>
              {t("Raise budget to $", "将预算提高到 $")}
              {raised}
            </Btn>
          ) : null
        }
      >
        {t("You’ve hit your $", "你已达到 $")}
        {saved.monthlyLimitUsd}
        {t(
          " monthly budget, so top-up credits are paused",
          " 每月预算，积分充值已暂停",
        )}
        {resetDate ? t(` until ${resetDate}`, `至 ${resetDate}`) : ""}.
        {canRaise ? t(" Raise it to keep going.", "请提高预算后继续。") : ""}
      </Note>
    );
  }
  return null;
}

/** Opens the Stripe billing portal, where the card on file is changed. */
export function UpdateCardButton() {
  const { t } = useLocale();
  const [isOpening, setIsOpening] = useState(false);

  async function openPortal() {
    setIsOpening(true);
    try {
      window.location.assign(
        await createBillingPortalSession({ data: { returnTo: BILLING_ROUTE } }),
      );
    } catch (error) {
      setIsOpening(false);
      toast.error(
        getStandardErrorMessage(
          error,
          t(
            "We couldn't open the billing portal. Please try again.",
            "无法打开账单门户，请重试。",
          ),
        ),
      );
    }
  }

  return (
    <Btn size="sm" pending={isOpening} onClick={() => void openPortal()}>
      {isOpening
        ? t("Opening Stripe...", "正在打开 Stripe…")
        : t("Update card", "更新付款卡")}
    </Btn>
  );
}
